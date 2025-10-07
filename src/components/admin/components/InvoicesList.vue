<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { get } from '@/services/api';
import type { Invoice } from '@/types'; // Assuming this type is correctly defined in your types.ts
import { DocumentTextIcon, MagnifyingGlassIcon, CurrencyDollarIcon, PencilSquareIcon } from '@heroicons/vue/24/outline'; // Added PencilSquareIcon

// Import the new InvoiceEditForm component
import InvoiceEditForm from './InvoiceEditForm.vue'; // Adjust path if needed

const invoices = ref<Invoice[]>([]);
const loading = ref(true);
const searchQuery = ref('');
const statusFilter = ref('all');
const currentPage = ref(1);
const itemsPerPage = 10;

// State for the edit form
const showEditModal = ref(false);
const selectedInvoice = ref<Invoice | null>(null);

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'issued', label: 'Issued' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' } // Added 'refunded' based on your getStatusColor
];

const filteredInvoices = computed(() => {
  let filtered = invoices.value;
  
  if (searchQuery.value) {
    filtered = filtered.filter(invoice => 
      invoice.subscription_name?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      invoice.custom_id?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      invoice.line_description?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      invoice.number?.toLowerCase().includes(searchQuery.value.toLowerCase()) // Added invoice.number to search
    );
  }
  
  if (statusFilter.value !== 'all') {
    filtered = filtered.filter(invoice => invoice.status === statusFilter.value);
  }
  
  return filtered;
});

