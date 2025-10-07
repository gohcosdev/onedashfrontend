<template>

  <div class="invoice-detail-page">
    <div class="page-header">
      <div v-if="invoice">
        <!-- Payment Options -->
        <div v-if="invoice && isPayable" class="mb-8 p-4 bg-white shadow sm:rounded-lg payment-options-card">
          <h3 class="text-lg font-medium leading-6 text-gray-900 mb-4">Payment Options</h3>

          <!-- Error Display -->
          <div v-if="localStripeError || (invoiceStore.error && processingPaymentType !== null)" class="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
            Error: {{ localStripeError || invoiceStore.error }}
          </div>

          <div class="flex flex-col sm:flex-row gap-4 items-start">
            <!-- PayPal Options -->
            <div class="flex-grow">
              <label for="paypal-payment-type" class="block text-sm font-medium text-gray-700">Payment Method</label>
              <select
                id="paypal-payment-type"
                v-model="paypalPaymentType"
                @change="handlePaypalTypeChange"
                class="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
              >
                <option value="one_time">PayPal (One-Time Payment)</option>
                <option value="subscription" v-if="invoice?.paypal_plan_id">PayPal (Subscription)</option>
              </select>

              <!-- Loading spinner for PayPal -->
              <div v-if="paymentLoading && processingPaymentType === 'paypal'" class="mt-4 flex justify-center items-center">
                  <svg class="animate-spin h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span class="ml-2">Loading PayPal...</span>
              </div>

              <!-- PayPal Button Container -->
              <div id="paypal-button-container" class="mt-4 min-h-[50px]"></div>
            </div>

            <!-- Separator -->
            <div class="hidden sm:block border-l border-gray-200 h-24 mx-4"></div>
            <div class="block sm:hidden border-t border-gray-200 w-full my-4"></div>

            <!-- Card Payment Option -->
            <div class="flex-shrink-0">
               <label class="block text-sm font-medium text-gray-700 mb-1">Other Options</label>
               <button
                @click="openCardModal"
                :disabled="paymentLoading && processingPaymentType === 'card'"
                class="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <svg v-if="paymentLoading && processingPaymentType === 'card'" class="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Pay with Card
              </button>
            </div>
          </div>
        </div>

        <!-- Card Modal -->
        <div v-if="showCardModal" class="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity modal-backdrop" aria-hidden="true"></div>
            <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div class="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div class="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div class="sm:flex sm:items-start">
                  <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 class="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                      Pay Invoice with Card
                    </h3>
                    <div v-if="localStripeError" class="my-3 p-3 bg-red-100 text-red-700 rounded-md">
                        Error: {{ localStripeError }}
                    </div>
                    <div class="mt-2">
                      <p class="text-sm text-gray-500 mb-4">
                        Invoice Total: {{ formatCurrency(invoice?.total_amount, invoice?.currency) }}
                      </p>
                      <!-- Stripe Elements will be mounted here -->
                      <div id="payment-element" class="p-2 border rounded-md mb-4"></div>
                      <!-- The address-element will always be present but its content is managed by Stripe -->
                      <div v-show="showAddress" id="address-element" class="p-2 border rounded-md"></div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  @click="processCardPayment"
                  :disabled="paymentLoading || addressLoading"
                >
                  <svg v-if="paymentLoading || addressLoading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Pay {{ formatCurrency(invoice?.total_amount, invoice?.currency) }}
                </button>
                <button
                  type="button"
                  class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                  @click="closeCardModal"
                  :disabled="paymentLoading || addressLoading"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="invoice-header-info">
            <h1 class="invoice-title">Invoice Details</h1>
            <p class="invoice-meta">
              Invoice #{{ invoice?.number }}
              <span v-if="invoice?.subscription_name"> - {{ invoice?.subscription_name }}</span>
              - {{ formatDate(invoice?.issue_date) }}
            </p>
          </div>
          <InvoiceActions :invoice="invoice" elementId="invoice-for-download" class="invoice-actions-bar" />

          <div v-if="invoice" id="invoice-for-download" class="invoice-content-grid">
            <div class="invoice-main-details">
              <InvoiceDetailCard :invoice="invoice" />
            </div>

            <div class="invoice-line-items-section">
              <div class="card">
                <div class="card-header">
                  <h3 class="card-title">Invoice Items</h3>
                </div>
                <div class="card-body">
                  <table class="invoice-items-table">
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th class="text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="!invoice.lines || invoice.lines.length === 0">
                        <td colspan="2" class="no-items-message">
                          No line items for this invoice.
                        </td>
                      </tr>
                      <tr v-for="line in invoice.lines" :key="line.id">
                        <td class="item-description">{{ line.line_description }}</td>
                        <td class="item-amount text-right">
                          {{ formatCurrency(line.amount, invoice.currency) }}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot v-if="invoice.lines && invoice.lines.length > 0">
                      <tr>
                        <td class="total-label text-right" colspan="1">Total</td>
                        <td class="total-amount text-right">
                          {{ formatCurrency(invoice.total_amount, invoice.currency) }}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="empty-state-container">
            <EmptyState
              title="Invoice not found"
              message="We couldn't find the requested invoice. It might have been removed or doesn't exist, or is still loading."
            >
              <template #action>
                <router-link to="/invoices" class="mt-4 btn btn-primary"> Back to Invoices
                </router-link>
              </template>
            </EmptyState>
          </div>
        </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch, nextTick } from 'vue';
