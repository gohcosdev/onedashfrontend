<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { get, patch, post } from '@/services/api';
import { useRouter } from 'vue-router';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import Badge from '../components/ui/Badge.vue';
import ResourceSlider from '../components/ui/ResourceSlider.vue';
import ResourceMetric from '../components/ui/ResourceMetric.vue';
import HourlyBillingBreakdown from '../components/ui/HourlyBillingBreakdown.vue';
import Modal from '../components/ui/Modal.vue';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, Title, Tooltip, Legend, LinearScale, CategoryScale, BarElement } from 'chart.js';
import { useResourceUsage } from '@/composables/useResourceUsage';

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LinearScale,
  CategoryScale,
  BarElement
);

const { formatResourceValue, switchUnit, selectedUnits } = useResourceUsage();
const router = useRouter();

// Define interfaces based on your API response
interface ApiProductService {
  id: number;
  name: string;
  status: string;
  cpanel_username: string | null;
  plesk_username: string | null;
  total_amount: string;
  billingterm: string;
  created: string;
  // Add other fields as needed from your API response
}

interface Resource {
  value: number;
  min: number;
  max: number;
  price: number;
}

interface Resources {
  cpu: Resource;
  ram: Resource;
  storage: Resource;
}

interface Usage {
  cpu: number;
  ram: number;
  storage: number;
}

interface ProductService extends ApiProductService {
  resources: Resources;
  usage: Usage;
  hourly_rate: number;
  monthly_estimate: number;
}

// Reactive states
const apiServices = ref<ApiProductService[]>([]);
const productsAndServices = ref<ProductService[]>([]);
const selectedService = ref<ProductService | null>(null);
const isLoadingServices = ref(true);
const isLoadingUsage = ref(false);
const fetchError = ref<string | null>(null);
const isSaving = ref(false);
const showTopupNotice = ref(false);
const topupInvoiceNumber = ref<string | null>(null);
const topupAmount = ref<string | null>(null);
const topupMessage = ref<string | null>(null);
const hasResourceService = ref(false);
const resourceServiceId = ref<number | null>(null);

// Modal state
const showSuccessModal = ref(false);
const successModalContent = ref({
  title: '',
  message: '',
  costBreakdown: ''
});

// Default resource values
const defaultResources: Resources = {
  cpu: { value: 0, min: 0, max: 8, price: 5 },  // Start at 0, user must allocate resources
  ram: { value: 0, min: 0, max: 16, price: 5 },  // Start at 0, user must allocate resources
  storage: { value: 10, min: 10, max: 500, price: 0.1 }
};

// Fallback Data
const fallbackService: ProductService = {
  id: 0,
  name: 'No Service Selected / Loading',
  status: 'inactive',
  cpanel_username: 'fallbackuser',
  plesk_username: null,
  total_amount: '0.00',
  billingterm: 'monthly',
  created: new Date().toISOString(),
  resources: defaultResources,
  usage: { cpu: 0, ram: 0, storage: 0 },
  hourly_rate: 0,
  monthly_estimate: 0
};

// Chart data
const usageHistoryChartData = ref({
  labels: ['Loading...'],
  datasets: [
    {
      type: 'bar' as const,
      label: 'CPU (%)',
      backgroundColor: 'rgba(0, 98, 255, 0.65)',
      borderRadius: 6,
      maxBarThickness: 28,
      data: [0]
    },
    {
      type: 'bar' as const,
      label: 'RAM (%)',
      backgroundColor: 'rgba(0, 194, 163, 0.65)',
      borderRadius: 6,
      maxBarThickness: 28,
      data: [0]
    }
  ]
});

const barChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    y: {
      beginAtZero: true,
      max: 100,
      title: {
        display: true,
        text: 'Utilization (%)'
      }
    },
    x: {
      grid: {
        display: false
      }
    }
  },
  plugins: {
    legend: {
      position: 'top' as const
    }
  }
};

// --- Data Fetching Logic ---

