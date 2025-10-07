<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue';
import { get, post } from '@/services/api';
import { useRouter } from 'vue-router';

// Child components (adjust paths if different in your project)
import ProductCard from '@/components/ProductCard.vue';
import ProductDetail from '@/components/ProductDetail.vue';
import ProductBadge from '@/components/ProductBadge.vue';
import EmptyState from '@/components/EmptyState.vue';
import mainUIBtns from '@/components/ui/mainUIBtns.vue';
import { navigateTo } from "@/services/navigate"

// Initialize router
const router = useRouter();
// ---- Types ----
interface Package {
  id: number;
  name: string;
  price: {
    monthly: number;
    annual: number;
    [key: string]: number;
  };
}

interface Product {
  id: number;
  name: string;
  status: string;
  price?: number;
  recurring_amount?: string;
  server_type?: 'cpanel' | 'plesk' | 'cyberpanel';
  package_id?: number | null;
  billingterm?: string | null;
  next_billing_date?: string | null;
}

interface ProductStats {
  active: number;
  pending: number;
  totalValue: number;
}

// ---- State ----
const products = ref<Product[]>([]);
const selectedProduct = ref<Product | null>(null);
const awaitingApi = ref(false);
const showStats = ref(true);
const showUpgradeDialog = ref(false);
const packages = ref<Package[]>([]);
const selectedPackageId = ref<number | null>(null);
const pollingInterval = ref<ReturnType<typeof setInterval> | null>(null);
const upgradeInfo = ref<{
  isUpgrade: boolean;
  newPackage: Package;
  priceDifference: number;
  proratedAmount: number;
} | null>(null);
const apiError = ref(false);

// ---- Computed Stats ----
const productStats = computed<ProductStats>(() => ({
  active: products.value.filter(p => p.status?.toLowerCase() === 'active').length,
  pending: products.value.filter(p => p.status?.toLowerCase() === 'pending').length,
  totalValue: products.value.reduce((sum, product) => {
    // Avoid mixing ?? with || (compiler warning) and handle NaN safely
    let value = 0;
    if (product.price != null) {
      value = product.price;
    } else if (product.recurring_amount) {
      const parsed = parseFloat(product.recurring_amount);
      value = isNaN(parsed) ? 0 : parsed;
    }
    return sum + value;
  }, 0)
}));

const returnToProducts = () => { 
  
  
  
  selectedProduct.value = null; 

};

// ---- Lifecycle ----
onMounted(async () => {
  try {
    await fetchProducts();
    await fetchPackages();

    // Unconditional one-time fetch after 5s
    setTimeout(async () => {
      await fetchProducts();

      // Conditional every 10s if any product is pending
      pollingInterval.value = setInterval(async () => {
        const hasPending = products.value.some(
          p => p.status && p.status.toLowerCase() === 'pending'
        );
        if (hasPending) {
          await fetchProducts();
        } else if (pollingInterval.value) {
          clearInterval(pollingInterval.value);
          pollingInterval.value = null;
        }
      }, 10000);
    }, 5000);
  } catch (e) {
    console.error('Initialization failed:', e);
  }
});

onBeforeUnmount(() => {
  if (pollingInterval.value) {
    clearInterval(pollingInterval.value);
    pollingInterval.value = null;
  }
});

// ---- Methods ----
const formatCurrency = (amount: number | string | undefined) => {
  if (amount === undefined) return 'N/A';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
};

