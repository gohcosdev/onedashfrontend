<template>
  <div class="hourly-billing-breakdown">
    <div class="breakdown-header">
      <div class="header-icon">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3>Hourly Billing Summary</h3>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner-small"></div>
      <p>Loading billing data...</p>
    </div>

    <div v-else-if="error" class="error-state">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p>{{ error }}</p>
    </div>

    <div v-else-if="!hasResourceService" class="no-service-state">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p>No hourly billing active yet</p>
      <span class="hint">Allocate RAM or CPU resources to start hourly billing</span>
    </div>

    <div v-else class="billing-content">
      <!-- Current Month Summary -->
      <div class="summary-section">
        <div class="summary-card primary">
          <div class="card-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div class="card-content">
            <span class="card-label">This Month's Charges</span>
            <span class="card-value">${{ monthlyCharges }}</span>
          </div>
        </div>

        <div class="summary-card">
          <div class="card-icon secondary">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div class="card-content">
            <span class="card-label">Hours Billed</span>
            <span class="card-value">{{ hoursBilled }}</span>
          </div>
        </div>

        <div class="summary-card">
          <div class="card-icon tertiary">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div class="card-content">
            <span class="card-label">Avg. Hourly Rate</span>
            <span class="card-value">${{ averageHourlyRate }}</span>
          </div>
        </div>
      </div>

      <!-- Resource Breakdown -->
      <div class="breakdown-section">
        <h4>Resource Allocation</h4>
        <div class="resource-items">
          <div class="resource-item">
            <div class="resource-icon ram">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
            <div class="resource-details">
              <span class="resource-name">RAM Allocation</span>
              <span class="resource-amount">{{ currentRAM }}GB</span>
            </div>
            <div class="resource-cost">
              <span class="cost-label">Monthly:</span>
              <span class="cost-value">${{ ramMonthlyCost }}</span>
            </div>
          </div>

          <div class="resource-item">
            <div class="resource-icon cpu">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
            <div class="resource-details">
              <span class="resource-name">CPU Allocation</span>
              <span class="resource-amount">{{ currentCPU }} Cores</span>
            </div>
            <div class="resource-cost">
              <span class="cost-label">Monthly:</span>
              <span class="cost-value">${{ cpuMonthlyCost }}</span>
            </div>
          </div>
        </div>

        <div class="total-row">
          <span class="total-label">Total Monthly Estimate:</span>
          <span class="total-value">${{ totalMonthlyEstimate }}</span>
        </div>
      </div>

      <!-- Billing Started Date -->
      <div class="billing-info">
        <div class="info-row">
          <svg xmlns="http://www.w3.org/2000/svg" class="info-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span class="info-text">
            Hourly billing started: <strong>{{ billingStartDate }}</strong>
          </span>
        </div>
        <div class="info-row">
          <svg xmlns="http://www.w3.org/2000/svg" class="info-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="info-text">
            You are charged <strong>${{ currentHourlyRate }}/hour</strong> for allocated resources
          </span>
        </div>
      </div>

      <!-- View Details Link -->
      <div class="actions-section">
        <button @click="toggleDetails" class="toggle-details-btn">
          <span>{{ showDetails ? 'Hide' : 'View' }} Detailed Billing History</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="chevron"
            :class="{ rotated: showDetails }"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      <!-- Detailed History (Expandable) -->
      <div v-if="showDetails" class="details-section">
        <div class="details-header">
          <h4>Recent Charges (Last 7 Days)</h4>
          <span class="details-count">{{ recentCharges.length }} charges</span>
        </div>

        <div v-if="loadingDetails" class="loading-details">
          <div class="spinner-small"></div>
          <p>Loading details...</p>
        </div>

        <div v-else-if="recentCharges.length === 0" class="empty-details">
          <p>No charges recorded yet</p>
        </div>

        <div v-else class="charges-list">
          <div v-for="charge in recentCharges" :key="charge.id" class="charge-item">
            <div class="charge-date">
              {{ formatDateTime(charge.charged_at) }}
            </div>
            <div class="charge-resources">
              <span class="resource-tag ram">{{ charge.ram_quantity }}GB RAM</span>
              <span class="resource-tag cpu">{{ charge.cpu_quantity }} CPU</span>
            </div>
            <div class="charge-amount">
              -${{ charge.charge_amount }}
            </div>
            <div :class="['charge-status', charge.status]">
              {{ charge.status }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { get } from '@/services/api';

// Props
const props = defineProps<{
  serviceId: number | null;
  resourceServiceId?: number | null;
  hasResourceService?: boolean;
}>();

// State
const loading = ref(false);
const loadingDetails = ref(false);
const error = ref<string | null>(null);
const showDetails = ref(false);

// Data
const spendingSummary = ref<any>(null);
const recentCharges = ref<any[]>([]);
const billingStartDate = ref<string>('');

// Computed
const monthlyCharges = computed(() => {
  return spendingSummary.value?.total_charges || '0.00';
});

const hoursBilled = computed(() => {
  if (!spendingSummary.value?.service_breakdown?.length) return 0;
  // Calculate total hours from all services
  return spendingSummary.value.service_breakdown.reduce((sum: number, service: any) => {
    return sum + (service.hours_charged || 0);
  }, 0);
});

const averageHourlyRate = computed(() => {
  if (!hoursBilled.value || !monthlyCharges.value) return '0.00';
  const rate = parseFloat(monthlyCharges.value) / hoursBilled.value;
  return rate.toFixed(5);
});

const currentRAM = computed(() => {
  if (!spendingSummary.value?.service_breakdown?.length) return 0;
  // Sum RAM across all services (in case there are multiple)
  return spendingSummary.value.service_breakdown.reduce((sum: number, service: any) => {
    return sum + (service?.average_ram || 0);
  }, 0);
});

const currentCPU = computed(() => {
  if (!spendingSummary.value?.service_breakdown?.length) return 0;
  // Sum CPU across all services (in case there are multiple)
  return spendingSummary.value.service_breakdown.reduce((sum: number, service: any) => {
    return sum + (service?.average_cpu || 0);
  }, 0);
});

const ramMonthlyCost = computed(() => {
  // $5/month per GB
  return (currentRAM.value * 5).toFixed(2);
});

const cpuMonthlyCost = computed(() => {
  // $5/month per core
  return (currentCPU.value * 5).toFixed(2);
});

const totalMonthlyEstimate = computed(() => {
  return (parseFloat(ramMonthlyCost.value) + parseFloat(cpuMonthlyCost.value)).toFixed(2);
});

const currentHourlyRate = computed(() => {
  // Convert monthly to hourly (730 hours/month)
  return (parseFloat(totalMonthlyEstimate.value) / 730).toFixed(5);
});

// Methods
const fetchSpendingSummary = async () => {
  if (!props.resourceServiceId) return;

  loading.value = true;
  error.value = null;

  try {
    // Get spending summary for current month (30 days)
    const response = await get('api/hourly-accounting/spending-summary/', {
      params: { days: 30 }
    });

    spendingSummary.value = response;

    // Keep all hourly billing services (RAM + CPU) - don't filter by single service
    // This shows the complete hourly billing picture
  } catch (err: any) {
    console.error('Error fetching spending summary:', err);
    error.value = 'Unable to load billing data';
  } finally {
    loading.value = false;
  }
};

const fetchRecentCharges = async () => {
  if (!props.hasResourceService) return;

  loadingDetails.value = true;

  try {
    // Get last 7 days of charges
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const response = await get('api/hourly-accounting/charges/', {
      params: {
        // Don't filter by service_id - show all hourly charges (RAM + CPU)
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        limit: 50
      }
    });

    recentCharges.value = response.charges || [];

    // Get billing start date from oldest charge
    if (recentCharges.value.length > 0) {
      const oldestCharge = recentCharges.value[recentCharges.value.length - 1];
      billingStartDate.value = formatDate(oldestCharge.charged_at);
    }
  } catch (err: any) {
    console.error('Error fetching recent charges:', err);
  } finally {
    loadingDetails.value = false;
  }
};

const toggleDetails = () => {
  showDetails.value = !showDetails.value;
  if (showDetails.value && recentCharges.value.length === 0) {
    fetchRecentCharges();
  }
};

// Utilities
const formatDateTime = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-US', {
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

// Watchers
watch(() => props.resourceServiceId, (newId) => {
  if (newId && props.hasResourceService) {
    fetchSpendingSummary();
  }
}, { immediate: true });

// Lifecycle
onMounted(() => {
  if (props.resourceServiceId && props.hasResourceService) {
    fetchSpendingSummary();
  }
});
</script>

<style scoped>
.hourly-billing-breakdown {
  background: #ffffff;
  border-radius: 12px;
  padding: 2rem;
  color: #1a1f36;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07), 0 1px 3px rgba(0, 0, 0, 0.06);
  border: 1px solid #e3e8ee;
  transition: box-shadow 0.2s ease;
}

.hourly-billing-breakdown:hover {
  box-shadow: 0 8px 12px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.08);
}

