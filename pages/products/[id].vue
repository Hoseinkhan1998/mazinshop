<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProductStore } from "~/stores/products";
import { useTypesStore } from "~/stores/types";
import { useCartStore, type CartItem } from "~/stores/cart";
import { useAuthStore } from "~/stores/auth";
import { useCommentsStore, type CommentWithMeta } from "~/stores/comments";
import { useToast } from "~/composables/useToast";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { business } from "~/config/business";
import type { Product, ProductVariant } from "~/types/Product";
import type { Attribute } from "~/stores/attributes";
import { getEffectivePrice, hasDiscount, getDiscountPercent } from "~/utils/pricing";
import { formatNumber, formatPersianDate } from "~/utils/format";
import { buildBreadcrumbJsonLd, buildCanonicalUrl, buildProductJsonLd, resolveAbsoluteImageUrl } from "~/utils/seo";
import {
  categorizeProductAttributes,
  resolveInitialVariantSelection,
  findMatchingVariant,
  getAttributeOptionStates,
  findClosestAvailableVariant,
  extractVariableSelection,
  clampDetailQuantity,
  reconcileQuantityForVariant,
  getCommentAuthorLabel,
  normalizeGalleryImages,
  PRODUCT_IMAGE_FALLBACK,
  type OptionStatus,
} from "~/utils/productDetail";
import SimilarProducts from "~/components/SimilarProducts.vue";

const trustLinks = [
  { to: "/returns", icon: "mdi-history", label: "۷ روز کاری مهلت انصراف" },
  { to: "/shipping", icon: "mdi-truck-outline", label: "شیوه ارسال" },
  { to: "/shopping-guide", icon: "mdi-help-circle-outline", label: "راهنمای خرید" },
  ...(business.payment.cashOnDelivery ? [{ to: "/payment", icon: "mdi-cash", label: "امکان پرداخت در محل" }] : []),
];

definePageMeta({ ownContainer: true });

const route = useRoute();
const router = useRouter();
const productStore = useProductStore();
const typesStore = useTypesStore();
const cartStore = useCartStore();
const authStore = useAuthStore();
const commentsStore = useCommentsStore();
const { trigger: showToast } = useToast();
const { setGlobalLoading } = useGlobalLoading();

// Start loading immediately on setup for SSR/refresh parity
setGlobalLoading(true);

const firstLoadDone = ref(false);
const loading = ref(true);
const loadState = ref<"loading" | "ok" | "notFound" | "error">("loading");
const errorMessage = ref<string | null>(null);

const productId = computed(() => Number(route.params.id));

// Selection & purchase state (single source of truth)
const selectedOptions = ref<Record<string, string>>({});
const quantity = ref(1);
const addedToCart = ref(false);
const addingToCart = ref(false);

// Gallery state
const selectedImageIndex = ref(0);
const galleryOpen = ref(false);
const failedImageUrls = ref<Set<string>>(new Set());
const galleryTriggerRef = ref<HTMLButtonElement | null>(null);
const fullscreenCloseRef = ref<HTMLButtonElement | null>(null);
const variantSectionRef = ref<HTMLElement | null>(null);
const buyBoxRef = ref<HTMLElement | null>(null);
let touchStartX: number | null = null;
let touchStartY: number | null = null;
let savedScrollY = 0;

// Comments state
const newCommentText = ref("");
const replyingTo = ref<CommentWithMeta | null>(null);
const loginDialog = ref(false);
const submittingComment = ref(false);
const deleteDialog = ref(false);
const commentToDelete = ref<CommentWithMeta | null>(null);
const deletingComment = ref(false);

// Request race-condition guards
let activeFetchId = 0;
let viewPingedForId: number | null = null;
let isInitializingSelection = false;
let userChangedSelection = false;

const product = computed<Product | null>(() => productStore.currentProductDetails?.product || null);
const typeAttributes = computed<Attribute[]>(() => productStore.currentProductDetails?.type_attributes || []);
const allVariants = computed<ProductVariant[]>(() => (Array.isArray(product.value?.variants) ? product.value!.variants : []));

const productType = computed(() => {
  if (!product.value) return null;
  return typesStore.types.find((t) => t.id === product.value!.type_id) || null;
});

// Keep SEO metadata and JSON-LD truthful & null-safe
const productCanonicalUrl = computed(() =>
  product.value ? buildCanonicalUrl(`/products/${product.value.id}`) : buildCanonicalUrl(route.path),
);
const productDescriptionText = computed(() => {
  const raw = (product.value?.description || "").trim().replace(/\s+/g, " ");
  if (!raw) return product.value ? `${product.value.title} در فروشگاه اینترنتی مزین شاپ.` : "فروشگاه اینترنتی مزین شاپ";
  return raw.length > 160 ? `${raw.slice(0, 157).trimEnd()}…` : raw;
});
const productOgImage = computed(() => resolveAbsoluteImageUrl(product.value?.image_urls?.[0]));

useSeoMeta({
  title: () => (product.value ? `${product.value.title} | مزین شاپ` : "مزین شاپ"),
  description: () => productDescriptionText.value,
  ogTitle: () => (product.value ? `${product.value.title} | مزین شاپ` : "مزین شاپ"),
  ogDescription: () => productDescriptionText.value,
  ogImage: () => productOgImage.value,
  ogUrl: () => productCanonicalUrl.value,
  ogType: "website",
});

const productJsonLd = computed(() => {
  if (!product.value) return null;
  return buildProductJsonLd({
    title: product.value.title,
    description: productDescriptionText.value,
    image: product.value.image_urls?.[0] ?? null,
    url: productCanonicalUrl.value,
    priceToman: currentPrice.value ?? 0,
    inStock: Boolean(hasVariants.value && !isOutOfStock.value && !isInvalidCombination.value),
    sku: product.value.product_code || String(product.value.id),
  });
});

const breadcrumbJsonLd = computed(() => {
  if (!product.value) return null;
  const items = [
    { name: "خانه", url: buildCanonicalUrl("/") },
    { name: "محصولات", url: buildCanonicalUrl("/products") },
  ];
  if (productType.value) {
    items.push({ name: productType.value.typename, url: buildCanonicalUrl("/products") });
  }
  items.push({ name: product.value.title, url: productCanonicalUrl.value });
  return buildBreadcrumbJsonLd(items);
});

useHead(() => ({
  link: [{ rel: "canonical", href: productCanonicalUrl.value }],
  script: [
    ...(productJsonLd.value ? [{ type: "application/ld+json", innerHTML: JSON.stringify(productJsonLd.value) }] : []),
    ...(breadcrumbJsonLd.value ? [{ type: "application/ld+json", innerHTML: JSON.stringify(breadcrumbJsonLd.value) }] : []),
  ],
}));

// ---------- Gallery ----------
const galleryImages = computed<string[]>(() => normalizeGalleryImages(product.value?.image_urls, failedImageUrls.value, PRODUCT_IMAGE_FALLBACK));
const hasMultipleImages = computed(() => galleryImages.value.length > 1);
const activeImageUrl = computed(() => galleryImages.value[selectedImageIndex.value] || PRODUCT_IMAGE_FALLBACK);

