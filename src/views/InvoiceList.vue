<!-- InvoiceList.vue -->
<template>
  <div class="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto">
    <div class="mb-6">
      <h1 class="text-2xl sm:text-3xl font-sans text-gray-800">My Invoices</h1>
      <p class="text-sm text-gray-500 mt-1">A record of your billing history.</p>
    </div>

    <div v-if="isLoading" class="text-center py-10">
      <p>Loading invoices...</p>
    </div>
    <div v-else-if="error" class="bg-red-50 border-l-4 border-red-400 p-4">
      <p class="text-red-700">{{ error }}</p>
    </div>
    <div v-else-if="invoices.length === 0" class="text-center py-10 ">
      <p class="text-gray-500">You don't have any invoices yet.</p>
        <div class="w-80 h-96 bg-white border-2 border-dotted border-gray-400 rounded-lg shadow-lg p-6 flex flex-col">

    <div class="flex justify-between items-start">
      <div class="w-12 h-12 border-2 border-dotted border-gray-300 rounded"></div>
      <h2 class="text-xl font-bold tracking-widest text-gray-700">INVOICE</h2>
    </div>

    <div class="flex-grow mt-8 space-y-5">
      <div class="h-6 w-full border-b-2 border-dotted border-gray-300"></div>
      <div class="h-6 w-full border-b-2 border-dotted border-gray-300"></div>
      <div class="h-6 w-full border-b-2 border-dotted border-gray-300"></div>
      <div class="h-6 w-full border-b-2 border-dotted border-gray-300"></div>
    </div>

    <div class="mt-4">
      <div class="flex justify-end">
        <div class="w-1/2 h-8 border-b-2 border-t-2 border-dotted border-gray-400 flex items-center justify-between px-2">
          <span class="font-bold text-gray-600">TOTAL</span>
          <span class="w-16 h-4 bg-gray-200 rounded-sm"></span>
        </div>
      </div>
    </div>

  </div>
    </div>

    <div v-else class="space-y-3">
      <router-link
        v-for="invoice in invoices"
        :key="invoice.number"
        :to="{ name: 'invoice-detail', params: { number: invoice.number } }"
        class="block bg-white p-4 rounded-lg shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-500 transition-all duration-200"
      >
        <div class="flex justify-between items-center">
          <div>
            <p class="font-medium text-gray-800">Invoice #{{ invoice.number }}</p>
            <p class="text-sm text-gray-500">Issued: {{ formatDate(invoice.issue_date) }}</p>
          </div>
          <div class="text-right">
            <p class="font-semibold text-lg text-gray-900">{{ formatCurrency(invoice.total_amount, invoice.currency) }}</p>
            <span :class="statusClass(invoice.status)" class="px-2 py-1 text-xs font-medium rounded-full">
              {{ invoice.status }}
            </span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { get } from '@/services/api'; // Assuming you have a configured API service

const invoices = ref([]);
const isLoading = ref(true);
const error = ref<string | null>(null);

const fetchInvoices = async () => {
  isLoading.value = true;
  error.value = null;
  try {
    invoices.value = await get('api/payment/invoices/');
    console.log("Invoices fetched successfully:", invoices.value);
  } catch (err) {
    error.value = "Failed to load your invoices. Please try again later.";
  } finally {
    isLoading.value = false;
  }
};

const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();
const formatCurrency = (amount: string, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(parseFloat(amount));

const statusClass = (status: string) => {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus === 'paid') return 'bg-green-100 text-green-800';
  if (['unpaid', 'due', 'overdue'].includes(lowerStatus)) return 'bg-yellow-100 text-yellow-800';
  return 'bg-gray-100 text-gray-800';
};

onMounted(fetchInvoices);
</script>
