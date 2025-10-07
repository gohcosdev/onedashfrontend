<template>
  <div :class="[
    'w-full max-w-[459px] h-[379px] bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col',
    className
  ]">
    <div class="px-6 py-4 border-b border-gray-100 flex-shrink-0">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-900">Shopping Cart</h2>
        <span v-if="!shoppingCartStore.isLoading" class="text-sm text-gray-500">
          {{ totalItems }} item{{ totalItems !== 1 ? 's' : '' }}
        </span>
        <span v-else class="text-sm text-gray-500 animate-pulse">Loading...</span>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto px-6 py-2">
      <div v-if="shoppingCartStore.isLoading" class="flex flex-col items-center justify-center h-full text-gray-500">
        <svg class="animate-spin h-8 w-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p class="text-sm mt-2">Loading Cart</p>
      </div>

      <div v-else-if="items.length === 0" class="flex flex-col items-center justify-center h-full text-gray-500">
        <div class="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.1 5M7 13v6a2 2 0 002 2h6a2 2 0 002-2v-6" />
          </svg>
        </div>
        <p class="text-sm">Your cart is empty</p>
      </div>

      <div v-else class="space-y-3 py-2">
        <CartItem 
          v-for="item in items" 
          :key="item.id" 
          :item="item" 
        />
      </div>
    </div>

    <div v-if="items.length > 0" class="px-6 py-4 border-t border-gray-100 flex-shrink-0">
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-medium text-gray-900">Total</span>
        <span class="text-lg font-bold text-gray-900">${{ totalPrice.toFixed(2) }}</span>
      </div>
      <button 
        class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed"
        :disabled="shoppingCartStore.isLoading"
      >
        Checkout
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useShoppingCartStore } from '@/store/shoppingCart'; // Assumes this is the correct path to your store
import type { CartItemData } from '../types/cart'; // Assumes this is the correct path to your types
import CartItem from './CartItem.vue';

// --- PROPS ---
defineProps<{
  className?: string;
}>();

// --- STATE MANAGEMENT ---
const shoppingCartStore = useShoppingCartStore();
const items = ref<CartItemData[]>([]);

// --- LIFECYCLE & DATA FETCHING ---
onMounted(() => {
  // Set initial items from the store's current state
  items.value = shoppingCartStore.items; // Assumes 'items' is a reactive property or getter in your store

  // Fetch the latest cart items from the API.
  // This ensures the cart is up-to-date when the component loads.
  // Note: Your store should handle preventing multiple identical requests.
  shoppingCartStore.fetchCart(); // Assumes a `fetchCartItems` action exists in your store
});

// --- REACTIVITY ---
// Watch for any changes to the items in the Pinia store.
// This ensures this component's view is always in sync with the app's state.
watch(
  () => shoppingCartStore.items,
  (newItems) => {
    items.value = newItems;
  },
  { deep: true } // Use deep watch to detect changes within the array of objects
);

// --- COMPUTED PROPERTIES ---
// These now compute values based on the reactive 'items' ref,
// which is kept in sync with the store.
const totalPrice = computed(() => 
  items.value.reduce((sum, item) => sum + (item.line_price_incl_tax * item.quantity), 0)
);

const totalItems = computed(() => 
  items.value.reduce((sum, item) => sum + item.quantity, 0)
);
</script>