const fetchProductsAndServices = async () => {
  isLoadingServices.value = true;
  fetchError.value = null;
  try {
    const response = await get('api/product-list/');
    apiServices.value = response;
    
    // Map API response to our ProductService format
    productsAndServices.value = apiServices.value.map(service => ({
      ...service,
      resources: defaultResources,
      usage: { cpu: 0, ram: 0, storage: 0 },
      hourly_rate: 0.1, // Default value, adjust as needed
      monthly_estimate: parseFloat(service.total_amount) || 0
    }));

    if (productsAndServices.value.length > 0) {
      selectedService.value = productsAndServices.value[0];
    } else {
      selectedService.value = { ...fallbackService, name: 'No services found' };
    }
  } catch (error: any) {
    console.error('Failed to fetch products and services:', error);
    fetchError.value = `Failed to load services: ${error.message}. Displaying fallback data.`;
    productsAndServices.value = [
      { 
        ...fallbackService,
        id: 1, 
        name: 'Fallback Web Hosting', 
        status: 'Active',
        cpanel_username: 'admin',
        monthly_estimate: 19.98
      }
    ];
    selectedService.value = productsAndServices.value[0];
  } finally {
    isLoadingServices.value = false;
  }
};

const fetchLveUsage = async (serviceId: number) => {
  if (!serviceId) return;
  isLoadingUsage.value = true;
  fetchError.value = null;
  try {
    // Fetch resource allocation info (includes LVE limits and separate RAM/CPU services)
      const resourceData = await get(`api/api/resource-allocation/?service_id=${serviceId}`);
      
      if (selectedService.value && selectedService.value.id === serviceId && resourceData) {
        // Check if resource services exist (now separate RAM and CPU services)
        hasResourceService.value = resourceData.has_resource_service || false;
        
        // Store both service IDs for separate RAM and CPU services
        if (resourceData.ram_service?.id) {
          resourceServiceId.value = resourceData.ram_service.id; // Store RAM service ID (can update to array if needed)
        } else if (resourceData.cpu_service?.id) {
          resourceServiceId.value = resourceData.cpu_service.id;
        } else {
          resourceServiceId.value = null;
        }
        
        // Initialize resource sliders from SEPARATE service quantities (not combined!)
        if (resourceData.current_resources) {
          // Use ram_quantity from ram_service (not ram_gb from LVE)
          selectedService.value.resources.ram.value = resourceData.current_resources.ram_quantity || 0;
          // Use cpu_quantity from cpu_service (not cpu_cores from LVE)
          selectedService.value.resources.cpu.value = resourceData.current_resources.cpu_quantity || 0;
          
          console.log('✅ Initialized resource sliders from SEPARATE RAM/CPU services:', {
            ram_quantity: selectedService.value.resources.ram.value,
            cpu_quantity: selectedService.value.resources.cpu.value,
            ram_service_id: resourceData.ram_service?.id || 'none',
            cpu_service_id: resourceData.cpu_service?.id || 'none',
            has_resource_service: hasResourceService.value,
            lve_pmem: resourceData.current_resources.lve_pmem,
            lve_speed: resourceData.current_resources.lve_speed
          });
        }
        
        // Update pricing info (now from separate services)
        if (resourceData.pricing) {
          selectedService.value.hourly_rate = parseFloat(resourceData.pricing.total_hourly_cost || '0');
          selectedService.value.monthly_estimate = parseFloat(resourceData.pricing.total_monthly_estimate || '0');
          
          console.log('💰 Pricing breakdown from SEPARATE services:', {
            total_hourly: resourceData.pricing.total_hourly_cost,
            ram_hourly: resourceData.pricing.hourly_cost_breakdown?.ram_cost,
            cpu_hourly: resourceData.pricing.hourly_cost_breakdown?.cpu_cost,
            monthly_estimate: resourceData.pricing.total_monthly_estimate,
            ram_service_recurring: resourceData.ram_service?.recurring_amount,
            cpu_service_recurring: resourceData.cpu_service?.recurring_amount
          });
        }
    }
    
    // Now fetch usage data
    const data = await get(`api/api/resource-usage/${serviceId}/`);

    if (selectedService.value && selectedService.value.id === serviceId && data) {
      // Handle both formatted and old API responses with intelligent RAM calculation
      if (data.current_formatted) {
        selectedService.value.usage = {
          cpu: data.current_formatted.cpu_usage?.value || 0,
          ram: data.current_formatted.ram_usage?.value || 0,  // This now uses corrected % values
          storage: data.current_formatted.io_usage?.value || 0  // Map IO to storage for compatibility
        };
        console.log('Using formatted data with corrected RAM values:', {
          cpu: selectedService.value.usage.cpu,
          ram: selectedService.value.usage.ram,
          ram_mb: data.current_formatted.ram_usage?.mb_value,
          ram_display: data.current_formatted.ram_usage?.mb_display
        });
      } else if (data.current_usage) {
        // Fallback to old format (should also have corrected values now)
        selectedService.value.usage = data.current_usage;
        console.log('Using legacy current_usage format with RAM value:', data.current_usage.ram);
      }

      if (data.historical_usage) {
        usageHistoryChartData.value = {
          labels: data.historical_usage.labels,
          datasets: [
            {
              ...usageHistoryChartData.value.datasets[0],
              data: data.historical_usage.cpu_data,
            },
            {
              ...usageHistoryChartData.value.datasets[1],
              data: data.historical_usage.ram_data,  // This now contains corrected % values
            }
          ]
        };
      }
    }
  } catch (error: any) {
    console.error(`Failed to fetch LVE usage for service ${serviceId}:`, error);
    fetchError.value = `Failed to load usage data for service ID ${serviceId}.`;
    if (selectedService.value && selectedService.value.id === serviceId) {
      selectedService.value.usage = { cpu: 50, ram: 40, storage: 20 };
      usageHistoryChartData.value.labels = ['-24h', '-12h', 'Now'];
      usageHistoryChartData.value.datasets[0].data = [30, 60, 50];
      usageHistoryChartData.value.datasets[1].data = [20, 50, 40];
    }
  } finally {
    isLoadingUsage.value = false;
  }
};

