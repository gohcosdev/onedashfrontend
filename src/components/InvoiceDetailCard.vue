<template>
  <div class="card animate-slide-up bg-white shadow-card p-8 max-w-4xl w-full mx-auto">
    <!-- Header -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Invoice</h1>
        <p class="text-gray-600">#{{ invoice.custom_id || invoice.number }}</p>
      </div>
      <div class="mt-4 md:mt-0">
        <StatusBadge :status="invoice.status" class="text-sm px-3 py-1" />
      </div>
    </div>

    <!-- Dates -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
      <div>
        <h2 class="text-sm font-semibold text-gray-700 mb-1">Bill To</h2>
        <p class="text-gray-800">Account #{{ invoice.account }}</p>
        <p class="text-gray-800">User #{{ invoice.user }}</p>
      </div>
      <div class="space-y-2">
        <div class="flex justify-between">
          <span class="text-sm text-gray-500">Invoice Date:</span>
          <span class="text-sm font-medium">{{ formatDate(invoice.issue_date) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-gray-500">Due Date:</span>
          <span class="text-sm font-medium">{{ formatDate(invoice.due_date || null) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-gray-500">Billing Period:</span>
          <span class="text-sm font-medium">{{ billingPeriod }}</span>
        </div>
      </div>
    </div>

    <!-- Line Items -->
    <div class="mb-8">
      <h2 class="text-sm font-semibold text-gray-700 mb-4">Line Items</h2>
      <div class="bg-gray-50 rounded-lg overflow-hidden">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-100">
            <tr>
              <th scope="col" class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
              <th scope="col" class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="line in invoice.lines" :key="line.id">
              <td class="px-4 py-3 text-sm text-gray-900">{{ line.line_description }}</td>
              <td class="px-4 py-3 text-sm text-gray-900 text-right">{{ formatCurrency(line.amount, invoice.currency) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Payment Info -->
    <div class="mb-6">
      <h2 class="text-sm font-semibold text-gray-700 mb-4">Payment Information</h2>
      <div class="bg-gray-50 p-4 rounded-lg">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p class="text-sm text-gray-600 mb-1">Payment Method</p>
            <p class="font-medium">{{ invoice.payment_method }}</p>
          </div>
          <div v-if="invoice.payment_date">
            <p class="text-sm text-gray-600 mb-1">Payment Date</p>
            <p class="font-medium">{{ formatDate(invoice.payment_date) }}</p>
          </div>
          <div v-if="invoice.paypal_subscription_id">
            <p class="text-sm text-gray-600 mb-1">PayPal Subscription ID</p>
            <p class="font-medium">{{ invoice.paypal_subscription_id }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Summary -->
    <div class="border-t border-gray-200 pt-6">
      <!-- Breakdown of amounts (if any non-zero components exist) -->
      <div v-if="showBreakdown" class="mb-4 space-y-1">
        <div v-if="parseFloat(invoice.initial_amount || '0') > 0" class="flex justify-between text-sm">
          <span class="text-gray-500">Initial Amount (Domains, Setup fees)</span>
          <span class="text-gray-700">{{ formatCurrency(invoice.initial_amount || '0', invoice.currency) }}</span>
        </div>
        <div v-if="parseFloat(invoice.subscription_total || '0') > 0" class="flex justify-between text-sm">
          <span class="text-gray-500">Subscription Amount (Hosting, Services)</span>
          <span class="text-gray-700">{{ formatCurrency(invoice.subscription_total || '0', invoice.currency) }}</span>
        </div>
        <div v-if="parseFloat(invoice.non_subscription_total || '0') > 0" class="flex justify-between text-sm">
          <span class="text-gray-500">Other Items</span>
          <span class="text-gray-700">{{ formatCurrency(invoice.non_subscription_total || '0', invoice.currency) }}</span>
        </div>
      </div>
      
      <!-- Subtotal (before tax) -->
      <div class="flex justify-between mb-2">
        <span class="text-gray-600 font-medium">Subtotal</span>
        <span class="text-gray-800 font-medium">{{ formatCurrency(calculatedSubtotal || '0.00', invoice.currency) }}</span>
      </div>
      
      <!-- Tax -->
      <div v-if="hasTax" class="flex justify-between mb-2">
        <span class="text-gray-600">
          Tax/VAT
          <span v-if="invoice.tax_rate" class="text-xs text-gray-500">({{ invoice.tax_rate }}%)</span>
        </span>
        <span class="text-gray-800">{{ formatCurrency(calculatedTax, invoice.currency) }}</span>
      </div>
      
      <!-- Credit Applied -->
      <div v-if="parseFloat(invoice.deducted_credit || '0') > 0" class="flex justify-between mb-2">
        <span class="text-gray-600">Credit Applied</span>
        <span class="text-gray-800 text-green-600">-{{ formatCurrency(invoice.deducted_credit || '0', invoice.currency) }}</span>
      </div>
      
      <!-- Total -->
      <div class="flex justify-between mb-2 pt-2 border-t border-gray-200 font-semibold text-lg">
        <span>Total</span>
        <span>{{ formatCurrency(invoice.total_incl_tax || invoice.total_amount, invoice.currency) }}</span>
      </div>
      
      <!-- Payment Status Info -->
      <div v-if="invoice.status === 'paid'" class="flex justify-between text-green-600 font-medium mt-2">
        <span>Amount Paid</span>
        <span>{{ formatCurrency(invoice.amount_paid || invoice.total_incl_tax || invoice.total_amount, invoice.currency) }}</span>
      </div>
      
      <div v-else-if="isOverdueOrPending" class="flex justify-between text-red-600 font-medium mt-2">
        <span>Outstanding Balance</span>
        <span>{{ formatCurrency(invoice.outstanding_balance || invoice.total_incl_tax || invoice.total_amount, invoice.currency) }}</span>
      </div>
      
      <!-- Payment Date -->
      <div v-if="invoice.payment_date" class="flex justify-between text-sm text-gray-500 mt-2">
        <span>Paid on</span>
        <span>{{ formatDate(invoice.payment_date) }}</span>
      </div>
    </div>

    <!-- Notes -->
    <div v-if="invoice.notes" class="mt-6 bg-gray-50 p-4 rounded-lg">
      <h2 class="text-sm font-semibold text-gray-700 mb-2">Notes</h2>
      <p class="text-sm text-gray-600">{{ invoice.notes }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import StatusBadge from './StatusBadge.vue';

interface Invoice {
  custom_id?: string;
  number: string;
  status: string;
  account: string;
  user: string;
  issue_date: string;
  due_date?: string;
  start_date?: string;
  end_date?: string;
  lines: Array<{
    id: string;
    line_description: string;
    amount: string;
  }>;
  payment_method?: string;
  payment_date?: string;
  paypal_subscription_id?: string;
  subscription_total?: string;
  non_subscription_total?: string;
  initial_amount?: string;
  total_amount: string;
  total_excl_tax?: string;
  total_incl_tax?: string;
  tax_total?: string;
  tax_rate?: number;
  deducted_credit?: string;
  amount_paid?: string;
  outstanding_balance?: string;
  currency: string;
  notes?: string;
}

const props = defineProps<{
  invoice: Invoice;
  formatDate: (dateString: string | null) => string;
  formatCurrency: (amount: string, currencyCode: string) => string;
}>();

const billingPeriod = computed(() => {
  if (!props.invoice.start_date || !props.invoice.end_date) {
    return 'N/A';
  }
  const start = new Date(props.invoice.start_date);
  const end = new Date(props.invoice.end_date);
  return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`;
});

const subtotalFallback = computed(() => {
  const subscriptionTotal = parseFloat(props.invoice.subscription_total || '0');
  const nonSubscriptionTotal = parseFloat(props.invoice.non_subscription_total || '0');
  const initialAmount = parseFloat(props.invoice.initial_amount || '0');
  return (subscriptionTotal + nonSubscriptionTotal + initialAmount).toString();
});

const calculatedSubtotal = computed(() => {
  // First, try to use total_excl_tax if it's a valid positive number
  const totalExclTax = parseFloat(props.invoice.total_excl_tax || '0');
  if (totalExclTax > 0) {
    return props.invoice.total_excl_tax;
  }
  
  // Fallback 1: Calculate from components
  const fallbackAmount = parseFloat(subtotalFallback.value);
  if (fallbackAmount > 0) {
    return subtotalFallback.value;
  }
  
  // Fallback 2: If we have tax info, calculate subtotal from total - tax
  const totalAmount = parseFloat(props.invoice.total_incl_tax || props.invoice.total_amount || '0');
  const taxAmount = parseFloat(props.invoice.tax_total || '0');
  
  if (totalAmount > 0 && taxAmount >= 0) {
    const calculatedSubtotal = totalAmount - taxAmount;
    return calculatedSubtotal > 0 ? calculatedSubtotal.toFixed(2) : '0.00';
  }
  
  // Final fallback
  return '0.00';
});

const calculatedTax = computed(() => {
  // Use tax_total if available
  if (props.invoice.tax_total && parseFloat(props.invoice.tax_total) > 0) {
    return props.invoice.tax_total;
  }
  
  // Calculate tax from subtotal and rate if available
  const subtotalValue = calculatedSubtotal.value || '0';
  if (props.invoice.tax_rate && parseFloat(subtotalValue) > 0) {
    const subtotal = parseFloat(subtotalValue);
    const rate = props.invoice.tax_rate / 100;
    return (subtotal * rate).toFixed(2);
  }
  
  // Calculate as difference between total and subtotal
  const total = parseFloat(props.invoice.total_incl_tax || props.invoice.total_amount || '0');
  const subtotal = parseFloat(subtotalValue);
  const calculatedTaxAmount = total - subtotal;
  
  return calculatedTaxAmount > 0 ? calculatedTaxAmount.toFixed(2) : '0.00';
});

const showBreakdown = computed(() => {
  const initialAmount = parseFloat(props.invoice.initial_amount || '0');
  const subscriptionTotal = parseFloat(props.invoice.subscription_total || '0');
  const nonSubscriptionTotal = parseFloat(props.invoice.non_subscription_total || '0');
  
  // Show breakdown if we have more than one component with value > 0
  const componentsWithValue = [initialAmount, subscriptionTotal, nonSubscriptionTotal].filter(amt => amt > 0);
  return componentsWithValue.length > 1;
});

const hasTax = computed(() => {
  const taxTotal = parseFloat(calculatedTax.value || '0');
  const taxRate = props.invoice.tax_rate || 0;
  return taxTotal > 0 || taxRate > 0;
});

const isOverdueOrPending = computed(() => {
  const status = props.invoice.status?.toLowerCase() || '';
  return ['overdue', 'pending', 'unpaid', 'due'].includes(status);
});
</script>