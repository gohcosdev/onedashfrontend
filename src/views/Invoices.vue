<script setup lang="ts">
import { ref, computed } from 'vue';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import Badge from '../components/ui/Badge.vue';

// Mock data for invoices
const invoices = ref([
  {
    id: 'INV-2023-09',
    amount: 74.98,
    status: 'paid',
    date: '2023-09-01',
    dueDate: '2023-09-15',
    paidDate: '2023-09-10',
    items: [
      { name: 'Web Hosting Pro', description: 'Monthly service', amount: 29.99 },
      { name: 'Email Server', description: 'Monthly service', amount: 15.99 },
      { name: 'Development Sandbox', description: 'Monthly service', amount: 19.99 },
      { name: 'Domain Renewal - example.com', description: 'Annual renewal', amount: 9.01 }
    ]
  },
  {
    id: 'INV-2023-08',
    amount: 65.97,
    status: 'paid',
    date: '2023-08-01',
    dueDate: '2023-08-15',
    paidDate: '2023-08-12',
    items: [
      { name: 'Web Hosting Pro', description: 'Monthly service', amount: 29.99 },
      { name: 'Email Server', description: 'Monthly service', amount: 15.99 },
      { name: 'Development Sandbox', description: 'Monthly service', amount: 19.99 }
    ]
  }
]);

// Selected invoice for viewing details
const selectedInvoice = ref(null);

// Filter and search
const statusFilter = ref('all');
const searchQuery = ref('');

// Sorting
const sortField = ref('date');
const sortDirection = ref('desc');

// Format date
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString();
};

// View invoice details
const viewInvoice = (invoice) => {
  selectedInvoice.value = invoice;
};

// Back to invoice list
const backToList = () => {
  selectedInvoice.value = null;
};

// Download invoice
const downloadInvoice = (invoice) => {
  alert(`Downloading invoice ${invoice.id}`);
};

// Sort invoices
const sortInvoices = (field) => {
  if (sortField.value === field) {
    // Toggle direction if same field is clicked
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
  } else {
    // Default to descending for new field
    sortField.value = field;
    sortDirection.value = 'desc';
  }
};

// Computed property for filtered and sorted invoices
const filteredInvoices = computed(() => {
  let result = [...invoices.value];
  
  // Apply status filter
  if (statusFilter.value !== 'all') {
    result = result.filter(invoice => invoice.status === statusFilter.value);
  }
  
  // Apply search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(invoice => 
      invoice.id.toLowerCase().includes(query) || 
      invoice.amount.toString().includes(query) ||
      invoice.date.toLowerCase().includes(query) ||
      invoice.dueDate.toLowerCase().includes(query)
    );
  }
  
  // Apply sorting
  result.sort((a, b) => {
    let comparison = 0;
    
    if (sortField.value === 'id') {
      comparison = a.id.localeCompare(b.id);
    } else if (sortField.value === 'amount') {
      comparison = a.amount - b.amount;
    } else if (sortField.value === 'date') {
      comparison = new Date(a.date) - new Date(b.date);
    } else if (sortField.value === 'dueDate') {
      comparison = new Date(a.dueDate) - new Date(b.dueDate);
    }
    
    return sortDirection.value === 'asc' ? comparison : -comparison;
  });
  
  return result;
});

// Get sort icon for a field
const getSortIcon = (field) => {
  if (sortField.value !== field) return '↕️';
  return sortDirection.value === 'asc' ? '↑' : '↓';
};
</script>

