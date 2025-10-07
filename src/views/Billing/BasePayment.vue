<template>

  <div v-if="stripeError" class="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded relative"
    role="alert">
    <strong class="font-bold">Information!</strong>
    <span class="block sm:inline">{{ stripeError }}</span>
    <span class="absolute top-0 bottom-0 right-0 px-4 py-3">
  <svg @click="stripeError = null" class="fill-current h-6 w-6 text-blue-500" role="button" xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20">
        <title>Close</title>
        <path
          d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15L6.147 6.849a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z" />
      </svg>
    </span>
  </div>
  <div class="payment-method-section">
    <label class="section-label">Select payment method</label>
    <div class="payment-processor-grid">
      <div v-for="processor in enabledPaymentProcessors" :key="processor.name" class="payment-processor-card">
        <input type="radio" :id="processor.name" :value="processor.name" v-model="selectedProcessor"
          class="payment-processor-input">
        <label :for="processor.name" class="payment-processor-label">
          <img :src="getProcessorImage(processor.name)" class="processor-logo">
          <span class="processor-name">
            {{ processor.display_name }}
          </span>
        </label>
      </div>
    </div>
  </div>

  <Loader :isLoading="stripeLoading" />
  <!-- AccountBalance Payment Section -->
  <div v-if="isAccountBalance">
    <div class="account-balance-section">
      <Loader :isLoading="accountBalanceLoading" />
      
      <div v-if="accountBalanceError" class="error-message">
        {{ accountBalanceError }}
        <button @click="fetchAccountBalance" class="retry-button">Retry</button>
      </div>

      <div v-if="accountBalanceInfo" class="balance-info">
        <div class="balance-display">
          <span class="balance-label">Current Balance:</span>
          <span class="balance-amount">${{ accountBalanceInfo.balance.toFixed(2) }}</span>
        </div>
        
        <div v-if="paymentAmount > 0" class="payment-summary">
          <div class="payment-row">
            <span>Payment Amount:</span>
            <span>${{ paymentAmount.toFixed(2) }}</span>
          </div>
          <div v-if="accountBalanceInfo.balance >= paymentAmount" class="payment-row remaining-balance">
            <span>Remaining Balance:</span>
            <span>${{ (accountBalanceInfo.balance - paymentAmount).toFixed(2) }}</span>
          </div>
          <div v-else class="payment-row insufficient-funds">
            <span>Insufficient Funds:</span>
            <span>Need additional ${{ (paymentAmount - accountBalanceInfo.balance).toFixed(2) }}</span>
          </div>
        </div>

        <button 
          @click="handleAccountBalanceSubmit"
          :disabled="accountBalanceLoading || !accountBalanceInfo || (paymentAmount > 0 && accountBalanceInfo.balance < paymentAmount)"
          class="primary-button account-balance-button"
        >
          <span v-if="accountBalanceLoading">Processing...</span>
          <span v-else-if="paymentAmount > 0 && accountBalanceInfo.balance < paymentAmount">
            Insufficient Balance
          </span>
          <span v-else>Pay with AccountBalance</span>
        </button>
      </div>
    </div>
  </div>

  <div v-show="isPaypal">
    <!-- Show approval URL notice if available -->
    <div v-if="paymentContext?.paypal?.approval_url" class="approval-notice">
      <p><strong>PayPal Approval Required</strong></p>
      <p>This payment requires PayPal approval. Click the button below to proceed to PayPal.</p>
        <button 
          @click="handlePayPalApproval"
          class="primary-button paypal-approval-button"
        >
          Continue to PayPal
        </button>
    </div>
    
    <!-- Regular PayPal buttons for payments without approval URLs -->
    <div v-else>
      <select
        class="appearance-none mb-2 bg-white border border-gray-300 text-gray-700 py-2 px-4 pr-8 rounded-md shadow-sm focus:outline-none focus:ring focus:ring-blue-200 hover:border-blue-400"
        id="paypal-payment-type-checkout" v-model="paymentType">

        <option 
        v-if="paymentContext?.paypal?.paypal_plan_id"
        value="subscription">
          Subscription
        </option>

        <option value="one_time">One-Time Payment</option>

      </select>
      <div id="paypal-button-container"></div>
    </div>
  </div>
  <!-- Common payment UI elements -->
  <div v-if="isStripe">
    <!-- Hidden address element for Stripe -->
    <div  id="address-element"></div>
    <div id="payment-element"></div>
    <br>

    <button 
  @click="handleSubmit"
  :disabled="stripeLoading"
  class="primary-button"