.breakdown-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e3e8ee;
}

.header-icon {
  width: 40px;
  height: 40px;
  background: #635bff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-icon svg {
  stroke: #ffffff;
}

.breakdown-header h3 {
  font-size: 1.375rem;
  font-weight: 600;
  margin: 0;
  color: #1a1f36;
  letter-spacing: -0.02em;
}

/* Loading & Error States */
.loading-state,
.error-state,
.no-service-state {
  text-align: center;
  padding: 2rem 1rem;
}

.loading-state p,
.error-state p {
  margin-top: 0.5rem;
  color: #697386;
}

.spinner-small {
  width: 32px;
  height: 32px;
  border: 3px solid #e3e8ee;
  border-top-color: #635bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-state svg,
.no-service-state svg {
  margin: 0 auto 0.5rem;
  stroke: #697386;
}

.no-service-state .hint {
  display: block;
  font-size: 0.875rem;
  color: #8792a2;
  margin-top: 0.5rem;
}

/* Billing Content */
.billing-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* Summary Cards */
.summary-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.summary-card {
  background: #f7fafc;
  border-radius: 10px;
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.875rem;
  border: 1px solid #e3e8ee;
  transition: all 0.2s ease;
}

.summary-card:hover {
  border-color: #c2cad8;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.summary-card.primary {
  background: linear-gradient(180deg, #f7fafc 0%, #eef2f7 100%);
  border-color: #d0d7e2;
}

.card-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: #635bff;
}

.card-icon.secondary {
  background: #0073e6;
}

.card-icon.tertiary {
  background: #00d4aa;
}

.card-icon svg {
  width: 20px;
  height: 20px;
  stroke: #ffffff;
}

.card-content {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.card-label {
  font-size: 0.8125rem;
  color: #697386;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.card-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: #1a1f36;
  letter-spacing: -0.03em;
}

/* Breakdown Section */
.breakdown-section {
  background: #f7fafc;
  border-radius: 10px;
  padding: 1.5rem;
  border: 1px solid #e3e8ee;
}

.breakdown-section h4 {
  font-size: 1.0625rem;
  font-weight: 600;
  margin: 0 0 1.25rem 0;
  color: #1a1f36;
  letter-spacing: -0.02em;
}

.resource-items {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.resource-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: #ffffff;
  border-radius: 8px;
  border: 1px solid #e3e8ee;
  transition: all 0.2s ease;
}

.resource-item:hover {
  border-color: #c2cad8;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.resource-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.resource-icon.ram {
  background: #e6f2ff;
}

.resource-icon.cpu {
  background: #fff4e6;
}

.resource-icon svg {
  width: 20px;
  height: 20px;
}

.resource-icon.ram svg {
  stroke: #0073e6;
}

.resource-icon.cpu svg {
  stroke: #ff9500;
}

.resource-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.resource-name {
  font-size: 0.875rem;
  color: #697386;
  font-weight: 500;
}

.resource-amount {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1f36;
  letter-spacing: -0.02em;
}

.resource-cost {
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.cost-label {
  font-size: 0.75rem;
  color: #8792a2;
  font-weight: 500;
}

.cost-value {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1f36;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.total-row {
  display: flex;
  justify-content: space-between;
  padding-top: 1rem;
  border-top: 2px solid #e3e8ee;
  font-weight: 600;
  align-items: center;
}

.total-label {
  color: #1a1f36;
  font-size: 1rem;
}

.total-value {
  font-size: 1.5rem;
  color: #1a1f36;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  letter-spacing: -0.02em;
}

/* Billing Info */
.billing-info {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.25rem;
  background: #f7fafc;
  border-radius: 8px;
  font-size: 0.875rem;
  border: 1px solid #e3e8ee;
}

.info-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.info-icon {
  width: 18px;
  height: 18px;
  stroke: #697386;
  flex-shrink: 0;
}

.info-text {
  color: #525f7f;
  line-height: 1.5;
}

.info-text strong {
  color: #1a1f36;
  font-weight: 600;
}

/* Actions */
.actions-section {
  margin-top: 0.5rem;
}

.toggle-details-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.875rem;
  background: #ffffff;
  border: 1px solid #e3e8ee;
  border-radius: 8px;
  color: #635bff;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  font-size: 0.9375rem;
}

.toggle-details-btn:hover {
  background: #f7fafc;
  border-color: #c2cad8;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.toggle-details-btn:active {
  transform: translateY(1px);
}

.chevron {
  width: 20px;
  height: 20px;
  transition: transform 0.25s ease;
  stroke: #635bff;
}

.chevron.rotated {
  transform: rotate(180deg);
}

/* Details Section */
.details-section {
  background: #f7fafc;
  border-radius: 10px;
  padding: 1.5rem;
  border: 1px solid #e3e8ee;
  animation: slideDown 0.25s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.details-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.details-header h4 {
  font-size: 1.0625rem;
  font-weight: 600;
  margin: 0;
  color: #1a1f36;
  letter-spacing: -0.02em;
}

.details-count {
  font-size: 0.875rem;
  color: #697386;
  font-weight: 500;
}

.loading-details,
.empty-details {
  text-align: center;
  padding: 2rem 1rem;
  color: #697386;
}

.charges-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.charge-item {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 1rem;
  align-items: center;
  padding: 1rem;
  background: #ffffff;
  border-radius: 8px;
  font-size: 0.875rem;
  border: 1px solid #e3e8ee;
  transition: all 0.15s ease;
}

.charge-item:hover {
  border-color: #c2cad8;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04);
}

.charge-date {
  font-weight: 500;
  white-space: nowrap;
  color: #525f7f;
}

.charge-resources {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.resource-tag {
  padding: 0.375rem 0.625rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  border: 1px solid;
}

.resource-tag.ram {
  background: #e6f2ff;
  color: #0073e6;
  border-color: #b3d9ff;
}

.resource-tag.cpu {
  background: #fff4e6;
  color: #ff9500;
  border-color: #ffd699;
}

.charge-amount {
  font-weight: 600;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  white-space: nowrap;
  color: #1a1f36;
}

.charge-status {
  padding: 0.375rem 0.75rem;
  border-radius: 6px;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  white-space: nowrap;
  letter-spacing: 0.025em;
}

.charge-status.success {
  background: #d4f4dd;
  color: #0e6027;
}

.charge-status.failed {
  background: #ffd6d6;
  color: #8b0000;
}

.charge-status.pending {
  background: #fff4cc;
  color: #996800;
}

@media (max-width: 768px) {
  .summary-section {
    grid-template-columns: 1fr;
  }

  .charge-item {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .resource-item {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }

  .resource-cost {
    text-align: left;
    flex-direction: row;
    gap: 0.5rem;
  }
}
</style>
