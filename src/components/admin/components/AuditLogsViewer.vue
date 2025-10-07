<template>
  <div class="audit-logs-viewer">
    <!-- Header with Stats -->
    <div class="header-section">
      <h2 class="section-title">
        <Shield class="title-icon" />
        Audit Logs
      </h2>
      
      <!-- Stats Cards -->
      <div v-if="stats" class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Logs</div>
          <div class="stat-value">{{ stats.total_logs }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">Requires Review</div>
          <div class="stat-value">{{ stats.requires_review_count }}</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-label">Critical</div>
          <div class="stat-value">{{ stats.by_severity?.CRITICAL || 0 }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">Today</div>
          <div class="stat-value">{{ stats.logs_today }}</div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filters-section">
      <div class="filters-grid">
        <!-- Search -->
        <div class="filter-group">
          <input
            v-model="filters.search"
            type="text"
            placeholder="Search logs..."
            class="filter-input"
            @input="debouncedFetchLogs"
          />
        </div>

        <!-- Severity Filter -->
        <div class="filter-group">
          <select v-model="filters.severity" class="filter-select" @change="fetchLogs">
            <option value="">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        <!-- Action Type Filter -->
        <div class="filter-group">
          <select v-model="filters.action_type" class="filter-select" @change="fetchLogs">
            <option value="">All Actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="ACTIVATE">Activate</option>
            <option value="DEACTIVATE">Deactivate</option>
            <option value="LOGIN">Login</option>
            <option value="LOGOUT">Logout</option>
            <option value="PERMISSION_CHANGE">Permission Change</option>
          </select>
        </div>

        <!-- Requires Review Filter -->
        <div class="filter-group">
          <label class="checkbox-label">
            <input
              v-model="filters.requires_review"
              type="checkbox"
              @change="fetchLogs"
            />
            <span>Requires Review Only</span>
          </label>
        </div>

        <!-- Export Button -->
        <div class="filter-group">
          <button @click="exportLogs" class="export-btn" :disabled="exporting">
            <Download class="btn-icon" />
            {{ exporting ? 'Exporting...' : 'Export CSV' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading audit logs...</p>
    </div>

    <!-- Logs Table -->
    <div v-else-if="logs.length > 0" class="logs-table-container">
      <table class="logs-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Severity</th>
            <th>Action</th>
            <th>User</th>
            <th>Affected User</th>
            <th>Model</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="log in logs"
            :key="log.id"
            :class="{ 'needs-review': log.requires_review }"
          >
            <td class="timestamp-cell">
              <div class="timestamp">{{ formatDateTime(log.created_at) }}</div>
              <div class="time-ago">{{ log.time_ago }}</div>
            </td>
            <td>
              <span :class="['severity-badge', `severity-${log.severity.toLowerCase()}`]">
                {{ log.severity }}
              </span>
            </td>
            <td>
              <div class="action-cell">
                <strong>{{ log.action_type }}</strong>
                <div class="action-desc">{{ log.action_description }}</div>
              </div>
            </td>
            <td>{{ log.user_display || 'System' }}</td>
            <td>{{ log.affected_user_display || '-' }}</td>
            <td>
              <span class="model-badge">{{ log.model_name || '-' }}</span>
            </td>
            <td>
              <span
                v-if="log.requires_review"
                :class="['review-badge', log.reviewed_at ? 'reviewed' : 'pending']"
              >
                {{ log.reviewed_at ? '✓ Reviewed' : '⚠ Needs Review' }}
              </span>
              <span v-else class="review-badge normal">✓ Normal</span>
            </td>
            <td>
              <div class="action-buttons">
                <button @click="viewDetails(log)" class="action-btn view-btn" title="View Details">
                  <Eye class="btn-icon" />
                </button>
                <button
                  v-if="log.requires_review && !log.reviewed_at"
                  @click="markAsReviewed(log)"
                  class="action-btn review-btn"
                  title="Mark as Reviewed"
                >
                  <Check class="btn-icon" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state">
      <AlertCircle class="empty-icon" />
      <p>No audit logs found</p>
    </div>

    <!-- Pagination -->
    <div v-if="pagination.total_pages > 1" class="pagination">
      <button
        @click="changePage(pagination.current_page - 1)"
        :disabled="pagination.current_page === 1"
        class="pagination-btn"
      >
        <ChevronLeft class="btn-icon" />
        Previous
      </button>
      
      <span class="pagination-info">
        Page {{ pagination.current_page }} of {{ pagination.total_pages }}
        ({{ pagination.total_count }} total)
      </span>
      
      <button
        @click="changePage(pagination.current_page + 1)"
        :disabled="pagination.current_page === pagination.total_pages"
        class="pagination-btn"
      >
        Next
        <ChevronRight class="btn-icon" />
      </button>
    </div>

    <!-- Detail Modal -->
    <div v-if="selectedLog" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Audit Log Details</h3>
          <button @click="closeModal" class="close-btn">
            <X class="btn-icon" />
          </button>
        </div>
        
        <div class="modal-body">
          <div class="detail-grid">
            <div class="detail-item">
              <label>Timestamp</label>
              <span>{{ formatDateTime(selectedLog.created_at) }}</span>
            </div>
            <div class="detail-item">
              <label>Severity</label>
              <span :class="['severity-badge', `severity-${selectedLog.severity.toLowerCase()}`]">
                {{ selectedLog.severity }}
              </span>
            </div>
            <div class="detail-item">
              <label>Action Type</label>
              <span>{{ selectedLog.action_type }}</span>
            </div>
            <div class="detail-item">
              <label>User</label>
              <span>{{ selectedLog.user_display || 'System' }}</span>
            </div>
            <div class="detail-item">
              <label>Affected User</label>
              <span>{{ selectedLog.affected_user_display || '-' }}</span>
            </div>
            <div class="detail-item">
              <label>Model</label>
              <span>{{ selectedLog.model_name || '-' }}</span>
            </div>
            <div class="detail-item full-width">
              <label>Description</label>
              <p>{{ selectedLog.action_description }}</p>
            </div>
            
            <!-- Changes Summary -->
            <div v-if="selectedLog.changes_summary" class="detail-item full-width">
              <label>Changes Summary</label>
              <p class="changes-text">{{ selectedLog.changes_summary }}</p>
            </div>

            <!-- Previous Values -->
            <div v-if="selectedLog.previous_values" class="detail-item full-width">
              <label>Previous Values</label>
              <pre class="json-display">{{ JSON.stringify(selectedLog.previous_values, null, 2) }}</pre>
            </div>

            <!-- New Values -->
            <div v-if="selectedLog.new_values" class="detail-item full-width">
              <label>New Values</label>
              <pre class="json-display">{{ JSON.stringify(selectedLog.new_values, null, 2) }}</pre>
            </div>

            <!-- Metadata -->
            <div v-if="selectedLog.metadata" class="detail-item full-width">
              <label>Additional Information</label>
              <pre class="json-display">{{ JSON.stringify(selectedLog.metadata, null, 2) }}</pre>
            </div>

            <!-- Review Status -->
            <div v-if="selectedLog.requires_review" class="detail-item full-width">
              <label>Review Status</label>
              <div v-if="selectedLog.reviewed_at">
                <p>✓ Reviewed by {{ selectedLog.reviewed_by_display }} on {{ formatDateTime(selectedLog.reviewed_at) }}</p>
              </div>
              <div v-else>
                <p class="warning-text">⚠ This log requires review</p>
                <button @click="markAsReviewed(selectedLog)" class="review-btn-large">
                  Mark as Reviewed
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Shield, Download, Eye, Check, AlertCircle, ChevronLeft, ChevronRight, X } from 'lucide-vue-next'
import request from '@/services/request'
import _ from 'lodash'

// State
const logs = ref<any[]>([])
const stats = ref<any>(null)
const selectedLog = ref<any>(null)
const loading = ref(false)
const exporting = ref(false)

const filters = ref({
  search: '',
  severity: '',
  action_type: '',
  requires_review: false,
  page: 1
})

const pagination = ref({
  current_page: 1,
  total_pages: 1,
  total_count: 0,
  page_size: 20
})

// Fetch audit logs
const fetchLogs = async () => {
  loading.value = true
  try {
    const params: any = {
      page: filters.value.page,
      page_size: 20
    }
    
    if (filters.value.search) params.search = filters.value.search
    if (filters.value.severity) params.severity = filters.value.severity
    if (filters.value.action_type) params.action_type = filters.value.action_type
    if (filters.value.requires_review) params.requires_review = 'true'

    const response = await request.get('/frontend-app/staff/audit-logs/', { params })
    
    logs.value = response.data.results
    pagination.value = {
      current_page: filters.value.page,
      total_pages: Math.ceil(response.data.count / 20),
      total_count: response.data.count,
      page_size: 20
    }
  } catch (error) {
    console.error('Error fetching audit logs:', error)
  } finally {
    loading.value = false
  }
}

// Fetch stats
const fetchStats = async () => {
  try {
    const response = await request.get('/frontend-app/staff/audit-logs/stats/')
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

// Change page
const changePage = (page: number) => {
  filters.value.page = page
  fetchLogs()
}

// View details
const viewDetails = (log: any) => {
  selectedLog.value = log
}

// Close modal
const closeModal = () => {
  selectedLog.value = null
}

// Mark as reviewed
const markAsReviewed = async (log: any) => {
  try {
    await request.post(`/frontend-app/staff/audit-logs/${log.id}/mark-reviewed/`)
    
    // Refresh logs
    await fetchLogs()
    await fetchStats()
    
    // Close modal if open
    if (selectedLog.value?.id === log.id) {
      closeModal()
    }
  } catch (error) {
    console.error('Error marking log as reviewed:', error)
    alert('Failed to mark log as reviewed')
  }
}

// Export logs
const exportLogs = async () => {
  exporting.value = true
  try {
    const params: any = { format: 'csv' }
    
    if (filters.value.search) params.search = filters.value.search
    if (filters.value.severity) params.severity = filters.value.severity
    if (filters.value.action_type) params.action_type = filters.value.action_type
    if (filters.value.requires_review) params.requires_review = 'true'

    const response = await request.get('/frontend-app/staff/audit-logs/export/', {
      params,
      responseType: 'blob'
    })

    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `audit-logs-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
  } catch (error) {
    console.error('Error exporting logs:', error)
    alert('Failed to export logs')
  } finally {
    exporting.value = false
  }
}

// Format date time
const formatDateTime = (dateString: string) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleString()
}

// Lifecycle
onMounted(() => {
  fetchLogs()
  fetchStats()
})
</script>

<style scoped>
.audit-logs-viewer {
  padding: 1.5rem;
  background: #f9fafb;
  min-height: 100vh;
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

/* Stats Grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  border-radius: 0.75rem;
  padding: 1.25rem;
  border: 2px solid #e5e7eb;
  transition: all 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.stat-card.warning {
  border-color: #fbbf24;
  background: linear-gradient(135deg, #fffbeb 0%, white 100%);
}

.stat-card.danger {
  border-color: #ef4444;
  background: linear-gradient(135deg, #fef2f2 0%, white 100%);
}

.stat-card.info {
  border-color: #3b82f6;
  background: linear-gradient(135deg, #eff6ff 0%, white 100%);
}

.stat-label {
  font-size: 0.875rem;
  color: #6b7280;
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
}

/* Filters */
.filters-section {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filters-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  align-items: end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.filter-input,
.filter-select {
  width: 100%;
  padding: 0.625rem 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  transition: border-color 0.2s;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.export-btn:hover:not(:disabled) {
  background: #2563eb;
}

.export-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Loading */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  background: white;
  border-radius: 0.75rem;
}

.spinner {
  width: 3rem;
  height: 3rem;
  border: 4px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Table */
.logs-table-container {
  background: white;
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.logs-table {
  width: 100%;
  border-collapse: collapse;
}

.logs-table thead {
  background: #f9fafb;
  border-bottom: 2px solid #e5e7eb;
}

.logs-table th {
  padding: 1rem;
  text-align: left;
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.logs-table tbody tr {
  border-bottom: 1px solid #e5e7eb;
  transition: background 0.2s;
}

.logs-table tbody tr:hover {
  background: #f9fafb;
}

.logs-table tbody tr.needs-review {
  background: #fffbeb;
}

.logs-table td {
  padding: 1rem;
  font-size: 0.875rem;
  color: #374151;
}

.timestamp-cell {
  min-width: 160px;
}

.timestamp {
  font-weight: 500;
  color: #1f2937;
}

.time-ago {
  font-size: 0.75rem;
  color: #6b7280;
  margin-top: 0.25rem;
}

.severity-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.severity-low {
  background: #dbeafe;
  color: #1e40af;
}

.severity-medium {
  background: #fef3c7;
  color: #92400e;
}

.severity-high {
  background: #fee2e2;
  color: #991b1b;
}

.severity-critical {
  background: #991b1b;
  color: white;
}

.action-cell {
  max-width: 300px;
}

.action-desc {
  font-size: 0.75rem;
  color: #6b7280;
  margin-top: 0.25rem;
}

.model-badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  background: #f3f4f6;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: #374151;
}

.review-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.review-badge.pending {
  background: #fef3c7;
  color: #92400e;
}

.review-badge.reviewed {
  background: #d1fae5;
  color: #065f46;
}

.review-badge.normal {
  background: #e5e7eb;
  color: #6b7280;
}

/* Action Buttons */
.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: all 0.2s;
}

.view-btn {
  background: #eff6ff;
  color: #1e40af;
}

.view-btn:hover {
  background: #dbeafe;
}

.review-btn {
  background: #d1fae5;
  color: #065f46;
}

.review-btn:hover {
  background: #a7f3d0;
}

.btn-icon {
  width: 1rem;
  height: 1rem;
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  background: white;
  border-radius: 0.75rem;
  color: #6b7280;
}

.empty-icon {
  width: 4rem;
  height: 4rem;
  margin-bottom: 1rem;
  color: #d1d5db;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 1.5rem;
  padding: 1rem;
  background: white;
  border-radius: 0.75rem;
}

.pagination-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.pagination-btn:hover:not(:disabled) {
  background: #e5e7eb;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  font-size: 0.875rem;
  color: #6b7280;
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
  max-width: 800px;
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

.modal-header h3 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1f2937;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b7280;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #1f2937;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.detail-item.full-width {
  grid-column: 1 / -1;
}

.detail-item label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.detail-item span,
.detail-item p {
  font-size: 0.875rem;
  color: #1f2937;
}

.json-display {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  padding: 1rem;
  font-size: 0.75rem;
  overflow-x: auto;
  color: #374151;
}

.changes-text {
  background: #eff6ff;
  border-left: 4px solid #3b82f6;
  padding: 1rem;
  border-radius: 0.375rem;
  margin: 0;
}

.warning-text {
  color: #92400e;
  font-weight: 500;
  margin-bottom: 1rem;
}

.review-btn-large {
  padding: 0.75rem 1.5rem;
  background: #10b981;
  color: white;
  border: none;
  border-radius: 0.5rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.review-btn-large:hover {
  background: #059669;
}

/* Responsive */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .filters-grid {
    grid-template-columns: 1fr;
  }

  .logs-table-container {
    overflow-x: auto;
  }

  .logs-table {
    min-width: 1000px;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