>
  <span v-if="stripeLoading">Processing...</span>
  <span v-else>Pay Now</span>
</button>
  </div>



</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed, nextTick } from 'vue';
import { usePayment } from '../Checkout/composables/usePayment';
import Loader from '../../components/ui/Loader.vue';
import { Country } from 'country-state-city';
import ActBalanceIcon from '@/icons/account-balance.png'

interface CheckoutModel {
  payment: {
    method: string;
    savedPaymentId: string | null;
  };
  billing: BillingAddress;
  shipping: any;
  account: any;
}

interface BillingAddress {
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  country: string;
  state: string;
  zipCode: string;
  phone: string;
}

const props = defineProps({
  sourceType: { type: String as () => 'checkout' | 'invoice' | string, required: true }, // 'checkout' or 'invoice'
  sourceId: { type: [String, Number], required: true }, // basket_id or invoice_number
  billingAddress: { type: Object, default: null },
  invoiceNumber: { type: String, required: false },
  processor: { type: String, required: true },
  modelValue: {
    type: Object as () => CheckoutModel,
    required: true,
    default: () => ({
      payment: {
        method: 'stripe',
        savedPaymentId: null
      },
      billing: {
        firstName: '',
        lastName: '',
        address1: '',
        address2: '',
        city: '',
        country: '',
        state: '',
        zipCode: '',
        phone: ''
      },
      shipping: {},
      account: {}
    })
  }

});

const countries = computed(() => {
  return Country.getAllCountries().map(c => ({
    name: c.name,
    isoCode: c.isoCode
  }));
});

const billingAddressForStripe = computed(() => {
  // Get billing data from localStorage as fallback
  const checkoutData = localStorage.getItem('checkoutFormData');
  let localStorageBilling: BillingAddress | null = null;
  
  if (checkoutData) {
    try {
      const parsedData = JSON.parse(checkoutData);
      localStorageBilling = parsedData.billing;
    } catch (e) {
      console.warn('Failed to parse checkoutFormData from localStorage:', e);
    }
  }

  // Priority: 1. billingAddress prop, 2. modelValue.billing, 3. localStorage billing
  const propBilling = props.billingAddress;
  const modelBilling = props.modelValue?.billing;
  
  const billingData = {
    firstName: propBilling?.firstName || modelBilling?.firstName || localStorageBilling?.firstName || '',
    lastName: propBilling?.lastName || modelBilling?.lastName || localStorageBilling?.lastName || '',
    address1: propBilling?.address1 || modelBilling?.address1 || localStorageBilling?.address1 || '',
    address2: propBilling?.address2 || modelBilling?.address2 || localStorageBilling?.address2 || '',
    city: propBilling?.city || modelBilling?.city || localStorageBilling?.city || '',
    country: propBilling?.country || modelBilling?.country || localStorageBilling?.country || '',
    state: propBilling?.state || modelBilling?.state || localStorageBilling?.state || '',
    zipCode: propBilling?.zipCode || modelBilling?.zipCode || localStorageBilling?.zipCode || '',
    phone: propBilling?.phone || modelBilling?.phone || localStorageBilling?.phone || ''
  };

  // Find country info for ISO code conversion
  const selectedCountry = countries.value.find(c => c.name === billingData.country);
  const countryCode = selectedCountry?.isoCode || billingData.country || 'US';

  console.log('billingAddressForStripe computed:', {
    propBillingData: propBilling,
    modelBillingData: modelBilling,
    localStorageData: localStorageBilling,
    finalBillingData: billingData,
    countryCode
  });

  return {
    name: `${billingData.firstName} ${billingData.lastName}`.trim(),
    address: {
      line1: billingData.address1,
      line2: billingData.address2,
      city: billingData.city,
      state: billingData.state,
      postal_code: billingData.zipCode,
      country: countryCode,
    },
    phone: billingData.phone
  };
});