import { useInvoiceStore } from '@/store/invoices';
import { formatDate } from '@/utils/formatters';
import InvoiceDetailCard from '@/components/InvoiceDetailCard.vue';
import InvoiceActions from '@/components/InvoiceActions.vue';
import EmptyState from '@/components/EmptyState.vue';
import { usePayment } from '@/views/Checkout/composables/usePayment';
import { useAddress } from '@/views/Checkout/composables/useAddress'; // Import useAddress

interface Invoice {
  id: number | string;
  number: number | string;
  lines: LineItem[];
  total_amount: string;
  currency: string;
  status?: string;
  paypal_approval_link?: string | null;
  subscription_name?: string;
  issue_date?: string;
  upgrade_downgrade_invoice?: boolean;
  [key: string]: any;
}

interface LineItem {
  id: number | string;
  line_description: string;
  amount: string;
  [key: string]: any;
}

const emit = defineEmits(['update:modelValue']);
const props = defineProps<{
  id: number,
  modelValue: {
    type: Object,
    required: true,
    billing : object,
    // Ensure modelValue has a default structure for billing and account
    default: () => ({
      billing: {
        firstName: '', lastName: '', company: '', address1: '', address2: '',
        city: '', country: '', state: '', zipCode: '', phone: ''
      },
      account: { email: '' },
      shipping: { sameAsBilling: true } // Add shipping default if not present
    })
  }
}>();

const invoiceStore = useInvoiceStore();
const showCardModal = ref(false);
const processingPaymentType = ref<'paypal' | 'card' | null>(null);
const paypalPaymentType = ref<'one_time' | 'subscription'>('one_time');
const showAddress = ref(false)
const {
  initializeStripe,
  submitStripePayment,
  initializePaypal,
  uninitializeStripe,
  uninitializePaypal,
  stripeLoading: paymentLoading, // Rename to avoid confusion with local variable
  stripeError: localStripeError, // Rename to avoid confusion with local variable
  successEmitFunc
} = usePayment(props, emit);

// Initialize useAddress composable
const {
  addressLoading, // Use this to disable buttons while address is loading
  fetchUserAddresses, // We can call this explicitly if needed, but it's called on init
  defaultAddress
} = useAddress(props, emit); // Pass props and emit to useAddress

const invoiceId = parseInt(props.id as any, 10); // Ensure id is number
invoiceStore.fetchInvoiceById(invoiceId);

const invoice = computed<Invoice | undefined>(() => {
  return invoiceStore.getInvoiceById(invoiceId);
});

const isPayable = computed(() => {
  if (!invoice.value || !invoice.value.status) return false;
  const payableStatuses = ['draft', 'unpaid', 'pending', 'due', 'overdue'];
  return payableStatuses.includes(invoice.value.status.toLowerCase());
});

const handlePaypalTypeChange = async () => {
  if (invoice.value) {
    uninitializePaypal(); // Clear existing PayPal buttons before re-initializing
    processingPaymentType.value = 'paypal';
    await initializePaypal(invoice.value, paypalPaymentType.value);
  }
};

