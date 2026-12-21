import { describe, it, expect } from "vitest";
import { createRequestQueue, isAbortError } from "~/utils/requestQueue";

function createDeferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("requestQueue", () => {
  it("runs queued tasks in strict priority order (P0 -> P1 -> P2 -> P3) with FIFO within same priority", async () => {
    const queue = createRequestQueue({ concurrency: 1 });
    const blocker = createDeferred();
    const order: string[] = [];

    const first = queue.enqueue({
      priority: 0,
      scope: "route:/",
      run: async () => {
        await blocker.promise;
        order.push("blocker");
      },
    });

    const p3a = queue.enqueue({
      priority: 3,
      scope: "global",
      run: async () => {
        order.push("p3-a");
      },
    });
    const p2a = queue.enqueue({
      priority: 2,
      scope: "route:/",
      run: async () => {
        order.push("p2-a");
      },
    });
    const p1 = queue.enqueue({
      priority: 1,
      scope: "route:/",
      run: async () => {
        order.push("p1");
      },
    });
    const p2b = queue.enqueue({
      priority: 2,
      scope: "route:/",
      run: async () => {
        order.push("p2-b");
      },
    });
    const p0 = queue.enqueue({
      priority: 0,
      scope: "route:/",
      run: async () => {
        order.push("p0");
      },
    });

    blocker.resolve();
    await Promise.all([first.promise, p3a.promise, p2a.promise, p1.promise, p2b.promise, p0.promise]);

    expect(order).toEqual(["blocker", "p0", "p1", "p2-a", "p2-b", "p3-a"]);
  });

  it("enforces the concurrency cap accurately", async () => {
    const queue = createRequestQueue({ concurrency: 2 });
    let currentActive = 0;
    let maxActive = 0;

    const handles = Array.from({ length: 6 }, (_, i) =>
      queue.enqueue({
        priority: 2,
        scope: "route:/",
        run: async () => {
          currentActive += 1;
          maxActive = Math.max(maxActive, currentActive);
          await new Promise((r) => setTimeout(r, 15));
          currentActive -= 1;
          return i;
        },
      })
    );

    const results = await Promise.all(handles.map((h) => h.promise));
    expect(maxActive).toBe(2);
    expect(results).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("promote() escalates a waiting P2 task ahead of other waiting P2 tasks", async () => {
    const queue = createRequestQueue({ concurrency: 1 });
    const blocker = createDeferred();
    const order: string[] = [];

    const lock = queue.enqueue({
      priority: 0,
      scope: "route:/",
      run: async () => {
        await blocker.promise;
      },
    });

    const p2First = queue.enqueue({
      id: "sec-1",
      priority: 2,
      scope: "route:/",
      run: async () => {
        order.push("sec-1");
      },
    });
    const p2Second = queue.enqueue({
      id: "sec-2",
      priority: 2,
      scope: "route:/",
      run: async () => {
        order.push("sec-2");
      },
    });
    const p2Third = queue.enqueue({
      id: "sec-3",
      priority: 2,
      scope: "route:/",
      run: async () => {
        order.push("sec-3");
      },
    });

    expect(queue.promote("sec-3", 1)).toBe(true);

    blocker.resolve();
    await Promise.all([lock.promise, p2First.promise, p2Second.promise, p2Third.promise]);

    expect(order).toEqual(["sec-3", "sec-1", "sec-2"]);
  });

  it("abortAllExcept(newScope) aborts old queued and in-flight tasks while allowing new P0 tasks immediately", async () => {
    const queue = createRequestQueue({ concurrency: 2 });
    const oldInFlight1 = createDeferred();
    const oldInFlight2 = createDeferred();
    let abortedSignals = 0;

    const oldA = queue.enqueue({
      priority: 1,
      scope: "route:/",
      run: async (signal) => {
        signal.addEventListener("abort", () => {
          abortedSignals += 1;
        });
        await oldInFlight1.promise;
      },
    });
    const oldB = queue.enqueue({
      priority: 2,
      scope: "route:/",
      run: async (signal) => {
        signal.addEventListener("abort", () => {
          abortedSignals += 1;
        });
        await oldInFlight2.promise;
      },
    });
    const oldQueued = queue.enqueue({
      priority: 2,
      scope: "route:/",
      run: async () => "should-not-run",
    });
    const globalKept = queue.enqueue({
      priority: 3,
      scope: "global",
      run: async () => "global-ok",
    });

    const oldACheck = expect(oldA.promise).rejects.toSatisfy(isAbortError);
    const oldBCheck = expect(oldB.promise).rejects.toSatisfy(isAbortError);
    const oldQueuedCheck = expect(oldQueued.promise).rejects.toSatisfy(isAbortError);

    const abortedCount = queue.abortAllExcept("route:/products/74", { keepScopes: ["global"] });
    expect(abortedCount).toBe(3);
    expect(abortedSignals).toBe(2);

    await Promise.all([oldACheck, oldBCheck, oldQueuedCheck]);

    let newP0RanImmediately = false;
    const newP0 = queue.enqueue({
      priority: 0,
      scope: "route:/products/74",
      run: async () => {
        newP0RanImmediately = true;
        return "product-74";
      },
    });

    await expect(newP0.promise).resolves.toBe("product-74");
    expect(newP0RanImmediately).toBe(true);
    await expect(globalKept.promise).resolves.toBe("global-ok");

    oldInFlight1.resolve();
    oldInFlight2.resolve();
  });

  it("isolates task errors so failing tasks do not stall remaining queue items", async () => {
    const queue = createRequestQueue({ concurrency: 1 });

    const failing = queue.enqueue({
      priority: 0,
      scope: "route:/",
      run: async () => {
        throw new Error("boom");
      },
    });

    const succeeding = queue.enqueue({
      priority: 1,
      scope: "route:/",
      run: async () => "recovered",
    });

    await expect(failing.promise).rejects.toThrow("boom");
    await expect(succeeding.promise).resolves.toBe("recovered");
  });

  it("supports idempotent cancel() and reports accurate getSnapshot() counts", async () => {
    const queue = createRequestQueue({ concurrency: 1 });
    const blocker = createDeferred();

    const activeTask = queue.enqueue({
      priority: 0,
      scope: "route:/",
      run: async () => {
        await blocker.promise;
        return "done";
      },
    });

    const queuedP1 = queue.enqueue({
      priority: 1,
      scope: "route:/",
      run: async () => "p1",
    });
    const queuedP3 = queue.enqueue({
      priority: 3,
      scope: "global",
      run: async () => "p3",
    });

    expect(queue.getSnapshot()).toEqual({
      activeCount: 1,
      queuedCount: 2,
      queuedByPriority: { 0: 0, 1: 1, 2: 0, 3: 1 },
      scopes: ["route:/", "global"],
    });

    queuedP1.cancel();
    queuedP1.cancel(); // idempotent
    await expect(queuedP1.promise).rejects.toSatisfy(isAbortError);

    expect(queue.getSnapshot()).toEqual({
      activeCount: 1,
      queuedCount: 1,
      queuedByPriority: { 0: 0, 1: 0, 2: 0, 3: 1 },
      scopes: ["route:/", "global"],
    });

    blocker.resolve();
    await expect(activeTask.promise).resolves.toBe("done");
    await expect(queuedP3.promise).resolves.toBe("p3");

    expect(queue.getSnapshot()).toEqual({
      activeCount: 0,
      queuedCount: 0,
      queuedByPriority: { 0: 0, 1: 0, 2: 0, 3: 0 },
      scopes: [],
    });
  });
});