const normalizeProcessorName = (value?: string | null) => (value ?? '').toString().replace(/[\s_-]/g, '').toLowerCase();
const selectedProcessor = ref<string>(props.processor ?? 'Stripe');
const normalizedProcessor = computed(() => normalizeProcessorName(selectedProcessor.value));

const showAddress = ref(false);

// Computed helpers for template conditions
const isStripe = computed(() => normalizedProcessor.value === 'stripe');
const isPaypal = computed(() => normalizedProcessor.value === 'paypal');
const isAccountBalance = computed(() => normalizedProcessor.value === 'accountbalance');

// Safely compute payment amount from context if present
const paymentAmount = computed<number>(() => {
  const anyContext: any = paymentContext.value as any;
  const amt = anyContext?.total_amount || anyContext?.invoice?.total_amount;
  const num = typeof amt === 'string' ? parseFloat(amt) : typeof amt === 'number' ? amt : 0;
  return isNaN(num) ? 0 : num;
});

const emit = defineEmits(['update:processorChange','paymentSuccess']);

const {
  initializeStripe,
  initializePaypal,
  uninitializePaypal,
  paymentProcessors,
  submitStripePayment,
  submitAccountBalancePayment,
  prepareCheckout,
  paymentContext,
  stripeLoading,
  stripeError,
  handleOrderSubmission, 
  fetchPaymentProcessors,
  fetchPaymentMethods,
  fetchAccountBalanceInfo,
  invalidateAccountBalanceCache,
  verifyPayment,

  reservedContext
} = usePayment();



const paymentType = ref<'subscription' | 'one_time'>('subscription');
const accountBalanceInfo = ref<any>(null);
const accountBalanceLoading = ref(false);
const accountBalanceError = ref('');

const enabledPaymentProcessors = computed(() => {
  // Filter out duplicates by ensuring AccountBalance is only included once
  const processors = paymentProcessors.value || [];
  const uniqueProcessors = [];
  const seenNames = new Set();
  
  for (const processor of processors) {
    if (!seenNames.has(processor.name)) {
      seenNames.add(processor.name);
      uniqueProcessors.push(processor);
    }
  }
  
  return uniqueProcessors;
});

watch(
  () => props.processor,
  (value) => {
    if (value && value !== selectedProcessor.value) {
      selectedProcessor.value = value as string;
    }
  }
);

// Initialize payment based on source
const initializePayment = async () => {
  await prepareCheckout({
    [props.sourceType === 'invoice' ? 'invoice_number' : 'basket_id']: props.sourceId
  });

  const processorKey = normalizedProcessor.value;

  if (processorKey === 'stripe' && paymentContext.value?.stripe) {
    console.log(`running ${selectedProcessor.value} initializePayment`)
    // Wait for DOM to be ready before initializing Stripe
    await nextTick();
    // Add a small delay to ensure the payment element is rendered
    setTimeout(async () => {
      const paymentElement = document.getElementById('payment-element');
      if (paymentElement && paymentContext.value?.stripe) {
        await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
      } else {
        console.warn('Payment element not found, retrying...');
        // Retry after another small delay
        setTimeout(async () => {
          if (paymentContext.value?.stripe) {
            await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
          }
        }, 200);
      }
    }, 100);
  } else if (processorKey === 'accountbalance') {
    await fetchAccountBalance();
  } else if (processorKey === 'paypal' && paymentContext.value?.paypal) {
    await uninitializePaypal();
    await initializePaypal(
      paymentContext.value.paypal as any,
      paymentType.value,
      { type: (props.sourceType as 'checkout' | 'invoice'), id: props.sourceId as any }
    );
  }
};

// Fetch account balance information
const fetchAccountBalance = async (forceOrEvent: boolean | Event = false) => {
  const force = typeof forceOrEvent === 'boolean' ? forceOrEvent : false;
  try {
    accountBalanceLoading.value = true;
    accountBalanceError.value = '';
  accountBalanceInfo.value = await fetchAccountBalanceInfo(force);
  } catch (error) {
    console.error('Error fetching account balance:', error);
    accountBalanceError.value = 'Failed to load account balance information';
  } finally {
    accountBalanceLoading.value = false;
  }
};