const openCardModal = async () => {
  invoiceStore.clearError(); // Clear previous errors
  localStripeError.value = null; // Clear local stripe error
  processingPaymentType.value = 'card';
  showCardModal.value = true;

  // IMPORTANT: Ensure address data is loaded before initializing Stripe
  // useAddress calls fetchUserAddresses on init, which updates modelValue.billing.
  // We need to wait for that to complete if it's still loading.
  // The `addressLoading` ref from useAddress will be true during fetch.
  // We can add a simple check or rely on the button disabled state.

  await nextTick(); // Ensure the modal elements are in the DOM

  if (invoice.value?.number) {
    
    await initializeStripe(invoice.value.number,defaultAddress.value);
  } else {
    localStripeError.value = "Invoice number not available for Stripe initialization.";
    paymentLoading.value = false;
  }
};

const setDefaultAddress = computed({


get: () => props.modelValue.billing,

set: (value) => emit('update:modelValue', {

...props.modelValue,

billing: { ...props.modelValue, billing: value }

})

})



const closeCardModal = () => {
  showCardModal.value = false;
  processingPaymentType.value = null;
  uninitializeStripe(); // Unmount Stripe elements when closing the modal
  localStripeError.value = null; // Clear error on close
};

const processCardPayment = async () => {
    if (!invoice.value) {
      localStripeError.value = "Invoice data not available for payment.";
      return;
    }
    processingPaymentType.value = 'card';
    invoiceStore.clearError();
    localStripeError.value = null; // Clear local stripe error before attempt

    try {
        const { error, paymentIntent } = await submitStripePayment(); // submitStripePayment now returns error/paymentIntent

        if (error) {
            localStripeError.value = error; // use the error returned by submitStripePayment
        } else if (paymentIntent?.status === 'succeeded') {
            await successEmitFunc();  // Handle successful payment
            closeCardModal();
        }
    } catch (error: any) {
        // This catch block might be redundant if submitStripePayment handles all errors internally
        localStripeError.value = error.message || "An unexpected error occurred during card payment.";
        console.error("Card payment processing failed:", error);
    }
};

const formatCurrency = (value: string | number | undefined, currencyCode: string | undefined = 'CAD', locale: string = 'en-CA') => {
  if (value === undefined || currencyCode === undefined) return 'N/A';
  const numericValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numericValue)) {
    return typeof value === 'string' ? value : 'N/A';
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
    }).format(numericValue);
  } catch (e) {
    console.error("Currency formatting error:", e);
    return `${numericValue.toFixed(2)} ${currencyCode}`; // Fallback
  }
};

watch(invoice, (newInvoice) => {
  if (newInvoice && isPayable.value) {
    paypalPaymentType.value = newInvoice.upgrade_downgrade_invoice ? 'subscription' : 'one_time';
    // Only initialize PayPal if a card payment is not currently active (i.e., modal is not open for card)
    // and if there's no ongoing processing of any type (to prevent re-init loops)
    if (processingPaymentType.value !== 'card' || !showCardModal.value) {
      // Defer initializing PayPal if `newInvoice.number` is not yet available.
      // The invoice.value watch will trigger again when invoice data is fully loaded.
      if (newInvoice.number) {
        processingPaymentType.value = 'paypal'; // Indicate PayPal is loading
        initializePaypal(newInvoice, paypalPaymentType.value);
      }
    }
  }
}, { immediate: true });

// Watch for the modal's open state to manage PayPal initialization
watch(showCardModal, (isOpen) => {
  if (isOpen) {
    uninitializePaypal(); // If card modal opens, uninitialize PayPal
  } else {
    // If card modal closes, re-initialize PayPal if invoice is payable and no other payment is processing
    // and invoice data is available
    if (invoice.value && isPayable.value && invoice.value.number) {
        processingPaymentType.value = 'paypal';
        initializePaypal(invoice.value, paypalPaymentType.value);
    }
  }
});


onMounted(async () => {
  emit('update:modelValue', {
    ...props.modelValue,
    invoice: invoice.value,
  
    
    
  });
  await fetchUserAddresses()

  emit('update:modelValue', {
        ...props.modelValue,
        billing: { ...props.modelValue, billing: defaultAddress.value }
      });
  await initializeStripe(invoice.value.number,defaultAddress.value);  
  paypalPaymentType.value = 'one_time'
 initializePaypal(invoice.value, paypalPaymentType.value);
});
</script>

