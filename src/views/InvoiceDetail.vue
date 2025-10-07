<template>

<Loader :isLoading="isLoading" />

  <div class="invoice-detail-page p-4 sm:p-6 md:p-8">
     <InvoiceActions :invoice="invoice" elementId="invoice-for-download" />
     
     <!-- Account Information Banner -->
     <div v-if="accountInfo.account_number" class="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
       <div class="flex items-center justify-between">
         <div>
           <h3 class="text-sm font-medium text-blue-900">Account Information</h3>
           <p class="text-sm text-blue-700">
             Account #{{ accountInfo.account_number }} - {{ accountInfo.account_name }}
           </p>
         </div>
         <div class="text-right">
           <div class="text-sm text-blue-600">Available Balance</div>
           <div class="text-lg font-semibold text-blue-900">
             {{ formatCurrency(accountInfo.available_balance, accountInfo.currency) }}
           </div>
         </div>
       </div>
     </div>
     
    <div v-if="invoice" id="invoice-for-download" class="max-w-4xl mx-auto">
      <!-- Payment Options Card -->
      <div v-if="isPayable" class="mb-8 p-6 bg-white shadow-md rounded-lg border border-gray-200">
        <h3 class="text-xl font-sans font-medium text-gray-900 mb-4">Payment Options</h3>
        <!-- PayPal Subscription Approval notice for upgrade/downgrade invoices -->
        <div v-if="invoice?.paypal_approval_link" class="p-4 mb-4 rounded border bg-yellow-50 border-yellow-200 text-yellow-900">
          <p class="mb-2 font-medium">PayPal Approval Required</p>
          <p class="mb-4">This invoice includes a subscription change that requires your approval on PayPal. Click below to continue.</p>
          <button @click="goToPaypalApproval" class="px-4 py-2 rounded font-semibold bg-yellow-400 text-blue-900 hover:bg-yellow-500">
            Continue to PayPal
          </button>
        </div>
        


        <BasePayment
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
        
        <div v-if="stripeError" class="mt-4 p-3 bg-red-100 text-red-700 rounded-md">
          {{ stripeError }}
        </div>
      </div>

 

      <!-- Invoice Details Display -->
      <div class="bg-white shadow-md rounded-lg border border-gray-200 p-6">
        <InvoiceDetailCard :invoice="invoice" :format-currency="formatCurrency" :format-date="formatDate" />
       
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
import Loader from '@/components/ui/Loader.vue'
const isLoading = ref(false)
const props = defineProps({ modelValue: Object });
const emit = defineEmits(['update:modelValue', 'paymentSuccess']);
import BasePayment from './Billing/BasePayment.vue';
import { navigateTo } from "@/services/navigate"
const route = useRoute();
const selectedProcessor = ref('Stripe')

const invoice = ref<any>(null);
const paymentContext = ref<any>(null); // Store the entire context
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
  // verifyAndProcessPayment, //TODO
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
    const response = await get('api/addresses/') as any[];
    
    if (response && response.length > 0) {
      // Find the default billing address or use the first one
  const defaultAddress = response.find((addr: any) => addr.is_default_for_billing) || response[0];
      
      if (defaultAddress) {
        // Convert backend address format to component format
        userBillingAddress.value = {
          firstName: defaultAddress.first_name || '',
          lastName: defaultAddress.last_name || '',
          address1: defaultAddress.line1 || '',
          address2: defaultAddress.line2 || '',
          city: defaultAddress.line4 || '', // Assuming line4 is city based on useAddress.ts
          country: defaultAddress.country || '',
          state: defaultAddress.state || '',
          zipCode: defaultAddress.postcode || '',
          phone: defaultAddress.phone_number || ''
        };
        
        console.log('Fetched user billing address from backend:', userBillingAddress.value);
        return; // Successfully got address from backend
      }
    }
    
    // If no backend address found, try localStorage
    tryLoadFromLocalStorage();
    
  } catch (error) {
    console.error('Failed to fetch user billing address:', error);
    // If backend fails, try localStorage
    tryLoadFromLocalStorage();
  }
};