// Handle account balance payment submission
const handleAccountBalanceSubmit = async () => {
  if (normalizedProcessor.value !== 'accountbalance') return;

  try {
    accountBalanceLoading.value = true;
    accountBalanceError.value = '';

    let orderNumber: string | null = null;
    
    // For checkout flow, submit order first
    if (props.sourceType === 'checkout') {
      orderNumber = await handleOrderSubmission();
      if (!orderNumber) return;
      console.log('Order submission result:', orderNumber);
    }

    // Submit account balance payment
    const result = await submitAccountBalancePayment(
  props.sourceType === 'checkout' ? (orderNumber ?? undefined) : undefined,
      props.sourceType === 'invoice' ? String(props.sourceId) : undefined
    );

    if (result.success) {
      emit('paymentSuccess');
      // Refresh balance info
      invalidateAccountBalanceCache();
      await fetchAccountBalance(true);
    } else {
      accountBalanceError.value = result.error || 'Payment failed';
    }
  } catch (error) {
    console.error('Account balance payment error:', error);
    accountBalanceError.value = 'An unexpected error occurred';
  } finally {
    accountBalanceLoading.value = false;
  }
};

// Handle PayPal approval URL redirect
const handlePayPalApproval = () => {
  if (paymentContext.value?.paypal?.approval_url) {
    window.location.href = paymentContext.value.paypal.approval_url;
  }
};

const handleSubmit = async () => {
  if (normalizedProcessor.value !== 'stripe') return;

  try {
    stripeLoading.value = true;
    
    // For checkout flow (orders), we need to submit the order first
    if (props.sourceType === 'checkout') {
      const orderNumber = await handleOrderSubmission();
      if (!orderNumber) return;

      const { success, error } = await submitStripePayment(orderNumber);
      if (success) {
        emit('paymentSuccess');
      } else if (error) {
        stripeError.value = error;
      }
    } 
    // For invoices, we can process directly
    else {
  const { success, error } = await submitStripePayment(undefined, String(props.sourceId));
      if (success) {
        emit('paymentSuccess');
        
      } else if (error) {
        stripeError.value = error;
      }
    }
  } catch (error) {
    stripeError.value = 'An unexpected error occurred';
    console.error('Payment error:', error);
  } finally {
    stripeLoading.value = false;
  }
};


const getProcessorImage = (name: string) => {
  const normalizedName = name.toLowerCase().replace('_', '');
  const images: Record<string, string> = {
    'paypal': 'https://www.paypalobjects.com/webstatic/mktg/Logo/pp-logo-100px.png',
    'stripe': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Credit_card.svg',
    'accountbalance': ActBalanceIcon
  };
  return images[normalizedName] || '/images/default-payment.png';
};

watch(selectedProcessor, async (newProcessor, previousProcessor) => {
  if (newProcessor !== previousProcessor) {
    emit('update:processorChange', newProcessor);
  }

  const processorKey = normalizeProcessorName(newProcessor);

  if (processorKey === 'stripe' && paymentContext.value?.stripe) {
    await nextTick();
    setTimeout(async () => {
      const paymentElement = document.getElementById('payment-element');
      if (paymentElement && paymentContext.value?.stripe) {
        await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
      } else {
        console.warn('Payment element not found during processor switch, retrying...');
        setTimeout(async () => {
          if (paymentContext.value?.stripe) {
            await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
          }
        }, 200);
      }
    }, 100);
  } else if (processorKey === 'accountbalance') {
    await fetchAccountBalance();
  } else if (processorKey === 'paypal' && paymentContext.value?.paypal) {
    console.log('Switching to Paypal processor with context:', paymentContext.value);
    paymentType.value = paymentContext.value.paypal.paypal_plan_id ? 'subscription' : 'one_time';
    await uninitializePaypal();
    await initializePaypal(
      paymentContext.value.paypal,
      paymentType.value,
      { 
        type: (props.sourceType as 'checkout' | 'invoice'),
        id: props.sourceId as any
      }
    );
  }
});

