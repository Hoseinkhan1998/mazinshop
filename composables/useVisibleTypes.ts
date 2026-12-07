// Categories that really have at least one product to show (header navigation and footer).
import { computed } from "vue";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";

export const useVisibleTypes = () => {
  const typesStore = useTypesStore();
  const productStore = useProductStore();

  return computed(() => {
    if (!typesStore.types.length || !productStore.products.length) return [];
    return typesStore.types.filter((type) => productStore.products.some((p) => p.type_id === type.id));
  });
};