// Try to load billing address from localStorage
const tryLoadFromLocalStorage = () => {
  try {
    const checkoutData = localStorage.getItem('checkoutFormData');
    if (checkoutData) {
      const parsedData = JSON.parse(checkoutData);
      if (parsedData.billing) {
        userBillingAddress.value = {
          firstName: parsedData.billing.firstName || '',
          lastName: parsedData.billing.lastName || '',
          address1: parsedData.billing.address1 || '',
          address2: parsedData.billing.address2 || '',
          city: parsedData.billing.city || '',
          country: parsedData.billing.country || '',
          state: parsedData.billing.state || '',
          zipCode: parsedData.billing.zipCode || '',
          phone: parsedData.billing.phone || ''
        };
        console.log('Loaded billing address from localStorage:', userBillingAddress.value);
        return;
      }
    }
    
    // Try the legacy billingAddress localStorage key
    const legacyBilling = localStorage.getItem('billingAddress');
    if (legacyBilling) {
      const parsedBilling = JSON.parse(legacyBilling);
      userBillingAddress.value = {
        firstName: parsedBilling.firstName || '',
        lastName: parsedBilling.lastName || '',
        address1: parsedBilling.address1 || '',
        address2: parsedBilling.address2 || '',
        city: parsedBilling.city || '',
        country: parsedBilling.country || '',
        state: parsedBilling.state || '',
        zipCode: parsedBilling.zip || parsedBilling.zipCode || '',
        phone: parsedBilling.phone || ''
      };
      console.log('Loaded billing address from legacy localStorage:', userBillingAddress.value);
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
  const statusClasses: Record<string, string> = {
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
  const statusTexts: Record<string, string> = {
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
    console.error("Failed to fetch invoice details", e);
    isLoading.value = false;
  }
};

// Prepares the payment context for the current invoice
const prepareInvoicePayment = async () => {
  if (!invoice.value?.number) return;
  
  try {
    // Request context from the backend, specifying the invoice and payment type
    const context = await post('api/payment/prepare-payment-context/', {
      invoice_number: invoice.value.number,
      payment_type: paypalPaymentType.value,
    });
    paymentContext.value = context; // Store the full context
  } catch (error) {
    console.error("Failed to prepare payment context:", error);
    stripeError.value = "Could not load payment options. Please refresh.";
  }
};
//TODO
// Handles successful payment from any provider
// const handlePaymentSuccess = async (verificationData: any) => {
//   console.log('Payment success event received, starting verification...', verificationData);
//   if (!invoice.value?.number) return;

//   isLoading.value = true;
//   const { success, error } = await verifyAndProcessPayment({
//     ...verificationData,
//     source_type: 'Invoicing',
//     source_id: invoice.value.number,
//   });

//   if (success) {
//     console.log("Verification successful. Refreshing invoice data.");
//     // Add a small delay to allow backend processing before refetching
//     setTimeout(fetchInvoice, 2000); 
//   } else {
//     console.error("Payment verification failed:", error);
//     stripeError.value = error || "Payment verification failed. Please check your account or contact support.";
//     isLoading.value = false;
//   }
// };

const handlePaymentSuccess = async () => {
  console.log('Payment success for invoice:', invoice.value?.number);
  
  // Check if this is an upgrade/downgrade invoice
  if (invoice.value?.upgrade_downgrade_invoice) {
    console.log('Detected upgrade/downgrade invoice, processing PayPal subscription revision...');
    
    try {
      // Find the PayPal subscription ID from the related service
      const serviceId = invoice.value.the_product_and_service_id;
      if (serviceId) {
        console.log('Looking for PayPal subscription for service:', serviceId);
        
        // Call backend to handle the PayPal subscription revision
        const response = await post(`api/services/${serviceId}/handle-upgrade-paypal-revision/`, {
          upgrade_invoice_number: invoice.value.number
        });
        
        if (response.success && response.approval_url) {
          console.log('PayPal approval URL received:', response.approval_url);
          // Redirect to PayPal approval
          window.location.href = response.approval_url;
          return;
        } else {
          console.log('No PayPal approval needed or failed to get approval URL:', response);
        }
      }
    } catch (error) {
      console.error('Error handling PayPal subscription revision:', error);
    }
  }
  
  // Default redirect to dashboard
  window.location.href = '/dashboard';
}

// Triggered when the user changes the PayPal payment type (e.g., via a dropdown)
const handlePaypalTypeChange = async () => {
  // Re-fetch the payment context with the new payment type
  await prepareInvoicePayment();
};

// --- Lifecycle Hooks ---
onMounted(() => {
  fetchInvoice(); // Initial fetch when component loads
  fetchUserBillingAddress(); // Fetch user's billing address
  fetchAccountInfo(); // Fetch user's account information
});

// Watch for changes in the payment context and re-initialize payment providers
watch(paymentContext, (newContext) => {
  if (!newContext) return;

  // Initialize Stripe if context is available
  if (newContext.stripe?.client_secret) {
    initializeStripe(newContext.stripe);
  }
  
  // Initialize PayPal if context is available
  if (newContext.paypal?.client_id && !newContext.paypal?.approval_url && !invoice.value?.paypal_approval_link) {
    initializePaypal(
      newContext.paypal,
      paypalPaymentType.value,
      { type: 'invoice', id: invoice.value.number } // Pass metadata to PayPal
    );
  }
}, { deep: true });

// Watch for changes in the selected PayPal payment type
watch(paypalPaymentType, handlePaypalTypeChange);


const formatCurrency = (value: any, currency: any) => new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(parseFloat(value || '0'));
const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();

// Redirect to PayPal approval URL if present on the invoice
const goToPaypalApproval = () => {
  const url = invoice.value?.paypal_approval_link;
  if (url) window.location.href = url as string;
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap');

.font-google {
  font-family: 'Google Sans', Arial, sans-serif;
}

.google-modal {
  border-radius: 1.25rem;
  box-shadow: 0 8px 32px rgba(60,64,67,0.18), 0 1.5px 6px rgba(60,64,67,0.15);
  border: none;
  max-height: 90vh;           /* Add this */
  display: flex;              /* Add this */
  flex-direction: column;     /* Add this */
}

.google-modal .relative {
  overflow-y: auto;           /* Add this */
  max-height: 60vh;           /* Add this */
}

.google-modal .bg-gray-50 {
  flex-shrink: 0;             /* Add this */
}

/* Make PayPal button smaller */
#paypal-button-container  {
      /* Adjust spacing if needed */
  width : 50%;
}
</style>
