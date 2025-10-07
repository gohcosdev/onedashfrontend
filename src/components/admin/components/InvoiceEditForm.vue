<script setup lang="ts">
import { ref, watch } from 'vue';
import { 
  patch, 
  formatObjectForDjango, 
  formatObjectFromDjango, 
  formatDjangoErrors, 
  getErrorMessage 
} from '@/services/api';
import type { Invoice } from '@/types';
import { XMarkIcon } from '@heroicons/vue/24/outline';

const props = defineProps<{
  invoice: Invoice | null;
}>();

const emit = defineEmits(['invoice-updated', 'close']);

const editingInvoice = ref<Invoice | null>(null);
const loading = ref(false);
const saveError = ref<string | null>(null);
const fieldErrors = ref<Record<string, string[]>>({});
const saveSuccess = ref(false);

const invoiceStatusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'issued', label: 'Issued' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' }
];

const billingTermOptions = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Annually', label: 'Annually' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'One-time', label: 'One-time' }
];

const paymentMethodOptions = [
  { value: 'CreditCard', label: 'Credit Card' },
  { value: 'Paypal', label: 'PayPal' },
  { value: 'BankTransfer', label: 'Bank Transfer' },
  { value: 'Cash', label: 'Cash' },
  { value: 'Other', label: 'Other' }
];

// Watch for changes in the 'invoice' prop and update 'editingInvoice'
watch(() => props.invoice, (newInvoice) => {
  if (newInvoice) {
    // Format dates from Django for frontend display
    editingInvoice.value = formatObjectFromDjango({ ...newInvoice });
    saveError.value = null;
    fieldErrors.value = {};
    saveSuccess.value = false;
  } else {
    editingInvoice.value = null;
  }
}, { immediate: true });

const saveInvoice = async () => {
  if (!editingInvoice.value || !editingInvoice.value.number) {
    saveError.value = 'No invoice selected for editing.';
    return;
  }

  loading.value = true;
  saveError.value = null;
  fieldErrors.value = {};
  saveSuccess.value = false;

  try {
    // Use the correct Django URL pattern from urls.py
    const url = `frontend-app/invoices/${editingInvoice.value.number}/`;
    
    // Format the data for Django, including proper date formatting
    const dataToSend = formatObjectForDjango({
      number: editingInvoice.value.number,
      subscription_name: editingInvoice.value.subscription_name,
      custom_id: editingInvoice.value.custom_id,
      line_description: editingInvoice.value.line_description,
      status: editingInvoice.value.status,
      total_amount: editingInvoice.value.total_amount,
      initial_amount: editingInvoice.value.initial_amount,
      subscription_total: editingInvoice.value.subscription_total,
      non_subscription_total: editingInvoice.value.non_subscription_total,
      currency: editingInvoice.value.currency,
      due_date: editingInvoice.value.due_date,
      payment_date: editingInvoice.value.payment_date,
      billingterm: editingInvoice.value.billingterm,
      payment_method: editingInvoice.value.payment_method,
      testing: editingInvoice.value.testing,
      upgrade_downgrade_invoice: editingInvoice.value.upgrade_downgrade_invoice,
      to_be_merged: editingInvoice.value.to_be_merged,
      credit_added: editingInvoice.value.credit_added,
      amount_paid: editingInvoice.value.amount_paid,
      outstanding_balance: editingInvoice.value.outstanding_balance,
    });

    const response = await patch(url, dataToSend); 
    
    console.log('Invoice updated successfully:', response);
    saveSuccess.value = true;
    emit('invoice-updated');
  } catch (error: any) {
    console.error('Failed to save invoice:', error);
    
    // Use the new error formatting functions
    fieldErrors.value = formatDjangoErrors(error);
    saveError.value = getErrorMessage(error);
  } finally {
    loading.value = false;
  }
};

const closeForm = () => {
  emit('close');
};