<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-neutral-900">Invoices</h1>
      <p class="text-neutral-500">View and download your invoices</p>
    </div>
    
    <!-- Invoice list view -->
    <div v-if="!selectedInvoice">
      <div class="flex justify-between items-center mb-6">
        <div class="flex space-x-2">
          <button 
            @click="statusFilter = 'all'"
            :class="[
              'px-3 py-1.5 text-sm rounded-md',
              statusFilter === 'all' 
                ? 'bg-primary-500 text-white' 
                : 'bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50'
            ]"
          >
            All
          </button>
          <button 
            @click="statusFilter = 'pending'"
            :class="[
              'px-3 py-1.5 text-sm rounded-md',
              statusFilter === 'pending' 
                ? 'bg-primary-500 text-white' 
                : 'bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50'
            ]"
          >
            Pending
          </button>
          <button 
            @click="statusFilter = 'paid'"
            :class="[
              'px-3 py-1.5 text-sm rounded-md',
              statusFilter === 'paid' 
                ? 'bg-primary-500 text-white' 
                : 'bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50'
            ]"
          >
            Paid
          </button>
        </div>
      </div>
      
      <Card>
        <div class="p-4 border-b border-neutral-200">
          <div class="relative w-full max-w-md">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search invoices..."
              class="w-full rounded-md border-neutral-300 bg-neutral-50 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-400">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
          </div>
        </div>
        
        <!-- Invoice list -->
        <div class="divide-y divide-neutral-200">
          <!-- Table headers with sorting -->
          <div class="hidden md:grid grid-cols-12 p-4 bg-neutral-50 border-b border-neutral-200">
            <div class="col-span-3 flex items-center">
              <button @click="sortInvoices('id')" class="flex items-center font-medium text-neutral-700 text-sm">
                Invoice ID
                <span class="ml-1">{{ getSortIcon('id') }}</span>
              </button>
            </div>
            <div class="col-span-2 flex items-center">
              <button @click="sortInvoices('status')" class="flex items-center font-medium text-neutral-700 text-sm">
                Status
                <span class="ml-1">{{ getSortIcon('status') }}</span>
              </button>
            </div>
            <div class="col-span-2 flex items-center">
              <button @click="sortInvoices('date')" class="flex items-center font-medium text-neutral-700 text-sm">
                Date
                <span class="ml-1">{{ getSortIcon('date') }}</span>
              </button>
            </div>
            <div class="col-span-2 flex items-center">
              <button @click="sortInvoices('dueDate')" class="flex items-center font-medium text-neutral-700 text-sm">
                Due Date
                <span class="ml-1">{{ getSortIcon('dueDate') }}</span>
              </button>
            </div>
            <div class="col-span-2 flex items-center justify-end">
              <button @click="sortInvoices('amount')" class="flex items-center font-medium text-neutral-700 text-sm">
                Amount
                <span class="ml-1">{{ getSortIcon('amount') }}</span>
              </button>
            </div>
            <div class="col-span-1"></div>
          </div>
          
          <!-- Invoice items -->
          <div 
            v-for="invoice in filteredInvoices" 
            :key="invoice.id"
            class="p-4 hover:bg-neutral-50 transition-colors"
          >
            <div class="flex flex-col md:grid md:grid-cols-12 md:items-center">
              <div class="mb-3 md:mb-0 md:col-span-3">
                <h3 class="text-lg font-medium text-neutral-900">{{ invoice.id }}</h3>
              </div>
              <div class="mb-3 md:mb-0 md:col-span-2">
                <Badge 
                  :variant="invoice.status === 'paid' ? 'success' : 'warning'" 
                >
                  {{ invoice.status }}
                </Badge>
              </div>
              <div class="mb-3 md:mb-0 md:col-span-2 text-sm text-neutral-500">
                {{ formatDate(invoice.date) }}
              </div>
              <div class="mb-3 md:mb-0 md:col-span-2 text-sm text-neutral-500">
                {{ formatDate(invoice.dueDate) }}
              </div>
              <div class="mb-3 md:mb-0 md:col-span-2 text-sm text-neutral-900 text-right">
                ${{ invoice.amount.toFixed(2) }}
              </div>
              <div class="md:col-span-1 flex md:justify-end space-x-2">
                <button 
                  variant="outline" 
                  size="sm"
                  @click="viewInvoice(invoice)"
                >
                  View
                </button>
                <button 
                  variant="primary" 
                  size="sm"
                  @click="downloadInvoice(invoice)"
                  class="hidden md:inline-flex"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
    
    <!-- Invoice detail view -->
    <div v-if="selectedInvoice">
      <div class="mb-4">
        <button variant="secondary" size="sm" @click="backToList">
          <span class="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 mr-1">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Back to invoices
          </span>
        </button>
      </div>
      
      <Card>
        <div class="flex justify-between items-start mb-6 pb-6 border-b border-neutral-200">
          <div>
            <h2 class="text-xl font-semibold text-neutral-900">Invoice {{ selectedInvoice.id }}</h2>
            <p class="text-neutral-500 mt-1">Issued on {{ formatDate(selectedInvoice.date) }}</p>
          </div>
          
          <Badge :variant="selectedInvoice.status === 'paid' ? 'success' : 'warning'">
            {{ selectedInvoice.status }}
          </Badge>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <h3 class="text-sm font-medium text-neutral-700 mb-2">Billing Information</h3>
            <p class="text-sm text-neutral-600">John Doe</p>
            <p class="text-sm text-neutral-600">john@example.com</p>
            <p class="text-sm text-neutral-600">123 Main Street</p>
            <p class="text-sm text-neutral-600">New York, NY 10001</p>
            <p class="text-sm text-neutral-600">United States</p>
          </div>
          
          <div>
            <h3 class="text-sm font-medium text-neutral-700 mb-2">Payment Details</h3>
            <p class="text-sm text-neutral-600"><span class="font-medium">Due Date:</span> {{ formatDate(selectedInvoice.dueDate) }}</p>
            <p v-if="selectedInvoice.paidDate" class="text-sm text-neutral-600">
              <span class="font-medium">Paid On:</span> {{ formatDate(selectedInvoice.paidDate) }}
            </p>
            <p class="text-sm text-neutral-600"><span class="font-medium">Payment Method:</span> Visa ending in 4242</p>
          </div>
        </div>
        
        <div class="mb-6">
          <h3 class="text-sm font-medium text-neutral-700 mb-3">Invoice Items</h3>
          
          <table class="w-full">
            <thead>
              <tr class="bg-neutral-50 border-b border-neutral-200">
                <th class="px-4 py-2 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Item
                </th>
                <th class="px-4 py-2 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Description
                </th>
                <th class="px-4 py-2 text-right text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-200">
              <tr v-for="(item, index) in selectedInvoice.items" :key="index">
                <td class="px-4 py-3 text-sm text-neutral-900">
                  {{ item.name }}
                </td>
                <td class="px-4 py-3 text-sm text-neutral-600">
                  {{ item.description }}
                </td>
                <td class="px-4 py-3 text-sm text-neutral-900 text-right">
                  ${{ item.amount.toFixed(2) }}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="border-t border-neutral-200">
                <td colspan="2" class="px-4 py-3 text-sm font-medium text-neutral-900 text-right">
                  Total
                </td>
                <td class="px-4 py-3 text-base font-semibold text-neutral-900 text-right">
                  ${{ selectedInvoice.amount.toFixed(2) }}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        
        <div class="flex justify-end">
          <button 
            variant="primary"
            @click="downloadInvoice(selectedInvoice)"
          >
            Download PDF
          </button>
        </div>
      </Card>
    </div>
  </div>
</template>

<style scoped>
input {
  outline: none;
}

button {
  transition: all 0.2s ease;
}
</style>