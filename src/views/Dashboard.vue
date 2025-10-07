<script setup lang="ts">
import { ref, onMounted, computed, onUnmounted} from 'vue';
import { useRouter } from 'vue-router';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import Badge from '../components/ui/Badge.vue';
import ResourceMetric from '../components/ui/ResourceMetric.vue';
import { Bar } from 'vue-chartjs';
import HostingServices from '@/views/HostingServices.vue';
import { auth } from '@/services/auth';
import { get } from '@/services/api';
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js';
import ChatWidget from '@/components/chat/ChatWidget.vue';
import CartBtns from '@/components/ui/CartBtns.vue';
import { useResourceUsage } from '@/composables/useResourceUsage';

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

import { 
  Cloud, 
  User, 
  Search, 
  X, 
  LayoutDashboard, 
  Users, 
  FileText, 
  Package, 
  HelpCircle, 
  Globe,
  Settings,
  ShoppingCart,
  Server,
  Palette
} from 'lucide-vue-next';

const router = useRouter();
const { 
  formatResourceValue, 
  switchUnit, 
  getCurrentUnit,
  getChartOptions,
  selectedUnits
} = useResourceUsage();

const apiError = ref<string | null>(null);

// State for data
const services = ref<any[]>([]);
const domains = ref<any[]>([]);
const tickets = ref<any[]>([]);
const alerts = ref<any[]>([]);
const resourceUsageData = ref<any>(null);
const resourceUsageFormatted = ref<any>(null);
const currentUsageData = ref<number[]>([]);
const averageUsageData = ref<number[]>([]);
let usageIntervalId: number | null = null;

const isLoading = ref({
  services: true,
  domains: true,
  tickets: true,
  alerts: true,
  usage: true,
});

const hasUsageData = ref(false); 
// Fetch services from API
const fetchServices = async () => {
  try {
    isLoading.value.services = true;
    const response = await get('api/product-list/');
    services.value = response || [];
  } catch (error) {
    console.error('Failed to fetch services:', error);
    apiError.value = 'Failed to load services data';
    services.value = [];
  } finally {
    isLoading.value.services = false;
  }
};

// Fetch domains from API
const fetchDomains = async () => {
  try {
    isLoading.value.domains = true;
    const response = await get('api/user-domains/');
    domains.value = response || [];
  } catch (error) {
    console.error('Failed to fetch domains:', error);
    apiError.value = 'Failed to load domains data';
    domains.value = [];
  } finally {
    isLoading.value.domains = false;
  }
};

// Fetch tickets from API
const fetchTickets = async () => {
  try {
    isLoading.value.tickets = true;
    const response = await get('helpdesk/api/user/tickets/');
    tickets.value = response.results || [];
  } catch (error) {
    console.error('Failed to fetch tickets:', error);
    apiError.value = 'Failed to load support tickets';
    tickets.value = [];
  } finally {
    isLoading.value.tickets = false;
  }
};

// Mock data for alerts (keeping as is unless you have an API endpoint)
const fetchAlerts = async () => {
  try {
    isLoading.value.alerts = true;
    // Replace with actual API call if available
    alerts.value = [
      // { id: 1, title: 'CPU Usage Alert', description: 'Web Hosting Pro CPU usage exceeded 80%', time: '10 minutes ago', type: 'warning' },
      // { id: 2, title: 'Invoice Generated', description: 'Monthly invoice #INV-2023-09 has been generated', time: '2 hours ago', type: 'info' }
    ];
  } catch (error) {
    console.error('Failed to fetch alerts:', error);
    alerts.value = [];
  } finally {
    isLoading.value.alerts = false;
  }
};

