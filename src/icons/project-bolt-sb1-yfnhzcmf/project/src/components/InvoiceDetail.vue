<template>
  <div class="max-w-4xl mx-auto bg-white">
    <!-- Header Actions -->
    <div class="print-hidden flex justify-between items-center mb-6 p-4 bg-gray-50 rounded-lg invoice-shadow">
      <div class="flex space-x-3">
        <button @click="printInvoice" class="btn-primary">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>
        <button @click="downloadPDF" class="btn-secondary">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download PDF
        </button>
        <button @click="sendEmail" class="btn-secondary">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 3.26a2 2 0 001.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          Send Email
        </button>
      </div>
      <div class="flex items-center space-x-4">
        <span class="status-badge" :class="statusClass">
          <span class="w-2 h-2 bg-current rounded-full mr-2"></span>
          {{ invoice.status }}
        </span>
      </div>
    </div>

    <!-- Invoice Content -->
    <div class="bg-white invoice-shadow-lg rounded-lg print:shadow-none print:rounded-none">
      <!-- Invoice Header -->
      <div class="px-8 py-8 print-break-inside-avoid">
        <div class="flex flex-col md:flex-row justify-between items-start mb-8">
          <!-- Company Logo & Info -->
          <div class="mb-6 md:mb-0">
            <div class="flex items-center mb-4">
              <div class="w-12 h-12 bg-primary-500 rounded-lg flex items-center justify-center mr-4">
                <span class="text-white font-bold text-xl">{{ companyInitials }}</span>
              </div>
              <div>
                <h1 class="text-2xl font-semibold text-gray-900">{{ company.name }}</h1>
                <p class="text-gray-600">{{ company.tagline }}</p>
              </div>
            </div>
            <div class="text-sm text-gray-600 space-y-1">
              <p>{{ company.address.street }}</p>
              <p>{{ company.address.city }}, {{ company.address.state }} {{ company.address.zip }}</p>
              <p>{{ company.phone }} • {{ company.email }}</p>
            </div>
          </div>

          <!-- Invoice Details -->
          <div class="text-right md:text-left">
            <h2 class="text-3xl font-bold text-primary-600 mb-2">INVOICE</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between md:justify-start md:space-x-8">
                <span class="text-gray-600">Invoice #:</span>
                <span class="font-semibold">{{ invoice.number }}</span>
              </div>
              <div class="flex justify-between md:justify-start md:space-x-8">
                <span class="text-gray-600">Date:</span>
                <span>{{ formatDate(invoice.date) }}</span>
              </div>
              <div class="flex justify-between md:justify-start md:space-x-8">
                <span class="text-gray-600">Due Date:</span>
                <span :class="{ 'text-error-600 font-semibold': isOverdue }">
                  {{ formatDate(invoice.dueDate) }}
                </span>
              </div>
              <div class="flex justify-between md:justify-start md:space-x-8">
                <span class="text-gray-600">Terms:</span>
                <span>{{ invoice.terms }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Billing Information -->
        <div class="grid md:grid-cols-2 gap-8 mb-8">
          <!-- Bill From -->
          <div>
            <h3 class="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Bill From</h3>
            <div class="text-sm text-gray-600 space-y-1">
              <p class="font-semibold text-gray-900">{{ company.name }}</p>
              <p>{{ company.address.street }}</p>
              <p>{{ company.address.city }}, {{ company.address.state }} {{ company.address.zip }}</p>
              <p>{{ company.phone }}</p>
              <p>{{ company.email }}</p>
            </div>
          </div>

          <!-- Bill To -->
          <div>
            <h3 class="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">Bill To</h3>
            <div class="text-sm text-gray-600 space-y-1">
              <p class="font-semibold text-gray-900">{{ invoice.billTo.name }}</p>
              <p>{{ invoice.billTo.company }}</p>
              <p>{{ invoice.billTo.address.street }}</p>
              <p>{{ invoice.billTo.address.city }}, {{ invoice.billTo.address.state }} {{ invoice.billTo.address.zip }}</p>
              <p>{{ invoice.billTo.phone }}</p>
              <p>{{ invoice.billTo.email }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Line Items -->
      <div class="px-8 print-break-inside-avoid">
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b-2 border-gray-200">
                <th class="text-left py-4 px-2 text-sm font-semibold text-gray-900 uppercase tracking-wide">Description</th>
                <th class="text-center py-4 px-2 text-sm font-semibold text-gray-900 uppercase tracking-wide">Qty</th>
                <th class="text-right py-4 px-2 text-sm font-semibold text-gray-900 uppercase tracking-wide">Rate</th>
                <th class="text-right py-4 px-2 text-sm font-semibold text-gray-900 uppercase tracking-wide">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr 
                v-for="(item, index) in invoice.items" 
                :key="index"
                class="border-b border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <td class="py-4 px-2">
                  <div>
                    <p class="font-medium text-gray-900">{{ item.description }}</p>
                    <p v-if="item.details" class="text-sm text-gray-600 mt-1">{{ item.details }}</p>
                  </div>
                </td>
                <td class="py-4 px-2 text-center text-sm text-gray-600">{{ item.quantity }}</td>
                <td class="py-4 px-2 text-right text-sm text-gray-600">${{ item.rate.toFixed(2) }}</td>
                <td class="py-4 px-2 text-right font-medium text-gray-900">${{ (item.quantity * item.rate).toFixed(2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Totals -->
      <div class="px-8 py-6 bg-gray-50 print-break-inside-avoid">
        <div class="flex justify-end">
          <div class="w-full max-w-sm space-y-3">
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Subtotal:</span>
              <span class="font-medium">${{ subtotal.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Tax ({{ invoice.taxRate }}%):</span>
              <span class="font-medium">${{ taxAmount.toFixed(2) }}</span>
            </div>
            <div v-if="invoice.discount > 0" class="flex justify-between text-sm">
              <span class="text-gray-600">Discount:</span>
              <span class="font-medium text-success-600">-${{ invoice.discount.toFixed(2) }}</span>
            </div>
            <div class="border-t pt-3 flex justify-between">
              <span class="text-lg font-semibold text-gray-900">Total:</span>
              <span class="text-2xl font-bold text-primary-600">${{ total.toFixed(2) }}</span>
            </div>
            <div v-if="invoice.amountPaid > 0" class="flex justify-between text-sm">
              <span class="text-gray-600">Amount Paid:</span>
              <span class="font-medium text-success-600">${{ invoice.amountPaid.toFixed(2) }}</span>
            </div>
            <div v-if="balanceDue > 0" class="border-t pt-2 flex justify-between">
              <span class="text-base font-semibold text-gray-900">Balance Due:</span>
              <span class="text-xl font-bold text-error-600">${{ balanceDue.toFixed(2) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Notes & Terms -->
      <div v-if="invoice.notes || invoice.paymentTerms" class="px-8 py-6 border-t print-break-inside-avoid">
        <div class="grid md:grid-cols-2 gap-8">
          <div v-if="invoice.notes">
            <h4 class="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-2">Notes</h4>
            <p class="text-sm text-gray-600 leading-relaxed">{{ invoice.notes }}</p>
          </div>
          <div v-if="invoice.paymentTerms">
            <h4 class="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-2">Payment Terms</h4>
            <p class="text-sm text-gray-600 leading-relaxed">{{ invoice.paymentTerms }}</p>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="px-8 py-4 bg-primary-600 text-white text-center text-sm print:bg-gray-100 print:text-gray-600">
        Thank you for your business!
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface InvoiceItem {
  description: string
  details?: string
  quantity: number
  rate: number
}

interface Address {
  street: string
  city: string
  state: string
  zip: string
}

interface BillTo {
  name: string
  company: string
  address: Address
  phone: string
  email: string
}

interface Company {
  name: string
  tagline: string
  address: Address
  phone: string
  email: string
}

interface Invoice {
  number: string
  date: string
  dueDate: string
  status: 'paid' | 'pending' | 'overdue'
  terms: string
  items: InvoiceItem[]
  taxRate: number
  discount: number
  amountPaid: number
  notes?: string
  paymentTerms?: string
  billTo: BillTo
}

// Sample data
const company: Company = {
  name: 'Creative Solutions Inc.',
  tagline: 'Innovative Design & Development',
  address: {
    street: '123 Business Ave, Suite 100',
    city: 'San Francisco',
    state: 'CA',
    zip: '94102'
  },
  phone: '(555) 123-4567',
  email: 'hello@creativesolutions.com'
}

const invoice: Invoice = {
  number: 'INV-2024-001',
  date: '2024-01-15',
  dueDate: '2024-02-14',
  status: 'pending',
  terms: 'Net 30',
  taxRate: 8.5,
  discount: 0,
  amountPaid: 0,
  notes: 'Thank you for choosing our services. Please remit payment within 30 days of invoice date.',
  paymentTerms: 'Payment is due within 30 days of invoice date. Late payments may incur a 1.5% monthly service charge.',
  billTo: {
    name: 'John Smith',
    company: 'Tech Startup LLC',
    address: {
      street: '456 Innovation Drive',
      city: 'Palo Alto',
      state: 'CA',
      zip: '94301'
    },
    phone: '(555) 987-6543',
    email: 'john@techstartup.com'
  },
  items: [
    {
      description: 'Website Design & Development',
      details: 'Custom responsive website with modern UI/UX design',
      quantity: 1,
      rate: 5500.00
    },
    {
      description: 'Logo Design',
      details: 'Brand identity package with multiple logo variations',
      quantity: 1,
      rate: 1200.00
    },
    {
      description: 'SEO Optimization',
      details: 'On-page SEO optimization and Google Analytics setup',
      quantity: 1,
      rate: 800.00
    },
    {
      description: 'Content Management Training',
      details: '2-hour training session for content updates',
      quantity: 2,
      rate: 150.00
    }
  ]
}

// Computed properties
const companyInitials = computed(() => {
  return company.name
    .split(' ')
    .map(word => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

const statusClass = computed(() => {
  switch (invoice.status) {
    case 'paid': return 'status-paid'
    case 'pending': return 'status-pending'
    case 'overdue': return 'status-overdue'
    default: return 'status-pending'
  }
})

const subtotal = computed(() => {
  return invoice.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0)
})

const taxAmount = computed(() => {
  return subtotal.value * (invoice.taxRate / 100)
})

const total = computed(() => {
  return subtotal.value + taxAmount.value - invoice.discount
})

const balanceDue = computed(() => {
  return Math.max(0, total.value - invoice.amountPaid)
})

const isOverdue = computed(() => {
  const today = new Date()
  const dueDate = new Date(invoice.dueDate)
  return invoice.status === 'overdue' || (today > dueDate && invoice.status !== 'paid')
})

// Methods
const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const printInvoice = (): void => {
  window.print()
}

const downloadPDF = (): void => {
  // In a real app, you'd implement PDF generation here
  console.log('Download PDF functionality would be implemented here')
}

const sendEmail = (): void => {
  // In a real app, you'd implement email sending here
  console.log('Send email functionality would be implemented here')
}
</script>

<style scoped>
.btn-primary {
  @apply inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors;
}

.btn-secondary {
  @apply inline-flex items-center px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors;
}

@media (max-width: 768px) {
  .grid-responsive {
    @apply grid-cols-1;
  }
}
</style>