const rawImageUrls = computed<string[]>(() => {
  const urls = (product.value?.image_urls || []).map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean);
  return urls.length ? urls : [PRODUCT_IMAGE_FALLBACK];
});

function handleImageError(rawIndex: number) {
  const rawUrl = rawImageUrls.value[rawIndex];
  if (!rawUrl || rawUrl === PRODUCT_IMAGE_FALLBACK) return;
  if (failedImageUrls.value.has(rawUrl)) return;
  const next = new Set(failedImageUrls.value);
  next.add(rawUrl);
  failedImageUrls.value = next;
}

function selectImage(index: number) {
  if (index < 0 || index >= galleryImages.value.length) return;
  selectedImageIndex.value = index;
}

function stepImage(delta: number) {
  const len = galleryImages.value.length;
  if (len <= 1) return;
  selectedImageIndex.value = (selectedImageIndex.value + delta + len) % len;
}

function onGalleryTouchStart(e: TouchEvent) {
  const t = e.touches[0];
  if (!t) return;
  touchStartX = t.clientX;
  touchStartY = t.clientY;
}

function onGalleryTouchEnd(e: TouchEvent) {
  if (touchStartX === null || touchStartY === null || !hasMultipleImages.value) return;
  const t = e.changedTouches[0];
  if (!t) return;
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  touchStartX = null;
  touchStartY = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
  // RTL-aware swipe: swiping right advances to next image in RTL reading flow
  stepImage(dx > 0 ? 1 : -1);
}

function openFullscreenGallery() {
  if (import.meta.client) {
    savedScrollY = window.scrollY;
  }
  galleryOpen.value = true;
}

function closeFullscreenGallery() {
  galleryOpen.value = false;
}

function onFullscreenKeydown(e: KeyboardEvent) {
  if (!galleryOpen.value) return;
  if (e.key === "Escape") {
    e.preventDefault();
    closeFullscreenGallery();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    // In RTL, ArrowLeft moves to next image
    stepImage(1);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    stepImage(-1);
  }
}

watch(galleryOpen, async (open) => {
  if (!import.meta.client) return;
  if (open) {
    window.addEventListener("keydown", onFullscreenKeydown);
    await nextTick();
    fullscreenCloseRef.value?.focus();
  } else {
    window.removeEventListener("keydown", onFullscreenKeydown);
    await nextTick();
    galleryTriggerRef.value?.focus({ preventScroll: true });
    window.scrollTo({ top: savedScrollY, behavior: "instant" as ScrollBehavior });
  }
});

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener("keydown", onFullscreenKeydown);
  }
  setGlobalLoading(false);
});

// ---------- Attributes & Variants ----------
const categorized = computed(() => categorizeProductAttributes(typeAttributes.value, allVariants.value));

const optionStatesByAttr = computed(() => {
  const result: Record<string, ReturnType<typeof getAttributeOptionStates>> = {};
  for (const attr of categorized.value.variable) {
    const vals = categorized.value.valuesByName[attr.name] || [];
    result[attr.name] = getAttributeOptionStates(allVariants.value, attr.name, vals, selectedOptions.value, categorized.value.fixed);
  }
  return result;
});

const selectedVariant = computed<ProductVariant | null>(() => {
  return findMatchingVariant(allVariants.value, selectedOptions.value, categorized.value.fixed, categorized.value.variable);
});

const allVariableSelected = computed(() => categorized.value.variable.every((attr) => Boolean(selectedOptions.value[attr.name])));

const hasVariants = computed(() => allVariants.value.length > 0);
const isIncompleteSelection = computed(() => hasVariants.value && categorized.value.variable.length > 0 && !allVariableSelected.value);
const isInvalidCombination = computed(() => hasVariants.value && allVariableSelected.value && !selectedVariant.value);
const isOutOfStock = computed(() => !hasVariants.value || (selectedVariant.value !== null && Number(selectedVariant.value.stock_quantity ?? 0) <= 0));