// --- Lifecycle Hooks ---

onMounted(() => {
  fetchProductsAndServices();
});

watch(selectedService, (newService) => {
  if (newService) {
    fetchLveUsage(newService.id);
  }
}, { immediate: true });

// --- Computed Properties ---

const updatedMonthlyEstimate = computed(() => {
  if (!selectedService.value) return 0;
  
  const { resources } = selectedService.value;
  // prices are already monthly ($5/month per GB or core)
  const cpuCost = resources.cpu.value * resources.cpu.price;
  const ramCost = resources.ram.value * resources.ram.price;
  const monthlyTotal = cpuCost + ramCost;
  
  return parseFloat(monthlyTotal.toFixed(2));
});

const updatedHourlyCost = computed(() => {
  if (!selectedService.value) return 0;
  // Convert monthly to hourly (730 hours/month average)
  return parseFloat((updatedMonthlyEstimate.value / 730).toFixed(5));
});

// No alternate chart types; usage history is displayed as a bar chart

// --- Methods ---

const updateResource = (resourceType: 'cpu' | 'ram' | 'storage', value: number) => {
  if (!selectedService.value) return;
  selectedService.value.resources[resourceType].value = value;
};

const saveChanges = async () => {
  if (!selectedService.value) return;

  isSaving.value = true;
  fetchError.value = null;
  showTopupNotice.value = false;
  
  try {
    // Calculate RAM and CPU from LVE values
    const ramGb = selectedService.value.resources.ram.value;
    const cpuCores = selectedService.value.resources.cpu.value;
    
    console.log('Allocating resources:', { ramGb, cpuCores, serviceId: selectedService.value.id });
    
    // Call the resource allocation API
    const response = await post('api/api/resource-allocation/', {
      service_id: selectedService.value.id,
      ram_gb: ramGb,
      cpu_cores: cpuCores
    });

    // Check if topup is required (HTTP 402)
    if (response.requires_topup) {
      showTopupNotice.value = true;
      topupInvoiceNumber.value = response.topup_invoice_number;
      topupAmount.value = response.topup_amount;
      topupMessage.value = response.message;
      
      console.log('Top-up required:', response);
      fetchError.value = null; // Clear any previous errors
      return; // Don't proceed with saving
    }

    // Success - update local data
    if (response.success) {
      console.log('✅ Resources allocated successfully with SEPARATE services:', response);
      
      // Update local service data from new separate service structure
      if (response.resource_allocation) {
        selectedService.value.monthly_estimate = parseFloat(response.resource_allocation.total_monthly_estimate || '0');
        selectedService.value.hourly_rate = parseFloat(response.resource_allocation.total_hourly_cost || '0');
      }
      
      // Update resource values from separate service quantities (not LVE!)
      if (response.ram_service) {
        selectedService.value.resources.ram.value = response.ram_service.quantity || 0;
        console.log('📦 RAM Service created/updated:', {
          id: response.ram_service.id,
          quantity: response.ram_service.quantity,
          hourly_cost: response.ram_service.hourly_cost
        });
      }
      
      if (response.cpu_service) {
        selectedService.value.resources.cpu.value = response.cpu_service.quantity || 0;
        console.log('📦 CPU Service created/updated:', {
          id: response.cpu_service.id,
          quantity: response.cpu_service.quantity,
          hourly_cost: response.cpu_service.hourly_cost
        });
      }
      
      // Update resource service status
      hasResourceService.value = true;
      if (response.ram_service?.id) {
        resourceServiceId.value = response.ram_service.id;
      }
      
      // Show success message with detailed cost breakdown for SEPARATE services
      fetchError.value = null;
      const message = response.message || 'Resources allocated successfully!';
      const ramService = response.ram_service;
      const cpuService = response.cpu_service;
      const allocation = response.resource_allocation;
      
      // Prepare modal content
      successModalContent.value = {
        title: '✅ Resources Allocated Successfully',
        message: message,
        costBreakdown: ramService && cpuService && allocation ? 
          `Parent Service: ${response.parent_service_billing} billing` :
          ''
      };
      
      // Show the modal instead of alert
      showSuccessModal.value = true;
    }
  } catch (error: any) {
    console.error('Failed to allocate resources:', error);
    
    // Check if error response indicates topup required
    if (error.response?.status === 402 && error.response?.data) {
      const topupData = error.response.data;
      showTopupNotice.value = true;
      topupInvoiceNumber.value = topupData.topup_invoice_number;
      topupAmount.value = topupData.topup_amount;
      topupMessage.value = topupData.message;
      fetchError.value = null;
    } else {
      fetchError.value = `Failed to allocate resources: ${error.response?.data?.error || error.message}`;
    }
  } finally {
    isSaving.value = false;
  }
};

