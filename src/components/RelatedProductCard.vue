<template>
  <div class="border rounded-lg shadow-sm p-5 bg-white flex flex-col h-full">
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
      v-model="selectedPeriod"
      class="border rounded px-2 py-1 mb-3 text-sm"
    >
      <option v-for="(price, period) in plan.price" :key="period" :value="period">
        {{ formatPeriod(period) }} - {{ formatPrice(price) }}
      </option>
    </select>

    <!-- Add to Cart Button -->
    <button
      @click="addToCart"
      class="mt-auto px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
    >
      Add to Cart
    </button>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import { post } from "@/services/api";

const props = defineProps({
  plan: {
    type: Object,
    required: true,
  },
});

const selectedPeriod = ref("monthly");

watch(
  () => props.plan,
  (newPlan) => {
    if (newPlan && newPlan.price) {
      selectedPeriod.value = Object.keys(newPlan.price)[0] || "monthly";
    }
  },
  { immediate: true }
);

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

async function addToCart() {
  try {
    await post("frontend-app/add-product/", {
      product_id: props.plan.main_product,
      billing_period: selectedPeriod.value,
    });
    
  } catch (error) {
      console.error("Failed to add product:", error);
    }
  }
  </script>