// Chart data with enhanced formatting
const chartData = computed(() => {
  if (hasUsageData.value && resourceUsageFormatted.value) {
    const current = resourceUsageFormatted.value.current_formatted || {};
    const average = resourceUsageFormatted.value.average_formatted || {};
    
    // Get current display values based on selected units
    const getCurrentValue = (type: string) => {
      if (!current[type]) return 0;
      return selectedUnits.value[type] === 'MB' && type === 'ram' 
        ? current[type].mb_value || 0
        : current[type].value || 0;
    };
    
    const getAverageValue = (type: string) => {
      if (!average[type]) return 0;
      return selectedUnits.value[type] === 'MB' && type === 'ram'
        ? average[type].mb_value || 0
        : average[type].value || 0;
    };

    return {
      labels: [
        `CPU (${selectedUnits.value.cpu})`, 
        `RAM (${selectedUnits.value.ram})`, 
        'IO (KB/s)', 
        'IOPS'
      ],
      datasets: [
        {
          label: 'Current Usage',
          backgroundColor: '#0062FF',
          data: [
            getCurrentValue('cpu_usage'),
            getCurrentValue('ram_usage'),
            getCurrentValue('io_usage'),
            getCurrentValue('iops_usage')
          ]
        },
        {
          label: '30-Day Avg',
          backgroundColor: '#00C2A3',
          data: [
            getAverageValue('cpu_usage'),
            getAverageValue('ram_usage'),
            getAverageValue('io_usage'),
            getAverageValue('iops_usage')
          ]
        }
      ]
    };
  } else {
    // Placeholder data for the empty/loading state
    return {
      labels: ['CPU (%)', 'RAM (%)', 'IO (KB/s)', 'IOPS'],
      datasets: [
        {
          label: 'Current Usage',
          backgroundColor: 'rgba(0, 98, 255, 0.5)',
          data: [0, 0, 0, 0]
        },
        {
          label: '30-Day Avg',
          backgroundColor: 'rgba(0, 194, 163, 0.5)',
          data: [0, 0, 0, 0]
        }
      ]
    };
  }
});

const fetchResourceUsage = async () => {
  try {
    isLoading.value.usage = true;
    hasUsageData.value = false;
    const response = await get('api/api/resource-usage/');

    if (response && (response.current_formatted || response.current)) {
      resourceUsageData.value = response;
      resourceUsageFormatted.value = response;
      hasUsageData.value = true;
      
      // Backward compatibility with old API format
      if (!response.current_formatted && response.current) {
        currentUsageData.value = [
          response.current.cpu_usage,
          response.current.ram_usage,
          response.current.io_usage,
          response.current.iops_usage
        ];
        averageUsageData.value = [
          response.average.cpu_usage,
          response.average.ram_usage,
          response.average.io_usage,
          response.average.iops_usage
        ];
      }
      
      console.log("Resource usage data loaded:", response);
    } else {
      console.log("No resource usage data available.");
      hasUsageData.value = false;
    }
  } catch (error) {
    console.error('Failed to fetch resource usage:', error);
    apiError.value = 'Failed to load resource usage data';
    hasUsageData.value = false;
  } finally {
    isLoading.value.usage = false;
  }
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        // You can add logic here to format ticks if needed
        callback: function(value) {
            // For percentage-based metrics, you can add a '%'
            if (this.getLabelForValue(Number(value)).includes('%')) {
                return value + '%';
            }
            return value;
        }
      }
    }
  }
};

function normalizeProfile(profile: any) {
  // Prefer first_name if it exists and is not empty
  const firstName = typeof profile?.first_name === 'string' ? profile.first_name.trim() : '';
  if (firstName) {
    return firstName.charAt(0).toUpperCase() + firstName.slice(1);
  }

  // Fallback to nested username structures
  const username = profile?.user?.username || profile?.username || '';
  if (username) {
    return username.charAt(0).toUpperCase() + username.slice(1);
  }

  // Final fallback
  return 'User';
}

const navigate = (path: string) => {
  router.push(path);
};

// Format date helper
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Fetch all data on component mount
onMounted(() => {
  fetchServices();
  fetchDomains();
  fetchTickets();
  fetchAlerts();
  fetchResourceUsage();
  usageIntervalId = setInterval(fetchResourceUsage, 60000);

});

onUnmounted(() => {
  if (usageIntervalId) {
    clearInterval(usageIntervalId);
    
  }

});
</script>

<template>