const redirectToTopupInvoice = () => {
  if (topupInvoiceNumber.value) {
    router.push(`/invoice/${topupInvoiceNumber.value}`);
  }
};

const selectServiceFromDropdown = (event: Event) => {
  const target = event.target as HTMLSelectElement;
  const serviceId = parseInt(target.value);
  const service = productsAndServices.value.find(s => s.id === serviceId);
  if (service) {
    selectedService.value = service;
  }
};
</script>

<template>
  <div class="main-content">
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-neutral-900">Resource Management</h1>
      <p class="text-neutral-500">Adjust resources for your hosting services and monitor usage.</p>
    </div>

    <div v-if="fetchError" class="bg-error-100 border border-error-400 text-error-700 px-4 py-3 rounded relative mb-4" role="alert">
      <strong class="font-bold">Error!</strong>
      <span class="block sm:inline ml-2">{{ fetchError }}</span>
    </div>

    <!-- Top-up Required Notice -->
    <div v-if="showTopupNotice" class="topup-required-notice mb-6">
      <div class="topup-header">
        <svg class="topup-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <h3>Account Top-up Required</h3>
      </div>
      
      <p class="topup-message">{{ topupMessage }}</p>
      
      <div class="topup-details">
        <div class="topup-row">
          <span class="topup-label">Required Top-up Amount:</span>
          <span class="topup-value">${{ topupAmount }}</span>
        </div>
        <div class="topup-row">
          <span class="topup-label">Invoice Number:</span>
          <span class="topup-value">{{ topupInvoiceNumber }}</span>
        </div>
      </div>
      
      <button 
        @click="redirectToTopupInvoice" 
        class="topup-button">
        Pay Top-up Invoice
      </button>
      
      <p class="topup-note">
        After paying the top-up invoice, you can return to allocate resources for hourly billing.
      </p>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <!-- Service Selection Dropdown (mobile) -->
      <div class="md:hidden mb-4">
        <label for="service-select" class="block text-sm font-medium text-neutral-700 mb-1">Select Service:</label>
        <select
          id="service-select"
          class="block w-full pl-3 pr-10 py-2 text-base border-neutral-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md"
          :value="selectedService?.id"
          @change="selectServiceFromDropdown"
          :disabled="isLoadingServices"
        >
          <option v-if="isLoadingServices" value="" disabled>Loading services...</option>
          <option v-else-if="productsAndServices.length === 0" value="" disabled>No services available</option>
          <option
            v-for="service in productsAndServices"
            :key="service.id"
            :value="service.id"
          >
            {{ service.name }} ({{ service.status }})
          </option>
        </select>
      </div>

      <!-- Service List (desktop) -->
      <div class="md:col-span-1 hidden md:block">
        <Card title="Your Services">
          <div v-if="isLoadingServices" class="text-center py-4 text-neutral-500">
            <p>Loading services...</p>
          </div>
          <div v-else-if="productsAndServices.length === 0" class="text-center py-4 text-neutral-500">
            <p>No services available.</p>
          </div>
          <div v-else class="space-y-3">
            <div
              v-for="service in productsAndServices"
              :key="service.id"
              class="mb-10"
            >
              <button
                @click="selectedService = service"
                class="w-full text-left rounded-md p-3 transition-colors duration-150"
                :class="{
                  'bg-primary-50 border border-primary-200': selectedService?.id === service.id,
                  'border border-neutral-200 hover:border-primary-200 hover:bg-neutral-50': selectedService?.id !== service.id,
                  'opacity-70': service.status !== 'Active'
                }"
              >
                <div class="flex items-start justify-between">
                  <div>
                    <h4 class="text-sm font-medium text-neutral-900">{{ service.name }}</h4>
                    <div class="flex items-center mt-1">
                      <Badge 
                        :variant="service.status === 'Active' ? 'success' : 
                                service.status === 'Draft' ? 'warning' : 'default'" 
                        size="sm"
                      >
                        {{ service.status }}
                      </Badge>

                    </div>
                    <p class="text-xs text-neutral-500 mt-1 mb-2">

                      Created: {{ new Date(service.created).toLocaleDateString() }}
                    </p>
                  </div>
                  <svg 
                    v-if="selectedService?.id === service.id"
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 24 24" 
                    fill="currentColor" 
                    class="w-5 h-5 text-primary-500"
                  >
                    <path fill-rule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clip-rule="evenodd" />
                  </svg>
                </div>
              </button>
            </div>
          </div>
        </Card>
      </div>
      
      <!-- Service Details -->
      <div class="md:col-span-3 space-y-6">
        <Card v-if="selectedService">
          <div class="flex justify-between items-center mb-6">
            <div>
              <h2 class="text-xl font-semibold text-neutral-900">{{ selectedService.name }}</h2>
              <div class="flex items-center mt-1 flex-wrap gap-2">
                <Badge 
                  :variant="selectedService.status === 'Active' ? 'success' : 
                          selectedService.status === 'Draft' ? 'warning' : 'default'"
                >
                  {{ selectedService.status }}
                </Badge>
                <span class="text-sm text-neutral-500">
                  ${{ selectedService.total_amount }} {{ selectedService.billingterm }}
                </span>
                <Badge v-if="hasResourceService" variant="primary" size="sm">
                  Hourly Resources Active
                </Badge>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm text-neutral-500">Created</p>
              <p class="text-sm font-medium">{{ new Date(selectedService.created).toLocaleDateString() }}</p>
            </div>
          </div>
          
          <!-- Enhanced Resource Usage Display -->
          <div v-if="isLoadingUsage" class="text-center py-8 text-neutral-500">
            <p>Loading current usage data...</p>
          </div>
          <div v-else class="resource-metrics-grid mb-6">
            <!-- CPU Usage with Unit Selection -->
            <ResourceMetric
              type="cpu"
              :value="selectedService.usage.cpu"
              :service-name="selectedService.name"
              show-unit-selector
              size="lg"
            />
            
            <!-- RAM Usage with Unit Selection -->
            <ResourceMetric
              type="ram"
              :value="selectedService.usage.ram"
              :service-name="selectedService.name"
              show-unit-selector
              size="lg"
            />
            
            <!-- Storage/IO Usage -->
            <ResourceMetric
              type="io"
              :value="selectedService.usage.storage"
              :service-name="selectedService.name"
              size="lg"
            />
          </div>
          
          <!-- Usage History Chart -->
          <Card bordered title="Resource Usage History" subtitle="Last 24 hours">
            <div class="h-72 flex items-center justify-center">
              <div v-if="isLoadingUsage" class="h-full w-full flex items-center justify-center text-neutral-500">
                <p>Loading historical usage data...</p>
              </div>
              <Bar v-else :data="usageHistoryChartData" :options="barChartOptions" />
            </div>
          </Card>
          
          <!-- Billing Information Notice -->
          <div v-if="!hasResourceService" class="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div class="flex items-start">
              <svg class="w-5 h-5 text-blue-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <div>
                <h4 class="text-sm font-medium text-blue-900">About Hourly Resource Billing</h4>
                <p class="text-sm text-blue-700 mt-1">
                  When you allocate resources, a separate <strong>hourly-billed service</strong> will be created and linked to this {{ selectedService.billingterm }} service. 
                  Your existing service billing remains unchanged. The hourly resource charges will be deducted from your account balance every hour.
                </p>
              </div>
            </div>
          </div>
          
          <div v-else class="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div class="flex items-start">
              <svg class="w-5 h-5 text-green-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <div>
                <h4 class="text-sm font-medium text-green-900">Hourly Resources Active</h4>
                <p class="text-sm text-green-700 mt-1">
                  Resource Service ID: <strong>{{ resourceServiceId }}</strong> (hourly billing) is linked to this {{ selectedService.billingterm }} service. 
                  Charges are automatically deducted from your account balance every hour.
                </p>
              </div>
            </div>
          </div>

          <!-- Hourly Billing Breakdown -->
          <div v-if="hasResourceService" class="mt-6">
            <HourlyBillingBreakdown
              :service-id="selectedService?.id || null"
              :resource-service-id="resourceServiceId"
              :has-resource-service="hasResourceService"
            />
          </div>
          
          <!-- Resource Allocation -->
          <div class="mt-6">
            <h3 class="text-lg font-medium text-neutral-900 mb-4">Resource Allocation</h3>
            
            <div class="space-y-6">
              <div class="bg-neutral-50 p-4 rounded-md">
                <ResourceSlider
                  :min="selectedService.resources.cpu.min"
                  :max="selectedService.resources.cpu.max"
                  :value="selectedService.resources.cpu.value"
                  unit="vCPU"
                  :price-per-unit="selectedService.resources.cpu.price"
                  label="CPU Cores"
                  @update:value="v => updateResource('cpu', v)"
                />
              </div>
              
              <div class="bg-neutral-50 p-4 rounded-md">
                <ResourceSlider
                  :min="selectedService.resources.ram.min"
                  :max="selectedService.resources.ram.max"
                  :value="selectedService.resources.ram.value"
                  unit="GB"
                  :price-per-unit="selectedService.resources.ram.price"
                  label="Memory (RAM)"
                  @update:value="v => updateResource('ram', v)"
                />
              </div>
              
              <div class="bg-neutral-50 p-4 rounded-md">
                <ResourceSlider
                  :min="selectedService.resources.storage.min"
                  :max="selectedService.resources.storage.max"
                  :value="selectedService.resources.storage.value"
                  unit="GB"
                  :price-per-unit="selectedService.resources.storage.price"
                  label="Storage"
                  @update:value="v => updateResource('storage', v)"
                />
              </div>
            </div>
            
            <div class="mt-6 bg-neutral-50 p-4 rounded-md">
              <div class="mb-4">
                <h4 class="text-sm font-medium text-neutral-900 mb-3">Cost Breakdown</h4>
                
                <!-- Resource Costs -->
                <div class="space-y-2 mb-3 text-sm">
                  <div class="flex justify-between">
                    <span class="text-neutral-600">RAM ({{ selectedService.resources.ram.value }} GB)</span>
                    <span class="text-neutral-900">${{ (selectedService.resources.ram.value * selectedService.resources.ram.price).toFixed(2) }}/month</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-600">CPU ({{ selectedService.resources.cpu.value }} cores)</span>
                    <span class="text-neutral-900">${{ (selectedService.resources.cpu.value * selectedService.resources.cpu.price).toFixed(2) }}/month</span>
                  </div>
                  <div class="flex justify-between border-t border-neutral-300 pt-2">
                    <span class="font-medium text-neutral-900">Hourly Cost</span>
                    <span class="font-semibold text-neutral-900">${{ updatedHourlyCost }}/hour</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="font-medium text-neutral-900">Monthly Estimate</span>
                    <span class="text-lg font-bold text-primary-700">${{ updatedMonthlyEstimate }}/month</span>
                  </div>
                </div>
                
                <p class="text-xs text-neutral-500 mt-2">
                  * Hourly billing: Resources are charged at ${{ updatedHourlyCost }}/hour (730 hours/month average)
                </p>
              </div>
              
              <div class="text-right">
                <Button 
                  variant="primary" 
                  :loading="isSaving"
                  @click="saveChanges"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </Card>
        <div v-else class="text-center py-8 text-neutral-500">
          <p v-if="isLoadingServices">Loading service details...</p>
          <p v-else>Please select a service from the list.</p>
        </div>
      </div>
    </div>

    <!-- Success Modal -->
    <Modal
      v-model="showSuccessModal"
      :title="successModalContent.title"
      max-width="lg"
      :show-footer="false"
      :closable="true"
    >
      <div class="success-modal-content">
        <!-- Success Icon -->
        <div class="success-icon-wrapper">
          <svg class="success-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M9 12l2 2 4-4"></path>
          </svg>
        </div>

        <!-- Message -->
        <div class="success-message">
          <p>{{ successModalContent.message }}</p>
          <p v-if="successModalContent.costBreakdown" class="billing-info">
            {{ successModalContent.costBreakdown }}
          </p>
        </div>

        <!-- Cost Breakdown Table (if available) -->
        <div v-if="selectedService" class="cost-breakdown-table">
          <h4 class="breakdown-title">Cost Breakdown</h4>
          
          <div class="breakdown-section">
            <div class="breakdown-row breakdown-header">
              <span class="breakdown-label">Service</span>
              <span class="breakdown-value">Details</span>
              <span class="breakdown-cost">Cost</span>
            </div>

            <!-- RAM Service -->
            <div class="breakdown-row">
              <div class="breakdown-label">
                <svg class="service-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="2" y="7" width="20" height="10" rx="2"></rect>
                  <line x1="6" y1="11" x2="6.01" y2="11"></line>
                  <line x1="10" y1="11" x2="10.01" y2="11"></line>
                  <line x1="14" y1="11" x2="14.01" y2="11"></line>
                  <line x1="18" y1="11" x2="18.01" y2="11"></line>
                </svg>
                <span>RAM</span>
              </div>
              <span class="breakdown-value">{{ selectedService.resources.ram.value }} GB</span>
              <span class="breakdown-cost">${{ (selectedService.resources.ram.value * selectedService.resources.ram.price).toFixed(2) }}/mo</span>
            </div>

            <!-- CPU Service -->
            <div class="breakdown-row">
              <div class="breakdown-label">
                <svg class="service-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                  <rect x="9" y="9" width="6" height="6"></rect>
                  <line x1="9" y1="1" x2="9" y2="4"></line>
                  <line x1="15" y1="1" x2="15" y2="4"></line>
                  <line x1="9" y1="20" x2="9" y2="23"></line>
                  <line x1="15" y1="20" x2="15" y2="23"></line>
                  <line x1="20" y1="9" x2="23" y2="9"></line>
                  <line x1="20" y1="14" x2="23" y2="14"></line>
                  <line x1="1" y1="9" x2="4" y2="9"></line>
                  <line x1="1" y1="14" x2="4" y2="14"></line>
                </svg>
                <span>CPU</span>
              </div>
              <span class="breakdown-value">{{ selectedService.resources.cpu.value }} cores</span>
              <span class="breakdown-cost">${{ (selectedService.resources.cpu.value * selectedService.resources.cpu.price).toFixed(2) }}/mo</span>
            </div>

            <!-- Total -->
            <div class="breakdown-row breakdown-total">
              <span class="breakdown-label">Hourly Cost</span>
              <span class="breakdown-value"></span>
              <span class="breakdown-cost">${{ updatedHourlyCost }}/hr</span>
            </div>

            <div class="breakdown-row breakdown-total breakdown-grand-total">
              <span class="breakdown-label">Monthly Estimate</span>
              <span class="breakdown-value"></span>
              <span class="breakdown-cost">${{ updatedMonthlyEstimate }}/mo</span>
            </div>
          </div>

          <div class="breakdown-note">
            <svg class="note-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <p>Resources are billed hourly and automatically deducted from your account balance.</p>
          </div>
        </div>

        <!-- Close Button -->
        <div class="modal-actions">
          <button @click="showSuccessModal = false" class="success-button">
            Got it, thanks!
          </button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.main-content {
  margin-left: 1rem !important;
}

