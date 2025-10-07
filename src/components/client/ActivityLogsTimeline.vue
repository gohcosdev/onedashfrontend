<template>
  <div class="activity-logs-timeline">
    <!-- Header -->
    <div class="header-section">
      <h2 class="section-title">
        <History class="title-icon" />
        Your Activity
      </h2>
      
      <!-- Stats Summary -->
      <div v-if="stats" class="stats-summary">
        <div class="stat-item">
          <span class="stat-label">Total Activities</span>
          <span class="stat-value">{{ stats.total_logs }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">This Month</span>
          <span class="stat-value">{{ stats.this_month }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Today</span>
          <span class="stat-value">{{ stats.today }}</span>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <div class="search-box">
        <Search class="search-icon" />
        <input
          v-model="filters.search"
          type="text"
          placeholder="Search your activity..."
          class="search-input"
          @input="debouncedFetchLogs"
        />
      </div>

      <div class="filter-tabs">
        <button
          v-for="type in activityTypes"
          :key="type.value"
          :class="['filter-tab', { active: filters.activity_type === type.value }]"
          @click="selectActivityType(type.value)"
        >
          <component :is="type.icon" class="tab-icon" />
          {{ type.label }}
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading your activity...</p>
    </div>

    <!-- Timeline -->
    <div v-else-if="logs.length > 0" class="timeline-container">
      <div
        v-for="log in logs"
        :key="log.id"
        class="timeline-item"
        @click="viewDetails(log)"
      >
        <div class="timeline-marker">
          <component :is="getActivityIcon(log.activity_type)" class="marker-icon" />
        </div>
        
        <div class="timeline-content">
          <div class="timeline-header">
            <h3 class="timeline-title">{{ log.title }}</h3>
            <span class="timeline-time">{{ log.time_ago }}</span>
          </div>
          
          <p class="timeline-description">{{ log.description }}</p>
          
          <div class="timeline-footer">
            <span :class="['activity-badge', getActivityColor(log.activity_type)]">
              {{ formatActivityType(log.activity_type) }}
            </span>
            <span class="timeline-date">{{ formatDate(log.created_at) }}</span>
          </div>

          <!-- Quick metadata preview -->
          <div v-if="log.metadata && hasImportantMetadata(log.metadata)" class="metadata-preview">
            <div v-for="(value, key) in getImportantMetadata(log.metadata)" :key="key" class="metadata-item">
              <span class="metadata-key">{{ formatMetadataKey(key) }}:</span>
              <span class="metadata-value">{{ value }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state">
      <FileText class="empty-icon" />
      <p>No activity found</p>
      <p class="empty-subtext">Your activity history will appear here</p>
    </div>

    <!-- Load More Button -->
    <div v-if="hasMore && !loading" class="load-more-section">
      <button @click="loadMore" class="load-more-btn">
        <MoreHorizontal class="btn-icon" />
        Load More Activity
      </button>
    </div>

    <!-- Detail Modal -->
    <div v-if="selectedLog" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <div class="modal-title-section">
            <component :is="getActivityIcon(selectedLog.activity_type)" class="modal-icon" />
            <h3>{{ selectedLog.title }}</h3>
          </div>
          <button @click="closeModal" class="close-btn">
            <X class="btn-icon" />
          </button>
        </div>
        
        <div class="modal-body">
          <div class="detail-section">
            <label>When</label>
            <p>{{ formatDateTime(selectedLog.created_at) }} ({{ selectedLog.time_ago }})</p>
          </div>

          <div class="detail-section">
            <label>Activity Type</label>
            <span :class="['activity-badge-large', getActivityColor(selectedLog.activity_type)]">
              {{ formatActivityType(selectedLog.activity_type) }}
            </span>
          </div>

          <div class="detail-section">
            <label>Description</label>
            <p class="description-text">{{ selectedLog.description }}</p>
          </div>

          <div v-if="selectedLog.metadata" class="detail-section">
            <label>Additional Details</label>
            <div class="metadata-grid">
              <div v-for="(value, key) in selectedLog.metadata" :key="key" class="metadata-detail">
                <span class="metadata-detail-key">{{ formatMetadataKey(key) }}</span>
                <span class="metadata-detail-value">{{ formatMetadataValue(value) }}</span>
              </div>
            </div>
          </div>

          <div v-if="selectedLog.ip_address" class="detail-section">
            <label>IP Address</label>
            <p class="ip-address">{{ selectedLog.ip_address }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  History,
  Search,
  FileText,
  ShoppingCart,
  CreditCard,
  Package,
  Globe,
  Settings,
  User,
  X,
  MoreHorizontal,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-vue-next'
import request from '@/services/request'
import _ from 'lodash'

// State
const logs = ref<any[]>([])
const stats = ref<any>(null)
const selectedLog = ref<any>(null)
const loading = ref(false)
const hasMore = ref(false)

const filters = ref({
  search: '',
  activity_type: '',
  page: 1
})

// Activity types for filtering
const activityTypes = [
  { value: '', label: 'All', icon: History },
  { value: 'SERVICE_ORDERED', label: 'Orders', icon: ShoppingCart },
  { value: 'PAYMENT_MADE', label: 'Payments', icon: CreditCard },
  { value: 'SERVICE_ACTIVATED', label: 'Services', icon: Package },
  { value: 'DOMAIN_REGISTERED', label: 'Domains', icon: Globe },
  { value: 'PROFILE_UPDATED', label: 'Profile', icon: User },
  { value: 'SETTINGS_CHANGED', label: 'Settings', icon: Settings }
]

// Fetch activity logs
const fetchLogs = async (append = false) => {
  loading.value = true
  try {
    const params: any = {
      page: filters.value.page,
      page_size: 20
    }
    
    if (filters.value.search) params.search = filters.value.search
    if (filters.value.activity_type) params.activity_type = filters.value.activity_type

    const response = await request.get('/frontend-app/activity-logs/', { params })
    
    if (append) {
      logs.value = [...logs.value, ...response.data.results]
    } else {
      logs.value = response.data.results
    }
    
    hasMore.value = !!response.data.next
  } catch (error) {
    console.error('Error fetching activity logs:', error)
  } finally {
    loading.value = false
  }
}

// Fetch stats
const fetchStats = async () => {
  try {
    const response = await request.get('/frontend-app/activity-logs/stats/')
    stats.value = response.data
  } catch (error) {
    console.error('Error fetching stats:', error)
  }
}

// Debounced search
const debouncedFetchLogs = _.debounce(() => {
  filters.value.page = 1
  fetchLogs()
}, 500)

// Select activity type
const selectActivityType = (type: string) => {
  filters.value.activity_type = type
  filters.value.page = 1
  fetchLogs()
}

// Load more
const loadMore = () => {
  filters.value.page++
  fetchLogs(true)
}

// View details
const viewDetails = (log: any) => {
  selectedLog.value = log
}

// Close modal
const closeModal = () => {
  selectedLog.value = null
}

// Get activity icon
const getActivityIcon = (activityType: string) => {
  const iconMap: Record<string, any> = {
    SERVICE_ORDERED: ShoppingCart,
    PAYMENT_MADE: CreditCard,
    SERVICE_ACTIVATED: CheckCircle,
    DOMAIN_REGISTERED: Globe,
    PROFILE_UPDATED: User,
    SETTINGS_CHANGED: Settings,
    INVOICE_PAID: CreditCard,
    BALANCE_ADDED: CreditCard,
    BALANCE_DEDUCTED: CreditCard,
    ADDON_ADDED: Package,
    SUPPORT_TICKET_OPENED: AlertCircle
  }
  return iconMap[activityType] || Info
}

// Get activity color
const getActivityColor = (activityType: string) => {
  const colorMap: Record<string, string> = {
    SERVICE_ORDERED: 'blue',
    PAYMENT_MADE: 'green',
    SERVICE_ACTIVATED: 'green',
    DOMAIN_REGISTERED: 'purple',
    PROFILE_UPDATED: 'gray',
    SETTINGS_CHANGED: 'gray',
    INVOICE_PAID: 'green',
    BALANCE_ADDED: 'green',
    BALANCE_DEDUCTED: 'orange',
    ADDON_ADDED: 'blue',
    SUPPORT_TICKET_OPENED: 'yellow'
  }
  return colorMap[activityType] || 'gray'
}

// Format activity type
const formatActivityType = (activityType: string) => {
  return activityType.split('_').map(word => 
    word.charAt(0) + word.slice(1).toLowerCase()
  ).join(' ')
}

// Format date
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString()
}

// Format date time
const formatDateTime = (dateString: string) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleString()
}

// Check if metadata has important fields
const hasImportantMetadata = (metadata: any) => {
  if (!metadata) return false
  const importantKeys = ['order_number', 'amount', 'domain_name', 'service_name', 'invoice_number']
  return Object.keys(metadata).some(key => importantKeys.includes(key))
}

// Get important metadata
const getImportantMetadata = (metadata: any) => {
  const importantKeys = ['order_number', 'amount', 'domain_name', 'service_name', 'invoice_number']
  const result: Record<string, any> = {}
  
  importantKeys.forEach(key => {
    if (metadata[key]) {
      result[key] = metadata[key]
    }
  })
  
  return result
}

// Format metadata key
const formatMetadataKey = (key: string) => {
  return key.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ')
}

// Format metadata value
const formatMetadataValue = (value: any) => {
  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2)
  }
  return String(value)
}