<div class="main-container">
    <div class="header-container">
       <h1 class="welcome-heading">Welcome back {{ normalizeProfile(auth.userProfile) }}</h1>
      
      <p class="overview-text">Here's an overview of your hosting services and recent activity.</p>
    </div>
    

    <div v-if="apiError" class="api-error-message">
      <div class="error-content">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="error-icon">
          <path fill-rule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clip-rule="evenodd" />
        </svg>
        <span>{{ apiError }}</span>
      </div>
    </div>

    <div class="stats-grid">
      <Card hover>
        <div class="stat-card-content">
          <div v-if="isLoading.tickets" class="stat-value">...</div>
          <div v-else class="stat-value">{{ tickets.length }}</div>
          <div class="stat-label">User Support Tickets</div>
          <div class="stat-button-container">
            <Button variant="primary" size="sm" fullWidth @click="navigate('/tickets')">
              View Tickets
            </Button>
          </div>
        </div>
      </Card>

      <Card hover>
        <div class="stat-card-content">
          <div v-if="isLoading.services" class="stat-value">...</div>
          <div v-else class="stat-value">{{ services.length }}</div>
          <div class="stat-label">Active Hosting Services</div>
          <div class="stat-button-container">
            <Button variant="primary" size="sm" fullWidth @click="navigate('/products')">
              Manage Services
            </Button>
          </div>
        </div>
      </Card>

      <Card hover>
        <div class="stat-card-content">
          <div v-if="isLoading.domains" class="stat-value">...</div>
          <div v-else class="stat-value">{{ domains.length }}</div>
          <div class="stat-label">Registered Domains</div>
          <div class="stat-button-container">
            <Button variant="primary" size="sm" fullWidth @click="navigate('/domains')">
              Manage Domains
            </Button>
          </div>
        </div>
      </Card>
    </div>

    <div class="main-grid" >
      <Card title="Hosting Services">
        <HostingServices />
      </Card>
   

    <Card title="Resource Usage" subtitle="Current utilization across services">
      <!-- Enhanced Resource Metrics Section -->
      <div v-if="hasUsageData && resourceUsageFormatted && resourceUsageFormatted.current_formatted" class="resource-metrics-grid">
        <ResourceMetric
          type="cpu"
          :value="resourceUsageFormatted.current_formatted.cpu_usage?.value || 0"
          show-unit-selector
          service-name="Current"
        />
        <ResourceMetric
          type="ram"
          :value="resourceUsageFormatted.current_formatted.ram_usage?.value || 0"
          show-unit-selector
          service-name="Current"
        />
        <ResourceMetric
          type="io"
          :value="resourceUsageFormatted.current_formatted.io_usage?.value || 0"
          service-name="Current"
        />
        <ResourceMetric
          type="iops"
          :value="resourceUsageFormatted.current_formatted.iops_usage?.value || 0"
          service-name="Current"
        />
      </div>

      <!-- Chart Visualization -->
      <div class="chart-container" style="margin-top: 1.5rem;">
        <Bar :data="chartData" :options="chartOptions" />

        <div v-if="isLoading.usage || !hasUsageData" class="chart-overlay">
          <div class="overlay-text">
            {{ isLoading.usage ? 'Loading Usage Data...' : 'No usage data available' }}
          </div>
        </div>
      </div>
    </Card>

      <Card title="Recent Support Tickets" subtitle="Your recent support requests">
        <div v-if="isLoading.tickets" class="loading-text">
          Loading tickets...
        </div>
        <div v-else-if="tickets.length === 0" class="loading-text">
          No open tickets
        </div>
        <div v-else class="tickets-container">
          <div
            v-for="ticket in tickets.slice(0, 3)"
            :key="ticket.id"
            class="ticket-item"
            @click="navigate(`/support/tickets/${ticket.id}`)"
          >
            <div>
              <div class="ticket-header">
                <span class="ticket-id">ID: {{ ticket.id }}</span>
                <Badge
                  :variant="ticket.status === 'Open' || ticket.status === 'Reopened' ? 'primary' :
                           ticket.status === 'Pending' ? 'warning' :
                           ticket.status === 'Resolved' ? 'success' : 'default'"
                  size="sm"
                >
                  {{ ticket.status }}
                </Badge>
              </div>
              <p class="ticket-title">{{ ticket.title }}</p>
              <p class="ticket-date">Created {{ formatDate(ticket.created) }}</p>
            </div>
            <button variant="text" size="sm">View</button>
          </div>
          <div class="view-all-button-container">
            <button variant="outline" size="sm" @click="navigate('/tickets')">View All Tickets</button>
          </div>
        </div>
      </Card>

      <Card title="Recent Alerts" subtitle="System notifications and alerts">
        <div v-if="isLoading.alerts" class="loading-text">
          Loading alerts...
        </div>
        <div v-else-if="alerts.length === 0" class="loading-text">
          No recent alerts
        </div>
        <div v-else class="alerts-container">
          <div v-for="alert in alerts" :key="alert.id" class="alert-item">
            <div class="alert-icon-container" :class="{
              'icon-warning': alert.type === 'warning',
              'icon-info': alert.type === 'info',
              'icon-error': alert.type === 'error',
            }">
              <svg v-if="alert.type === 'warning'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="alert-icon">
                <path fill-rule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clip-rule="evenodd" />
              </svg>
              <svg v-if="alert.type === 'info'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="alert-icon">
                <path fill-rule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.02a.75.75 0 01.67 1.34l-.04.022c-1.147.573-2.438-.463-2.127-1.706l.71-2.836-.042.02a.75.75 0 11-.671-1.34l.041-.022zM12 9a.75.75 0 100-1.5.75.75 0 000 1.5z" clip-rule="evenodd" />
              </svg>
               <svg v-if="alert.type === 'error'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="alert-icon">
                <path fill-rule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72z" clip-rule="evenodd" />
              </svg>
            </div>

            <div class="alert-content">
              <div class="alert-header">
                <h4 class="alert-title">{{ alert.title }}</h4>
                <span class="alert-time">{{ alert.time }}</span>
              </div>
              <p class="alert-description">{{ alert.description }}</p>
            </div>
          </div>
          <div class="view-all-button-container">
            <button variant="text" size="sm">View all alerts</button>
          </div>
        </div>
      </Card>
    </div>

 

 

  <div>
    <ChatWidget />
  </div>
  </div>

