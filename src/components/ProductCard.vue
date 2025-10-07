<template>
  <div 
    class="product-card" 
    :class="{ 'pending': product.status === 'Pending' }"
    @click="$emit('click', product)"
  >
    <div class="card-content">
      <div class="product-header">
        <div class="product-id-badge">
          <span class="product-id">ID: {{ product.id }}</span>
          <ProductBadge :status="product.status" />
        </div>
        
        <h3 class="product-name">{{ product.name }}</h3>
        
        <div class="product-meta">
          <span class="product-domain">{{ product.product_domain || 'No domain' }}</span>
          <span class="meta-divider">•</span>
          <span class="product-created">Created {{ formatDate(product.created) }}</span>
        </div>
      </div>

      <div class="billing-info">
        <div class="billing-item">
          <CalendarIcon class="billing-icon" />
          <span>Next billing: {{ formatDate(product.next_billing_date) || 'N/A' }}</span>
        </div>
        <div class="billing-item">
          <CreditCardIcon class="billing-icon" />
          <span>{{ product.billingterm }} - {{ formatCurrency(product.price || product.recurring_amount) }}</span>
        </div>
      </div>

      <div class="product-actions">
        <button 
          @click.stop="$emit('extend', product.id)" 
          class="action-btn extend-btn"
        >
          Extend
        </button>
        
        <button 
          v-if="product.server_type" 
          @click.stop="$emit('control-panel', product)" 
          class="action-btn control-panel-btn"
        >
          Control Panel
        </button>
        
        <ChevronRightIcon class="arrow-icon" />
      </div>
    </div>

    <!-- Pending animation overlay -->
  
  </div>
</template>

<script setup lang="ts">
import type { Product } from '../../types';
import ProductBadge from './ProductBadge.vue';
import PendingAnimation from './PendingAnimation.vue';
import CalendarIcon from '../icons/CalendarIcon.vue';
import CreditCardIcon from '../icons/CreditCardIcon.vue';
import ChevronRightIcon from '../icons/ChevronRightIcon.vue';

interface Props {
  product: Product;
}

defineProps<Props>();

defineEmits<{
  click: [product: Product];
  extend: [productId: number];
  'control-panel': [product: Product];
}>();

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const formatCurrency = (amount: number | string | undefined) => {
  if (amount === undefined) return 'N/A';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(num);
};
</script>

<style scoped>
.product-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border: 1px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  border-color: #4285f4;
}

.product-card.pending {
  border-color: #fbbc04;
  background: linear-gradient(135deg, #fff 0%, #fffef7 100%);
}

.card-content {
  position: relative;
  z-index: 2;
}

.product-header {
  margin-bottom: 16px;
}

.product-id-badge {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.product-id {
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
}

.product-name {
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 8px 0;
  line-height: 1.3;
}

.product-meta {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #64748b;
  flex-wrap: wrap;
  gap: 8px;
}

.meta-divider {
  color: #cbd5e1;
}

.billing-info {
  margin: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.billing-item {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #475569;
}

.billing-icon {
  width: 16px;
  height: 16px;
  margin-right: 8px;
  color: #64748b;
}

.product-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f1f5f9;
}

.action-btn {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.extend-btn {
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.extend-btn:hover {
  background-color: #f1f5f9;
  border-color: #cbd5e1;
}

.control-panel-btn {
  background-color: #4285f4;
  color: white;
  margin-left: 8px;
}

.control-panel-btn:hover {
  background-color: #3367d6;
}

.arrow-icon {
  width: 20px;
  height: 20px;
  color: #cbd5e1;
  margin-left: auto;
}
</style>