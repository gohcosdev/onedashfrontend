<template>
  <div class="mt-8">
    <h2 class="text-xl font-bold mb-4">Related Products</h2>
    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="plan in filteredPlans"
        :key="plan.id"
        class="border rounded-lg shadow-sm p-5 bg-white flex flex-col"
      >
        <!-- Header -->
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-lg font-semibold">{{ plan.name }}</h3>
          <span
            v-if="plan.is_recommended"
            class="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded-full"
          >
            Recommended
          </span>
        </div>

        <!-- Features -->
        <ul class="text-sm text-gray-600 mb-4 space-y-1">
          <li
            v-for="feature in plan.features"
            :key="feature.name"
            class="flex items-center"
          >
            <svg
              class="w-4 h-4 text-green-500 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M5 13l4 4L19 7" />
            </svg>
            {{ feature.name }}: {{ feature.value }}
          </li>
        </ul>

        <!-- Billing Period Selector -->
        <label class="text-xs text-gray-500 mb-1">Billing Period</label>
        <select
          v-model="billingPeriod[plan.id]"
          class="border rounded px-2 py-1 mb-3 text-sm"
        >
          <option v-for="(price, period) in plan.price" :key="period" :value="period">
            {{ formatPeriod(period) }} - {{ formatPrice(price) }}
          </option>
        </select>

        <!-- Add to Cart Button -->
        <button
          @click="addToCart(plan)"
          class="mt-auto px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
        >
          Add to Cart
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { get, post } from "@/services/api";

// 1. Define the prop
const props = defineProps({
  excludeId: {
    type: [String, Number],
    default: null,
  },
});

const plans = ref([]);
const billingPeriod = ref({});

// 2. Filter plans to exclude the featured product
const filteredPlans = computed(() =>
  plans.value.filter((plan) => plan.id !== props.excludeId)
);

onMounted(async () => {
  try {
    const response = await get("/api/packages/");
    plans.value = response;
    // Default billing period = monthly
    plans.value.forEach((plan) => {
      billingPeriod.value[plan.id] = "monthly";
    });
  } catch (error) {
    console.error("Failed to load related products:", error);
  }
});

function formatPrice(price) {
  return `$${price}`;
}

function formatPeriod(period) {
  switch (period) {
    case "monthly": return "Monthly";
    case "quarterly": return "Quarterly";
    case "semi_annual": return "Semi-Annual";
    case "annual": return "Annual";
    default: return period;
  }
}

async function addToCart(plan) {
  try {
    await post("frontend-app/add-product/", {
      product_id: plan.main_product,
      billing_period: billingPeriod.value[plan.id],
    });
 
  } catch (error) {
    console.error("Failed to add product:", error);
  }
}
</script>