</template>

<style scoped>
.header-container {
  margin-bottom: 1.5rem;
}

.welcome-heading {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a202c;
}

.overview-text {
  color: #718096;
}

.api-error-message {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background-color: #feebc8;
  color: #9c4221;
  border-radius: 0.375rem;
}

.error-content {
  display: flex;
  align-items: center;
}

.error-icon {
  width: 1.25rem;
  height: 1.25rem;
  margin-right: 0.5rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  
}

@media (min-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.stat-card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex : 2;
 
  
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a202c;
}

.stat-label {
  font-size: 0.875rem;
  color: #718096;
  margin-top: 0.25rem;
}

.stat-button-container {
  width: 100%;
  margin-top: 1rem;
}

.main-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 3fr));
  min-width: 100%;
  min-height: 100%;
  gap: 1.5rem;


}
@media (min-width: 1024px) {
  .main-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.chart-container {
  height: 18rem;
  position: relative; /* This is crucial for the overlay positioning */
}

.loading-text {
  text-align: center;
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
  color: #718096;
}

.tickets-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.ticket-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border-radius: 0.375rem;
  border: 1px solid #e2e8f0;
  transition: all 0.2s ease-in-out;
}

.ticket-item:hover {
  border-color: #bee3f8;
  background-color: #f7fafc;
}

.ticket-header {
  display: flex;
  align-items: center;
}

.ticket-id {
  font-size: 0.75rem;
  color: #718096;
  margin-right: 0.5rem;
}

.ticket-title {
  font-size: 0.875rem;
  font-weight: 500;
  color: #1a202c;
  margin-top: 0.25rem;
}

.ticket-date {
  font-size: 0.75rem;
  color: #718096;
  margin-top: 0.25rem;
}

.view-all-button-container {
  text-align: center;
}

.alerts-container {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.alert-item {
    display: flex;
    align-items: flex-start;
    padding: 0.75rem;
    background-color: #f7fafc;
    border-radius: 0.375rem;
}

.alert-icon-container {
    margin-right: 0.75rem;
    margin-top: 0.125rem;
}

.icon-warning {
    color: #f6ad55;
}

.icon-info {
    color: #4299e1;
}

.icon-error {
    color: #f56565;
}

.alert-icon {
    width: 1.25rem;
    height: 1.25rem;
}

.alert-content {
    flex: 1;
}

.alert-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
}

.alert-title {
    font-size: 0.875rem;
    font-weight: 500;
    color: #1a202c;
}

.alert-time {
    font-size: 0.75rem;
    color: #718096;
}

.alert-description {
    font-size: 0.875rem;
    color: #4a5568;
    margin-top: 0.25rem;
}

.max-h-60::-webkit-scrollbar {
  width: 4px;
}

.max-h-60::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.max-h-60::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}

.max-h-60::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.main-container {
  margin-left: 1rem;

}

.chart-container {
  height: 18rem;
  position: relative; /* Needed for loading text to center */
}

.resource-metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

@media (max-width: 768px) {
  .resource-metrics-grid {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}

.loading-text {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: #718096;
}

.chart-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.164); /* White, semi-transparent */
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.375rem; /* Match card's border-radius if any */
  transition: opacity 0.3s ease-in-out;
}

.overlay-text {
  font-weight: 500;
  color: #4a5568;
  padding: 0.5rem 1rem;
  background-color: rgba(247, 250, 252, 0.8);
  border-radius: 0.375rem;
}

button {
   max-width: unset !important;
}

</style>