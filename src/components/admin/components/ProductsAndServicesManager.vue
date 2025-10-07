<template>
  <div class="product-service-manager">
    <!-- Header -->
    <div class="manager-header">
      <div class="header-content">
        <h1 class="page-title">{{ serviceData.name || 'Product & Service Management' }}</h1>
        <div class="header-meta">
          <span class="service-id">Service ID: {{ currentServiceId || 'Loading...' }}</span>
          <span v-if="isRouteMode" class="service-id text-blue-600">(Route Mode)</span>
          <span v-else class="service-id text-green-600">(Prop Mode)</span>
          <div v-if="serviceData.status" class="status-badge" :class="getStatusClass(serviceData.status)">
            {{ serviceData.status }}
          </div>
        </div>
      </div>
    </div>

    <!-- Tab Navigation -->
    <div class="tab-navigation">
      <div class="tab-container">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="['tab-button', { active: activeTab === tab.key }]"
          @click="setActiveTab(tab.key)"
        >
          <component :is="tab.icon" class="tab-icon" />
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      <!-- Loading Overlay -->
      <div v-if="loading" class="loading-overlay">
        <div class="loading-spinner">
          <Loader2 class="animate-spin" />
          <span class="font-medium mt-6">Loading service data...</span>
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="isRouteMode && !currentServiceId && !loading" class="error-state">
        <h3>Service Not Found</h3>
        <p>The requested service could not be found or you don't have permission to view it.</p>
      </div>

      <!-- Content -->
      <div v-else-if="!loading">
        <!-- Service Overview Tab -->
        <div v-if="activeTab === 'service'" class="tab-panel">
        <div class="panel-grid">
          <div class="panel-card">
            <h3 class="card-title">Service Details</h3>
            <form @submit.prevent="updateService" class="form-grid">
              <div class="form-group">
                <label class="form-label">Service Name</label>
                <input 
                  v-model="serviceData.name"
                  type="text" 
                  class="form-input"
                  :class="{ error: errors.name }"
                />
                <span v-if="errors.name" class="error-text">{{ errors.name }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Status</label>
                <select v-model="serviceData.status" class="form-select">
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Billing Term</label>
                <select v-model="serviceData.billingterm" class="form-select">
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Annually</option>
                  <option value="biennially">Biennially</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Payment Method</label>
                <select v-model="serviceData.payment_method" class="form-select">
                  <option value="CREDITCARD">Credit Card</option>
                  <option value="PAYPAL">PayPal</option>
                  <option value="BANKTRANSFER">Bank Transfer</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Next Billing Date</label>
                <input 
                  v-model="serviceData.next_billing_date"
                  type="date" 
                  class="form-input"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Recurring Amount</label>
                <div class="currency-input">
                  <span class="currency-symbol">{{ serviceData.currency }}</span>
                  <input 
                    v-model="serviceData.recurring_amount"
                    type="number" 
                    step="0.01"
                    class="form-input"
                  />
                </div>
              </div>

              <div class="form-actions">
                <button type="submit" class="btn-primary" :disabled="loading">
                  <Loader2 v-if="loading" class="animate-spin" />
                  Save Changes
                </button>
                <button type="button" class="btn-secondary" @click="resetForm">
                  Reset
                </button>
              </div>
            </form>
          </div>

          <div class="panel-card">
            <h3 class="card-title">Service Lines</h3>
            <div class="table-container">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                    <th>Category</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="line in serviceData.lines" :key="line.id">
                    <td>{{ line.description }}</td>
                    <td>{{ line.quantity }}</td>
                    <td>${{ line.unit_price }}</td>
                    <td>${{ line.total_price }}</td>
                    <td>
                      <span class="category-tag">{{ line.category }}</span>
                    </td>
                    <td>
                      <div class="action-buttons">
                        <button class="btn-icon" @click="editLine(line)">
                          <Edit3 />
                        </button>
                        <button class="btn-icon danger" @click="deleteLine(line.id)">
                          <Trash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- User Management Tab -->
      <div v-if="activeTab === 'user'" class="tab-panel">
        <div class="panel-card">
          <h3 class="card-title">User Information</h3>
          <form @submit.prevent="updateUser" class="form-grid">
            <div class="form-group">
              <label class="form-label">Username</label>
              <input 
                v-model="serviceData.user.username"
                type="text" 
                class="form-input"
                readonly
              />
            </div>

            <div class="form-group">
              <label class="form-label">Email</label>
              <input 
                v-model="serviceData.user.email"
                type="email" 
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">First Name</label>
              <input 
                v-model="serviceData.user.first_name"
                type="text" 
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Last Name</label>
              <input 
                v-model="serviceData.user.last_name"
                type="text" 
                class="form-input"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Account Status</label>
              <div class="toggle-switch">
                <input 
                  v-model="serviceData.user.is_active"
                  type="checkbox" 
                  class="toggle-input"
                  :id="`user-active-${serviceData.user.id}`"
                />
                <label :for="`user-active-${serviceData.user.id}`" class="toggle-label">
                  {{ serviceData.user.is_active ? 'Active' : 'Inactive' }}
                </label>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Date Joined</label>
              <input 
                :value="formatDateTime(serviceData.user.date_joined)"
                type="datetime-local" 
                class="form-input"
                readonly
              />
            </div>

            <div class="form-actions full-width">
              <button type="submit" class="btn-primary" :disabled="loading">
                <Loader2 v-if="loading" class="animate-spin" />
                Update User
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Domain Management Tab -->
      <div v-if="activeTab === 'domains'" class="tab-panel">
        <div class="panel-card">
          <div class="card-header">
            <h3 class="card-title">Domain Management</h3>
            <button class="btn-primary" @click="showAddDomainModal = true">
              <Plus />
              Add Domain
            </button>
          </div>
          <div class="table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Domain Name</th>
                  <th>Registrar</th>
                  <th>Registration Date</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Auto Renew</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="domain in serviceData.related_domain" :key="domain.id">
                  <td class="font-medium">{{ domain.domain_name }}</td>
                  <td>{{ domain.registrar }}</td>
                  <td>{{ formatDate(domain.registration_date) }}</td>
                  <td>{{ formatDate(domain.expiry_date) }}</td>
                  <td>
                    <div class="status-badge" :class="getStatusClass(domain.status)">
                      {{ domain.status }}
                    </div>
                  </td>
                  <td>
                    <div class="toggle-switch">
                      <input 
                        v-model="domain.auto_renew"
                        type="checkbox" 
                        class="toggle-input"
                        :id="`domain-auto-renew-${domain.id}`"
                        @change="updateDomain(domain)"
                      />
                      <label :for="`domain-auto-renew-${domain.id}`" class="toggle-label"></label>
                    </div>
                  </td>
                  <td>
                    <div class="action-buttons">
                      <button class="btn-icon" @click="editDomain(domain)">
                        <Settings />
                      </button>
                      <button class="btn-icon" @click="renewDomain(domain)">
                        <RefreshCw />
                      </button>
                      <button class="btn-icon danger" @click="deleteDomain(domain.id)">
                        <Trash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Invoice Management Tab -->
      <div v-if="activeTab === 'invoices'" class="tab-panel">
        <div class="panel-card">
          <div class="card-header">
            <h3 class="card-title">Invoice Management</h3>
            <button class="btn-primary" @click="generateInvoice">
              <FileText />
              Generate Invoice
            </button>
          </div>
          <div class="table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Payment Date</th>
                  <th>Payment Method</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="invoice in serviceData.invoice" :key="invoice.id">
                  <td class="font-medium">#{{ invoice.number }}</td>
                  <td>${{ invoice.total_amount }}</td>
                  <td>
                    <div class="status-badge" :class="getInvoiceStatusClass(invoice.status)">
                      {{ invoice.status }}
                    </div>
                  </td>
                  <td>{{ formatDate(invoice.due_date) }}</td>
                  <td>{{ formatDateTime(invoice.payment_date) }}</td>
                  <td>{{ invoice.payment_method || 'N/A' }}</td>
                  <td>
                    <div class="action-buttons">
                      <button class="btn-icon" @click="viewInvoice(invoice)">
                        <Eye />
                      </button>
                      <button class="btn-icon" @click="downloadInvoice(invoice)">
                        <Download />
                      </button>
                      <button 
                        v-if="invoice.status === 'unpaid'"
                        class="btn-icon success" 
                        @click="markAsPaid(invoice)"
                      >
                        <DollarSign />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Invoice Lines Detail -->
        <div v-if="selectedInvoice" class="panel-card mt-6">
          <h3 class="card-title">Invoice Lines - #{{ selectedInvoice.number }}</h3>
          <div class="table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Quantity</th>
                  <th>Amount</th>
                  <th>Billing Term</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="line in selectedInvoice.lines" :key="line.id">
                  <td>{{ line.line_description }}</td>
                  <td>{{ line.quantity }}</td>
                  <td>${{ line.amount }}</td>
                  <td>{{ line.billingterm }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <!-- End of conditional content -->
    </div>

    <!-- Loading Overlay -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner">
        <Loader2 class="animate-spin" />
        <span>Loading...</span>
      </div>
    </div>
  </div>
</div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, type PropType,onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { 
  Settings, 
  User, 
  Globe, 
  FileText, 
  Edit3, 
  Trash2, 
  Plus, 
  RefreshCw, 
  Eye, 
  Download, 
  DollarSign, 
  Loader2,
  Server
} from 'lucide-vue-next'
import { 
  get, 
  put, 
  del, 
  patch,
  post,
  formatObjectForDjango,
  formatObjectFromDjango,
  formatDjangoErrors,
  getErrorMessage 
} from '@/services/api'
import dayjs from 'dayjs'

// --- Props ---
// CHANGED: Renamed prop and updated its type for clarity and correctness.
const props = defineProps({
  initialServiceData: {
    type: Object as PropType<any>, // Can be replaced with a more specific interface if available
    default: () => null
  },
  id: {
    type: [String, Number],
    default: null
  }
})

// --- Reactive data ---
const route = useRoute()
const loading = ref(false)
const activeTab = ref('service')
const errors = ref({})
const showAddDomainModal = ref(false)
const selectedInvoice = ref(null)

// CHANGED: Renamed `fallbackData` to `serviceData` and initialized it as an empty reactive object.
// This is now the component's local, managed state.
const serviceData = reactive<any>({})

// CHANGED: Added watchers for both prop changes and route parameters
// This watcher observes the prop `initialServiceData`. When it changes,
// it updates the local `serviceData` object.
watch(() => props.initialServiceData, (newData) => {
  if (newData) {
    // Using Object.assign to update the properties of the existing reactive object,
    // which ensures all dependencies remain intact.
    Object.assign(serviceData, newData)
    
    // Set default selected invoice when data is loaded/changed
    if (serviceData.invoice?.length > 0) {
      selectedInvoice.value = serviceData.invoice[0]
    }
  }
}, {
  immediate: true, // This ensures the watcher runs immediately on component mount.
  deep: true       // This is good practice for watching objects.
})


// --- Computed properties ---
const currentServiceId = computed(() => {
  return route.params.id || props.id || props.initialServiceData?.id || serviceData.id
})

const isRouteMode = computed(() => {
  return !!route.params.id
})

const tabs = computed(() => [
  { key: 'service', label: 'Service', icon: Server },
  { key: 'user', label: 'User', icon: User },
  { key: 'domains', label: 'Domains', icon: Globe },
  { key: 'invoices', label: 'Invoices', icon: FileText }
])

// --- Methods ---
const setActiveTab = (tab: string) => {
  activeTab.value = tab
}

const getStatusClass = (status: string) => {
  const statusMap = {
    'Active': 'success',
    'Suspended': 'warning',
    'Cancelled': 'danger',
    'Pending': 'info'
  }
  return statusMap[status] || 'default'
}

const getInvoiceStatusClass = (status: string) => {
  const statusMap = {
    'paid': 'success',
    'unpaid': 'warning',
    'overdue': 'danger',
    'cancelled': 'default'
  }
  return statusMap[status] || 'default'
}

const formatDate = (date: string | null) => {
  if (!date) return 'N/A'
  return dayjs(date).format('MMM DD, YYYY')
}

const formatDateTime = (datetime: string | null) => {
  if (!datetime) return 'N/A'
  return dayjs(datetime).format('MMM DD, YYYY HH:mm')
}

const fetchServiceData = async () => {
  try {
    loading.value = true
    
    const serviceId = currentServiceId.value
    
    if (!serviceId) {
      console.warn('No service ID available to fetch data')
      return
    }
    
    console.log('Fetching service data for ID:', serviceId)
    
    const response = await get(`frontend-app/services/${serviceId}/`, { 
      requiresAuth: true,
      params: { expand: 'user,related_domain,invoice' }
    })
    
    // Format dates from Django for frontend display
    const formattedData = formatObjectFromDjango(response)
    Object.assign(serviceData, formattedData)
    
    console.log('Service data loaded successfully:', serviceData)
  } catch (error) {
    console.error('Failed to fetch service data:', error)
    
    // Use fallback data on error if available
    if (props.initialServiceData) {
      Object.assign(serviceData, props.initialServiceData)
    }
  } finally {
    loading.value = false
  }
}

const updateService = async () => {
  try {
    loading.value = true
    errors.value = {}
    
    const updateData = formatObjectForDjango({
      name: serviceData.name,
      status: serviceData.status,
      billingterm: serviceData.billingterm,
      payment_method: serviceData.payment_method,
      next_billing_date: serviceData.next_billing_date,
      recurring_amount: serviceData.recurring_amount
    })
    
    const response = await put(`frontend-app/services/${serviceData.id}/`, updateData)
    
    // Update local data with response
    const formattedResponse = formatObjectFromDjango(response)
    Object.assign(serviceData, formattedResponse)
    
    // Show success notification (you can implement a notification system)
    console.log('Service updated successfully')
  } catch (error) {
    console.error('Failed to update service:', error)
    errors.value = formatDjangoErrors(error)
  } finally {
    loading.value = false
  }
}

const updateUser = async () => {
  try {
    loading.value = true
    const userData = {
      email: serviceData.user.email,
      first_name: serviceData.user.first_name,
      last_name: serviceData.user.last_name,
      is_active: serviceData.user.is_active
    }
    
    const response = await put(`frontend-app/users/${serviceData.user.id}/`, userData)
    
    // Update local user data
    Object.assign(serviceData.user, response)
    
    // Show success notification
    console.log('User updated successfully')
  } catch (error) {
    console.error('Failed to update user:', error)
    // Handle specific user update errors if needed
  } finally {
    loading.value = false
  }
}

const updateDomain = async (domain: any) => {
  try {
    await put(`/api/domains/${domain.id}/`, { auto_renew: domain.auto_renew })
  } catch (error) {
    console.error('Failed to update domain:', error)
  }
}

const editLine = (line: any) => {
  // Implement line editing logic
  console.log('Edit line:', line)
}

const deleteLine = async (lineId: number) => {
  if (confirm('Are you sure you want to delete this line?')) {
    try {
      await del(`/api/service-lines/${lineId}/`)
      const index = serviceData.lines.findIndex(l => l.id === lineId)
      if (index > -1) {
        serviceData.lines.splice(index, 1)
      }
    } catch (error) {
      console.error('Failed to delete line:', error)
    }
  }
}

const editDomain = (domain: any) => {
  // Implement domain editing logic
  console.log('Edit domain:', domain)
}

const renewDomain = async (domain: any) => {
  try {
    loading.value = true
    await post(`frontend-app/domains/${domain.id}/renew/`, {})
    // Refresh data
    await fetchServiceData()
  } catch (error) {
    console.error('Failed to renew domain:', error)
  } finally {
    loading.value = false
  }
}

const deleteDomain = async (domainId: number) => {
  if (confirm('Are you sure you want to delete this domain?')) {
    try {
      await del(`frontend-app/domains/${domainId}/`)
      const index = serviceData.related_domain.findIndex(d => d.id === domainId)
      if (index > -1) {
        serviceData.related_domain.splice(index, 1)
      }
    } catch (error) {
      console.error('Failed to delete domain:', error)
    }
  }
}

const generateInvoice = async () => {
  try {
    loading.value = true
    await post(`frontend-app/services/${serviceData.id}/generate-invoice/`, {})
    await fetchServiceData()
  } catch (error) {
    console.error('Failed to generate invoice:', error)
  } finally {
    loading.value = false
  }
}

const viewInvoice = (invoice: any) => {
  selectedInvoice.value = invoice
}

const downloadInvoice = async (invoice: any) => {
  try {
    await get(`/api/invoices/${invoice.id}/download/`)
  } catch (error) {
    console.error('Failed to download invoice:', error)
  }
}

const markAsPaid = async (invoice: any) => {
  try {
    await patch(`/api/invoices/${invoice.id}/`, { status: 'paid' })
    invoice.status = 'paid'
  } catch (error) {
    console.error('Failed to mark invoice as paid:', error)
  }
}

const resetForm = () => {
  fetchServiceData()
}

// Watchers (defined after methods to avoid reference issues)
// NEW: Watcher for route parameter changes
watch(() => route.params.id, (newId) => {
  if (newId && newId !== serviceData.id) {
    // Route parameter changed, fetch new service data
    fetchServiceData()
  }
}, {
  immediate: true
})

// Lifecycle
onMounted(() => {
  // Only fetch service data if we have an ID and no initial data, or if we're in route mode
  if (currentServiceId.value && (!props.initialServiceData || isRouteMode.value)) {
    fetchServiceData()
  }
})
</script>

<style scoped>
.product-service-manager {
  min-height: 100vh;
  background-color: #f8fafc;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.manager-header {
  background-color: white;
  border-bottom: 1px solid #e5e7eb;
  padding: 24px 32px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.header-content {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-title {
  font-size: 2rem;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.header-meta {
  display: flex;
  align-items: center;
  gap: 20px;
}

.service-id {
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
}

.status-badge {
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.status-badge.success {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.status-badge.warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(245, 158, 11, 0.3);
}

.status-badge.danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
}

.status-badge.info {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
}

.status-badge.default {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: #ffffff;
  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
}

.tab-navigation {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.tab-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 32px;
  display: flex;
  gap: 8px;
}

.tab-button {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  border-bottom: 3px solid transparent;
  transition: all 0.3s ease;
  background: transparent;
  border-radius: 0;
  border-left: none;
  border-right: none;
  border-top: none;
  cursor: pointer;
  position: relative;
}

.tab-button:hover {
  color: #ffffff;
  background-color: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.tab-button.active {
  color: #ffffff;
  border-bottom-color: #ffffff;
  background-color: rgba(255, 255, 255, 0.15);
  box-shadow: 0 -2px 10px rgba(255, 255, 255, 0.2);
}

.tab-icon {
  width: 18px;
  height: 18px;
}

.tab-content {
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px;
  background: linear-gradient(to bottom, #f8fafc 0%, #e2e8f0 100%);
  min-height: calc(100vh - 300px);
}


.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.panel-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

@media (min-width: 1024px) {
  .panel-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.panel-card {
  background-color: white;
  border-radius: 16px;
  border: 1px solid #e5e7eb;
  overflow: hidden;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.panel-card:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  transform: translateY(-2px);
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #111827;
  padding: 24px 24px 16px 24px;
  margin: 0;
  border-bottom: 1px solid #f3f4f6;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px;
  border-bottom: 1px solid #e5e7eb;
  background-color: #f9fafb;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  padding: 24px;
}

@media (min-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group.full-width {
  grid-column: 1 / -1;
}

.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 6px;
}

.form-input, .form-select {
  width: 100%;
  padding: 14px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  font-size: 1rem;
  transition: all 0.3s ease;
  background-color: white;
  color: #1f2937;
}

.form-input:focus, .form-select:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15);
  transform: translateY(-1px);
}

.form-input:hover, .form-select:hover {
  border-color: #9ca3af;
}

.form-input.error {
  border-color: #ef4444;
}

.form-input.error:focus {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
}

.currency-input {
  position: relative;
}

.currency-symbol {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #6b7280;
  font-weight: 500;
}

.currency-input .form-input {
  padding-left: 40px;
}

.error-text {
  font-size: 0.875rem;
  color: #dc2626;
  margin-top: 4px;
}

.form-actions {
  display: flex;
  gap: 16px;
  padding-top: 24px;
}

.form-actions.full-width {
  grid-column: 1 / -1;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 28px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  font-weight: 600;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.875rem;
  position: relative;
  overflow: hidden;
}

.btn-primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  transition: left 0.5s ease;
}

.btn-primary:hover::before {
  left: 100%;
}

.btn-primary:hover {
  background: linear-gradient(135deg, #5568d3 0%, #6b3fa0 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-primary:focus {
  outline: none;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.3);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.2);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 28px;
  background-color: #f3f4f6;
  color: #374151;
  font-weight: 600;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  border: 1px solid #d1d5db;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.875rem;
}

.btn-secondary:hover {
  background-color: #e5e7eb;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.btn-icon {
  padding: 10px;
  color: #9ca3af;
  background: none;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-icon:hover {
  color: #374151;
  background-color: #f3f4f6;
  transform: none;
  box-shadow: none;
}

.btn-icon.danger {
  color: #ef4444;
}

.btn-icon.danger:hover {
  color: #dc2626;
  background-color: #fef2f2;
}

.btn-icon.success {
  color: #10b981;
}

.btn-icon.success:hover {
  color: #059669;
  background-color: #f0fdf4;
}

.table-container {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  background-color: white;
}

.data-table th {
  padding: 20px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  text-align: left;
  font-size: 0.75rem;
  font-weight: 700;
  color: #ffffff;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  border-bottom: 2px solid #667eea;
}

.data-table td {
  padding: 20px 24px;
  white-space: nowrap;
  font-size: 0.875rem;
  color: #1f2937;
  border-bottom: 1px solid #e5e7eb;
  vertical-align: middle;
}

.data-table tr:hover {
  background: linear-gradient(to right, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
  transform: scale(1.01);
  transition: all 0.2s ease;
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-tag {
  padding: 6px 12px;
  font-size: 0.75rem;
  font-weight: 600;
  background-color: #dbeafe;
  color: #1e40af;
  border-radius: 16px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.toggle-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.toggle-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
}

.toggle-label::before {
  content: '';
  width: 48px;
  height: 24px;
  background-color: #d1d5db;
  border-radius: 12px;
  transition: all 0.2s ease;
  margin-right: 12px;
  position: relative;
}

.toggle-label::after {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  background-color: white;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s ease;
  left: 2px;
  top: 50%;
  transform: translateY(-50%);
}

.toggle-input:checked + .toggle-label::before {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.toggle-input:checked + .toggle-label::after {
  transform: translateY(-50%) translateX(24px);
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.loading-spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  background-color: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 20px 25px rgba(0, 0, 0, 0.1);
}

.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.font-medium {
  font-weight: 500;
}

.mt-6 {
  margin-top: 32px;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .manager-header {
    padding: 16px 20px;
  }
  
  .header-content {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }
  
  .tab-container {
    padding: 0 20px;
    overflow-x: auto;
  }
  
  .tab-content {
    padding: 20px;
  }
  
  .panel-grid {
    gap: 20px;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 20px;
  }
  
  .data-table th,
  .data-table td {
    padding: 12px 16px;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .btn-primary,
  .btn-secondary {
    justify-content: center;
  }
}
</style>