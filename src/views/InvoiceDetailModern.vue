<template>
  <Loader :isLoading="isLoading" />

  <div class="invoice-detail-page min-h-screen bg-gray-50 p-4 sm:p-6 md:p-8">
    <div class="max-w-6xl mx-auto">
      <!-- Header Section -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-100 mb-6 p-6">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div class="mb-4 lg:mb-0">
            <h1 class="text-3xl font-bold text-gray-900 mb-2">Invoice Details</h1>
            <p class="text-gray-600">Manage and pay your invoice</p>
          </div>
          <div class="flex flex-col sm:flex-row gap-3">
            <button
              @click="fetchInvoice"
              class="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
              Refresh
            </button>
            <InvoiceActions :invoice="invoice" elementId="invoice-for-download" />
          </div>
        </div>
      </div>

      <div v-if="invoice" class="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <!-- Main Invoice Content -->
        <div class="xl:col-span-2">
          <div id="invoice-for-download" class="bg-white rounded-lg shadow-sm border border-gray-100">
            <!-- Invoice Header -->
            <div class="border-b border-gray-100 p-6">
              <div class="flex flex-col lg:flex-row lg:justify-between lg:items-start">
                <div class="mb-6 lg:mb-0">
                  <h2 class="text-2xl font-bold text-gray-900 mb-2">
                    Invoice #{{ invoice.number }}
                  </h2>
                  <div class="space-y-1 text-sm text-gray-600">
                    <div>
                      <span class="font-medium">Issue Date:</span>
                      {{ formatDate(invoice.created_at) }}
                    </div>
                    <div v-if="invoice.due_date">
                      <span class="font-medium">Due Date:</span>
                      {{ formatDate(invoice.due_date) }}
                    </div>
                    <div v-if="accountInfo.account_number">
                      <span class="font-medium">Account:</span>
                      #{{ accountInfo.account_number }} - {{ accountInfo.account_name }}
                    </div>
                  </div>
                </div>
                
                <!-- Status Badge -->
                <div class="flex flex-col items-start lg:items-end space-y-3">
                  <span 
                    :class="getStatusBadgeClass(invoice.status)"
                    class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                  >
                    {{ getStatusText(invoice.status) }}
                  </span>
                  <div class="text-right">
                    <div class="text-sm text-gray-600">Total Amount</div>
                    <div class="text-2xl font-bold text-gray-900">
                      {{ formatCurrency(invoice.total_amount, invoice.currency) }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Payment Summary -->
            <div class="border-b border-gray-100 p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Payment Summary</h3>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="bg-gray-50 rounded-lg p-4 border border-gray-100">
                  <div class="text-sm text-gray-600 mb-1">Total Amount</div>
                  <div class="text-xl font-bold text-gray-900">
                    {{ formatCurrency(invoice.total_amount, invoice.currency) }}
                  </div>
                </div>
                <div class="bg-green-50 rounded-lg p-4 border border-green-100">
                  <div class="text-sm text-green-600 mb-1">Amount Paid</div>
                  <div class="text-xl font-bold text-green-700">
                    {{ formatCurrency(invoice.amount_paid || 0, invoice.currency) }}
                  </div>
                </div>
                <div class="bg-orange-50 rounded-lg p-4 border border-orange-100">
                  <div class="text-sm text-orange-600 mb-1">Outstanding Balance</div>
                  <div class="text-xl font-bold text-orange-700">
                    {{ formatCurrency(invoice.outstanding_balance || invoice.total_amount, invoice.currency) }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Invoice Line Items -->
            <div class="p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Items</h3>
              <div class="overflow-x-auto">
                <table class="w-full">
                  <thead>
                    <tr class="border-b border-gray-100">
                      <th class="text-left py-3 text-sm font-medium text-gray-600">Description</th>
                      <th class="text-right py-3 text-sm font-medium text-gray-600">Amount</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-gray-100">
                    <tr v-for="line in invoice.lines" :key="line.id" class="py-3">
                      <td class="py-3">
                        <div class="font-medium text-gray-900">
                          {{ line.line_description || line.line_item?.name || 'Service Item' }}
                        </div>
                        <div v-if="line.line_item?.product" class="text-sm text-gray-600">
                          {{ line.line_item.product }}
                        </div>
                      </td>
                      <td class="text-right py-3 font-medium text-gray-900">
                        {{ formatCurrency(line.amount, invoice.currency) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Payment Actions Sidebar -->
        <div class="xl:col-span-1">
          <div class="bg-white rounded-lg shadow-sm border border-gray-100 p-6 sticky top-6">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">Payment Actions</h3>
            
            <!-- Account Information -->
            <div v-if="accountInfo.account_number" class="bg-blue-50 rounded-lg p-4 mb-6 border border-blue-100">
              <h4 class="font-medium text-blue-900 mb-2">Account Information</h4>
              <div class="space-y-1 text-sm text-blue-700">
                <div>
                  <span class="font-medium">Account #:</span>
                  {{ accountInfo.account_number }}
                </div>
                <div>
                  <span class="font-medium">Account Name:</span>
                  {{ accountInfo.account_name }}
                </div>
                <div>
                  <span class="font-medium">Available Balance:</span>
                  {{ formatCurrency(accountInfo.available_balance, accountInfo.currency) }}
                </div>
              </div>
            </div>

            <!-- Payment Section -->
            <div v-if="isPayable" class="space-y-4">
              <div class="border border-gray-100 rounded-lg p-4">
                <h4 class="font-medium text-gray-900 mb-3">Select Payment Method</h4>
                


                <!-- Payment Component -->
                <BasePayment
                  v-if="paymentContext"
                  :source-type="'invoice'"
                  :source-id="invoice.number"
                  :processor="selectedProcessor"
                  :invoiceNumber="invoice.number"
                  :payment-context="paymentContext"
                  :billing-address="userBillingAddress"
                  :model-value="{ 
                    payment: { method: 'stripe', savedPaymentId: null }, 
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
                  }"
                  @paymentSuccess="handlePaymentSuccess"
                />
              </div>
            </div>

            <!-- Paid Status -->
            <div v-else class="text-center py-8">
              <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h4 class="text-lg font-medium text-gray-900 mb-2">Invoice Paid</h4>
              <p class="text-gray-600">This invoice has been paid in full.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { usePayment } from '@/views/Checkout/composables/usePayment';
import { useAddress } from '@/views/Checkout/composables/useAddress';
import { get, post } from '@/services/api';
import InvoiceDetailCard from '@/components/InvoiceDetailCard.vue';
import InvoiceActions from '@/components/InvoiceActions.vue';
import Loader from '@/components/ui/Loader.vue';
import BasePayment from './Billing/BasePayment.vue';
import { navigateTo } from "@/services/navigate";

const isLoading = ref(false);
const props = defineProps({ modelValue: Object });
const emit = defineEmits(['update:modelValue', 'paymentSuccess']);
const route = useRoute();
const selectedProcessor = ref('Stripe');

const invoice = ref<any>(null);
const paymentContext = ref<any>(null);
const paypalPaymentType = ref<'one_time' | 'subscription'>('one_time');
const userBillingAddress = ref<any>(null);
const accountInfo = ref<any>({
  account_number: null,
  account_name: null,
  available_balance: '0.00',
  currency: 'USD',
  has_account: false
});

const {
  stripeLoading,
  stripeError,
  initializeStripe,
  submitStripePayment,
  initializePaypal,
  uninitializeStripe,
  uninitializePaypal,
} = usePayment(props, emit);

const {
  countries,
  states,
  userAddresses,
  selectedAddressId,
  showNewAddressForm,
  addressLoading,
  addressError,
  fetchUserAddresses,
  selectExistingAddress,
  saveNewAddress,
  resetBillingForm,
  toggleShippingAddress,
  openShippingModal
} = useAddress(props, emit);

// Fetch user's account information
const fetchAccountInfo = async () => {
  try {
    const response = await get('api/payment/account/balance/');
    if (response) {
      accountInfo.value = {
        account_number: response.account_number,
        account_name: response.account_name,
        available_balance: response.available_balance || '0.00',
        currency: response.currency || 'USD',
        has_account: response.has_account || false,
        account_id: response.account_id
      };
    }
  } catch (error) {
    console.error('Failed to fetch account information:', error);
  }
};

// Fetch user's default billing address
const fetchUserBillingAddress = async () => {
  try {
    const response = await get('api/addresses/');
    
    if (response && response.length > 0) {
      const defaultAddress = response.find((addr: any) => addr.is_default_for_billing);
      if (defaultAddress) {
        userBillingAddress.value = defaultAddress;
        return;
      }
      
      const firstAddress = response[0];
      userBillingAddress.value = firstAddress;
    }
    
    tryLoadFromLocalStorage();
    
  } catch (error) {
    console.error('Failed to fetch user billing address:', error);
    tryLoadFromLocalStorage();
  }
};

// Try to load billing address from localStorage
const tryLoadFromLocalStorage = () => {
  try {
    const checkoutData = localStorage.getItem('checkoutFormData');
    if (checkoutData) {
      const parsed = JSON.parse(checkoutData);
      if (parsed.billingAddress) {
        userBillingAddress.value = parsed.billingAddress;
        return;
      }
    }
    
    const legacyBilling = localStorage.getItem('billingAddress');
    if (legacyBilling) {
      userBillingAddress.value = JSON.parse(legacyBilling);
    }
  } catch (error) {
    console.error('Failed to parse billing address from localStorage:', error);
  }
};

// Determines if the current invoice status allows payment
const isPayable = computed(() => {
  const payableStatuses = ['unpaid', 'due', 'overdue'];
  return invoice.value && payableStatuses.includes(invoice.value.status?.toLowerCase());
});

// Status badge styling
const getStatusBadgeClass = (status: string) => {
  const statusClasses = {
    'paid': 'bg-green-100 text-green-800',
    'unpaid': 'bg-red-100 text-red-800', 
    'due': 'bg-orange-100 text-orange-800',
    'overdue': 'bg-red-100 text-red-800',
    'draft': 'bg-gray-100 text-gray-800',
    'cancelled': 'bg-gray-100 text-gray-800'
  };
  return statusClasses[status?.toLowerCase()] || 'bg-gray-100 text-gray-800';
};

const getStatusText = (status: string) => {
  const statusTexts = {
    'paid': 'Paid',
    'unpaid': 'Unpaid',
    'due': 'Due',
    'overdue': 'Overdue',
    'draft': 'Draft',
    'cancelled': 'Cancelled'
  };
  return statusTexts[status?.toLowerCase()] || status;
};

// Fetches the latest invoice data from the backend
const fetchInvoice = async () => {
  try {
    const invoiceNumber = route.params.number;
    isLoading.value = true;
    const response = await get(`api/payment/invoices/${invoiceNumber}/`);
    invoice.value = response;
    isLoading.value = false;
    
    // If the invoice is payable, prepare the payment context for it.
    if (isPayable.value) {
      await prepareInvoicePayment();
    }
  } catch (e) {
    console.error('Failed to fetch invoice:', e);
    isLoading.value = false;
  }
};

// Prepares the payment context for the current invoice
const prepareInvoicePayment = async () => {
  if (!invoice.value?.number) return;
  
  try {
    const response = await post('api/payment/prepare-payment-context/', {
      invoice_number: invoice.value.number,
      payment_type: paypalPaymentType.value
    });
    
    paymentContext.value = response;
  } catch (error) {
    console.error('Failed to prepare payment context:', error);
  }
};

// Handles successful payment from any provider
const handlePaymentSuccess = () => {
  // Refresh invoice data after successful payment
  setTimeout(() => {
    fetchInvoice();
  }, 2000);
  
  // Redirect to dashboard
  setTimeout(() => {
    window.location.href = '/dashboard';
  }, 3000);
};

// Triggered when the user changes the PayPal payment type
const handlePaypalTypeChange = async () => {
  await prepareInvoicePayment();
};

// Lifecycle Hooks
onMounted(() => {
  fetchInvoice();
  fetchUserBillingAddress();
  fetchAccountInfo();
});

// Watch for changes in the payment context and re-initialize payment providers
watch(paymentContext, (newContext) => {
  if (!newContext) return;

  // Initialize Stripe if context is available
  if (newContext.stripe?.client_secret) {
    initializeStripe(newContext.stripe);
  }
  
  // Initialize PayPal if context is available
  if (newContext.paypal?.client_id) {
    initializePaypal(
      newContext.paypal,
      paypalPaymentType.value,
      { type: 'invoice', id: invoice.value?.number } // Pass metadata to PayPal
    );
  }
}, { deep: true });

// Watch for changes in the selected PayPal payment type
watch(paypalPaymentType, handlePaypalTypeChange);

// Watch for invoice changes to prepare payment context
watch(invoice, async (newInvoice) => {
  if (newInvoice && isPayable.value) {
    await prepareInvoicePayment();
  }
}, { immediate: true });

const formatCurrency = (value: any, currency: any) => 
  new Intl.NumberFormat('en-US', { 
    style: 'currency', 
    currency: currency || 'USD' 
  }).format(parseFloat(value || '0'));

const formatDate = (dateStr: string) => 
  new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

.invoice-detail-page {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}

/* Professional shadows - matching Dashboard.vue */
.shadow-sm {
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

/* Modern border colors */
.border-gray-100 {
  border-color: #f3f4f6;
}

.border-blue-100 {
  border-color: #dbeafe;
}

.border-green-100 {
  border-color: #dcfce7;
}

.border-orange-100 {
  border-color: #fed7aa;
}

/* Smooth transitions */
.transition-colors {
  transition-property: color, background-color, border-color, text-decoration-color, fill, stroke;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

/* Enhanced hover states - matching Dashboard.vue */
.hover\:bg-gray-50:hover {
  background-color: #f9fafb;
}

.hover\:bg-blue-700:hover {
  background-color: #1d4ed8;
}

/* Improved transition for interactive elements */
.transition-colors {
  transition-property: color, background-color, border-color, text-decoration-color, fill, stroke;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}

/* Print styles for invoice */
@media print {
  .invoice-detail-page {
    background: white;
    padding: 0;
  }
  
  .bg-gray-50 {
    background: white !important;
  }
  
  .shadow-sm,
  .border,
  .border-gray-100 {
    box-shadow: none !important;
    border: 1px solid #e5e7eb !important;
  }
}

/* Enhanced status badges */
.rounded-full {
  border-radius: 9999px;
}

/* Responsive grid improvements */
@media (max-width: 768px) {
  .grid-cols-1 {
    grid-template-columns: repeat(1, minmax(0, 1fr));
  }
}

/* Sticky sidebar */
.sticky {
  position: sticky;
}

.top-6 {
  top: 1.5rem;
}
</style>
