<script setup lang="ts">
import { onMounted, computed, ref } from "vue";
import { useCommentsStore, type CommentWithMeta } from "~/stores/comments";
import { useToast } from "~/composables/useToast";
import { formatNumber, formatPersianDate } from "~/utils/format";

definePageMeta({
  middleware: ["authenticated", "admin-auth"],
});

useHead({
  title: "مدیریت نظرات | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const commentsStore = useCommentsStore();
const { trigger: showToast } = useToast();

const approvingId = ref<number | null>(null);
const deleteDialog = ref(false);
const commentToDelete = ref<CommentWithMeta | null>(null);
const deletingComment = ref(false);

onMounted(() => {
  commentsStore.fetchAllCommentsForAdmin();
});

const rows = computed(() => commentsStore.adminComments);

const statusLabel = (status: string) => {
  if (status === "approved") return "تأیید شده";
  if (status === "pending") return "در انتظار";
  if (status === "rejected") return "رد شده";
  return status;
};

const statusClasses = (status: string) => {
  if (status === "approved") return "bg-success/10 text-success border border-success/25";
  if (status === "pending") return "bg-warning/10 text-warning border border-warning/25";
  if (status === "rejected") return "bg-error/10 text-error border border-error/25";
  return "bg-stone-100 text-stone-700 border border-stone-200";
};

const approve = async (id: number) => {
  if (approvingId.value !== null) return;
  approvingId.value = id;
  try {
    await commentsStore.approveComment(id);
    showToast("نظر تأیید شد.", "success");
  } catch (error: any) {
    showToast(error?.message || "خطا در تأیید نظر.", "error");
  } finally {
    approvingId.value = null;
  }
};

const requestRemove = (comment: CommentWithMeta) => {
  commentToDelete.value = comment;
  deleteDialog.value = true;
};

const confirmRemove = async () => {
  const target = commentToDelete.value;
  if (!target || deletingComment.value) return;
  deletingComment.value = true;
  try {
    await commentsStore.deleteComment(target.id);
    showToast("نظر حذف شد.", "success");
    deleteDialog.value = false;
    commentToDelete.value = null;
  } catch (error: any) {
    showToast(error?.message || "خطا در حذف نظر.", "error");
  } finally {
    deletingComment.value = false;
  }
};
</script>

<template>
  <div class="page-container py-6 pb-12 sm:py-8">
    <AdminNav />

    <header class="mb-6">
      <h1 class="page-title font-black text-stone-900">مدیریت نظرات کاربران</h1>
    </header>

    <div class="rounded-panel border-[1px] border-brand-200 bg-[#fff] shadow-resting overflow-hidden">
      <!-- Loading -->
      <div v-if="commentsStore.adminLoading" class="flex flex-col gap-3 p-5" aria-busy="true" aria-label="در حال بارگذاری نظرات">
        <div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-input bg-stone-200 motion-reduce:animate-none"></div>
      </div>

      <!-- Error + Retry -->
      <div v-else-if="commentsStore.adminError" role="alert" class="p-6">
        <UiEmptyState
          icon="mdi-alert-circle-outline"
          title="خطا در دریافت نظرات"
          :description="commentsStore.adminError"
          action-label="تلاش مجدد"
          @action="commentsStore.fetchAllCommentsForAdmin()" />
      </div>

      <!-- Empty -->
      <div v-else-if="rows.length === 0" class="p-6">
        <UiEmptyState
          icon="mdi-message-outline"
          title="نظری برای مدیریت وجود ندارد"
          description="هنوز دیدگاهی از سوی کاربران ثبت نشده است." />
      </div>

      <template v-else>
        <!-- Mobile Stacked Cards (< md) -->
        <div class="flex flex-col divide-y divide-brand-200/70 md:hidden">
          <article v-for="c in rows" :key="c.id" class="flex flex-col gap-3 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-sm font-bold text-stone-900">{{ c.user_full_name || "کاربر" }}</p>
                <NuxtLink
                  :to="`/products/${c.product_id}`"
                  class="inline-flex min-h-11 items-center text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                  محصول #{{ formatNumber(c.product_id) }}
                </NuxtLink>
              </div>
              <span class="rounded-full px-3 py-1 text-xs font-bold" :class="statusClasses(c.status)">
                {{ statusLabel(c.status) }}
              </span>
            </div>

            <p class="text-sm leading-body text-stone-700 whitespace-pre-line">{{ c.content }}</p>

            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-brand-200/60 pt-3">
              <time class="text-xs text-stone-500" :datetime="c.created_at">{{ formatPersianDate(c.created_at) }}</time>
              <div class="flex items-center gap-2">
                <v-btn
                  v-if="c.status !== 'approved'"
                  color="success"
                  variant="tonal"
                  height="44"
                  :loading="approvingId === c.id"
                  :disabled="approvingId !== null"
                  @click="approve(c.id)">
                  تأیید
                </v-btn>
                <v-btn color="error" variant="text" height="44" @click="requestRemove(c)">
                  حذف
                </v-btn>
              </div>
            </div>
          </article>
        </div>

        <!-- Desktop Table (md+) -->
        <div class="hidden overflow-x-auto md:block">
          <table class="min-w-full text-sm">
            <thead>
              <tr class="border-b border-brand-200 bg-brand-50 text-xs font-bold text-stone-600">
                <th class="px-4 py-3 text-start">کاربر</th>
                <th class="px-4 py-3 text-start">محصول</th>
                <th class="px-4 py-3 text-start">متن نظر</th>
                <th class="px-4 py-3 text-start">تاریخ</th>
                <th class="px-4 py-3 text-start">وضعیت</th>
                <th class="px-4 py-3 text-start">اقدامات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-200/70">
              <tr v-for="c in rows" :key="c.id" class="hover:bg-brand-50/40">
                <td class="px-4 py-3 whitespace-nowrap font-bold text-stone-800">
                  {{ c.user_full_name || "کاربر" }}
                </td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <NuxtLink
                    :to="`/products/${c.product_id}`"
                    class="inline-flex min-h-11 items-center text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                    #{{ formatNumber(c.product_id) }}
                  </NuxtLink>
                </td>
                <td class="max-w-md px-4 py-3 text-stone-700">
                  <div class="line-clamp-3 leading-6">{{ c.content }}</div>
                </td>
                <td class="px-4 py-3 whitespace-nowrap text-xs text-stone-600">
                  <time :datetime="c.created_at">{{ formatPersianDate(c.created_at) }}</time>
                </td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <span class="rounded-full px-3 py-1 text-xs font-bold" :class="statusClasses(c.status)">
                    {{ statusLabel(c.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <v-btn
                      v-if="c.status !== 'approved'"
                      color="success"
                      variant="tonal"
                      height="44"
                      :loading="approvingId === c.id"
                      :disabled="approvingId !== null"
                      @click="approve(c.id)">
                      تأیید
                    </v-btn>
                    <v-btn color="error" variant="text" height="44" @click="requestRemove(c)">
                      حذف
                    </v-btn>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <!-- Confirm Delete Comment Dialog -->
    <UiConfirmDialog
      v-model="deleteDialog"
      title="حذف نظر"
      message="آیا از حذف این نظر مطمئن هستید؟ این عمل قابل بازگشت نیست."
      confirm-label="حذف نظر"
      cancel-label="انصراف"
      tone="danger"
      :loading="deletingComment"
      @confirm="confirmRemove" />
  </div>
</template>
