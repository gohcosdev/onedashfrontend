<script setup lang="ts">
import { ref,computed } from 'vue';
import { useRouter } from 'vue-router';
import Button from './Button.vue';
import { useUserContextStore } from "@/store/userContext";
const userContextStore = useUserContextStore();
const props = defineProps<{
  itemsCount: number;
}>();

const showCart = ref(false);
const router = useRouter();

// Mock cart items
const cartItems = ref([
  {
    id: 1,
    name: 'Business Pro Hosting',
    price: 29.99,
    period: 'month'
  },
  {
    id: 2,
    name: 'Domain Registration - example.com',
    price: 14.99,
    period: 'year'
  }
]);

const toggleCart = () => {
  showCart.value = !showCart.value;
};

const closeCart = () => {
  showCart.value = false;
};



const totalAmount = computed(() => {
  return cartItems.value.reduce((total, item) => total + item.price, 0);
});
</script>

<template>
  <div class="relative">
    <button
      @click="toggleCart"
      class="p-1.5 rounded-full text-neutral-500 hover:bg-neutral-100 relative"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 6h13M7 13L5.4 5M10 19a1 1 0 11-2 0 1 1 0 012 0zm8 0a1 1 0 11-2 0 1 1 0 012 0z" />
      </svg>
      <span
        v-if="itemsCount > 0"
        class="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary-500 text-white text-xs flex items-center justify-center"
      >
        {{ itemsCount }}
      </span>
    </button>

    <!-- Cart dropdown -->
    <div
      v-if="showCart"
      class="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50"
    >
      <div class="p-3 border-b border-neutral-200">
        <h3 class="text-sm font-semibold text-neutral-900">Shopping Cart</h3>
      </div>

      <div v-if="cartItems.length === 0" class="p-4 text-center text-neutral-500 text-sm">
        Your cart is empty
      </div>

      <div v-else>
        <div class="max-h-96 overflow-y-auto divide-y divide-neutral-200">
          <div
            v-for="item in cartItems"
            :key="item.id"
            class="p-4 hover:bg-neutral-50"
          >
            <div class="flex justify-between">
              <div>
                <h4 class="text-sm font-medium text-neutral-900">{{ item.name }}</h4>
                <p class="text-xs text-neutral-500">per {{ item.period }}</p>
              </div>
              <div class="text-sm font-medium text-neutral-900">
                ${{ item.price.toFixed(2) }}
              </div>
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-neutral-200 bg-neutral-50">
          <div class="flex justify-between items-center mb-4">
            <span class="text-sm font-medium text-neutral-700">Total</span>
            <span class="text-sm font-bold text-neutral-900">${{ totalAmount.toFixed(2) }}</span>
          </div>
          <Button
            variant="primary"
            fullWidth
            :to="userContextStore.cart_next_step || '/checkout'"
          >
            Proceed to Checkout
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>