// Lifecycle
onMounted(() => {
  fetchLogs()
  fetchStats()
})
</script>

<style scoped>
.activity-logs-timeline {
  padding: 1.5rem;
  max-width: 900px;
  margin: 0 auto;
}

.header-section {
  margin-bottom: 2rem;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.875rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 1.5rem;
}

.title-icon {
  width: 2rem;
  height: 2rem;
  color: #3b82f6;
}

/* Stats Summary */
.stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  padding: 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 1rem;
  color: white;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.stat-label {
  font-size: 0.875rem;
  opacity: 0.9;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
}

/* Filters */
.filters-section {
  background: white;
  border-radius: 1rem;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.search-box {
  position: relative;
  margin-bottom: 1rem;
}

.search-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.25rem;
  height: 1.25rem;
  color: #9ca3af;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 3rem;
  border: 2px solid #e5e7eb;
  border-radius: 0.75rem;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #f3f4f6;
  border: 2px solid transparent;
  border-radius: 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-tab:hover {
  background: #e5e7eb;
  color: #374151;
}

.filter-tab.active {
  background: #eff6ff;
  border-color: #3b82f6;
  color: #1e40af;
}

.tab-icon {
  width: 1rem;
  height: 1rem;
}

/* Loading */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  color: #6b7280;
}

