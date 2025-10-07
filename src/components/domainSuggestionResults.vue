<template>
  <div v-if="domainStore.suggestions.length > 0" class="suggestions-container">
    <div class="suggestions-header">
      <h2 class="suggestions-title">
        Suggestions for <span class="domain-highlight">{{ domainStore.searchedDomain }}</span>
      </h2>
      <p class="suggestions-subtitle">Find the perfect domain for your project</p>
    </div>

    <div class="suggestions-grid">
      <div
        v-for="domain in domainStore.suggestions"
        :key="domain.DomainName"
        class="suggestion-card"
        :class="{ 'unavailable-card': domain.Availability === 'UNAVAILABLE' }"
      >
        <div class="domain-info">
          <span class="domain-name">{{ domain.DomainName }}</span>
          <div v-if="domain.Availability !== 'UNAVAILABLE'" class="domain-price">
            ${{ domain.product_price?.toFixed(2) || 'N/A' }}
          </div>
          <div v-else class="domain-price unavailable-text">
            Unavailable
          </div>
        </div>

        <CartBtns
          variant="add-cart"
          :class="{ 'in-cart': isInCart(domain.DomainName) }"
          :disabled="domain.Availability === 'UNAVAILABLE' || isInCart(domain.DomainName) || loadingDomain === domain.DomainName"
          @click="handleAddDomainClick(domain)"
        >
          <Loader2 v-if="loadingDomain === domain.DomainName" :size="16" class="cart-icon animate-spin" />
          <Check v-else-if="cartDomainSet.has(domain.DomainName)" :size="16" class="cart-icon" />
          <Plus v-else :size="16" class="cart-icon" />
          
          <span v-if="loadingDomain === domain.DomainName">Adding...</span>
          <span v-else-if="cartDomainSet.has(domain.DomainName)">In Cart</span>
          <span v-else-if="domain.Availability === 'UNAVAILABLE'">Unavailable</span>
          <span v-else>Add to Cart</span>
        </CartBtns>
      </div>
    </div>
     <div v-if="domainStore.error" class="error-message">
      {{ domainStore.error }}
    </div>
  </div>

  <div v-else-if="!domainStore.isLoading" class="no-results">
      <SearchX :size="48" stroke-width="1.5" class="no-results-icon" />
      <h3>No Suggestions Found</h3>
      <p>Try another search term to find available domains.</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useDomainStore } from '@/store/domainStore';
import { useShoppingCartStore } from '@/store/shoppingCart';
import { useNotification } from "@kyvg/vue3-notification";
import { Plus, Check, Loader2, SearchX } from 'lucide-vue-next';

import CartBtns from './ui/CartBtns.vue';
const domainStore = useDomainStore();
const shoppingCartStore = useShoppingCartStore();
const { notify } = useNotification();

const loadingDomain = ref(null);

// Updated to match your actual API structure
const isInCart = (domainName) => {
  return shoppingCartStore.items.some(item => 
    item.product_class === 'Domain' && 
    item.domains?.includes(domainName)
  );
}

// Simplified to match your actual API structure
const cartDomainSet = computed(() => {
  const domains = new Set();
  shoppingCartStore.items.forEach(item => {
    if (item.product_class === 'Domain' && item.domains) {
      item.domains.forEach(domain => domains.add(domain));
    }
  });
  return domains;
});

const handleAddDomainClick = async (domain) => {
  if (isInCart(domain.DomainName)) return;
  loadingDomain.value = domain.DomainName;
  try {
    await domainStore.addDomainToCartAndAssociate({
      domain_name: domain.DomainName,
      intention: 'NewDomain',
      billingTerm: domainStore.billingTerm,
    });

    // Always refresh the cart after adding
    await shoppingCartStore.fetchCart();

    if (!domainStore.error) {
      notify({
        title: "Success",
        text: `${domain.DomainName} has been added to your cart.`,
        type: 'success'
      });
    } else {
      notify({
        title: "Error",
        text: domainStore.error,
        type: 'error'
      });
    }
  } catch (error) {
    console.error('Failed to add domain from component:', error);
    notify({
      title: "Request Failed",
      text: "An unexpected error occurred. Please try again.",
      type: 'error'
    });
  } finally {
    loadingDomain.value = null;
  }
};
</script>

<style scoped>
/* Your existing styles are excellent and do not need changes */
.suggestions-container {
  font-family: 'Google Sans', Roboto, Arial, sans-serif;
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  margin-top: 1.5rem;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
.suggestions-header {
  margin-bottom: 1.5rem;
  text-align: left;
}
.suggestions-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #2d3748;
  margin: 0 0 0.25rem 0;
}
.domain-highlight {
  color: #2563eb;
  font-weight: 700;
}
.suggestions-subtitle {
  color: #718096;
  margin: 0;
  font-size: 0.875rem;
}
.suggestions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}
.suggestion-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 1rem;
  transition: all 0.2s ease;
  background-color: white;
}
.suggestion-card:hover {
  border-color: #93c5fd;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
.unavailable-card {
  background-color: #f8fafc;
  opacity: 0.7;
}
.domain-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.domain-name {
  font-weight: 500;
  color: #1e293b;
}
.domain-price {
  font-size: 0.875rem;
  font-weight: 500;
  color: #475569;
}
.unavailable-text {
  color: #94a3b8;
}
.add-to-cart-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: white;
  color: #2563eb;
}
.add-to-cart-btn:hover:not(:disabled) {
  background-color: #eff6ff;
  border-color: #60a5fa;
}
.add-to-cart-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
.add-to-cart-btn.in-cart {
  background-color: #dbeafe;
  color: #1e40af;
  border-color: #93c5fd;
}
.cart-icon {
  flex-shrink: 0;
}
.no-results {
  text-align: center;
  padding: 3rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: white;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  margin-top: 1.5rem;
}
.no-results-icon {
  color: #e2e8f0;
  margin-bottom: 1rem;
}
.no-results h3 {
  margin: 0.5rem 0;
  font-size: 1.125rem;
  color: #2d3748;
}
.no-results p {
  margin: 0;
  color: #718096;
  font-size: 0.875rem;
}
.error-message {
  margin-top: 1rem;
  color: #b91c1c;
  font-size: 0.875rem;
  font-weight: 500;
  background-color: #fef2f2;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
}
</style>