watch(paymentType, (newType) => {
  if (paymentContext.value?.paypal && normalizedProcessor.value === 'paypal') {
    initializePaypal(
      paymentContext.value.paypal,
      newType,
      { 
        type: (props.sourceType as 'checkout' | 'invoice'), 
        id: props.sourceId as any
      }
    );
  }
});

watch(() => props.modelValue.billing, async (newBilling) => {
  if (normalizedProcessor.value === 'stripe' && 
      paymentContext.value?.stripe && 
      Object.values(newBilling).some(val => val)) {
    // Wait for DOM to be ready before initializing Stripe
    await nextTick();
    setTimeout(async () => {
      const paymentElement = document.getElementById('payment-element');
      if (paymentElement && paymentContext.value?.stripe) {
        await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
      }
    }, 100);
  }
}, { deep: true, immediate: true });

onMounted(async () => {
  await fetchPaymentProcessors();
  
  // Set default processor to the first enabled one if none selected
  if (!selectedProcessor.value || selectedProcessor.value === 'Stripe') {
    if (enabledPaymentProcessors.value.length > 0) {
      selectedProcessor.value = enabledPaymentProcessors.value[0].name;
    } else {
      selectedProcessor.value = 'Stripe'; // fallback
    }
  }
  
  await initializePayment(); // This already calls initializeStripe with billing address
  await fetchPaymentMethods();
  emit('update:processorChange', selectedProcessor.value);
});
</script>

<style scoped>
.payment-step-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px;
  font-family: 'Roboto', sans-serif;
  color: #202124;
}

.payment-header {
  margin-bottom: 32px;
  position: relative;
}

.payment-title {
  font-size: 24px;
  font-weight: 500;
  color: #202124;
  margin-bottom: 8px;
}

.payment-status {
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  margin-top: 8px;
}

.payment-status.processing {
  background-color: #e8f0fe;
  color: #1a73e8;
}

.payment-status.success {
  background-color: #e6f4ea;
  color: #188038;
}

.payment-status.failed {
  background-color: #fce8e6;
  color: #d93025;
}

.section-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #5f6368;
  margin-bottom: 8px;
}

.payment-method-section {
  margin-bottom: 32px;
}

.payment-processor-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.payment-processor-card {
  position: relative;
}

.payment-processor-input {
  position: absolute;
  opacity: 0;
}

.payment-processor-label {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #dadce0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.payment-processor-input:checked+.payment-processor-label {
  border-color: #1a73e8;
  background-color: #e8f0fe;
}

.payment-processor-input:disabled+.payment-processor-label {
  opacity: 0.7;
  cursor: not-allowed;
}

.processor-logo {
  height: 24px;
  width: auto;
  margin-right: 12px;
}

.processor-name {
  font-size: 14px;
  font-weight: 500;
}

.address-element,
.creditcard-element {
  padding: 12px;
  border: 1px solid #dadce0;
  border-radius: 8px;
  margin-bottom: 16px;
  min-height: 60px;
}

.address-element {
  margin-bottom: 16px;
}

.paypal-section {
  margin-bottom: 32px;
}

.payment-type-select {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #dadce0;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 16px;
  background-color: white;
}

.payment-type-select:disabled {
  background-color: #f8f9fa;
}



.terms-and-actions {
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid #dadce0;
}

.terms-agreement {
  display: flex;
  align-items: flex-start;
  margin-bottom: 24px;
}

.terms-checkbox {
  margin-right: 12px;
  margin-top: 2px;
}

.terms-label {
  font-size: 14px;
  color: #5f6368;
}

.terms-link {
  color: #1a73e8;
  text-decoration: none;
}

.terms-link:hover {
  text-decoration: underline;
}

.action-buttons {
  display: flex;
  justify-content: space-between;
}