.resource-metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

@media (max-width: 768px) {
  .resource-metrics-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}

/* Top-up Notice Styles */
.topup-required-notice {
  background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
  border: 2px solid #ffb800;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 6px rgba(255, 184, 0, 0.1);
}

.topup-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.topup-icon {
  width: 32px;
  height: 32px;
  margin-right: 12px;
  color: #856404;
  stroke-width: 2;
}

.topup-header h3 {
  font-size: 20px;
  font-weight: 600;
  color: #856404;
  margin: 0;
}

.topup-message {
  color: #856404;
  font-size: 15px;
  line-height: 1.6;
  margin-bottom: 20px;
}

.topup-details {
  background-color: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.topup-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}

.topup-row:last-child {
  margin-bottom: 0;
}

.topup-label {
  color: #856404;
  font-weight: 500;
}

.topup-value {
  color: #664d03;
  font-weight: 600;
  font-family: monospace;
}

.topup-button {
  width: 100%;
  margin-bottom: 16px;
  background-color: #ffb800;
  color: #664d03;
  font-weight: 600;
  font-size: 16px;
  padding: 14px 24px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.topup-button:hover {
  background-color: #ffa500;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(255, 184, 0, 0.3);
}

.topup-note {
  color: #856404;
  font-size: 13px;
  text-align: center;
  margin: 0;
  font-style: italic;
}

/* Success Modal Styles */
.success-modal-content {
  text-align: center;
}

.success-icon-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.success-icon {
  width: 64px;
  height: 64px;
  color: #10b981;
  stroke-width: 2;
  animation: successIconPop 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes successIconPop {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.success-message {
  margin-bottom: 24px;
}

.success-message p {
  font-size: 16px;
  color: #eef4ff;
  line-height: 1.6;
  margin-bottom: 8px;
}

.billing-info {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
  background-color: #f9fafb;
  padding: 12px;
  border-radius: 8px;
  margin-top: 16px;
}

/* Cost Breakdown Table */
.cost-breakdown-table {
  margin-top: 24px;
  text-align: left;
}

.breakdown-title {
  font-size: 16px;
  font-weight: 600;
  color: #dbe2e9;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.breakdown-section {
  background-color: #f9fafb;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
}

.breakdown-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  padding: 12px 16px;
  align-items: center;
  transition: background-color 0.2s ease;
}

.breakdown-row:not(:last-child) {
  border-bottom: 1px solid #e5e7eb;
}

.breakdown-row:not(.breakdown-header):not(.breakdown-total):hover {
  background-color: #f3f4f6;
}

.breakdown-header {
  background-color: #f3f4f6;
  font-weight: 600;
  color: #6b7280;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.breakdown-label {
  font-size: 14px;
  color: #374151;
  display: flex;
  align-items: center;
  gap: 8px;
}

.breakdown-value {
  font-size: 14px;
  color: #6b7280;
  text-align: center;
}

.breakdown-cost {
  font-size: 14px;
  font-weight: 600;
  color: #0a2540;
  text-align: right;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
}

.service-icon {
  width: 18px;
  height: 18px;
  color: #6366f1;
  stroke-width: 2;
}

.breakdown-total {
  background-color: #fff;
  font-weight: 600;
}

.breakdown-total .breakdown-label,
.breakdown-total .breakdown-cost {
  color: #0a2540;
}

.breakdown-grand-total {
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-top: 2px solid #0ea5e9;
}

.breakdown-grand-total .breakdown-label,
.breakdown-grand-total .breakdown-cost {
  font-size: 16px;
  color: #0369a1;
}

.breakdown-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  padding: 12px;
  background-color: #eff6ff;
  border-radius: 6px;
  border-left: 3px solid #3b82f6;
}

.note-icon {
  width: 18px;
  height: 18px;
  color: #3b82f6;
  flex-shrink: 0;
  margin-top: 2px;
  stroke-width: 2;
}

.breakdown-note p {
  font-size: 13px;
  color: #1e40af;
  margin: 0;
  line-height: 1.5;
}

/* Modal Actions */
.modal-actions {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}

.success-button {
  background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
  color: white;
  padding: 12px 32px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 6px -1px rgba(14, 165, 233, 0.3);
}

.success-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px -3px rgba(14, 165, 233, 0.4);
}

.success-button:active {
  transform: translateY(0);
}

/* Responsive adjustments */
@media (max-width: 640px) {
  .breakdown-row {
    grid-template-columns: 1.2fr 0.8fr 1fr;
    gap: 8px;
    padding: 10px 12px;
    font-size: 13px;
  }

  .breakdown-label,
  .breakdown-value,
  .breakdown-cost {
    font-size: 13px;
  }

  .service-icon {
    width: 16px;
    height: 16px;
  }

  .breakdown-grand-total .breakdown-label,
  .breakdown-grand-total .breakdown-cost {
    font-size: 14px;
  }
}
</style>