const selectedStock = computed(() => {
  if (!selectedVariant.value) return 0;
  const n = Number(selectedVariant.value.stock_quantity ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
});

const existingCartItem = computed<CartItem | null>(() => {
  if (!selectedVariant.value) return null;
  return cartStore.items.find((i) => i.variantId === selectedVariant.value!.id) || null;
});

// Pricing strictly via utils/pricing.ts
const currentPrice = computed<number | null>(() => (selectedVariant.value ? getEffectivePrice(selectedVariant.value) : null));
const selectedHasDiscount = computed(() => (selectedVariant.value ? hasDiscount(selectedVariant.value) : false));
const selectedOriginalPrice = computed<number | null>(() => {
  if (!selectedVariant.value || !selectedHasDiscount.value) return null;
  const p = Number(selectedVariant.value.price);
  return Number.isFinite(p) && p > 0 ? p : null;
});
const selectedDiscountPercent = computed(() => (selectedVariant.value && selectedHasDiscount.value ? getDiscountPercent(selectedVariant.value) : 0));

const optionStatusLabel = (status: OptionStatus, inStockCount: number): string | null => {
  if (status === "impossible") return "ترکیب ناموجود";
  if (status === "soldOut") return "ناموجود";
  if (status === "selected" && inStockCount === 0) return "ناموجود";
  return null;
};

const getOptionAriaLabel = (attrName: string, value: string, status: OptionStatus, inStockCount: number): string => {
  const parts = [`${attrName}: ${value}`];
  if (status === "selected") parts.push("انتخاب‌شده");
  if (status === "impossible") parts.push("ترکیب ناموجود");
  else if (status === "soldOut" || (status === "selected" && inStockCount === 0)) parts.push("ناموجود");
  return parts.join("، ");
};

const getOptionClasses = (status: OptionStatus, inStockCount: number): string => {
  if (status === "selected") {
    return inStockCount === 0
      ? "border-error bg-error/10 text-error ring-2 ring-error/25"
      : "border-primary bg-primary text-[#fff] shadow-resting";
  }
  if (status === "impossible") {
    return "border-dashed border-stone-300 bg-stone-50 text-stone-500 hover:border-brand-400";
  }
  if (status === "soldOut") {
    return "border-stone-300 bg-stone-100 text-stone-600 line-through decoration-stone-400 hover:border-brand-400";
  }
  return "border-brand-200 bg-[#fff] text-stone-800 hover:border-primary hover:bg-brand-50";
};

function selectOption(attrName: string, value: string) {
  userChangedSelection = true;
  selectedOptions.value = {
    ...selectedOptions.value,
    [attrName]: value,
  };
  addedToCart.value = false;
  const nextVariant = findMatchingVariant(allVariants.value, selectedOptions.value, categorized.value.fixed, categorized.value.variable);
  quantity.value = reconcileQuantityForVariant(nextVariant, cartStore.items);
}

const recoveryVariant = computed<ProductVariant | null>(() => {
  if (!isInvalidCombination.value && !isOutOfStock.value) return null;
  const candidate = findClosestAvailableVariant(allVariants.value, selectedOptions.value);
  if (!candidate || Number(candidate.stock_quantity ?? 0) <= 0) return null;
  return candidate;
});

function applyRecoveryVariant() {
  const target = recoveryVariant.value;
  if (!target) return;
  userChangedSelection = true;
  selectedOptions.value = extractVariableSelection(target, categorized.value.variableNames);
  quantity.value = reconcileQuantityForVariant(target, cartStore.items);
  addedToCart.value = false;
  showToast("نزدیک‌ترین نسخهٔ موجود انتخاب شد.", "info");
}

function updateQuantity(nextVal: number) {
  quantity.value = clampDetailQuantity(nextVal, selectedStock.value || 1);
  addedToCart.value = false;
}

// ---------- CTA ----------
const primaryCtaLabel = computed(() => {
  if (addingToCart.value) return "در حال افزودن...";
  if (addedToCart.value) return "مشاهده سبد خرید";
  if (!hasVariants.value) return "ناموجود";
  if (isIncompleteSelection.value) return "انتخاب گزینه‌ها";
  if (isInvalidCombination.value) return "ترکیب ناموجود";
  if (isOutOfStock.value) return "موجود نیست";
  return "افزودن به سبد خرید";
});

const primaryCtaIcon = computed(() => {
  if (addedToCart.value) return "mdi-cart-check";
  if (isIncompleteSelection.value) return "mdi-tune-variant";
  if (isInvalidCombination.value || isOutOfStock.value) return "mdi-close-circle-outline";
  return "mdi-cart-plus";
});

const isPrimaryCtaDisabled = computed(() => {
  if (addingToCart.value) return true;
  if (addedToCart.value) return false;
  if (!hasVariants.value || isInvalidCombination.value || isOutOfStock.value) return true;
  if (isIncompleteSelection.value) return true;
  return !selectedVariant.value;
});

async function handleAddToCart() {
  if (addingToCart.value) return;
  if (addedToCart.value) {
    await router.push("/shoppingcard");
    return;
  }
  if (!product.value || !selectedVariant.value) {
    showToast("لطفاً تمام گزینه‌های محصول را انتخاب کنید.", "error");
    return;
  }
  if (selectedStock.value <= 0) {
    showToast("موجودی این نسخه به اتمام رسیده است.", "error");
    return;
  }

  const safeQty = clampDetailQuantity(quantity.value, selectedStock.value);
  quantity.value = safeQty;

  addingToCart.value = true;
  try {
    await cartStore.addItem(product.value, selectedVariant.value, safeQty);
    showToast("محصول به سبد خرید اضافه شد.", "success");
    addedToCart.value = true;
  } catch (error: any) {
    addedToCart.value = false;
    showToast(error?.message || "خطا در افزودن به سبد خرید.", "error");
  } finally {
    addingToCart.value = false;
  }
}

function focusSelectionOrBuyBox() {
  const prefersReduced = import.meta.client && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = prefersReduced ? "instant" : "smooth";
  const target = isIncompleteSelection.value || isInvalidCombination.value ? variantSectionRef.value : buyBoxRef.value;
  target?.scrollIntoView({ behavior, block: "center" });
}

function handleMobileBarAction() {
  if (addedToCart.value) {
    router.push("/shoppingcard");
    return;
  }
  if (isIncompleteSelection.value || isInvalidCombination.value) {
    focusSelectionOrBuyBox();
    return;
  }
  if (isOutOfStock.value) {
    focusSelectionOrBuyBox();
    return;
  }
  handleAddToCart();
}

// ---------- Fetch & Lifecycle ----------
function resetProductState() {
  selectedImageIndex.value = 0;
  galleryOpen.value = false;
  failedImageUrls.value = new Set();
  selectedOptions.value = {};
  quantity.value = 1;
  addedToCart.value = false;
  addingToCart.value = false;
  replyingTo.value = null;
  newCommentText.value = "";
  loginDialog.value = false;
  deleteDialog.value = false;
  commentToDelete.value = null;
  deletingComment.value = false;
  userChangedSelection = false;
}

async function pingProductView(pId: number) {
  if (import.meta.server) return;
  if (viewPingedForId === pId) return;
  viewPingedForId = pId;

  try {
    const { $supabase } = useNuxtApp();
    const {
      data: { session },
    } = await $supabase.auth.getSession();
    const token = session?.access_token;

    await $fetch("/api/products/view", {
      method: "POST",
      body: { productId: pId },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch (e) {
    console.warn("view ping failed:", e);
  }
}

async function fetchDetails() {
  const fetchId = ++activeFetchId;
  const targetId = productId.value;

  setGlobalLoading(true);
  loading.value = true;
  loadState.value = "loading";
  errorMessage.value = null;
  resetProductState();

  if (!Number.isFinite(targetId) || targetId <= 0) {
    loadState.value = "notFound";
    errorMessage.value = "محصول مورد نظر یافت نشد.";
    loading.value = false;
    firstLoadDone.value = true;
    setGlobalLoading(false);
    return;
  }

  try {
    if (typesStore.types.length === 0) {
      await typesStore.fetchTypes();
    }
    if (fetchId !== activeFetchId) return;

    const result = await productStore.fetchProductDetails(targetId);
    if (fetchId !== activeFetchId || result.status === "stale") return;

    if (result.status === "error") {
      loadState.value = "error";
      errorMessage.value = "دریافت اطلاعات محصول با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
      return;
    }

    if (result.status === "notFound" || !result.data?.product) {
      loadState.value = "notFound";
      errorMessage.value = "محصول مورد نظر یافت نشد.";
      return;
    }

    const details = result.data;
    const variants = (details.product.variants ?? []) as ProductVariant[];
    const attrs = (details.type_attributes ?? []) as Attribute[];

    isInitializingSelection = true;
    const initial = resolveInitialVariantSelection(variants, attrs, cartStore.items, Number(details.product.id));
    selectedOptions.value = initial.selectedOptions;
    quantity.value = initial.quantity;
    isInitializingSelection = false;

    loadState.value = "ok";
    pingProductView(targetId);

    // Fetch comments independently so comment failure does not break the product page
    commentsStore.fetchCommentsForProduct(targetId);
  } catch (err) {
    if (fetchId !== activeFetchId) return;
    console.error("fetchDetails unexpected error:", err);
    loadState.value = "error";
    errorMessage.value = "دریافت اطلاعات محصول با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
  } finally {
    if (fetchId === activeFetchId) {
      loading.value = false;
      firstLoadDone.value = true;
      setGlobalLoading(false);
    }
  }
}

const buyBoxRef = ref<HTMLElement | null>(null);
const buyBoxInView = ref(false);
let buyBoxObserver: IntersectionObserver | null = null;

onMounted(() => {
  void fetchDetails();
  if (import.meta.client && typeof IntersectionObserver !== "undefined") {
    buyBoxObserver = new IntersectionObserver(
      (entries) => {
        buyBoxInView.value = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
  }
});

watch(
  () => [loadState.value, buyBoxRef.value] as const,
  ([state, el]) => {
    if (!buyBoxObserver) return;
    buyBoxObserver.disconnect();
    if (state === "ok" && el) {
      buyBoxObserver.observe(el);
    }
  },
  { flush: "post" }
);

onBeforeUnmount(() => {
  buyBoxObserver?.disconnect();
  buyBoxObserver = null;
});
watch(productId, (nextId, prevId) => {
  if (nextId !== prevId) {
    viewPingedForId = null;
    fetchDetails();
  }
});

// Reconcile restored cart variant if cart hydrates after product details finish loading
watch(
  () => cartStore.items,
  (items) => {
    if (userChangedSelection || loadState.value !== "ok" || !product.value) return;
    const initial = resolveInitialVariantSelection(allVariants.value, typeAttributes.value, items, Number(product.value.id));
    if (initial.restoredFromCart) {
      isInitializingSelection = true;
      selectedOptions.value = initial.selectedOptions;
      quantity.value = initial.quantity;
      isInitializingSelection = false;
    }
  },
  { deep: true },
);

// ---------- Comments ----------
const productComments = computed<CommentWithMeta[]>(() => commentsStore.commentsByProduct[productId.value] || []);
const commentsLoading = computed(() => Boolean(commentsStore.loadingByProduct[productId.value]));
const commentsError = computed(() => commentsStore.errorByProduct[productId.value] || null);
const topLevelComments = computed(() => productComments.value.filter((c) => !c.parent_id));
const getReplies = (parentId: number) => productComments.value.filter((c) => c.parent_id === parentId);

const canDeleteComment = (comment: CommentWithMeta) => authStore.isAdmin || authStore.user?.id === comment.user_id;

function startReply(comment: CommentWithMeta) {
  if (!authStore.isLoggedIn) {
    loginDialog.value = true;
    return;
  }
  replyingTo.value = comment;
  const prefersReduced = import.meta.client && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("comment-form")?.scrollIntoView({ behavior: prefersReduced ? "instant" : "smooth", block: "center" });
}

function retryComments() {
  commentsStore.fetchCommentsForProduct(productId.value);
}

async function submitComment() {
  if (!authStore.isLoggedIn) {
    loginDialog.value = true;
    return;
  }
  if (!product.value) return;
  const text = newCommentText.value.trim();
  if (!text || submittingComment.value) return;

  submittingComment.value = true;
  try {
    await commentsStore.addComment(product.value.id, text, replyingTo.value?.id ?? null, null);
    showToast("از ثبت نظر شما متشکریم. پس از تأیید ادمین نمایش داده می‌شود.", "success");
    newCommentText.value = "";
    replyingTo.value = null;
  } catch (error: any) {
    // Preserve user draft on failure
    showToast(error?.message || "خطا در ثبت نظر.", "error");
  } finally {
    submittingComment.value = false;
  }
}

function handleLoginRedirect() {
  loginDialog.value = false;
  const basePath = route.fullPath.split("#")[0];
  router.push({
    path: "/login",
    query: { redirect: `${basePath}#comments` },
  });
}

async function toggleLike(comment: CommentWithMeta) {
  if (!authStore.isLoggedIn) {
    loginDialog.value = true;
    return;
  }
  const newValue: -1 | 0 | 1 = comment.my_vote === 1 ? 0 : 1;
  try {
    await commentsStore.toggleVote(comment.id, newValue);
  } catch (error: any) {
    showToast(error?.message || "خطا در ثبت لایک.", "error");
  }
}

async function toggleDislike(comment: CommentWithMeta) {
  if (!authStore.isLoggedIn) {
    loginDialog.value = true;
    return;
  }
  const newValue: -1 | 0 | 1 = comment.my_vote === -1 ? 0 : -1;
  try {
    await commentsStore.toggleVote(comment.id, newValue);
  } catch (error: any) {
    showToast(error?.message || "خطا در ثبت دیسلایک.", "error");
  }
}

function requestDeleteComment(comment: CommentWithMeta) {
  if (!canDeleteComment(comment)) return;
  commentToDelete.value = comment;
  deleteDialog.value = true;
}

async function confirmDeleteComment() {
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
}
</script>

<template>
  <div>
    <div class="page-container py-4 pb-6 md:py-6 md:pb-10 lg:py-8">
    <!-- Loading state -->
    <div v-if="!firstLoadDone || loadState === 'loading'" class="grid grid-cols-1 gap-6 md:grid-cols-12" aria-busy="true" aria-label="در حال بارگذاری اطلاعات محصول">
      <div class="md:col-span-6 lg:col-span-4">
        <div class="aspect-square w-full animate-pulse rounded-card bg-stone-200 motion-reduce:animate-none"></div>
      </div>
      <div class="flex flex-col gap-4 md:col-span-6 lg:col-span-5">
        <div class="h-6 w-1/3 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
        <div class="h-8 w-3/4 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
        <div class="h-12 w-full animate-pulse rounded-input bg-stone-200 motion-reduce:animate-none"></div>
        <div class="h-32 w-full animate-pulse rounded-card bg-stone-200 motion-reduce:animate-none"></div>
      </div>
      <div class="md:col-span-12 lg:col-span-3">
        <div class="h-56 w-full animate-pulse rounded-panel bg-stone-200 motion-reduce:animate-none"></div>
      </div>
    </div>

    <!-- Error state with retry -->
    <UiEmptyState
      v-else-if="loadState === 'error'"
      icon="mdi-alert-circle-outline"
      title="خطا در دریافت اطلاعات محصول"
      :description="errorMessage || 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.'"
      action-label="تلاش مجدد"
      @action="fetchDetails" />

    <!-- Not found state -->
    <UiEmptyState
      v-else-if="loadState === 'notFound' || !product"
      icon="mdi-package-variant-remove"
      title="محصول مورد نظر یافت نشد"
      description="ممکن است این محصول حذف شده باشد یا نشانی واردشده صحیح نباشد."
      action-label="مشاهده همه محصولات"
      action-to="/products" />

    <!-- Main product detail -->
    <div v-else>
      <!-- Breadcrumb -->
      <nav aria-label="مسیر صفحه" class="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
        <NuxtLink to="/" class="inline-flex min-h-11 items-center px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded">خانه</NuxtLink>
        <v-icon icon="mdi-chevron-left" size="16" class="text-stone-400" aria-hidden="true" />
        <NuxtLink to="/products" class="inline-flex min-h-11 items-center px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded">محصولات</NuxtLink>
        <template v-if="productType">
          <v-icon icon="mdi-chevron-left" size="16" class="text-stone-400" aria-hidden="true" />
          <NuxtLink
            :to="{ path: '/products', query: { type: productType.id } }"
            class="inline-flex min-h-11 items-center px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded">
            {{ productType.typename }}
          </NuxtLink>
        </template>
      </nav>

      <!-- Responsive 1 / 2 / 3 column hero -->
      <div class="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-x-6 lg:gap-x-8">
        <!-- Gallery Column -->
        <div class="min-w-0 md:col-span-6 lg:col-span-4">
          <div class="lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
            <div
              class="relative aspect-square w-full overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] shadow-resting"
              @touchstart.passive="onGalleryTouchStart"
              @touchend.passive="onGalleryTouchEnd">
              <button
                ref="galleryTriggerRef"
                type="button"
                class="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                :aria-label="`بزرگ‌نمایی تصویر ${formatNumber(selectedImageIndex + 1)} از ${formatNumber(galleryImages.length)} ${product.title}`"
                @click="openFullscreenGallery">
                <Transition name="detail-media" mode="out-in">
                  <UiSmartImage
                    :key="activeImageUrl"
                    :src="activeImageUrl"
                    :alt="`${product.title} — تصویر ${formatNumber(selectedImageIndex + 1)}`"
                    fallback="/images/type-default.jpg"
                    priority="high"
                    :grayscale="!hasVariants || isOutOfStock"
                    class="h-full w-full"
                    :img-class="!hasVariants || isOutOfStock ? 'opacity-[0.7]' : ''" />
                </Transition>
              </button>

              <!-- Discount badge -->
              <span
                v-if="hasVariants && !isOutOfStock && selectedDiscountPercent > 0"
                class="pointer-events-none absolute top-3 start-3 rounded-full bg-error px-3 py-1 text-xs font-bold leading-5 text-[#fff]">
                ٪{{ formatNumber(selectedDiscountPercent) }} تخفیف
              </span>

              <!-- Gallery prev/next buttons -->
              <template v-if="hasMultipleImages">
                <button
                  type="button"
                  class="absolute top-1/2 start-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff]/90 text-stone-800 shadow-resting cursor-pointer hover:bg-[#fff] focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label="تصویر قبلی"
                  @click.stop="stepImage(-1)">
                  <v-icon icon="mdi-chevron-right" size="24" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="absolute top-1/2 end-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#fff]/90 text-stone-800 shadow-resting cursor-pointer hover:bg-[#fff] focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label="تصویر بعدی"
                  @click.stop="stepImage(1)">
                  <v-icon icon="mdi-chevron-left" size="24" aria-hidden="true" />
                </button>
                <span class="pointer-events-none absolute bottom-3 end-3 rounded-full bg-stone-900/70 px-2.5 py-1 text-xs font-bold text-[#fff]">
                  {{ formatNumber(selectedImageIndex + 1) }} از {{ formatNumber(galleryImages.length) }}
                </span>
              </template>
            </div>

            <!-- Thumbnails -->
            <div v-if="hasMultipleImages" class="mt-3 flex flex-wrap justify-center gap-2" role="list" aria-label="تصاویر کوچک محصول">
              <button
                v-for="(imgUrl, index) in galleryImages"
                :key="`${index}-${imgUrl}`"
                type="button"
                class="press-scale relative h-16 w-16 overflow-hidden rounded-input border-[2px] bg-stone-100 cursor-pointer transition-[border-color,opacity,transform] duration-[var(--dur-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                :class="selectedImageIndex === index ? 'border-primary shadow-resting' : 'border-brand-200 opacity-75 hover:opacity-100'"
                :aria-label="`نمایش تصویر ${formatNumber(index + 1)}`"
                :aria-current="selectedImageIndex === index ? 'true' : undefined"
                @click="selectImage(index)">
                <img :src="imgUrl" :alt="`${product.title} — نمای ${formatNumber(index + 1)}`" class="h-full w-full object-cover" @error="handleImageError(index)" />
              </button>
            </div>
          </div>
        </div>

        <!-- Product Info & Options Column -->
        <div class="min-w-0 md:col-span-6 lg:col-span-5 flex flex-col gap-6">
          <div>
            <div class="mb-3 flex flex-wrap items-center gap-2">
              <span v-if="productType" class="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                دسته: {{ productType.typename }}
              </span>
              <span v-if="product.product_code" class="rounded-control bg-stone-100 px-2.5 py-1 text-xs text-stone-600">
                کد کالا: {{ product.product_code }}
              </span>
            </div>

            <!-- Single H1 on the entire page -->
            <h1 class="page-title font-black leading-heading text-stone-900 wrap-anywhere">
              {{ product.title }}
            </h1>
          </div>

          <!-- Variable Attribute Selectors -->
          <section v-if="categorized.variable.length > 0" ref="variantSectionRef" aria-label="انتخاب مشخصات متغیر" class="flex flex-col gap-5">
            <div v-for="attribute in categorized.variable" :key="attribute.name">
              <div class="mb-2 flex items-center justify-between gap-2">
                <h2 class="text-sm font-bold text-stone-800">
                  {{ attribute.name }}:
                  <span class="font-normal text-primary">{{ selectedOptions[attribute.name] || "انتخاب نشده" }}</span>
                </h2>
              </div>

              <div class="flex flex-wrap gap-2" role="radiogroup" :aria-label="`انتخاب ${attribute.name}`">
                <button
                  v-for="opt in optionStatesByAttr[attribute.name]"
                  :key="opt.value"
                  type="button"
                  role="radio"
                  :aria-checked="opt.status === 'selected'"
                  :aria-label="getOptionAriaLabel(attribute.name, opt.value, opt.status, opt.inStockCount)"
                  class="press-scale flex min-h-11 min-w-14 flex-col items-center justify-center rounded-control border-[1px] px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  :class="getOptionClasses(opt.status, opt.inStockCount)"
                  @click="selectOption(attribute.name, opt.value)">
                  <span>{{ opt.value }}</span>
                  <span v-if="optionStatusLabel(opt.status, opt.inStockCount)" class="text-xs font-normal leading-4 opacity-90">
                    {{ optionStatusLabel(opt.status, opt.inStockCount) }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Unavailable / impossible combination recovery -->
            <div
              v-if="isInvalidCombination"
              role="status"
              aria-live="polite"
              class="flex flex-col gap-3 rounded-card border-[1px] border-warning/40 bg-warning/5 p-4 text-xs leading-body text-stone-800">
              <p class="font-bold text-warning">این ترکیب از مشخصات موجود نیست.</p>
              <p>می‌توانید گزینهٔ دیگری را تغییر دهید یا مستقیم نزدیک‌ترین نسخهٔ موجود را انتخاب کنید.</p>
              <div v-if="recoveryVariant">
                <v-btn color="primary" variant="outlined" height="44" @click="applyRecoveryVariant">
                  انتخاب نزدیک‌ترین گزینهٔ موجود
                </v-btn>
              </div>
            </div>
          </section>

          <!-- Fixed Specifications -->
          <section v-if="categorized.fixed.length > 0" id="specifications" v-reveal style="scroll-margin-top: calc(var(--header-height) + 1rem)" aria-labelledby="specs-heading">
            <h2 id="specs-heading" class="mb-3 text-base font-bold text-stone-800">مشخصات</h2>
            <dl class="divide-y divide-brand-200/70 rounded-card border-[1px] border-brand-200 bg-[#fff] px-4">
              <div v-for="attr in categorized.fixed" :key="attr.name" class="grid grid-cols-12 gap-2 py-3 text-sm">
                <dt class="col-span-5 text-stone-500">{{ attr.name }}</dt>
                <dd class="col-span-7 font-bold text-stone-800 wrap-anywhere">{{ attr.value }}</dd>
              </div>
            </dl>
          </section>

          <!-- Section quick jump links -->
          <nav aria-label="بخش‌های صفحه محصول" class="flex flex-wrap gap-2 border-t border-brand-200/70 pt-4">
            <a
              href="#description"
              class="inline-flex min-h-11 items-center rounded-control border-[1px] border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary">
              توضیحات
            </a>
            <a
              v-if="categorized.fixed.length > 0"
              href="#specifications"
              class="inline-flex min-h-11 items-center rounded-control border-[1px] border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary">
              مشخصات
            </a>
            <a
              href="#comments"
              class="inline-flex min-h-11 items-center rounded-control border-[1px] border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary">
              نظرات کاربران
              <span v-if="productComments.length" class="ms-1 text-stone-500">({{ formatNumber(productComments.length) }})</span>
            </a>
          </nav>
        </div>

        <!-- Single Purchase Panel Column -->
        <aside
          ref="buyBoxRef"
          data-testid="buy-box"
          aria-label="پنل خرید محصول"
          class="min-w-0 md:col-span-12 lg:col-span-3 lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:max-h-[calc(100dvh-var(--header-height)-2rem)] lg:overflow-y-auto self-start">
          <div class="flex flex-col gap-4 rounded-panel border-[1px] border-brand-200 bg-brand-50 p-5 shadow-resting">
            <!-- Status hints -->
            <div v-if="(selectedVariant && selectedStock > 0 && selectedStock < 10) || existingCartItem" class="flex flex-col gap-1.5">
              <p
                v-if="!addedToCart && selectedVariant && selectedStock > 0 && selectedStock < 10"
                class="flex items-center gap-1.5 text-xs font-bold text-warning">
                <v-icon icon="mdi-fire" size="18" aria-hidden="true" />
                تنها {{ formatNumber(selectedStock) }} عدد در انبار باقی مانده
              </p>
              <p v-if="existingCartItem && existingCartItem.quantity > 0" class="flex items-center gap-1.5 text-xs font-bold text-info">
                <v-icon icon="mdi-cart-check" size="18" aria-hidden="true" />
                {{ formatNumber(existingCartItem.quantity) }} عدد در سبد خرید شماست
              </p>
            </div>

            <!-- Price display -->
            <div class="flex items-end justify-end">
              <Transition name="detail-price" mode="out-in">
                <div :key="selectedVariant?.id ?? 'none'" class="flex w-full items-end justify-end">
                  <UiPriceTag
                    v-if="hasVariants && !isInvalidCombination && !isIncompleteSelection && currentPrice !== null"
                    :price="currentPrice"
                    :original-price="selectedOriginalPrice"
                    :percent="selectedDiscountPercent"
                    :out-of-stock="isOutOfStock"
                    size="lg" />
                  <p v-else-if="isInvalidCombination" class="text-base font-bold text-error">ترکیب ناموجود</p>
                  <p v-else-if="isIncompleteSelection" class="text-sm font-bold text-stone-600">برای دیدن قیمت، گزینه‌ها را انتخاب کنید</p>
                  <UiPriceTag v-else :price="0" out-of-stock size="lg" />
                </div>
              </Transition>
            </div>

            <!-- Out-of-stock notice + recovery -->
            <div
              v-if="hasVariants && isOutOfStock && !isInvalidCombination && !isIncompleteSelection"
              class="flex flex-col gap-2 rounded-card border-[1px] border-error/25 bg-error/5 p-3 text-center text-xs font-bold text-error">
              <p>موجودی این نسخه به اتمام رسیده است.</p>
              <v-btn v-if="recoveryVariant" color="primary" variant="outlined" height="44" @click="applyRecoveryVariant">
                انتخاب نسخهٔ موجود
              </v-btn>
            </div>

            <!-- Quantity & Primary CTA -->
            <div class="flex flex-col gap-3">
              <div v-if="hasVariants && !isInvalidCombination && !isIncompleteSelection && !isOutOfStock" class="flex items-center justify-between gap-3">
                <span class="text-xs font-bold text-stone-700">تعداد</span>
                <UiQuantityStepper
                  :model-value="quantity"
                  :min="1"
                  :max="selectedStock || 1"
                  :disabled="addingToCart || isOutOfStock"
                  label="انتخاب تعداد محصول"
                  @update:model-value="updateQuantity" />
              </div>

              <v-btn
                color="primary"
                variant="flat"
                height="48"
                block
                class="press-scale font-bold"
                :loading="addingToCart"
                :disabled="isPrimaryCtaDisabled"
                @click="handleAddToCart">
                <v-icon start size="20" aria-hidden="true">{{ primaryCtaIcon }}</v-icon>
                {{ primaryCtaLabel }}
              </v-btn>
            </div>

            <!-- Return policy & online ordering notice -->
            <div class="flex flex-col gap-2 border-t border-brand-200 pt-3">
              <NuxtLink
                to="/returns"
                class="flex min-h-11 items-center gap-2 rounded-input border-[1px] border-dashed border-brand-300 bg-[#fff] px-3 py-2 text-xs font-bold text-stone-700 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                <v-icon icon="mdi-history" size="20" color="primary" aria-hidden="true" />
                ۷ روز کاری مهلت انصراف از خرید
              </NuxtLink>
              <p class="text-xs leading-body text-stone-600">
                ثبت سفارش آنلاین و پرداخت در حال حاضر غیرفعال است؛ برای هماهنگی خرید از طریق صفحهٔ تماس با ما اقدام کنید.
              </p>
            </div>
          </div>
        </aside>
      </div>

      <!-- Similar Products -->
      <SimilarProducts v-if="product" :product="product" />

      <!-- Description -->
      <section id="description" v-reveal style="scroll-margin-top: calc(var(--header-height) + 1rem)" class="mt-10 border-t border-brand-200/70 pt-8" aria-labelledby="desc-heading">
        <h2 id="desc-heading" class="section-title mb-4 flex items-center gap-2 text-stone-800">
          <v-icon icon="mdi-text-box-outline" color="primary" size="24" aria-hidden="true" />
          توضیحات محصول
        </h2>
        <div class="rounded-card border-[1px] border-brand-200 bg-[#fff] p-5 text-sm leading-body text-stone-700 whitespace-pre-line">
          {{ product.description || "توضیحاتی برای این محصول ارائه نشده است." }}
        </div>
      </section>

      <!-- Comments -->
      <section id="comments" v-reveal style="scroll-margin-top: calc(var(--header-height) + 1rem)" class="mt-10 border-t border-brand-200/70 pt-8" aria-labelledby="comments-heading">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="comments-heading" class="section-title flex items-center gap-2 text-stone-800">
            <v-icon icon="mdi-message-text-outline" color="primary" size="24" aria-hidden="true" />
            نظرات کاربران
          </h2>
          <span v-if="!commentsLoading && !commentsError && productComments.length" class="text-xs text-stone-600">
            {{ formatNumber(productComments.length) }} نظر ثبت‌شده
          </span>
        </div>

        <!-- Comment form -->
        <div id="comment-form" class="mb-6 rounded-card border-[1px] border-brand-200 bg-brand-50 p-4 sm:p-5">
          <div v-if="authStore.isLoggedIn">
            <div v-if="replyingTo" class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-input bg-info/10 px-3 py-2 text-xs text-info">
              <span>در حال پاسخ به نظر {{ getCommentAuthorLabel(replyingTo) }}</span>
              <button type="button" class="min-h-11 px-2 font-bold underline cursor-pointer focus-visible:outline-2 focus-visible:outline-primary" @click="replyingTo = null">
                لغو پاسخ
              </button>
            </div>

            <v-textarea
              v-model="newCommentText"
              variant="outlined"
              rows="3"
              auto-grow
              bg-color="surface"
              label="نظر یا پرسش خود را بنویسید..."
              :counter="500"
              maxlength="500"
              hide-details="auto" />

            <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span class="text-xs text-stone-600">نظر شما بعد از بررسی و تأیید نمایش داده خواهد شد.</span>
              <v-btn
                color="primary"
                variant="flat"
                height="44"
                :disabled="!newCommentText.trim() || submittingComment"
                :loading="submittingComment"
                @click="submitComment">
                ثبت نظر
              </v-btn>
            </div>
          </div>

          <div v-else class="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p class="text-sm text-stone-700">برای ثبت نظر یا پرسش، ابتدا وارد حساب کاربری خود شوید.</p>
            <v-btn color="primary" variant="flat" height="44" @click="loginDialog = true">
              ورود / ثبت‌نام
            </v-btn>
          </div>
        </div>

        <!-- Comments Loading -->
        <div v-if="commentsLoading" class="flex flex-col gap-3" aria-busy="true" aria-label="در حال بارگذاری نظرات">
          <div v-for="n in 2" :key="n" class="h-24 animate-pulse rounded-card bg-stone-200 motion-reduce:animate-none"></div>
        </div>

        <!-- Comments Error -->
        <UiEmptyState
          v-else-if="commentsError"
          icon="mdi-message-alert-outline"
          title="خطا در دریافت نظرات"
          :description="commentsError"
          action-label="تلاش مجدد"
          @action="retryComments" />

        <!-- Comments Empty -->
        <UiEmptyState
          v-else-if="topLevelComments.length === 0"
          icon="mdi-message-outline"
          title="هنوز نظری ثبت نشده است"
          description="اولین نفری باشید که دیدگاه خود را دربارهٔ این محصول می‌نویسید." />

        <!-- Comments List -->
        <div v-else class="flex flex-col gap-4">
          <article v-for="comment in topLevelComments" :key="comment.id" class="rounded-card border-[1px] border-brand-200 bg-[#fff] p-4 shadow-resting">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <div class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-primary">
                  <v-icon icon="mdi-account" size="24" aria-hidden="true" />
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-sm font-bold text-stone-800">{{ getCommentAuthorLabel(comment) }}</span>
                  <span v-if="authStore.user && authStore.user.id === comment.user_id" class="text-xs font-bold text-info">(شما)</span>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <time class="text-xs text-stone-500" :datetime="comment.created_at">{{ formatPersianDate(comment.created_at) }}</time>
                <button
                  v-if="canDeleteComment(comment)"
                  type="button"
                  class="flex h-11 w-11 items-center justify-center rounded-control text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label="حذف نظر"
                  @click="requestDeleteComment(comment)">
                  <v-icon icon="mdi-delete-outline" size="20" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p class="text-sm leading-body text-stone-800 whitespace-pre-line">{{ comment.content }}</p>

            <div class="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2 text-stone-700 cursor-pointer hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary"
                :aria-label="`پسندیدن نظر (${formatNumber(comment.like_count)})`"
                :aria-pressed="comment.my_vote === 1"
                @click="toggleLike(comment)">
                <v-icon :icon="comment.my_vote === 1 ? 'mdi-thumb-up' : 'mdi-thumb-up-outline'" size="18" :color="comment.my_vote === 1 ? 'primary' : undefined" aria-hidden="true" />
                <span>{{ formatNumber(comment.like_count) }}</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2 text-stone-700 cursor-pointer hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary"
                :aria-label="`نپسندیدن نظر (${formatNumber(comment.dislike_count)})`"
                :aria-pressed="comment.my_vote === -1"
                @click="toggleDislike(comment)">
                <v-icon :icon="comment.my_vote === -1 ? 'mdi-thumb-down' : 'mdi-thumb-down-outline'" size="18" :color="comment.my_vote === -1 ? 'error' : undefined" aria-hidden="true" />
                <span>{{ formatNumber(comment.dislike_count) }}</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-11 items-center gap-1 rounded-control px-3 font-bold text-stone-700 cursor-pointer hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                @click="startReply(comment)">
                <v-icon icon="mdi-reply" size="18" aria-hidden="true" />
                پاسخ
              </button>
            </div>

            <!-- Replies: neutral author identity independent of viewer role -->
            <div v-if="getReplies(comment.id).length" class="mt-4 ms-3 flex flex-col gap-3 border-s-2 border-brand-200 ps-4">
              <div v-for="reply in getReplies(comment.id)" :key="reply.id" class="rounded-input border-[1px] border-brand-200/80 bg-brand-50 p-3.5">
                <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <div class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-primary">
                      <v-icon icon="mdi-account" size="20" aria-hidden="true" />
                    </div>
                    <span class="text-xs font-bold text-stone-800">{{ getCommentAuthorLabel(reply) }}</span>
                    <span v-if="authStore.user && authStore.user.id === reply.user_id" class="text-xs font-bold text-info">(شما)</span>
                  </div>

                  <div class="flex items-center gap-2">
                    <time class="text-xs text-stone-500" :datetime="reply.created_at">{{ formatPersianDate(reply.created_at) }}</time>
                    <button
                      v-if="canDeleteComment(reply)"
                      type="button"
                      class="flex h-11 w-11 items-center justify-center rounded-control text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label="حذف پاسخ"
                      @click="requestDeleteComment(reply)">
                      <v-icon icon="mdi-delete-outline" size="20" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p class="text-xs leading-body text-stone-800 whitespace-pre-line">{{ reply.content }}</p>

                <div class="mt-2 flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2 text-stone-700 cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
                    :aria-label="`پسندیدن پاسخ (${formatNumber(reply.like_count)})`"
                    :aria-pressed="reply.my_vote === 1"
                    @click="toggleLike(reply)">
                    <v-icon :icon="reply.my_vote === 1 ? 'mdi-thumb-up' : 'mdi-thumb-up-outline'" size="18" :color="reply.my_vote === 1 ? 'primary' : undefined" aria-hidden="true" />
                    <span>{{ formatNumber(reply.like_count) }}</span>
                  </button>

                  <button
                    type="button"
                    class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2 text-stone-700 cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
                    :aria-label="`نپسندیدن پاسخ (${formatNumber(reply.dislike_count)})`"
                    :aria-pressed="reply.my_vote === -1"
                    @click="toggleDislike(reply)">
                    <v-icon :icon="reply.my_vote === -1 ? 'mdi-thumb-down' : 'mdi-thumb-down-outline'" size="18" :color="reply.my_vote === -1 ? 'error' : undefined" aria-hidden="true" />
                    <span>{{ formatNumber(reply.dislike_count) }}</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Trust Badges -->
      <div class="mt-10 border-t border-brand-200/70 pt-8">
        <div class="flex flex-wrap justify-center gap-1.5 sm:gap-4">
          <NuxtLink
            v-for="item in trustLinks"
            :key="item.label"
            :to="item.to"
            class="flex min-h-11 w-36 flex-col items-center gap-1.5 rounded-card p-2.5 text-center text-stone-700 hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
            <v-icon size="28" :icon="item.icon" class="text-brand-600" aria-hidden="true" />
            <span class="text-xs font-bold leading-5">{{ item.label }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>
    </div>

    <!-- Mobile Sticky Purchase Bar (full-bleed edge-to-edge, hidden while main buy-box CTA is visible) -->
    <div
      v-if="loadState === 'ok' && product"
      v-show="!buyBoxInView"
      data-testid="mobile-buy-bar"
      class="mobile-buy-bar sticky bottom-0 z-(--z-bottom-bar) w-full border-t border-brand-200 bg-[#fff]/95 px-4 pt-3 backdrop-blur-md md:hidden">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <UiPriceTag
              v-if="hasVariants && !isInvalidCombination && !isIncompleteSelection && currentPrice !== null"
              :price="currentPrice"
              :original-price="selectedOriginalPrice"
              :percent="selectedDiscountPercent"
              :out-of-stock="isOutOfStock"
              :show-percent="false"
              size="sm" />
            <span v-else-if="isInvalidCombination" class="text-xs font-bold text-error">ترکیب ناموجود</span>
            <span v-else-if="isIncompleteSelection" class="text-xs font-bold text-stone-600">انتخاب گزینه‌ها</span>
            <span v-else class="text-xs font-bold text-stone-500">ناموجود</span>
          </div>

          <v-btn
            color="primary"
            variant="flat"
            height="44"
            class="press-scale min-w-36 shrink-0 font-bold"
            :loading="addingToCart"
            :disabled="!addedToCart && hasVariants && isOutOfStock && !isInvalidCombination && !isIncompleteSelection"
            @click="handleMobileBarAction">
            {{ addedToCart ? "مشاهده سبد خرید" : isIncompleteSelection ? "انتخاب گزینه‌ها" : isInvalidCombination ? "تغییر گزینه" : isOutOfStock ? "موجود نیست" : "افزودن به سبد" }}
          </v-btn>
        </div>
      </div>

    <!-- Guest Login Notice Dialog -->
    <UiResponsiveDialog v-model="loginDialog" title="ورود به حساب کاربری" :max-width="420">
      <p class="text-stone-700">برای ثبت نظر، پاسخ یا رأی به دیدگاه‌ها، لطفاً ابتدا وارد حساب کاربری خود شوید.</p>
      <template #actions>
        <v-btn variant="text" height="44" @click="loginDialog = false">بستن</v-btn>
        <v-btn color="primary" variant="flat" height="44" @click="handleLoginRedirect">رفتن به صفحه ورود</v-btn>
      </template>
    </UiResponsiveDialog>

    <!-- Delete Comment Confirmation Dialog -->
    <UiConfirmDialog
      v-model="deleteDialog"
      title="حذف نظر"
      message="آیا از حذف این نظر مطمئن هستید؟ این عمل قابل بازگشت نیست."
      confirm-label="حذف نظر"
      cancel-label="انصراف"
      tone="danger"
      :loading="deletingComment"
      @confirm="confirmDeleteComment" />

    <!-- Fullscreen Gallery Dialog -->
    <v-dialog v-model="galleryOpen" fullscreen transition="dialog-transition" content-class="fullscreen-gallery-overlay" aria-label="گالری تمام‌صفحه تصاویر محصول">
      <div
        class="flex h-full flex-col bg-stone-950/95 text-[#fff]"
        @touchstart.passive="onGalleryTouchStart"
        @touchend.passive="onGalleryTouchEnd">
        <div class="flex items-center justify-between px-4 py-3">
          <span class="text-xs font-bold">{{ formatNumber(selectedImageIndex + 1) }} از {{ formatNumber(galleryImages.length) }}</span>
          <button
            ref="fullscreenCloseRef"
            type="button"
            class="flex h-11 w-11 items-center justify-center rounded-full bg-stone-800 text-[#fff] cursor-pointer hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-[#fff]"
            aria-label="بستن گالری"
            @click="closeFullscreenGallery">
            <v-icon icon="mdi-close" size="26" aria-hidden="true" />
          </button>
        </div>

        <div class="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-2">
          <img
            :src="activeImageUrl"
            :alt="`${product?.title || 'محصول'} — تصویر ${formatNumber(selectedImageIndex + 1)}`"
            class="max-h-full max-w-full object-contain"
            @error="handleImageError(selectedImageIndex)" />

          <template v-if="hasMultipleImages">
            <button
              type="button"
              class="absolute top-1/2 start-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-stone-900/80 text-[#fff] cursor-pointer hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-[#fff]"
              aria-label="تصویر قبلی"
              @click="stepImage(-1)">
              <v-icon icon="mdi-chevron-right" size="28" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="absolute top-1/2 end-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-stone-900/80 text-[#fff] cursor-pointer hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-[#fff]"
              aria-label="تصویر بعدی"
              @click="stepImage(1)">
              <v-icon icon="mdi-chevron-left" size="28" aria-hidden="true" />
            </button>
          </template>
        </div>

        <div v-if="hasMultipleImages" class="flex items-center justify-center gap-2 overflow-x-auto px-4 pb-5 pt-2">
          <button
            v-for="(imgUrl, index) in galleryImages"
            :key="`fs-${index}-${imgUrl}`"
            type="button"
            class="h-14 w-14 shrink-0 overflow-hidden rounded-control border-[2px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fff]"
            :class="selectedImageIndex === index ? 'border-brand-300 opacity-100' : 'border-stone-700 opacity-60 hover:opacity-100'"
            :aria-label="`نمایش تصویر ${formatNumber(index + 1)}`"
            :aria-current="selectedImageIndex === index ? 'true' : undefined"
            @click="selectImage(index)">
            <img :src="imgUrl" :alt="`${product?.title || 'محصول'} — بندانگشتی ${formatNumber(index + 1)}`" class="h-full w-full object-cover" @error="handleImageError(index)" />
          </button>
        </div>
      </div>
    </v-dialog>
  </div>
</template>

<style scoped>
.mobile-buy-bar {
  padding-bottom: max(0.625rem, env(safe-area-inset-bottom));
}

.detail-media-enter-active,
.detail-media-leave-active {
  transition:
    opacity var(--dur-fast) var(--ease-editorial),
    transform var(--dur-fast) var(--ease-editorial);
}
.detail-media-enter-from {
  opacity: 0;
  transform: scale3d(0.985, 0.985, 1);
}
.detail-media-leave-to {
  opacity: 0;
  transform: scale3d(1.01, 1.01, 1);
}

.detail-price-enter-active,
.detail-price-leave-active {
  transition:
    opacity 180ms var(--ease-editorial),
    transform 180ms var(--ease-editorial);
}
.detail-price-enter-from {
  opacity: 0;
  transform: translate3d(0, 4px, 0);
}
.detail-price-leave-to {
  opacity: 0;
  transform: translate3d(0, -4px, 0);
}

@media (prefers-reduced-motion: reduce) {
  .detail-media-enter-active,
  .detail-media-leave-active,
  .detail-price-enter-active,
  .detail-price-leave-active {
    transition: none;
  }
  .detail-media-enter-from,
  .detail-media-leave-to,
  .detail-price-enter-from,
  .detail-price-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