// Helper function to get field-specific error message
const getFieldError = (fieldName: string): string => {
  const errors = fieldErrors.value[fieldName];
  return errors && errors.length > 0 ? errors[0] : '';
};
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 relative overflow-y-auto max-h-[90vh]">
      <button 
        @click="closeForm" 
        class="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
      >
        <XMarkIcon class="w-6 h-6" />
      </button>

      <h2 class="text-2xl font-bold mb-6 text-gray-800">Edit Invoice: {{ editingInvoice?.number || editingInvoice?.id }}</h2>

      <form @submit.prevent="saveInvoice">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label for="number" class="block text-sm font-medium text-gray-700">Invoice Number</label>
            <input 
              type="text" 
              id="number" 
              v-model="editingInvoice!.number" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('number') }"
              readonly 
            />
            <p v-if="getFieldError('number')" class="mt-1 text-sm text-red-600">{{ getFieldError('number') }}</p>
          </div>
          <div>
            <label for="subscription_name" class="block text-sm font-medium text-gray-700">Subscription Name</label>
            <input 
              type="text" 
              id="subscription_name" 
              v-model="editingInvoice!.subscription_name" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('subscription_name') }"
            />
            <p v-if="getFieldError('subscription_name')" class="mt-1 text-sm text-red-600">{{ getFieldError('subscription_name') }}</p>
          </div>
          <div>
            <label for="custom_id" class="block text-sm font-medium text-gray-700">Custom ID</label>
            <input 
              type="text" 
              id="custom_id" 
              v-model="editingInvoice!.custom_id" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('custom_id') }"
            />
            <p v-if="getFieldError('custom_id')" class="mt-1 text-sm text-red-600">{{ getFieldError('custom_id') }}</p>
          </div>
          <div>
            <label for="line_description" class="block text-sm font-medium text-gray-700">Line Description</label>
            <textarea 
              id="line_description" 
              v-model="editingInvoice!.line_description" 
              rows="2"
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('line_description') }"
            ></textarea>
            <p v-if="getFieldError('line_description')" class="mt-1 text-sm text-red-600">{{ getFieldError('line_description') }}</p>
          </div>

          <div>
            <label for="status" class="block text-sm font-medium text-gray-700">Status</label>
            <select 
              id="status" 
              v-model="editingInvoice!.status" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              :class="{ 'border-red-500': getFieldError('status') }"
            >
              <option v-for="option in invoiceStatusOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
            <p v-if="getFieldError('status')" class="mt-1 text-sm text-red-600">{{ getFieldError('status') }}</p>
          </div>
          <div>
            <label for="billingterm" class="block text-sm font-medium text-gray-700">Billing Term</label>
            <select 
              id="billingterm" 
              v-model="editingInvoice!.billingterm" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              :class="{ 'border-red-500': getFieldError('billingterm') }"
            >
              <option v-for="option in billingTermOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
            <p v-if="getFieldError('billingterm')" class="mt-1 text-sm text-red-600">{{ getFieldError('billingterm') }}</p>
          </div>
          <div>
            <label for="payment_method" class="block text-sm font-medium text-gray-700">Payment Method</label>
            <select 
              id="payment_method" 
              v-model="editingInvoice!.payment_method" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              :class="{ 'border-red-500': getFieldError('payment_method') }"
            >
              <option v-for="option in paymentMethodOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
            <p v-if="getFieldError('payment_method')" class="mt-1 text-sm text-red-600">{{ getFieldError('payment_method') }}</p>
          </div>
          <div>
            <label for="currency" class="block text-sm font-medium text-gray-700">Currency</label>
            <input 
              type="text" 
              id="currency" 
              v-model="editingInvoice!.currency" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('currency') }"
              maxlength="3"
            />
            <p v-if="getFieldError('currency')" class="mt-1 text-sm text-red-600">{{ getFieldError('currency') }}</p>
          </div>
          <div>
            <label for="total_amount" class="block text-sm font-medium text-gray-700">Total Amount</label>
            <input 
              type="number" 
              step="0.01"
              id="total_amount" 
              v-model.number="editingInvoice!.total_amount" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('total_amount') }"
            />
            <p v-if="getFieldError('total_amount')" class="mt-1 text-sm text-red-600">{{ getFieldError('total_amount') }}</p>
          </div>
          <div>
            <label for="initial_amount" class="block text-sm font-medium text-gray-700">Initial Amount</label>
            <input 
              type="number" 
              step="0.01"
              id="initial_amount" 
              v-model.number="editingInvoice!.initial_amount" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('initial_amount') }"
            />
            <p v-if="getFieldError('initial_amount')" class="mt-1 text-sm text-red-600">{{ getFieldError('initial_amount') }}</p>
          </div>
          <div>
            <label for="subscription_total" class="block text-sm font-medium text-gray-700">Subscription Total</label>
            <input 
              type="number" 
              step="0.01"
              id="subscription_total" 
              v-model.number="editingInvoice!.subscription_total" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('subscription_total') }"
            />
            <p v-if="getFieldError('subscription_total')" class="mt-1 text-sm text-red-600">{{ getFieldError('subscription_total') }}</p>
          </div>
          <div>
            <label for="non_subscription_total" class="block text-sm font-medium text-gray-700">Non-Subscription Total</label>
            <input 
              type="number" 
              step="0.01"
              id="non_subscription_total" 
              v-model.number="editingInvoice!.non_subscription_total" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('non_subscription_total') }"
            />
            <p v-if="getFieldError('non_subscription_total')" class="mt-1 text-sm text-red-600">{{ getFieldError('non_subscription_total') }}</p>
          </div>
          <div>
            <label for="amount_paid" class="block text-sm font-medium text-gray-700">Amount Paid</label>
            <input 
              type="number" 
              step="0.01"
              id="amount_paid" 
              v-model.number="editingInvoice!.amount_paid" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('amount_paid') }"
            />
            <p v-if="getFieldError('amount_paid')" class="mt-1 text-sm text-red-600">{{ getFieldError('amount_paid') }}</p>
          </div>
          <div>
            <label for="outstanding_balance" class="block text-sm font-medium text-gray-700">Outstanding Balance</label>
            <input 
              type="number" 
              step="0.01"
              id="outstanding_balance" 
              v-model.number="editingInvoice!.outstanding_balance" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('outstanding_balance') }"
            />
            <p v-if="getFieldError('outstanding_balance')" class="mt-1 text-sm text-red-600">{{ getFieldError('outstanding_balance') }}</p>
          </div>
          <div>
            <label for="due_date" class="block text-sm font-medium text-gray-700">Due Date</label>
            <input 
              type="date" 
              id="due_date" 
              v-model="editingInvoice!.due_date" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('due_date') }"
            />
            <p v-if="getFieldError('due_date')" class="mt-1 text-sm text-red-600">{{ getFieldError('due_date') }}</p>
          </div>
          <div>
            <label for="payment_date" class="block text-sm font-medium text-gray-700">Payment Date</label>
            <input 
              type="datetime-local" 
              id="payment_date" 
              v-model="editingInvoice!.payment_date" 
              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm" 
              :class="{ 'border-red-500': getFieldError('payment_date') }"
            />
            <p v-if="getFieldError('payment_date')" class="mt-1 text-sm text-red-600">{{ getFieldError('payment_date') }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div class="flex items-center">
            <input 
              type="checkbox" 
              id="testing" 
              v-model="editingInvoice!.testing" 
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label for="testing" class="ml-2 block text-sm font-medium text-gray-700">Testing Invoice</label>
          </div>
          <div class="flex items-center">
            <input 
              type="checkbox" 
              id="upgrade_downgrade_invoice" 
              v-model="editingInvoice!.upgrade_downgrade_invoice" 
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label for="upgrade_downgrade_invoice" class="ml-2 block text-sm font-medium text-gray-700">Upgrade/Downgrade Invoice</label>
          </div>
          <div class="flex items-center">
            <input 
              type="checkbox" 
              id="to_be_merged" 
              v-model="editingInvoice!.to_be_merged" 
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label for="to_be_merged" class="ml-2 block text-sm font-medium text-gray-700">To Be Merged</label>
          </div>
          <div class="flex items-center">
            <input 
              type="checkbox" 
              id="credit_added" 
              v-model="editingInvoice!.credit_added" 
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" 
            />
            <label for="credit_added" class="ml-2 block text-sm font-medium text-gray-700">Credit Added</label>
          </div>
        </div>

        <div v-if="saveError" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
          <strong class="font-bold">Error!</strong>
          <span class="block sm:inline"> {{ saveError }}</span>
        </div>

        <div v-if="saveSuccess" class="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
          <strong class="font-bold">Success!</strong>
          <span class="block sm:inline"> Invoice updated successfully.</span>
        </div>

        <div class="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <button 
            type="button" 
            @click="closeForm" 
            class="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            :disabled="loading"
            class="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="loading">Saving...</span>
            <span v-else>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>