<style scoped>
/* Your existing styles here */
/* General Page Styles (Google Inspired) */
.invoice-detail-page {
  max-width: 1200px; /* Adjust as needed */
  padding: 24px;
  font-family: 'Roboto', sans-serif; /* Example Google Font */
  background-color: #f8f9fa; /* Light gray background */
  color: #202124; /* Dark gray text, common in Google UIs */
  margin-left: 5%;
}

.page-header {
  margin-bottom: 24px;
}

.invoice-header-info {
  margin-bottom: 16px;
}

.invoice-title {
  font-size: 28px;
  font-weight: 500;
  margin-bottom: 4px;
  color: #202124;
}

.invoice-meta {
  font-size: 14px;
  color: #5f6368; /* Medium gray for meta text */
}

.invoice-actions-bar {
  margin-bottom: 24px;
}

/* Two-column layout for desktop */
.invoice-content-grid {
  display: grid;
  grid-template-columns: 1fr; /* Single column by default for mobile */
  gap: 24px;
}

/* Card Styling (Google Material Design Inspired) */
.card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 1px 2px 0 rgba(60,64,67,0.3), 0 1px 3px 1px rgba(60,64,67,0.15);
  overflow: hidden; /* To contain borders and content */
}

.card-header {
  padding: 16px 24px;
  border-bottom: 1px solid #dadce0; /* Light border */
}

.card-title {
  font-size: 18px;
  font-weight: 500;
  color: #202124;
}

.card-body {
  padding: 24px;
}

/* Invoice Items Table Styling */
.invoice-items-table {
  width: 100%;
  border-collapse: collapse;
}

.invoice-items-table th,
.invoice-items-table td {
  padding: 12px 8px; /* Adjust padding */
  text-align: left;
  font-size: 14px;
  border-bottom: 1px solid #e0e0e0; /* Lighter border for rows */
}

.invoice-items-table th {
  font-weight: 500;
  color: #5f6368;
  background-color: #f8f9fa; /* Slight background for header */
}

.invoice-items-table tbody tr:last-child td {
  border-bottom: none;
}

.item-description {
  word-break: break-word;
}

.text-right {
  text-align: right;
}

.invoice-items-table tfoot td {
  font-weight: 500;
  padding-top: 12px;
  border-top: 2px solid #dadce0; /* Stronger top border for footer */
}

.total-label {
  color: #5f6368;
}

.total-amount {
  font-size: 16px;
  color: #202124;
}

.no-items-message {
  text-align: center;
  color: #5f6368;
  padding: 24px;
}

.empty-state-container {
  padding: 40px 0;
}

/* Responsive adjustments for two-column layout */
@media (min-width: 768px) { /* md breakpoint, adjust as needed */
  .invoice-content-grid {
    /* Example: 60% for main details, 40% for line items. Adjust fr units as needed. */
    grid-template-columns: 3fr 2fr;
  }
  .invoice-line-items-section {
    /* On desktop, this section will naturally flow into the second column */
  }
}

/* Placeholder for payment options card if you refactor it */
.payment-options-card {
  /* Custom styles for payment options card */
}

/* Placeholder for modal backdrop if you refactor modal */
.modal-backdrop {
  /* Custom styles for modal backdrop */
}

/* Keep existing PayPal button styles or refactor them too */

/* Basic styling for PayPal button to make it look somewhat like standard PayPal buttons */
.paypal-button {
  background-color: #ffc439; /* PayPal Gold */
  color: #003087; /* PayPal Blue */
  border: none;
  border-radius: 0.375rem; /* rounded-md */
  padding: 0.75rem 1.5rem; /* px-6 py-3 */
  font-size: 1rem; /* text-base */
  font-weight: 500; /* font-medium */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); /* shadow-sm */
  transition: background-color 0.15s ease-in-out;
}
.paypal-button:hover {
  background-color: #f5b625;
}
.paypal-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.paypal-button img {
  height: 1.5rem; /* h-6 */
  margin-right: 0.5rem; /* mr-2 */
}
</style>