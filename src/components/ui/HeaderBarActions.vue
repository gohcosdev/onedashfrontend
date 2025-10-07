<script setup lang="ts">

import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useShoppingCartStore } from '@/store/shoppingCart'; // Assumes this is the correct path
import type { CartItemData } from '../types/cart'; // Assumes this is the correct path
import HeaderButtons from "@/components/ui/HeaderButtons.vue"

// Initialize the router and Pinia store
const router = useRouter();
const shoppingCartStore = useShoppingCartStore();

// UI state for showing/hiding the dropdown
const showCart = ref(false);

// Note: Cart fetching is handled by HeaderButtons component
// No need to fetch here as it causes duplicate requests
onMounted(() => {
  // HeaderButtons component handles all cart/balance fetching
  console.log('HeaderBarActions mounted (cart fetching handled by HeaderButtons)')
});

// --- Computed properties pulling live data from the store ---

// Get the array of cart items directly from the store's state
const cartItems = computed<CartItemData[]>(() => shoppingCartStore.items);

// Calculate the total number of individual items in the cart
const itemsCount = computed(() => {
  return cartItems.value.reduce((total, item) => total + item.quantity, 0);
});

// Calculate the total price of all items in the cart
const totalAmount = computed(() => {
  return cartItems.value.reduce((total, item) => total + item.line_price_incl_tax * item.quantity, 0);
});


// --- UI Methods ---

const toggleCart = () => {
  showCart.value = !showCart.value;
};

const closeCart = () => {
  showCart.value = false;
};


</script>

<template>
<HeaderButtons />
</template>