.spinner {
  width: 3rem;
  height: 3rem;
  border: 4px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Timeline */
.timeline-container {
  position: relative;
  padding-left: 2rem;
}

.timeline-container::before {
  content: '';
  position: absolute;
  left: 1rem;
  top: 0;
  bottom: 0;
  width: 2px;
  background: linear-gradient(to bottom, #e5e7eb 0%, transparent 100%);
}

.timeline-item {
  position: relative;
  margin-bottom: 2rem;
  cursor: pointer;
  transition: transform 0.2s;
}

.timeline-item:hover {
  transform: translateX(4px);
}

.timeline-marker {
  position: absolute;
  left: -1.5rem;
  top: 0.25rem;
  width: 2.5rem;
  height: 2.5rem;
  background: white;
  border: 3px solid #3b82f6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.marker-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: #3b82f6;
}

.timeline-content {
  background: white;
  border-radius: 1rem;
  padding: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.2s;
}

.timeline-item:hover .timeline-content {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: start;
  margin-bottom: 0.75rem;
}

.timeline-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.timeline-time {
  font-size: 0.875rem;
  color: #6b7280;
  white-space: nowrap;
}

.timeline-description {
  color: #4b5563;
  font-size: 0.875rem;
  line-height: 1.5;
  margin-bottom: 1rem;
}

.timeline-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.activity-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.activity-badge.blue {
  background: #dbeafe;
  color: #1e40af;
}

.activity-badge.green {
  background: #d1fae5;
  color: #065f46;
}

.activity-badge.purple {
  background: #e9d5ff;
  color: #6b21a8;
}

.activity-badge.orange {
  background: #fed7aa;
  color: #92400e;
}

.activity-badge.yellow {
  background: #fef3c7;
  color: #92400e;
}

.activity-badge.gray {
  background: #f3f4f6;
  color: #374151;
}

.timeline-date {
  font-size: 0.75rem;
  color: #9ca3af;
}

/* Metadata Preview */
.metadata-preview {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.metadata-item {
  font-size: 0.75rem;
}

.metadata-key {
  color: #6b7280;
  font-weight: 500;
}

.metadata-value {
  color: #1f2937;
  margin-left: 0.25rem;
  font-weight: 600;
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  background: white;
  border-radius: 1rem;
  color: #6b7280;
}

.empty-icon {
  width: 4rem;
  height: 4rem;
  margin-bottom: 1rem;
  color: #d1d5db;
}

.empty-subtext {
  font-size: 0.875rem;
  margin-top: 0.5rem;
}

/* Load More */
.load-more-section {
  display: flex;
  justify-content: center;
  margin-top: 2rem;
}

.load-more-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: white;
  border: 2px solid #e5e7eb;
  border-radius: 0.75rem;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
}

.load-more-btn:hover {
  border-color: #3b82f6;
  color: #1e40af;
  background: #eff6ff;
}

.btn-icon {
  width: 1.25rem;
  height: 1.25rem;
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  background: white;
  border-radius: 1rem;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}

.modal-title-section {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.modal-icon {
  width: 1.5rem;
  height: 1.5rem;
  color: #3b82f6;
}

.modal-header h3 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1f2937;
  margin: 0;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b7280;
  transition: color 0.2s;
  padding: 0.25rem;
}

.close-btn:hover {
  color: #1f2937;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
}

.detail-section {
  margin-bottom: 1.5rem;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.detail-section label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.5rem;
}

.detail-section p {
  color: #1f2937;
  font-size: 0.875rem;
  margin: 0;
}

.description-text {
  line-height: 1.6;
}

.activity-badge-large {
  display: inline-block;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.metadata-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.metadata-detail {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  background: #f9fafb;
  border-radius: 0.5rem;
}

.metadata-detail-key {
  font-size: 0.75rem;
  color: #6b7280;
  font-weight: 500;
}

.metadata-detail-value {
  font-size: 0.875rem;
  color: #1f2937;
  font-weight: 600;
}

.ip-address {
  font-family: monospace;
  background: #f3f4f6;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
}

/* Responsive */
@media (max-width: 768px) {
  .activity-logs-timeline {
    padding: 1rem;
  }

  .stats-summary {
    grid-template-columns: 1fr;
  }

  .filter-tabs {
    flex-direction: column;
  }

  .filter-tab {
    width: 100%;
    justify-content: center;
  }

  .timeline-container {
    padding-left: 1.5rem;
  }

  .timeline-marker {
    left: -1.25rem;
    width: 2rem;
    height: 2rem;
  }

  .marker-icon {
    width: 1rem;
    height: 1rem;
  }

  .metadata-grid {
    grid-template-columns: 1fr;
  }
}
</style>