const calculateUpgradeInfo = (newPackageId: number) => {
  console.log('🔍 calculateUpgradeInfo called with newPackageId:', newPackageId);
  console.log('📦 selectedProduct:', selectedProduct.value);
  console.log('📋 packages available:', packages.value);
  
  if (!selectedProduct.value || selectedProduct.value.package_id == null) {
    console.log('❌ No selected product or package_id is null');
    upgradeInfo.value = null;
    showUpgradeDialog.value = false;
    return;
  }

  const currentPackage = packages.value.find(p => p.id === selectedProduct.value!.package_id);
  const newPackage = packages.value.find(p => p.id === newPackageId);

  console.log('📦 currentPackage found:', currentPackage);
  console.log('📦 newPackage found:', newPackage);
  console.log('🔍 Looking for newPackageId:', newPackageId, 'in packages:', packages.value.map(p => ({ id: p.id, name: p.name })));

  if (!currentPackage || !newPackage || currentPackage.id === newPackage.id) {
    console.log('❌ Invalid package selection or same package selected');
    console.log('❌ currentPackage:', currentPackage?.id, currentPackage?.name);
    console.log('❌ newPackage:', newPackage?.id, newPackage?.name);
    upgradeInfo.value = null;
    showUpgradeDialog.value = false;
    return;
  }

  const billingTerm = (selectedProduct.value.billingterm || '').toLowerCase();
  const isAnnual = billingTerm.includes('annual') || billingTerm.includes('year');

  const currentPrice = isAnnual ? currentPackage.price.annual : currentPackage.price.monthly;
  const newPrice = isAnnual ? newPackage.price.annual : newPackage.price.monthly;

  let daysRemaining = 0;
  if (selectedProduct.value.next_billing_date) {
    const msDiff = new Date(selectedProduct.value.next_billing_date).getTime() - Date.now();
    if (msDiff > 0) daysRemaining = Math.floor(msDiff / 86400000);
  }

  const proratedAmount = daysRemaining > 0
    ? ((newPrice - currentPrice) / (isAnnual ? 365 : 30)) * daysRemaining
    : 0;

  upgradeInfo.value = {
    newPackage,
    isUpgrade: newPrice > currentPrice,
    priceDifference: newPrice - currentPrice,
    proratedAmount
  };
  
  console.log('✅ upgradeInfo calculated:', upgradeInfo.value);
  console.log('💰 Price difference:', newPrice - currentPrice);
  console.log('📅 Prorated amount:', proratedAmount);
  console.log('🆔 FINAL - newPackage.id that will be sent:', newPackage.id);
  console.log('🆔 FINAL - newPackage.name that will be sent:', newPackage.name);
  
  showUpgradeDialog.value = true;
  console.log('🔔 Setting showUpgradeDialog to true:', showUpgradeDialog.value);
};

const confirmUpgrade = async () => {
  if (!upgradeInfo.value || !selectedProduct.value) return;
  
  console.log('🔥 CONFIRM UPGRADE DEBUG:');
  console.log('📦 upgradeInfo.value.newPackage:', upgradeInfo.value.newPackage);
  console.log('📦 upgradeInfo.value.newPackage.id:', upgradeInfo.value.newPackage.id);
  console.log('📦 upgradeInfo.value.newPackage.name:', upgradeInfo.value.newPackage.name);
  console.log('📦 selectedProduct.value.id:', selectedProduct.value.id);
  
  try {
    awaitingApi.value = true;
    
    const requestPayload = {
      new_package_id: upgradeInfo.value.newPackage.id
    };
    console.log('🚀 Sending API request with payload:', requestPayload);
    
    const response = await post(`api/services/${selectedProduct.value.id}/upgrade-package/`, requestPayload);
    
    console.log('✅ API response:', response);
    
    showUpgradeDialog.value = false;
    
    if (response.status === 'completed') {
      alert(`Package ${upgradeInfo.value.isUpgrade ? 'upgrade' : 'downgrade'} completed successfully!`);
      // Refresh the products list to show updated status
      await fetchProducts();
    } else if (response.status === 'pending_payment' && response.invoice_number) {
      // Redirect to invoice page for payment
      alert(`Package ${upgradeInfo.value.isUpgrade ? 'upgrade' : 'downgrade'} request submitted. Redirecting to invoice...`);
      router.push(`/invoice/${response.invoice_number}`);
    } else {
      alert(`Package ${upgradeInfo.value.isUpgrade ? 'upgrade' : 'downgrade'} request submitted. You will be invoiced $${response.upgrade_amount.toFixed(2)}.`);
      // Refresh the products list to show updated status
      await fetchProducts();
    }
    
  } catch (error: any) {
    console.error('Upgrade request failed:', error);
    const errorMessage = error.response?.data?.error || 'Failed to process upgrade request';
    alert(`Error: ${errorMessage}`);
  } finally {
    awaitingApi.value = false;
  }
};

const fetchPackages = async () => {
  try {
    const response = await get('api/packages/');
    packages.value = Array.isArray(response) ? response : [];
  } catch (e) {
    console.error('Failed to fetch packages:', e);
  }
};

const fetchProducts = async () => {
  try {
    awaitingApi.value = true;
    const response = await get('api/product-list/');
    products.value = Array.isArray(response) ? response : [];
  } catch (e) {
    console.error('Failed to fetch products:', e);
    apiError.value = true;
  } finally {
    awaitingApi.value = false;
  }
};

const selectProduct = (product: Product) => { selectedProduct.value = product; };

const generateCpanelLoginUrl = async (serviceID: number) => {
  const response = await get(`api/generate-cpanel-login-url/${serviceID}/`);
  if (response?.cpanel_login_url) return response.cpanel_login_url;
  throw new Error('cPanel login URL not found.');
};

const generatePleskLoginUrl = async (serviceID: number) => {
  const response = await get(`api/generate-plesk-login-url/${serviceID}/`);
  if (response?.plesk_login_url) return response.plesk_login_url;
  throw new Error('Plesk login URL not found.');
};