const paginatedInvoices = computed(() => {
  const startIndex = (currentPage.value - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  return filteredInvoices.value.slice(startIndex, endIndex);
});

const totalPages = computed(() => 
  Math.ceil(filteredInvoices.value.length / itemsPerPage)
);

const fetchInvoices = async () => {
  try {
    loading.value = true;
    const response = await get('api/invoices/');
    // Assuming your DRF list view might return results in a 'results' key or directly
    invoices.value = response.results || response; 
  } catch (error) {
    console.error('Failed to fetch invoices:', error);
    // Mock data for demonstration, ensure it matches your Invoice type and backend structure
    invoices.value = [
      {
        id: 1,
        number: 'INV-001', // Added number
        subscription_name: 'Premium Hosting Plan',
        custom_id: 'CUST-001', // Example custom_id
        line_description: 'Monthly premium hosting service', // Example line_description
        status: 'paid',
        total_amount: 99.99,
        initial_amount: 99.99,
        subscription_total: 99.99,
        non_subscription_total: 0,
        currency: 'USD',
        created_at: '2024-01-15T10:30:00Z',
        due_date: '2024-02-15',
        payment_date: '2024-01-16T14:20:00Z',
        billingterm: 'Monthly',
        payment_method: 'CreditCard',
        testing: false,
        upgrade_downgrade_invoice: false,
        to_be_merged: false,
        credit_added: false,
        amount_paid: 99.99,
        outstanding_balance: 0
      },
      {
        id: 2,
        number: 'INV-002',
        subscription_name: 'Basic Hosting Plan',
        custom_id: 'CUST-002',
        line_description: 'Monthly basic hosting service',
        status: 'unpaid',
        total_amount: 49.99,
        initial_amount: 49.99,
        subscription_total: 49.99,
        non_subscription_total: 0,
        currency: 'USD',
        created_at: '2024-01-20T09:15:00Z',
        due_date: '2024-02-20',
        billingterm: 'Monthly',
        payment_method: 'Paypal',
        testing: false,
        upgrade_downgrade_invoice: false,
        to_be_merged: false,
        credit_added: false,
        amount_paid: 0,
        outstanding_balance: 49.99
      },
      {
        id: 3,
        number: 'INV-003',
        subscription_name: 'Enterprise Hosting Plan',
        custom_id: 'CUST-003',
        line_description: 'Annual enterprise hosting with support',
        status: 'pending',
        total_amount: 299.99,
        initial_amount: 299.99,
        subscription_total: 299.99,
        non_subscription_total: 0,
        currency: 'USD',
        created_at: '2024-01-22T11:45:00Z',
        due_date: '2024-02-22',
        billingterm: 'Annually', // Changed to Annually
        payment_method: 'CreditCard',
        testing: false,
        upgrade_downgrade_invoice: true,
        to_be_merged: false,
        credit_added: false,
        amount_paid: 0,
        outstanding_balance: 299.99
      }
    ];
  } finally {
    loading.value = false;
  }
};

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    'paid': 'status-paid',
    'unpaid': 'status-unpaid',
    'pending': 'status-pending',
    'draft': 'status-draft',
    'issued': 'status-issued',
    'cancelled': 'status-cancelled',
    'refunded': 'status-refunded'
  };
  return colors[status] || 'status-default';
};

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const formatCurrency = (amount: number | undefined, currency: string = 'USD') => {
  if (typeof amount !== 'number') return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

// --- New methods for managing the edit modal ---
const openEditModal = (invoice: Invoice) => {
  selectedInvoice.value = { ...invoice }; // Create a copy to prevent direct mutation
  showEditModal.value = true;
};

const handleInvoiceUpdated = () => {
  showEditModal.value = false;
  selectedInvoice.value = null;
  fetchInvoices(); // Re-fetch invoices to get the latest data
};

const handleCloseEditModal = () => {
  showEditModal.value = false;
  selectedInvoice.value = null;
};
// --- End new methods ---

onMounted(() => {
  fetchInvoices();
});
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-gray-200">
    <div class="px-6 py-4 border-b border-gray-200">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <h2 class="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <DocumentTextIcon class="w-5 h-5" />
          Invoices Management
        </h2>
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="relative">
            <MagnifyingGlassIcon class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search invoices..."
              class="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            v-model="statusFilter"
            class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option v-for="option in statusOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Invoice
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Subscription
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Amount
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Due Date
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Payment
            </th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Created
            </th>
            <th class="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-if="loading" v-for="n in 5" :key="n" class="animate-pulse">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center">
                <div class="w-8 h-8 bg-gray-200 rounded"></div>
                <div class="ml-3">
                  <div class="h-4 w-20 bg-gray-200 rounded"></div>
                </div>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-4 w-32 bg-gray-200 rounded"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-4 w-16 bg-gray-200 rounded"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-6 w-16 bg-gray-200 rounded-full"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-4 w-24 bg-gray-200 rounded"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="h-4 w-20 bg-gray-200 rounded"></div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center">
              <div class="h-8 w-20 bg-gray-200 rounded-md mx-auto"></div>
            </td>
          </tr>
          <tr v-else v-for="invoice in paginatedInvoices" :key="invoice.number" class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center">
                <div class="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                  <CurrencyDollarIcon class="w-4 h-4 text-blue-600" />
                </div>
                <div class="ml-3">
                  <div class="text-sm font-medium text-gray-900">
                    {{ invoice.number || `#${invoice.number}` }} </div>
                </div>
              </div>
            </td>
            <td class="px-6 py-4">
              <div class="text-sm text-gray-900">
                {{ invoice.subscription_name || 'N/A' }}
              </div>
              <div class="text-sm text-gray-500">
                {{ invoice.billingterm || 'One-time' }}
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-900">
                {{ formatCurrency(invoice.total_amount, invoice.currency) }}
              </div>
              <div v-if="invoice.outstanding_balance && invoice.outstanding_balance > 0" class="text-sm text-red-600">
                {{ formatCurrency(invoice.outstanding_balance, invoice.currency) }} due
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span :class="['inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', getStatusColor(invoice.status)]">
                {{ invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1) }}
              </span>
              <div v-if="invoice.upgrade_downgrade_invoice" class="text-xs text-blue-600 mt-1">
                Upgrade/Downgrade
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {{ formatDate(invoice.due_date) }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm text-gray-900">
                {{ invoice.payment_method || 'N/A' }}
              </div>
              <div v-if="invoice.payment_date" class="text-sm text-gray-500">
                Paid {{ formatDate(invoice.payment_date) }}
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
              {{ formatDate(invoice.created_at) }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center">
              <button
                @click="openEditModal(invoice)"
                class="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <PencilSquareIcon class="w-4 h-4 mr-1" />
                Manage
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
      <div class="text-sm text-gray-700">
        Showing {{ (currentPage - 1) * itemsPerPage + 1 }} to {{ Math.min(currentPage * itemsPerPage, filteredInvoices.length) }} of {{ filteredInvoices.length }} results
      </div>
      <div class="flex items-center space-x-2">
        <button
          @click="currentPage--"
          :disabled="currentPage === 1"
          class="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <span class="px-3 py-1 text-sm">
          Page {{ currentPage }} of {{ totalPages }}
        </span>
        <button
          @click="currentPage++"
          :disabled="currentPage === totalPages"
          class="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>

    <InvoiceEditForm 
      v-if="showEditModal" 
      :invoice="selectedInvoice" 
      @invoice-updated="handleInvoiceUpdated" 
      @close="handleCloseEditModal"
    />
  </div>
</template>

<style scoped>
/* Modern status badge styles with gradients and white text */
.status-paid {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.status-unpaid {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
}

.status-pending {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(245, 158, 11, 0.3);
}

.status-draft {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
}

.status-issued {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
}

.status-cancelled {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
}

.status-refunded {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(139, 92, 246, 0.3);
}

.status-default {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(156, 163, 175, 0.3);
}

/* Enhance table and card styling */
.bg-white {
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  border-radius: 12px;
  overflow: hidden;
}

.bg-gray-50 {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.bg-gray-50 th {
  color: #ffffff;
  font-weight: 700;
}

tbody tr {
  transition: all 0.2s ease;
}

tbody tr:hover {
  background: linear-gradient(to right, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
  transform: scale(1.005);
}

/* Modern button styling */
button.inline-flex {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  font-weight: 600;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);
  border-radius: 8px;
}

button.inline-flex:hover {
  background: linear-gradient(135deg, #5568d3 0%, #6b3fa0 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(102, 126, 234, 0.4);
}

/* Pagination buttons */
button.px-3 {
  transition: all 0.2s ease;
  border-radius: 6px;
}

button.px-3:hover:not(:disabled) {
  background-color: #667eea;
  color: #ffffff;
  transform: translateY(-1px);
}

/* Input fields */
input[type="text"], select {
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  transition: all 0.3s ease;
}

input[type="text"]:focus, select:focus {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15);
  outline: none;
}
</style>