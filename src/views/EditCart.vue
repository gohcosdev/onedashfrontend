<template>
  <div class="flex flex-col gap-8 w-full px-4 sm:px-6 lg:px-8 py-8">
    <!-- Responsive Cart + Featured Related Product Section -->
    <div
      ref="cartRow"
      class="flex flex-col lg:flex-row max-w-4xl w-full mx-auto gap-6"
    >
      <div class="flex-1">
        <ShoppingCart
          :showCheckout="true"
          :toActionLink="cartNextStep"
          :featuredProduct="showFeatured ? featuredProduct : null"
        />
      </div>
      <!-- Only show featured product if enough space -->
      <div
        v-if="showFeatured && featuredProduct"
        class="hidden lg:block flex-shrink-0"
        :style="relatedProductCardStyle"
      >
        <RelatedProductCard :plan="featuredProduct" />
      </div>
    </div>

    <!-- Related Products Section (excluding featured) -->
    <div class="flex-1 max-w-4xl w-full mx-auto">
      <RelatedProducts
        :excludeId="featuredProduct?.id"
        @set-featured="setFeaturedProduct"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import ShoppingCart from "@/components/ShoppingCart.vue";
import RelatedProducts from "@/components/RelatedProducts.vue";
import RelatedProductCard from "@/components/RelatedProductCard.vue";
import { get } from "@/services/api";
import { useUserContextStore } from "@/store/userContext";
const userContext = useUserContextStore();
const cartNextStep = computed(() => userContext.cart_next_step || null);
const featuredProduct = ref(null);
const showFeatured = ref(false);
const cartRow = ref(null);
const relatedProductCardWidth = ref(286);

function setFeaturedProduct(plan) {
  featuredProduct.value = plan;
}

function checkSpace() {
  if (!cartRow.value) return;
  const width = cartRow.value.offsetWidth;
  showFeatured.value = width >= (286 + 400);
  if (showFeatured.value) {
    // Remaining width after ShoppingCart (assume ShoppingCart is 400px)
    const remaining = width - 400;
    // Card should be at least 286px, but can grow to remaining width minus 20px (10px margin each side)
    relatedProductCardWidth.value = Math.max(286, remaining - 20);
  }
}

const relatedProductCardStyle = computed(() => ({
  width: `${relatedProductCardWidth.value}px`,
  marginLeft: "10px",
  marginRight: "10px",
}));

onMounted(async () => {
  window.addEventListener("resize", checkSpace);
  checkSpace();

  // Fetch recommended plan from API
  try {
    const plans = await get("/api/packages/");
    const recommended = plans.find((p) => p.is_recommended);
    if (recommended) {
      featuredProduct.value = recommended;
    }
  } catch (e) {
    // handle error if needed
  }
});
onBeforeUnmount(() => {
  window.removeEventListener("resize", checkSpace);
});
</script>