const generateCyberPanelLoginUrl = async (serviceID: number) => {
  const response = await get(`api/generate-cyberpanel-login-url/${serviceID}/`);
  if (response?.cyberpanel_login_url) {
    // Show username info if available
    if (response.username) {
      alert(`CyberPanel Login Info:\nURL: ${response.cyberpanel_login_url}\nUsername: ${response.username}\n\nYou will be redirected to the login page. Please use your CyberPanel username and password to log in.`);
    }
    return response.cyberpanel_login_url;
  }
  throw new Error('CyberPanel login URL not found.');
};

const loginToControlPanel = async (product: Product) => {
  if (!product.server_type) {
    alert('This service does not have a control panel.');
    return;
  }
  awaitingApi.value = true;
  try {
    let url: string;
    
    if (product.server_type === 'cpanel') {
      url = await generateCpanelLoginUrl(product.id);
    } else if (product.server_type === 'plesk') {
      url = await generatePleskLoginUrl(product.id);
    } else if (product.server_type === 'cyberpanel') {
      url = await generateCyberPanelLoginUrl(product.id);
    } else {
      throw new Error(`Unsupported server type: ${product.server_type}`);
    }
    
    window.open(url, '_blank');
  } catch (e: any) {
    alert(e?.message || 'Failed to generate login link.');
  } finally {
    awaitingApi.value = false;
  }
};

// ---- Watchers ----
watch(selectedPackageId, (newVal) => {
  console.log('👀 selectedPackageId watcher triggered:', newVal);
  if (newVal !== null) {
    console.log('🚀 Calling calculateUpgradeInfo with:', newVal);
    calculateUpgradeInfo(newVal);
  }
});
</script>

<template>
  <div class="space-y-6 ml-4 mr-4 mb-8 relative p-4 bg-white rounded-lg shadow">


    <!-- Stats -->
    <div v-if="showStats" class="flex gap-4">
      <span v-for="key in ['Active', 'Pending']" :key="key" class="flex items-center gap-1">
        <ProductBadge
          v-if="productStats[key.toLowerCase()] > 0"
          :status="key"
        />
        <span v-if="productStats[key.toLowerCase()] > 0">
          {{ productStats[key.toLowerCase()] }}
        </span>
      </span>
    </div>

    <hr class="border-t border-gray-200" />

    <!-- Product list -->
    <div v-if="!selectedProduct">
      <ProductCard
        v-for="p in products"
        :key="p.id"
        :product="p"
        @click="selectProduct(p)"
        @extend="loginToControlPanel(p)"
        @control-panel="loginToControlPanel(p)"
      />
    </div>

    <!-- Detail view -->
    <div v-else>
      <mainUIBtns class="ml-4" v-if="selectedProduct" variant="standard" size="small" @click="returnToProducts">
      Back To Products
      </mainUIBtns>
      <br>
      <br>

      <ProductDetail
      :product="selectedProduct"
      :packages="packages"
      :selectedProduct="selectedProduct"
      :upgrade-info="upgradeInfo"
      :show-upgrade-dialog="showUpgradeDialog"
      @update:show-upgrade-dialog="showUpgradeDialog = $event"
      :selectedPackageId="selectedPackageId"
      @select-package="(id: number) => {
        console.log('🎯 HostingServices received select-package event:', id);
        selectedPackageId = id;
      }"
      @calculate-upgrade-info="(id: number) => {
        console.log('🎯 HostingServices received calculate-upgrade-info event:', id);
        calculateUpgradeInfo(id);
      }"
      @confirm-upgrade="confirmUpgrade"
      />
      
      Debug info for HostingServices
      <!-- <div style="position: fixed; top: 100px; right: 10px; background: lightblue; padding: 10px; z-index: 9999; font-size: 12px;">
        <strong>HostingServices Debug:</strong><br>
        selectedPackageId: {{ selectedPackageId }}<br>
        showUpgradeDialog: {{ showUpgradeDialog }}<br>
        upgradeInfo: {{ !!upgradeInfo }}<br>
        packages.length: {{ packages.length }}
      </div> -->
    </div>

    <!-- Empty state -->
    <EmptyState v-if="!awaitingApi && products.length === 0" 
    
    @add-product="navigateTo('/add-services')"

    />

    <!-- Loading overlay -->
    <div v-if="awaitingApi" class="pending-animation-overlay">
      <div class="pending-overlay-content"></div>
    </div>

    <!-- Error -->
    <div v-if="apiError" class="text-red-600 text-sm">
      Failed to load products. Please retry.
    </div>
  </div>
</template>

<style scoped>
.pending-animation-overlay {
  position: fixed;
  inset: 0;
  background: rgba(255,255,255,0.65);
  display:flex;
  align-items:center;
  justify-content:center;
  z-index:1000;
}
</style>