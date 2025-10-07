<template>
  <div class="hourly-accounting-reports">
    <div class="reports-header">
      <h2 class="text-2xl font-bold text-neutral-900">Hourly Accounting Reports</h2>
      <p class="text-neutral-600 mt-1">View and generate hourly resource billing reports</p>
    </div>

    <!-- Stats Overview -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="stat-card">
        <div class="stat-icon bg-blue-100 text-blue-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div class="stat-content">
          <p class="stat-label">Total Charges (30d)</p>
          <p class="stat-value">${{ spendingSummary?.total_charges || '0.00' }}</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon bg-green-100 text-green-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <div class="stat-content">
          <p class="stat-label">Avg Daily</p>
          <p class="stat-value">${{ spendingSummary?.average_daily || '0.00' }}</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon bg-purple-100 text-purple-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        </div>
        <div class="stat-content">
          <p class="stat-label">Active Services</p>
          <p class="stat-value">{{ spendingSummary?.service_breakdown?.length || 0 }}</p>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon bg-orange-100 text-orange-600">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </div>
        <div class="stat-content">
          <p class="stat-label">Current Balance</p>
          <p class="stat-value">${{ spendingSummary?.current_balance || '0.00' }}</p>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs-container">
      <div class="tabs">
        <button
          :class="['tab-button', { active: activeTab === 'charges' }]"
          @click="activeTab = 'charges'"
        >
          Charge History
        </button>
        <button
          :class="['tab-button', { active: activeTab === 'summaries' }]"
          @click="activeTab = 'summaries'"
        >
          Daily Summaries
        </button>
        <button
          :class="['tab-button', { active: activeTab === 'statements' }]"
          @click="activeTab = 'statements'"
        >
          Statements
        </button>
        <button
          :class="['tab-button', { active: activeTab === 'generate' }]"
          @click="activeTab = 'generate'"
        >
          Generate Report
        </button>
      </div>
    </div>

    <!-- Tab Content -->
    <div class="tab-content">
      <!-- Charge History Tab -->
      <div v-if="activeTab === 'charges'" class="charges-tab">
        <div class="filters-row">
          <input
            v-model="filters.startDate"
            type="date"
            class="filter-input"
            placeholder="Start Date"
          />
          <input
            v-model="filters.endDate"
            type="date"
            class="filter-input"
            placeholder="End Date"
          />
          <select v-model="filters.status" class="filter-select">
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
          <button @click="fetchCharges" class="btn btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        <div v-if="loading" class="loading-state">
          <div class="spinner"></div>
          <p>Loading charges...</p>
        </div>

        <div v-else-if="charges.length === 0" class="empty-state">
          <p>No charges found for the selected filters.</p>
        </div>

        <div v-else class="charges-table-container">
          <table class="charges-table">
            <thead>
              <tr>
                <th>Date/Time</th>
                <th>Service</th>
                <th>RAM</th>
                <th>CPU</th>
                <th>Amount</th>
                <th>Balance Change</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="charge in charges" :key="charge.id">
                <td>{{ formatDateTime(charge.charged_at) }}</td>
                <td>{{ charge.service_name }}</td>
                <td>{{ charge.ram_quantity }}GB</td>
                <td>{{ charge.cpu_quantity }} cores</td>
                <td class="amount">${{ charge.charge_amount }}</td>
                <td :class="['balance-change', charge.balance_change < 0 ? 'negative' : 'positive']">
                  ${{ charge.balance_change }}
                </td>
                <td>
                  <span :class="['status-badge', charge.status]">
                    {{ charge.status }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Daily Summaries Tab -->
      <div v-if="activeTab === 'summaries'" class="summaries-tab">
        <div class="filters-row">
          <input
            v-model="summaryFilters.days"
            type="number"
            class="filter-input"
            placeholder="Days (default: 30)"
            min="1"
            max="365"
          />
          <button @click="fetchSummaries" class="btn btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        <div v-if="loading" class="loading-state">
          <div class="spinner"></div>
          <p>Loading summaries...</p>
        </div>

        <div v-else-if="summaries.length === 0" class="empty-state">
          <p>No summaries available.</p>
        </div>

        <div v-else class="summaries-grid">
          <div v-for="summary in summaries" :key="summary.id" class="summary-card">
            <div class="summary-header">
              <h4>{{ formatDate(summary.summary_date) }}</h4>
              <span :class="['success-rate', getSuccessRateClass(summary.success_rate)]">
                {{ summary.success_rate.toFixed(1) }}% success
              </span>
            </div>
            <div class="summary-stats">
              <div class="summary-stat">
                <span class="label">Total Charges:</span>
                <span class="value">${{ summary.total_charges }}</span>
              </div>
              <div class="summary-stat">
                <span class="label">Hours Charged:</span>
                <span class="value">{{ summary.hours_charged }}</span>
              </div>
              <div class="summary-stat">
                <span class="label">Avg RAM:</span>
                <span class="value">{{ summary.average_ram_quantity }}GB</span>
              </div>
              <div class="summary-stat">
                <span class="label">Avg CPU:</span>
                <span class="value">{{ summary.average_cpu_quantity }} cores</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Statements Tab -->
      <div v-if="activeTab === 'statements'" class="statements-tab">
        <div class="filters-row">
          <select v-model="statementFilters.type" class="filter-select">
            <option value="">All Types</option>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily</option>
          </select>
          <button @click="fetchStatements" class="btn btn-primary">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        <div v-if="loading" class="loading-state">
          <div class="spinner"></div>
          <p>Loading statements...</p>
        </div>

        <div v-else-if="statements.length === 0" class="empty-state">
          <p>No statements available.</p>
        </div>

        <div v-else class="statements-list">
          <div v-for="statement in statements" :key="statement.id" class="statement-card">
            <div class="statement-header">
              <div>
                <h4>{{ statement.statement_type.toUpperCase() }} Statement</h4>
                <p class="period">{{ formatDate(statement.period_start) }} - {{ formatDate(statement.period_end) }}</p>
              </div>
              <div class="statement-amount">
                <span class="label">Total Charges</span>
                <span class="value">${{ statement.total_charges }}</span>
              </div>
            </div>
            <div class="statement-details">
              <div class="detail-row">
                <span>Opening Balance:</span>
                <span>${{ statement.opening_balance }}</span>
              </div>
              <div class="detail-row">
                <span>Closing Balance:</span>
                <span>${{ statement.closing_balance }}</span>
              </div>
              <div class="detail-row net-change">
                <span>Net Change:</span>
                <span :class="statement.net_change < 0 ? 'negative' : 'positive'">
                  ${{ statement.net_change }}
                </span>
              </div>
            </div>
            <div class="statement-breakdown">
              <h5>Service Breakdown</h5>
              <div v-for="(serviceData, serviceId) in statement.service_breakdown" :key="serviceId" class="service-item">
                <span class="service-name">{{ serviceData.service_name }}</span>
                <span class="service-charges">${{ serviceData.total_charges }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Generate Report Tab -->
      <div v-if="activeTab === 'generate'" class="generate-tab">
        <div class="generate-form">
          <h3>Generate New Statement</h3>
          
          <div class="form-group">
            <label>Statement Type:</label>
            <select v-model="generateForm.statementType" class="form-select">
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="daily">Daily</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          <div v-if="generateForm.statementType === 'monthly'" class="form-row">
            <div class="form-group">
              <label>Year:</label>
              <input v-model.number="generateForm.year" type="number" class="form-input" :min="2020" :max="2030" />
            </div>
            <div class="form-group">
              <label>Month:</label>
              <select v-model.number="generateForm.month" class="form-select">
                <option v-for="m in 12" :key="m" :value="m">{{ getMonthName(m) }}</option>
              </select>
            </div>
          </div>

          <div v-if="generateForm.statementType === 'weekly' || generateForm.statementType === 'daily'" class="form-group">
            <label>Date:</label>
            <input v-model="generateForm.date" type="date" class="form-input" />
          </div>

          <div v-if="generateForm.statementType === 'custom'" class="form-row">
            <div class="form-group">
              <label>Start Date:</label>
              <input v-model="generateForm.startDate" type="date" class="form-input" />
            </div>
            <div class="form-group">
              <label>End Date:</label>
              <input v-model="generateForm.endDate" type="date" class="form-input" />
            </div>
          </div>

          <button @click="generateStatement" :disabled="generating" class="btn btn-success btn-large">
            <svg v-if="!generating" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <div v-else class="spinner-small"></div>
            {{ generating ? 'Generating...' : 'Generate Statement' }}
          </button>

          <div v-if="generatedStatement" class="generated-statement">
            <h4>Statement Generated Successfully!</h4>
            <p>{{ generatedStatement.statement_type.toUpperCase() }} statement for {{ formatDate(generatedStatement.period_start) }} - {{ formatDate(generatedStatement.period_end) }}</p>
            <p class="statement-total">Total Charges: ${{ generatedStatement.total_charges }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import request from '@/services/request';

// State
const activeTab = ref('charges');
const loading = ref(false);
const generating = ref(false);

// Data
const charges = ref<any[]>([]);
const summaries = ref<any[]>([]);
const statements = ref<any[]>([]);
const spendingSummary = ref<any>(null);
const generatedStatement = ref<any>(null);

// Filters
const filters = ref({
  startDate: '',
  endDate: '',
  status: '',
  limit: 100
});

const summaryFilters = ref({
  days: 30
});

const statementFilters = ref({
  type: '',
  limit: 12
});

const generateForm = ref({
  statementType: 'monthly',
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
  date: new Date().toISOString().split('T')[0],
  startDate: '',
  endDate: ''
});

// Methods
const fetchCharges = async () => {
  loading.value = true;
  try {
    const params: any = { limit: filters.value.limit };
    if (filters.value.startDate) params.start_date = filters.value.startDate;
    if (filters.value.endDate) params.end_date = filters.value.endDate;
    if (filters.value.status) params.status = filters.value.status;

    const response = await request.get('/api/hourly-accounting/charges/', { params });
    charges.value = response.charges || [];
  } catch (error) {
    console.error('Error fetching charges:', error);
    charges.value = [];
  } finally {
    loading.value = false;
  }
};

const fetchSummaries = async () => {
  loading.value = true;
  try {
    const params: any = { days: summaryFilters.value.days };
    const response = await request.get('/api/hourly-accounting/summaries/', { params });
    summaries.value = response.summaries || [];
  } catch (error) {
    console.error('Error fetching summaries:', error);
    summaries.value = [];
  } finally {
    loading.value = false;
  }
};

const fetchStatements = async () => {
  loading.value = true;
  try {
    const params: any = { limit: statementFilters.value.limit };
    if (statementFilters.value.type) params.statement_type = statementFilters.value.type;

    const response = await request.get('/api/hourly-accounting/statements/', { params });
    statements.value = response.statements || [];
  } catch (error) {
    console.error('Error fetching statements:', error);
    statements.value = [];
  } finally {
    loading.value = false;
  }
};

const fetchSpendingSummary = async () => {
  try {
    const response = await request.get('/api/hourly-accounting/spending-summary/', {
      params: { days: 30 }
    });
    spendingSummary.value = response;
  } catch (error) {
    console.error('Error fetching spending summary:', error);
  }
};

const generateStatement = async () => {
  generating.value = true;
  generatedStatement.value = null;
  try {
    const payload: any = {
      statement_type: generateForm.value.statementType
    };

    if (generateForm.value.statementType === 'monthly') {
      payload.year = generateForm.value.year;
      payload.month = generateForm.value.month;
    } else if (generateForm.value.statementType === 'weekly' || generateForm.value.statementType === 'daily') {
      payload.date = generateForm.value.date;
    } else if (generateForm.value.statementType === 'custom') {
      payload.start_date = generateForm.value.startDate;
      payload.end_date = generateForm.value.endDate;
    }

    const response = await request.post('/api/hourly-accounting/statements/generate/', payload);
    generatedStatement.value = response;
    
    // Refresh statements list
    await fetchStatements();
  } catch (error) {
    console.error('Error generating statement:', error);
    alert('Failed to generate statement. Please check the console for details.');
  } finally {
    generating.value = false;
  }
};

// Utilities
const formatDateTime = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const getSuccessRateClass = (rate: number) => {
  if (rate >= 95) return 'excellent';
  if (rate >= 80) return 'good';
  if (rate >= 60) return 'fair';
  return 'poor';
};

const getMonthName = (month: number) => {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December'];
  return months[month - 1];
};

// Lifecycle
onMounted(() => {
  fetchSpendingSummary();
  fetchCharges();
});
</script>

<style scoped>
.hourly-accounting-reports {
  padding: 1.5rem;
  background: #f9fafb;
  min-height: 100vh;
}

.reports-header {
  margin-bottom: 2rem;
}

/* Stats Cards */
.stat-card {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 0.875rem;
  color: #6b7280;
  margin-bottom: 0.25rem;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #111827;
}

/* Tabs */
.tabs-container {
  background: white;
  border-radius: 12px 12px 0 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  overflow-x: auto;
}

.tabs {
  display: flex;
  border-bottom: 2px solid #e5e7eb;
  min-width: fit-content;
}

.tab-button {
  padding: 1rem 1.5rem;
  background: none;
  border: none;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
  white-space: nowrap;
}

.tab-button:hover {
  color: #111827;
  background: #f9fafb;
}

.tab-button.active {
  color: #0062FF;
  border-bottom-color: #0062FF;
}

/* Tab Content */
.tab-content {
  background: white;
  border-radius: 0 0 12px 12px;
  padding: 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* Filters */
.filters-row {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.filter-input,
.filter-select {
  padding: 0.5rem 1rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.875rem;
}

.filter-input {
  flex: 1;
  min-width: 150px;
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background: #0062FF;
  color: white;
}

.btn-primary:hover {
  background: #0052d9;
}

.btn-success {
  background: #10b981;
  color: white;
}

.btn-success:hover {
  background: #059669;
}

.btn-large {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  width: 100%;
  justify-content: center;
  margin-top: 1rem;
}

/* Loading & Empty States */
.loading-state,
.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6b7280;
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e5e7eb;
  border-top-color: #0062FF;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

.spinner-small {
  width: 20px;
  height: 20px;
  border: 3px solid #ffffff50;
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Charges Table */
.charges-table-container {
  overflow-x: auto;
}

.charges-table {
  width: 100%;
  border-collapse: collapse;
}

.charges-table th {
  text-align: left;
  padding: 0.75rem;
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
  border-bottom: 2px solid #e5e7eb;
}

.charges-table td {
  padding: 0.75rem;
  border-bottom: 1px solid #e5e7eb;
  font-size: 0.875rem;
}

.amount {
  font-weight: 600;
  font-family: monospace;
}

.balance-change {
  font-weight: 600;
  font-family: monospace;
}

.balance-change.negative {
  color: #dc2626;
}

.balance-change.positive {
  color: #16a34a;
}

.status-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.status-badge.success {
  background: #d1fae5;
  color: #065f46;
}

.status-badge.failed {
  background: #fee2e2;
  color: #991b1b;
}

.status-badge.pending {
  background: #fef3c7;
  color: #92400e;
}

/* Summaries Grid */
.summaries-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.summary-card {
  background: #f9fafb;
  border-radius: 12px;
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
}

.summary-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.summary-header h4 {
  font-size: 1.125rem;
  font-weight: 600;
  color: #111827;
}

.success-rate {
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}

.success-rate.excellent {
  background: #d1fae5;
  color: #065f46;
}

.success-rate.good {
  background: #dbeafe;
  color: #1e40af;
}

.success-rate.fair {
  background: #fef3c7;
  color: #92400e;
}

.success-rate.poor {
  background: #fee2e2;
  color: #991b1b;
}

.summary-stats {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.summary-stat {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
}

.summary-stat .label {
  color: #6b7280;
}

.summary-stat .value {
  font-weight: 600;
  color: #111827;
}

/* Statements */
.statements-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.statement-card {
  background: #f9fafb;
  border-radius: 12px;
  padding: 1.5rem;
  border: 1px solid #e5e7eb;
}

.statement-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid #e5e7eb;
}

.statement-header h4 {
  font-size: 1.125rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 0.25rem;
}

.period {
  font-size: 0.875rem;
  color: #6b7280;
}

.statement-amount {
  text-align: right;
}

.statement-amount .label {
  display: block;
  font-size: 0.75rem;
  color: #6b7280;
  margin-bottom: 0.25rem;
}

.statement-amount .value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #111827;
}

.statement-details {
  margin-bottom: 1rem;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  font-size: 0.875rem;
}

.detail-row.net-change {
  font-weight: 600;
  padding-top: 0.75rem;
  border-top: 1px solid #e5e7eb;
}

.statement-breakdown {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}

.statement-breakdown h5 {
  font-size: 0.875rem;
  font-weight: 600;
  color: #6b7280;
  margin-bottom: 0.75rem;
}

.service-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  font-size: 0.875rem;
}

.service-name {
  color: #374151;
}

.service-charges {
  font-weight: 600;
  font-family: monospace;
  color: #111827;
}

/* Generate Form */
.generate-form {
  max-width: 600px;
  margin: 0 auto;
}

.generate-form h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: #111827;
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
}

.form-input,
.form-select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.875rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.generated-statement {
  margin-top: 2rem;
  padding: 1.5rem;
  background: #d1fae5;
  border-radius: 12px;
  text-align: center;
}

.generated-statement h4 {
  color: #065f46;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.generated-statement p {
  color: #047857;
  margin-bottom: 0.25rem;
}

.statement-total {
  font-size: 1.25rem;
  font-weight: 700;
  margin-top: 0.75rem !important;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .stat-card {
    padding: 1rem;
  }
  
  .stat-value {
    font-size: 1.25rem;
  }
}
</style>
