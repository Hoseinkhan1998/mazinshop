export type RequestPriority = 0 | 1 | 2 | 3;

export interface RequestQueueOptions {
  concurrency?: number;
}

export interface RequestQueueTaskOptions<T> {
  id?: string;
  priority: RequestPriority;
  scope: string;
  run: (signal: AbortSignal) => Promise<T>;
}

export interface RequestQueueHandle<T> {
  id: string;
  promise: Promise<T>;
  cancel: () => void;
  promote: (nextPriority?: RequestPriority) => boolean;
}

export interface AbortAllExceptOptions {
  keepPriorities?: RequestPriority[];
  keepScopes?: string[];
}

export interface RequestQueueSnapshot {
  activeCount: number;
  queuedCount: number;
  queuedByPriority: Record<RequestPriority, number>;
  scopes: string[];
}

export class RequestAbortError extends Error {
  constructor(message = "Request aborted") {
    super(message);
    this.name = "AbortError";
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

interface InternalTask<T = any> {
  id: string;
  seq: number;
  priority: RequestPriority;
  scope: string;
  run: (signal: AbortSignal) => Promise<T>;
  controller: AbortController;
  settled: boolean;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

export interface RequestQueue {
  enqueue: <T>(options: RequestQueueTaskOptions<T>) => RequestQueueHandle<T>;
  promote: (id: string, nextPriority: RequestPriority) => boolean;
  cancelScope: (scope: string) => number;
  abortAllExcept: (activeScope: string, options?: AbortAllExceptOptions) => number;
  clear: () => void;
  getSnapshot: () => RequestQueueSnapshot;
}

export function createRequestQueue(options: RequestQueueOptions = {}): RequestQueue {
  const concurrency = Math.max(1, Math.floor(options.concurrency ?? 2));
  let taskCounter = 0;
  let seqCounter = 0;

  const queued: InternalTask[] = [];
  const active = new Map<string, InternalTask>();

  function rejectTaskAsAborted(task: InternalTask) {
    if (task.settled) return;
    task.settled = true;
    task.controller.abort();
    task.reject(new RequestAbortError(`Request "${task.id}" was aborted`));
  }

  function removeQueuedById(id: string): InternalTask | undefined {
    const index = queued.findIndex((item) => item.id === id);
    if (index === -1) return undefined;
    const [removed] = queued.splice(index, 1);
    return removed;
  }

  function pickNextTask(): InternalTask | undefined {
    if (!queued.length) return undefined;
    let bestIndex = 0;
    for (let i = 1; i < queued.length; i++) {
      const candidate = queued[i]!;
      const best = queued[bestIndex]!;
      if (candidate.priority < best.priority || (candidate.priority === best.priority && candidate.seq < best.seq)) {
        bestIndex = i;
      }
    }
    const [picked] = queued.splice(bestIndex, 1);
    return picked;
  }

  function drain() {
    while (active.size < concurrency && queued.length > 0) {
      const task = pickNextTask();
      if (!task) break;
      if (task.settled || task.controller.signal.aborted) {
        rejectTaskAsAborted(task);
        continue;
      }

      active.set(task.id, task);

      new Promise<unknown>((resolve) => {
        resolve(task.run(task.controller.signal));
      })
        .then(
          (value) => {
            if (!active.has(task.id) || task.settled) return;
            active.delete(task.id);
            task.settled = true;
            task.resolve(value);
          },
          (error) => {
            if (!active.has(task.id) || task.settled) return;
            active.delete(task.id);
            task.settled = true;
            task.reject(error);
          }
        )
        .finally(() => {
          if (active.has(task.id)) {
            active.delete(task.id);
          }
          drain();
        });
    }
  }

  function cancelTask(id: string) {
    const queuedTask = removeQueuedById(id);
    if (queuedTask) {
      rejectTaskAsAborted(queuedTask);
      return;
    }
    const activeTask = active.get(id);
    if (activeTask) {
      active.delete(id);
      rejectTaskAsAborted(activeTask);
      drain();
    }
  }

  function enqueue<T>(taskOptions: RequestQueueTaskOptions<T>): RequestQueueHandle<T> {
    const id = taskOptions.id ?? `rq_${++taskCounter}`;
    const seq = ++seqCounter;
    const controller = new AbortController();

    let resolveFn!: (value: T) => void;
    let rejectFn!: (reason?: unknown) => void;
    const promise = new Promise<T>((resolve, reject) => {
      resolveFn = resolve;
      rejectFn = reject;
    });

    const task: InternalTask<T> = {
      id,
      seq,
      priority: taskOptions.priority,
      scope: taskOptions.scope,
      run: taskOptions.run,
      controller,
      settled: false,
      resolve: resolveFn,
      reject: rejectFn,
    };

    queued.push(task);
    drain();

    return {
      id,
      promise,
      cancel: () => cancelTask(id),
      promote: (nextPriority: RequestPriority = 1) => promote(id, nextPriority),
    };
  }

  function promote(id: string, nextPriority: RequestPriority): boolean {
    const task = queued.find((item) => item.id === id);
    if (!task) return false;
    if (nextPriority < task.priority) {
      task.priority = nextPriority;
      drain();
      return true;
    }
    return false;
  }

  function cancelScope(scope: string): number {
    let canceled = 0;

    for (let i = queued.length - 1; i >= 0; i--) {
      const task = queued[i]!;
      if (task.scope === scope) {
        queued.splice(i, 1);
        rejectTaskAsAborted(task);
        canceled++;
      }
    }

    for (const [id, task] of active.entries()) {
      if (task.scope === scope) {
        active.delete(id);
        rejectTaskAsAborted(task);
        canceled++;
      }
    }

    if (canceled > 0) {
      drain();
    }
    return canceled;
  }

  function abortAllExcept(activeScope: string, abortOptions: AbortAllExceptOptions = {}): number {
    const keepScopes = new Set(abortOptions.keepScopes ?? []);
    const keepPriorities = new Set(abortOptions.keepPriorities ?? []);

    const shouldKeep = (task: InternalTask) =>
      task.scope === activeScope || keepScopes.has(task.scope) || keepPriorities.has(task.priority);

    let aborted = 0;

    for (let i = queued.length - 1; i >= 0; i--) {
      const task = queued[i]!;
      if (!shouldKeep(task)) {
        queued.splice(i, 1);
        rejectTaskAsAborted(task);
        aborted++;
      }
    }

    for (const [id, task] of active.entries()) {
      if (!shouldKeep(task)) {
        active.delete(id);
        rejectTaskAsAborted(task);
        aborted++;
      }
    }

    if (aborted > 0) {
      drain();
    }
    return aborted;
  }

  function clear() {
    while (queued.length > 0) {
      const task = queued.pop()!;
      rejectTaskAsAborted(task);
    }
    for (const [id, task] of active.entries()) {
      active.delete(id);
      rejectTaskAsAborted(task);
    }
  }

  function getSnapshot(): RequestQueueSnapshot {
    const queuedByPriority: Record<RequestPriority, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    const scopeSet = new Set<string>();

    for (const task of active.values()) {
      scopeSet.add(task.scope);
    }
    for (const task of queued) {
      queuedByPriority[task.priority] += 1;
      scopeSet.add(task.scope);
    }

    return {
      activeCount: active.size,
      queuedCount: queued.length,
      queuedByPriority,
      scopes: Array.from(scopeSet),
    };
  }

  return {
    enqueue,
    promote,
    cancelScope,
    abortAllExcept,
    clear,
    getSnapshot,
  };
}
