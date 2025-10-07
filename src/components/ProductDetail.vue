<template>
  <div class="product-detail">

            
<hr class="flex-grow border-t border-gray-300 mb-3" />
    <div class="detail-header">
      <div class="header-content">
        <h2 class="product-title">{{ product.name }}</h2>
        <ProductBadge :status="product.status" />
      </div>
      <div class="product-price">
        {{ formatCurrency(product.price || product.recurring_amount) }}
        <span class="billing-term">/ {{ product.billingterm.toLowerCase() }}</span>
      </div>
    </div>

    <!-- Pending Animation for Detail View -->


    <div class="detail-content">
     
      <div class="detail-grid">

        <!-- Basic Information -->
        <div class="detail-section">
          <h3 class="section-title">Basic Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Product ID</span>
              <span class="info-value">{{ product.id }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Domain</span>
              <span class="info-value">{{ product.product_domain || 'N/A' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Created</span>
              <span class="info-value">{{ formatDate(product.created) }}</span>
            </div>
            <div class="info-item" v-if="product.category">
              <span class="info-label">Category</span>
              <span class="info-value">{{ product.category }}</span>
            </div>
                            <!-- Package Upgrade Section -->
            <div class="details-section" v-if="product && packages.length > 1">
              <h3 class="section-title">Change Package</h3>
              <div class="section-content">
                <div class="package-upgrade-section">
                  <div class="upgrade-controls">
                    <select :value="localSelectedPackage" @change="handleSecondPackageChange" class="package-select">
                      <option :value="null">Select a package to upgrade/downgrade</option>
                      <option v-for="pkg in props.packages" :key="pkg.id" :value="pkg.id"
                        :disabled="pkg.id === product.package_id">
                        {{ pkg.name }} - {{ formatCurrency(pkg.price.monthly) }}
                        {{ pkg.id === product.package_id ? ' (Current)' : '' }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
    <!-- Modern Package Change Confirmation Modal -->
  <Transition name="modal" appear>
    <div v-if="props.showUpgradeDialog && props.upgradeInfo" class="modal-overlay" @click.self="showUpgradeDialog = false">
      <div class="modal-container">
        <!-- Modal Header -->
        <div class="modal-header">
          <div class="header-icon-container">
            <svg v-if="props.upgradeInfo.isUpgrade" class="header-icon upgrade" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clip-rule="evenodd"/>
            </svg>
            <svg v-else class="header-icon downgrade" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
          </div>
          <div class="header-content">
            <h3 class="modal-title">
              {{ props.upgradeInfo.isUpgrade ? 'Upgrade Package' : 'Downgrade Package' }}
            </h3>
            <p class="modal-subtitle">
              Confirm your package change
            </p>
          </div>
          <button @click="showUpgradeDialog = false" class="close-btn">
            <svg class="close-icon" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
            </svg>
          </button>
        </div>

        <!-- Modal Content -->
        <div class="modal-content">
          <!-- Package Comparison -->
          <div class="package-comparison">
            <div class="package-card current">
              <div class="package-badge">Current</div>
              <div class="package-name">{{ product.package_name || 'Unknown' }}</div>
              <div class="package-price">{{ formatCurrency(product.price || product.recurring_amount) }}</div>
            </div>

            <div class="arrow-container">
              <svg class="arrow-icon" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L12.586 11H5a1 1 0 110-2h7.586l-2.293-2.293a1 1 0 010-1.414z" clip-rule="evenodd"/>
              </svg>
            </div>

            <div class="package-card new">
              <div class="package-badge">New</div>
              <div class="package-name">{{ props.upgradeInfo.newPackage.name }}</div>
              <div class="package-price">{{ formatCurrency(props.upgradeInfo.newPackage.price.monthly) }}</div>
            </div>
          </div>

          <!-- Billing Summary -->
          <div class="billing-summary">
            <h4 class="summary-title">Billing Summary</h4>
            <div class="summary-grid">
              <div class="summary-item">
                <span class="summary-label">Monthly Change</span>
                <span class="summary-value" :class="{ 
                  'text-green-600': props.upgradeInfo.priceDifference > 0, 
                  'text-red-600': props.upgradeInfo.priceDifference < 0,
                  'text-gray-600': props.upgradeInfo.priceDifference === 0
                }">
                  {{ props.upgradeInfo.priceDifference > 0 ? '+' : '' }}{{ formatCurrency(props.upgradeInfo.priceDifference) }}
                </span>
              </div>
              <div v-if="props.upgradeInfo.proratedAmount !== 0" class="summary-item">
                <span class="summary-label">
                  {{ props.upgradeInfo.proratedAmount > 0 ? 'Prorated Charge' : 'Prorated Credit' }}
                </span>
                <span class="summary-value" :class="{ 
                  'text-green-600': props.upgradeInfo.proratedAmount < 0, 
                  'text-red-600': props.upgradeInfo.proratedAmount > 0 
                }">
                  {{ props.upgradeInfo.proratedAmount > 0 ? '+' : '' }}{{ formatCurrency(Math.abs(props.upgradeInfo.proratedAmount)) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Important Notes -->
          <div class="important-notes">
            <svg class="note-icon" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
            </svg>
            <div class="note-content">
              <p class="note-text">
                {{ props.upgradeInfo.isUpgrade ? 'Upgraded features will be available immediately.' : 'Ensure your usage fits the new package limits.' }}
              </p>
              <p v-if="props.upgradeInfo.proratedAmount !== 0" class="note-text">
                {{ props.upgradeInfo.proratedAmount > 0 ? 'Prorated charge will apply.' : 'Prorated credit will be applied.' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Modal Actions -->
        <div class="modal-actions">
          <button @click="showUpgradeDialog = false" class="btn-secondary">
            Cancel
          </button>
          <button @click="confirmUpgrade" class="btn-primary" :class="{ 'btn-upgrade': props.upgradeInfo.isUpgrade, 'btn-downgrade': !props.upgradeInfo.isUpgrade }">
            {{ props.upgradeInfo.isUpgrade ? 'Confirm Upgrade' : 'Confirm Downgrade' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
        <!-- Billing Information -->
        <div class="detail-section">
          <h3 class="section-title">Billing Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Next Billing Date</span>
              <span class="info-value">{{ formatDate(product.next_billing_date) || 'N/A' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Billing Term</span>
              <span class="info-value">{{ product.billingterm }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Amount</span>
              <span class="info-value">{{ formatCurrency(product.price || product.recurring_amount) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Description -->
      <div v-if="product.description" class="description-section">
        <h3 class="section-title">Description</h3>
        <p class="description-text">{{ product.description }}</p>
      </div>

      <!-- Actions -->
      <div class="actions-section">
        <MainUIBtns 
          @click="$emit('extend', product.id)" 
          variant="standard"
        >
          <CalendarIcon class="btn-icon" />
          Extend Product
        </MainUIBtns>

        <button 
          v-if="product.server_type" 
          @click="$emit('control-panel', product)" 
          class="action-btn secondary-btn"
        >
          <ServerIcon class="btn-icon" />
          Control Panel
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product } from '../../types';
import ProductBadge from './ProductBadge.vue';
import { watch, watchEffect } from 'vue';
import CalendarIcon from '../icons/CalendarIcon.vue';
import ServerIcon from '../icons/ServerIcon.vue';
import mainUIBtns from './ui/mainUIBtns.vue';

interface Package {
  id: number;
  name: string;
  price: {
    monthly: number;
    annual: number;
    [key: string]: number;
  };
}

interface Props {
  product: Product;
  packages: Package[];
  upgradeInfo: {
    isUpgrade: boolean;
    newPackage: Package;
    priceDifference: number;
    proratedAmount: number;
  } | null;
  selectedProduct: Product | null;
  showUpgradeDialog: boolean;
  selectedPackageId: number | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  extend: [productId: number];
  'control-panel': [product: Product];
  click: [product: Product];
  'package-upgrade': [upgradeInfo: { newPackageId: number; productId: number } | null];
  'calculate-upgrade-info': [newPackageId: number];
  'select-package': [packageId: number];
  'fetch-packages': [];
  'fetch-products': [];
  'show-upgrade-dialog': [show: boolean];
  'confirm-upgrade': [];
  'update:show-upgrade-dialog': [show: boolean];
  'close-upgrade-dialog': [];
  'return': [];
}>();

//state
import { ref,computed } from 'vue';
import MainUIBtns from './ui/mainUIBtns.vue';
const localSelectedPackage = ref<number | null>(null);

// Computed property to get the default package (first available package that's not the current one)
const defaultPackageId = computed(() => {
  if (!props.packages || props.packages.length <= 1) return null;
  
  // Find the first package that's not the current product's package
  const availablePackage = props.packages.find(pkg => pkg.id !== props.product.package_id);
  return availablePackage ? availablePackage.id : null;
});

// Don't auto-select packages - wait for user interaction
// This was causing the wrong package to be automatically selected

// Methods
const showUpgradeDialog = computed({
  get: () => props.showUpgradeDialog,
  set: (value) => emit('update:show-upgrade-dialog', value)
});

const confirmUpgrade = () => {
  emit('confirm-upgrade');
};

const handlePackageChange = () => {
  console.log('🎯 handlePackageChange triggered, localSelectedPackage:', localSelectedPackage.value);
  if (localSelectedPackage.value) {
    console.log('🚀 Emitting calculate-upgrade-info with:', localSelectedPackage.value);
    emit('calculate-upgrade-info', localSelectedPackage.value);
  }
};

const handleSecondPackageChange = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  const value = target.value === 'null' || target.value === '' ? null : Number(target.value);
  console.log('📦 ProductDetail handleSecondPackageChange - raw value:', target.value, 'parsed value:', value);
  localSelectedPackage.value = value;
  if (value) {
    console.log('🚀 Emitting calculate-upgrade-info with:', value);
    emit('calculate-upgrade-info', value);
  }
};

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

watch(localSelectedPackage, (newVal) => {
  console.log('📦 ProductDetail localSelectedPackage changed:', newVal);
  if (newVal !== null) {
    console.log('🔄 Emitting select-package with:', newVal);
    emit('select-package', newVal);
  }
});
</script>

<style scoped>
.product-detail {
  padding: 32px;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid #f1f5f9;
}

.header-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.product-title {
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
  line-height: 1.3;
}

.product-price {
  text-align: right;
  font-size: 28px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1;
}

.billing-term {
  font-size: 14px;
  color: #64748b;
  font-weight: 500;
}

.detail-pending-animation {
  margin-bottom: 32px;
  border-radius: 12px;
  overflow: hidden;
  min-height: 200px;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

@media (min-width: 768px) {
  .detail-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.detail-section {
  background: #f8fafc;
  border-radius: 12px;
  padding: 24px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 20px 0;
}

.info-grid {
  display: grid;
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 13px;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-value {
  font-size: 15px;
  color: #1e293b;
  font-weight: 600;
}

.description-section {
  background: #f8fafc;
  border-radius: 12px;
  padding: 24px;
}

.description-text {
  font-size: 15px;
  color: #475569;
  line-height: 1.6;
  margin: 0;
}

.actions-section {
  display: flex;
  gap: 12px;
  padding-top: 24px;
  border-top: 1px solid #f1f5f9;
  flex-wrap: wrap;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  gap: 8px;
}

.primary-btn {
  background: linear-gradient(135deg, #4285f4 0%, #3367d6 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

.primary-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(66, 133, 244, 0.4);
}

.secondary-btn {
  background: white;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.secondary-btn:hover {
  background-color: #f8fafc;
  border-color: #cbd5e1;
  transform: translateY(-1px);
}

.btn-icon {
  width: 18px;
  height: 18px;
}

@media (max-width: 640px) {
  .product-detail {
    padding: 20px;
  }
  
  .detail-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .product-price {
    text-align: left;
  }
  
  .actions-section {
    flex-direction: column;
  }
  
  .action-btn {
    justify-content: center;
  }
}

/* Modern Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-container {
  background: #00000026;
  border-radius: 24px;
  box-shadow: 
    0 25px 50px -12px rgba(0, 0, 0, 0.25),
    0 0 0 1px rgba(255, 255, 255, 0.1);
  max-width: 640px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  position: relative;
  color: white;
}

.modal-header {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 32px 32px 24px;
  border-bottom: 1px solid #f1f5f9;
  position: relative;
}

.header-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.upgrade-icon {
  width: 24px;
  height: 24px;
  color: #059669;
}

.downgrade-icon {
  width: 24px;
  height: 24px;
  color: #dc2626;
}

.header-icon:has(.upgrade-icon) {
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border: 1px solid #a7f3d0;
}

.header-icon:has(.downgrade-icon) {
  background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
  border: 1px solid #fca5a5;
}

.header-content {
  flex: 1;
}


.close-button {
  position: absolute;
  top: 24px;
  right: 24px;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  border: none;
  background: #f8fafc;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-button:hover {
  background: #e2e8f0;
  color: #475569;
}

.close-button svg {
  width: 20px;
  height: 20px;
}

.modal-content {
  padding: 0 32px 24px;
  overflow-y: auto;
  max-height: calc(90vh - 200px);
}

.package-comparison {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 24px;
  align-items: center;
  margin-bottom: 32px;
}

.package-card {
  text-align: center;
  padding: 24px;
  border-radius: 16px;
  border: 2px solid transparent;
  transition: all 0.3s ease;
}

.package-card.current {
  background: #f8fafc;
  border-color: #e2e8f0;
}

.package-card.new {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-color: #0ea5e9;
  box-shadow: 0 8px 25px -8px rgba(14, 165, 233, 0.3);
}

.package-label {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #64748b;
  margin-bottom: 8px;
}

.package-name {
  font-size: 20px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
}

.package-price {
  font-size: 24px;
  font-weight: 800;
  color: #0ea5e9;
}

.arrow-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4285f4 0%, #3367d6 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

.arrow-icon {
  width: 20px;
  height: 20px;
}

.billing-summary {
  background: #f8fafc;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
}

.summary-title {
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 16px 0;
}

.summary-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #e2e8f0;
}

.summary-item:last-child {
  border-bottom: none;
}

.summary-label {
  font-size: 15px;
  color: #475569;
  font-weight: 500;
}

.summary-value {
  font-size: 16px;
  font-weight: 700;
}

.summary-value.positive {
  color: #dc2626;
}

.summary-value.negative {
  color: #059669;
}

.summary-value.neutral {
  color: #64748b;
}

.important-notes {
  display: flex;
  gap: 16px;
  padding: 20px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 12px;
  border: 1px solid #bae6fd;
}

.note-icon {
  width: 24px;
  height: 24px;
  color: #0ea5e9;
  flex-shrink: 0;
  margin-top: 2px;
}

.note-icon svg {
  width: 100%;
  height: 100%;
}

.note-content {
  flex: 1;
}

.note-content p {
  font-size: 14px;
  color: #475569;
  line-height: 1.6;
  margin: 0 0 8px 0;
}

.note-content p:last-child {
  margin-bottom: 0;
}

.modal-actions {
  display: flex;
  gap: 12px;
  padding: 24px 32px 32px;
  border-top: 1px solid #f1f5f9;
  justify-content: flex-end;
}

.btn-secondary {
  padding: 12px 24px;
  border-radius: 12px;
  border: 2px solid #e2e8f0;
  background: white;
  color: #475569;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-secondary:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.btn-primary {
  padding: 12px 24px;
  border-radius: 12px;
  border: none;
  color: white;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.btn-primary.upgrade {
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
}

.btn-primary.downgrade {
  background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
}

.btn-icon {
  width: 16px;
  height: 16px;
}

/* Modal Animation */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.8) translateY(20px);
  opacity: 0;
}

/* Responsive Design */
@media (max-width: 768px) {
  .modal-overlay {
    padding: 16px;
  }
  
  .modal-container {
    border-radius: 20px;
  }
  
  .modal-header {
    padding: 24px 24px 20px;
  }
  
  .modal-content {
    padding: 0 24px 20px;
  }
  
  .modal-actions {
    padding: 20px 24px 24px;
    flex-direction: column;
  }
  
  .package-comparison {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .arrow-container {
    transform: rotate(90deg);
  }
  
  .modal-title {
    font-size: 20px;
  }
  
  .package-card {
    padding: 20px;
  }
  
  .billing-summary {
    padding: 20px;
  }
}

/* Modal Overlay */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

/* Modal Container */
.modal-container {
   background: #00000026;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  max-width: 480px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
}

/* Modal Header */
.modal-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  position: relative;
}

.header-icon-container {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.header-icon {
  width: 20px;
  height: 20px;
}

.header-icon.upgrade {
  color: #059669;
}

.header-icon.downgrade {
  color: #dc2626;
}

.header-content {
  flex: 1;
  margin-top: 2px;
}


.modal-title {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
  margin: 0 0 8px 0;
  line-height: 1.2;
}

.modal-subtitle {
  font-size: 16px;
  color: #ffffff;
  margin: 0;
  line-height: 1.5;
}
.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #f3f4f6;
  color: #374151;
}

.close-icon {
  width: 16px;
  height: 16px;
}

/* Modal Content */
.modal-content {
  padding: 1.5rem;
  overflow-y: auto;
  max-height: calc(90vh - 180px);
}

/* Package Comparison */
.package-comparison {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 1rem;
  align-items: center;
  margin-bottom: 1.5rem;
}

.package-card {
  text-align: center;
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
  min-height: 100px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.package-card.new {
  background: white;
  border-color: #3b82f6;
  box-shadow: 0 1px 3px 0 rgba(59, 130, 246, 0.1), 0 1px 2px 0 rgba(59, 130, 246, 0.06);
}

.package-badge {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
  margin-bottom: 0.5rem;
}

.package-name {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.25rem;
  line-height: 1.3;
}

.package-price {
  font-size: 16px;
  font-weight: 700;
  color: #3b82f6;
}

.arrow-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #3b82f6;
  color: white;
}

.arrow-icon {
  width: 16px;
  height: 16px;
}

/* Billing Summary */
.billing-summary {
  margin-bottom: 1.5rem;
}

.summary-title {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 1rem 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.summary-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
}

.summary-label {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
}

.summary-value {
  font-size: 14px;
  font-weight: 600;
}

/* Important Notes */
.important-notes {
  display: flex;
  gap: 0.75rem;
  padding: 1rem;
  background: #eff6ff;
  border-radius: 8px;
  border: 1px solid #bfdbfe;
}

.note-icon {
  width: 16px;
  height: 16px;
  color: #3b82f6;
  flex-shrink: 0;
  margin-top: 2px;
}

.note-content {
  flex: 1;
}

.note-text {
  font-size: 13px;
  color: #374151;
  line-height: 1.4;
  margin: 0 0 0.25rem 0;
}

.note-text:last-child {
  margin-bottom: 0;
}

/* Modal Actions */
.modal-actions {
  display: flex;
  gap: 0.75rem;
  padding: 1.5rem;
  border-top: 1px solid #e5e7eb;
  justify-content: flex-end;
}

.btn-secondary {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  background: white;
  color: #374151;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background: #f9fafb;
  border-color: #9ca3af;
}

.btn-primary {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-upgrade {
  background: #059669;
}

.btn-upgrade:hover {
  background: #047857;
}

.btn-downgrade {
  background: #dc2626;
}

.btn-downgrade:hover {
  background: #b91c1c;
}

/* Modal Animation */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}

/* Responsive Design */
@media (max-width: 640px) {
  .modal-container {
    margin: 1rem;
  }
  
  .modal-header {
    padding: 1.25rem;
  }
  
  .modal-content {
    padding: 1.25rem;
  }
  
  .package-comparison {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  
  .arrow-container {
    transform: rotate(90deg);
    margin: 0.5rem 0;
  }
  
  .modal-actions {
    padding: 1.25rem;
    flex-direction: column;
  }
  
  .btn-secondary,
  .btn-primary {
    width: 100%;
    justify-content: center;
  }
}
</style>