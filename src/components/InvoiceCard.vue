<template>
  <div class="card animate-fade-in group hover:shadow-lg transition-all duration-300">
    <div class="border-l-4" 
         :class="statusBorderClass">
      <div class="p-5">
        <div class="flex justify-between items-start mb-3">
          <div>
            <h3 class="text-lg font-semibold text-gray-900 mb-1">
              {{ invoice.subscription_name }}
            </h3>
            <p class="text-sm text-gray-500">
              Invoice #{{ invoice.custom_id || invoice.number }}
            </p>
          </div>
          <StatusBadge :status="invoice.status" />
        </div>
        
        <div class="mb-4">
          <div class="flex justify-between text-sm mb-1">
            <span class="text-gray-500">Issue Date:</span>
            <span class="text-gray-700">{{ formatDate(invoice.issue_date) }}</span>
          </div>
          <div class="flex justify-between text-sm mb-1">
            <span class="text-gray-500">Due Date:</span>
            <span class="text-gray-700">{{ formatDate(invoice.due_date) }}</span>
          </div>
          <div class="flex justify-between text-sm">
            <span class="text-gray-500">Total:</span>
            <span class="font-semibold text-gray-900">
              {{ formatCurrency(invoice.total_amount, invoice.currency) }}
            </span>
          </div>
        </div>
        
        <div class="flex justify-end mt-4">
          <router-link 
            :to="`/invoice/${invoice.number}`" 
            class="btn btn-primary text-sm"
          >
            View Details
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Invoice } from '../types';
import { formatDate, formatCurrency } from '../utils/formatters';
import StatusBadge from './StatusBadge.vue';

const props = defineProps<{
  invoice: Invoice;
}>();

const statusBorderClass = computed(() => {
  switch(props.invoice.status.toLowerCase()) {
    case 'paid':
      return 'border-success-500';
    case 'pending':
      return 'border-warning-500';
    case 'overdue':
      return 'border-error-500';
    default:
      return 'border-gray-300';
  }
});
</script>