.primary-button {
  background-color: #1a73e8;
  color: white;
  padding: 12px 24px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.primary-button:hover:not(:disabled) {
  background-color: #1765cc;
}

.primary-button:disabled {
  background-color: #f1f3f4;
  color: #9aa0a6;
  cursor: not-allowed;
}

.secondary-button {
  background-color: white;
  color: #1a73e8;
  padding: 12px 24px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.secondary-button:hover:not(:disabled) {
  background-color: #f8f9fa;
}

.secondary-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.error-message {
  color: #d93025;
  font-size: 14px;
  margin-top: 8px;
  padding: 8px;
  background-color: #fce8e6;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.retry-button {
  background: none;
  border: none;
  color: #d93025;
  font-weight: 500;
  cursor: pointer;
  margin-left: 8px;
}

.retry-button:hover {
  text-decoration: underline;
}

.saved-methods {
  margin-top: 24px;
}

.saved-methods-title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 12px;
}

.saved-methods-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.saved-method-item {
  padding: 12px;
  border: 1px solid #dadce0;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.saved-method-item:hover:not(.selected) {
  background-color: #f8f9fa;
}

.saved-method-item.selected {
  border-color: #1a73e8;
  background-color: #e8f0fe;
}

.method-details {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.method-brand {
  text-transform: capitalize;
  font-weight: 500;
}

.method-last4 {
  font-family: monospace;
}

.method-expiry {
  color: #5f6368;
  font-size: 13px;
}

.method-default {
  background-color: #e8f0fe;
  color: #1a73e8;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.set-default-button {
  background: none;
  border: none;
  color: #1a73e8;
  font-size: 13px;
  cursor: pointer;
  padding: 4px 8px;
}

.set-default-button:hover:not(:disabled) {
  text-decoration: underline;
}

.set-default-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.add-new-card-button {
  background: none;
  border: 1px solid #dadce0;
  border-radius: 4px;
  padding: 8px 16px;
  font-size: 14px;
  cursor: pointer;
  color: #1a73e8;
}

.add-new-card-button:hover:not(:disabled) {
  background-color: #f8f9fa;
}

.add-new-card-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* Add these new styles */
.payment-page-layout {
  display: flex;
  align-items: flex-start;
  /* Aligns columns to the top */
  gap: 32px;
  /* Creates space between the two columns */
}

.payment-main-column {
  flex: 1;
  /* Allows this column to grow and take available space */
  min-width: 0;
  /* Prevents overflow issues in flex items */
}

.payment-sidebar-column {
  width: 459px;
  /* Matches the max-width of your Cart component */
  position: sticky;
  top: 24px;
  /* Adjust for desired spacing from the top on scroll */
}

/* Find this existing rule and remove the max-width property */
.payment-step-container {
  /* max-width: 800px; */
  /* <--- REMOVE THIS LINE */
  margin: 0 auto;
  padding: 24px;
  font-family: 'Roboto', sans-serif;
  color: #202124;
}

/* Hide the address element for Stripe - it's used for context only */
/* #address-element {
  display: none !important;
  visibility: hidden !important;
  height: 0 !important;
  overflow: hidden !important;
} */

/* PayPal Approval Styles */
.approval-notice {
  background-color: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  text-align: center;
}

.approval-notice p {
  margin: 0 0 15px 0;
  color: #856404;
}

.approval-notice p:last-of-type {
  margin-bottom: 20px;
}

.paypal-approval-button {
  background-color: #ffc439;
  color: #003087;
  font-weight: 600;
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.2s ease;
}

.paypal-approval-button:hover {
  background-color: #ffb800;
}

/* AccountBalance Payment Styles */
.account-balance-section {
  padding: 20px;
  border: 1px solid #dadce0;
  border-radius: 8px;
  background-color: #f8f9fa;
  margin-bottom: 16px;
}

.balance-info {
  margin-top: 16px;
}

.balance-display {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background-color: white;
  border-radius: 8px;
  margin-bottom: 16px;
  border: 1px solid #e8eaed;
}

.balance-label {
  font-weight: 500;
  color: #5f6368;
}

.balance-amount {
  font-size: 18px;
  font-weight: 600;
  color: #188038;
}

.payment-summary {
  background-color: white;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid #e8eaed;
}

.payment-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
}

.payment-row:last-child {
  margin-bottom: 0;
}

.remaining-balance {
  color: #188038;
  font-weight: 500;
}

.insufficient-funds {
  color: #d93025;
  font-weight: 500;
}

.account-balance-button {
  width: 100%;
  margin-top: 8px;
}

.account-balance-button:disabled {
  background-color: #f1f3f4 !important;
  color: #9aa0a6 !important;
  cursor: not-allowed !important;
}
</style>