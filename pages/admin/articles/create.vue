<script setup lang="ts">
import { ref, reactive } from "vue";
import { useArticlesStore } from "~/stores/articles";
import { useToast } from "~/composables/useToast";

definePageMeta({
  layout: "default",
  middleware: ["admin-auth"],
});

useHead({
  title: "افزودن مقاله جدید | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const store = useArticlesStore();
const router = useRouter();
const { trigger: showToast } = useToast();

const loading = ref(false);
const slugTouched = ref(false);
const imageFile = ref<File | null>(null);
const previewImage = ref<string | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

const form = reactive({
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  image_alt: "",
});

const slugify = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06FF-]/g, "");

const onTitleInput = () => {
  if (!slugTouched.value) {
    form.slug = slugify(form.title);
  }
};

const regenerateSlug = () => {
  slugTouched.value = false;
  form.slug = slugify(form.title);
};

const triggerFilePick = () => {
  fileInputRef.value?.click();
};

const pendingArticleFile = ref<File | null>(null);
const articleCropDialogOpen = ref(false);

const handleFileChange = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  pendingArticleFile.value = file;
  articleCropDialogOpen.value = true;
  input.value = "";
};

const onArticleImageCropped = (croppedFile: File) => {
  if (previewImage.value) URL.revokeObjectURL(previewImage.value);
  imageFile.value = croppedFile;
  previewImage.value = URL.createObjectURL(croppedFile);
  pendingArticleFile.value = null;
};

const onArticleCropCancel = () => {
  pendingArticleFile.value = null;
};

const removeImage = () => {
  if (previewImage.value) URL.revokeObjectURL(previewImage.value);
  previewImage.value = null;
  imageFile.value = null;
  if (fileInputRef.value) fileInputRef.value.value = "";
};

const submitArticle = async () => {
  if (loading.value) return;
  if (!form.title.trim() || !form.content.trim() || !form.slug.trim()) {
    showToast("لطفاً عنوان، نامک و متن کامل مقاله را وارد کنید.", "error");
    return;
  }

  loading.value = true;
  try {
    let imageUrl = "";
    if (imageFile.value) {
      imageUrl = await store.uploadArticleImage(imageFile.value);
    }

    await store.addArticle({
      title: form.title.trim(),
      slug: form.slug.trim(),
      content: form.content,
      excerpt: form.excerpt.trim(),
      image_url: imageUrl,
      image_alt: form.image_alt.trim() || form.title.trim(),
      is_published: true,
    });

    showToast("مقاله با موفقیت منتشر شد.", "success");
    await router.push("/articles");
  } catch (error: any) {
    console.error("submitArticle error:", error);
    showToast(error?.message || "خطا در ثبت مقاله.", "error");
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="page-container py-6 pb-12 sm:py-8">
    <AdminNav />

    <div class="mx-auto max-w-3xl">
      <header class="mb-6">
        <h1 class="page-title font-black text-stone-900">افزودن مقاله جدید</h1>
      </header>

      <form
        class="flex flex-col gap-5 rounded-panel border-[1px] border-brand-200 bg-[#fff] p-5 shadow-resting sm:p-6"
        novalidate
        @submit.prevent="submitArticle">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <v-text-field
            v-model="form.title"
            label="عنوان مقاله *"
            variant="outlined"
            density="comfortable"
            placeholder="مثال: راهنمای چیدمان گلدان‌های سرامیکی"
            hide-details="auto"
            required
            @update:model-value="onTitleInput" />

          <div>
            <v-text-field
              v-model="form.slug"
              label="نامک (Slug URL) *"
              dir="ltr"
              variant="outlined"
              density="comfortable"
              placeholder="ceramic-vase-guide"
              hide-details="auto"
              required
              @update:model-value="slugTouched = true" />
            <div class="mt-1.5 flex items-center justify-between gap-2">
              <p class="text-xs text-stone-500">بهتر است کوتاه و انگلیسی باشد.</p>
              <button
                type="button"
                class="min-h-11 px-2 text-xs font-bold text-primary cursor-pointer hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                @click="regenerateSlug">
                تولید خودکار نامک
              </button>
            </div>
          </div>
        </div>

        <!-- Image Picker -->
        <div class="flex flex-col gap-3 rounded-card border-[1px] border-brand-200 bg-brand-50 p-4">
          <p class="text-sm font-bold text-stone-800">تصویر شاخص</p>

          <input ref="fileInputRef" type="file" accept="image/*" class="sr-only" @change="handleFileChange" />

          <div class="flex flex-wrap items-center gap-4">
            <div v-if="previewImage" class="relative h-24 w-32 overflow-hidden rounded-input border-[1px] border-brand-200 bg-[#fff]">
              <img :src="previewImage" alt="پیش‌نمایش تصویر مقاله" class="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="حذف تصویر"
                class="absolute top-1 end-1 flex h-11 w-11 items-center justify-center rounded-full bg-stone-900/75 text-[#fff] cursor-pointer hover:bg-error focus-visible:outline-2 focus-visible:outline-[#fff]"
                @click="removeImage">
                <v-icon icon="mdi-close" size="18" aria-hidden="true" />
              </button>
            </div>

            <v-btn type="button" color="primary" variant="outlined" height="44" @click="triggerFilePick">
              <v-icon start size="18" aria-hidden="true">mdi-image-plus-outline</v-icon>
              {{ previewImage ? "تغییر تصویر" : "انتخاب تصویر" }}
            </v-btn>
          </div>

          <v-text-field
            v-model="form.image_alt"
            label="متن جایگزین تصویر (Alt Text)"
            variant="outlined"
            density="comfortable"
            bg-color="surface"
            hide-details="auto" />
        </div>

        <v-textarea
          v-model="form.excerpt"
          label="خلاصه متن (Meta Description) *"
          variant="outlined"
          rows="3"
          auto-grow
          hide-details="auto"
          placeholder="یک پاراگراف کوتاه برای نمایش در کارت مقاله و نتایج جست‌وجو..."
          required />

        <v-textarea
          v-model="form.content"
          label="متن کامل مقاله *"
          variant="outlined"
          rows="12"
          auto-grow
          hide-details="auto"
          placeholder="متن مقاله را اینجا بنویسید. می‌توانید از تگ‌های سادهٔ HTML مثل <h2> و <p> نیز استفاده کنید."
          required />

        <div class="flex flex-wrap items-center justify-end gap-3 border-t border-brand-200 pt-4">
          <v-btn to="/articles" variant="text" height="44" :disabled="loading">
            انصراف
          </v-btn>
          <v-btn type="submit" color="primary" variant="flat" height="48" class="px-8 font-bold" :loading="loading" :disabled="loading">
            انتشار مقاله
          </v-btn>
        </div>
      </form>
    </div>

    <AdminImageCropperDialog
      v-model="articleCropDialogOpen"
      :file="pendingArticleFile"
      preset="article"
      @cropped="onArticleImageCropped"
      @cancel="onArticleCropCancel" />
  </div>
</template>
