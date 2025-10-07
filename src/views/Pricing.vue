<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import { post, get } from '@/services/api';
import { useUserContextStore } from '../store/userContext';
const userContextStore = useUserContextStore();
import AddToCartBtn from "@/components/ui/CartBtns.vue"
import { useShoppingCartStore } from '../store/shoppingCart';
const shoppingCartStore = useShoppingCartStore();
import { navigateTo } from "@/services/navigate"
// Define an interface for the package structure for better type safety
interface CpanelPackage {
  id: number;
  name: string;
  product_id: number | null; // Added product_id
  price: {
    monthly: number;
    quarterly: number | null; // Added quarterly
    semi_annual: number | null; // Added semi_annual
    annual: number;
  };
  features: { name: string; value: string }[];
  recommended: boolean;
  quota: number;
  maxftp: number;
  maxsql: number;
  lve_cpu: string;
  lve_pmem: string;
}

const router = useRouter();
const billingPeriod = ref('monthly');
const loading = ref(false);
const error = ref<string | null>(null);
const plans = ref<CpanelPackage[] | null>(null); // Will hold fetched data

// Define available billing periods for the dropdown
const billingPeriods = [
  { value : 'hourly', label: 'Hourly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semi_annual', label: 'Semi-Annually' },
  { value: 'annual', label: 'Annually' },
];

const fetchPackages = async () => {
  loading.value = true;
  error.value = null;
  try {
    // The request uses 'api/packages/' which will be proxied
    // by Vite/Nginx to your Django backend's '/api/v1/frontend-app/packages/'
    const response = await get<CpanelPackage[]>('api/packages/');
    console.log('Fetched packages:', response);
    plans.value = response;
  } catch (err: any) {
    console.error('Failed to fetch packages:', err);
    error.value = err.message || 'An unknown error occurred';
  } finally {
    loading.value = false;
  }
};

const allComparisonFeatures = computed(() => {
  if (!plans.value || plans.value.length === 0) return [];

  const featureMap = new Map<string, (string | number | null)[]>();
  const planNames = plans.value.map(p => p.name);
  const numPlans = plans.value.length;

  // Define a preferred order for features to appear in the comparison table
  const featureOrder = [
    'Disk Quota',
    'Bandwidth',
    'CPU Limit',
    'Physical Memory',
    'FTP Accounts',
    'SQL Databases',
    'Domains',
    'Email Accounts',
    'Backups',
    'SSL Certificate',
  ];

  const addFeature = (planName: string, featureName: string, value: string | number | null) => {
    if (value === null || value === undefined) return;
    if (!featureMap.has(featureName)) {
      featureMap.set(featureName, Array(numPlans).fill('—'));
    }
    const planIndex = planNames.indexOf(planName);
    if (planIndex !== -1) {
      const values = featureMap.get(featureName);
      if (values) {
        values[planIndex] = String(value);
      }
    }
  };

  plans.value.forEach(plan => {
    // From direct model fields
    addFeature(plan.name, 'Disk Quota', plan.quota ? `${plan.quota} MB` : null);
    addFeature(plan.name, 'FTP Accounts', plan.maxftp === 0 ? 'Unlimited' : plan.maxftp); // Assuming 0 means unlimited
    addFeature(plan.name, 'SQL Databases', plan.maxsql === 0 ? 'Unlimited' : plan.maxsql); // Assuming 0 means unlimited
    addFeature(plan.name, 'CPU Limit', plan.lve_cpu === 'DEFAULT' ? 'Default' : `${plan.lve_cpu}%`);
    addFeature(plan.name, 'Physical Memory', plan.lve_pmem ? `${plan.lve_pmem} MB` : null);
    
    // From display_features array
    (plan.features || []).forEach(f => addFeature(plan.name, f.name, f.value));
  });

  const sortedRows: { name: string; values: (string | number | null)[] }[] = [];
  const addedFeatures = new Set<string>();

  featureOrder.forEach(featureName => {
    if (featureMap.has(featureName)) {
      sortedRows.push({ name: featureName, values: featureMap.get(featureName)! });
      addedFeatures.add(featureName);
    }
  });

  for (const [name, values] of featureMap.entries()) {
    if (!addedFeatures.has(name)) {
      sortedRows.push({ name, values });
    }
  }

  return sortedRows;
});

const getPriceForPeriod = (plan: CpanelPackage) => {
  switch (billingPeriod.value) {
    case 'monthly':
      return plan.price.monthly;
    case 'quarterly':
      return plan.price.quarterly;
    case 'semi_annual':
      return plan.price.semi_annual;
    case 'annual':
      return plan.price.annual;
    default:
      return null;
  }
};

const getPeriodLabel = computed(() => {
  const selectedPeriod = billingPeriods.find(p => p.value === billingPeriod.value);
  // Adjust label for display in the card, e.g., /mo, /qtr, /half-yr, /yr
  return selectedPeriod ? selectedPeriod.label.toLowerCase().replace('annually', 'yr').replace('monthly', 'mo').replace('quarterly', 'qtr').replace('semi-annually', 'half-yr') : '';
});

const addToCart = (plan: CpanelPackage) => {
  if (plan.main_product === null) {
    console.error(`Cannot add package ${plan.name} to cart: No associated Oscar Product ID.`);
    alert('This package cannot be added to cart. Please contact support.');
    return;
  }
  // Send the Oscar Product ID and the selected billing period
  post("frontend-app/add-product/", {
    product_id: plan.main_product,
    billing_period: billingPeriod.value // Pass the selected billing period

  })
    .then(() => {
      // Refresh cart state
      shoppingCartStore.fetchCart();
      navigateTo('/domain-register')
     
    })
    .catch(err => {
      console.error('Failed to add product to cart:', err);
      alert('Failed to add product to cart. Please try again.');
    });
};



onMounted(async () => {
  await fetchPackages();
})
</script>

<template>


  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="text-center mb-12">
      <h1 class="text-4xl font-bold text-neutral-900 mb-4">Choose Your Hosting Plan</h1>


      <p class="text-lg text-neutral-600 max-w-2xl mx-auto">
        Select the perfect hosting solution for your needs. All plans include our industry-leading uptime guarantee and 24/7 support.
      </p>
      
      <!-- Billing period dropdown -->
      <div class="mt-8 flex justify-center items-center space-x-4">
        <label for="billing-period-select" class="text-sm font-medium text-neutral-700">Billing Period:</label>
        <select
          id="billing-period-select"
          v-model="billingPeriod"
          class="p-2 border border-neutral-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
        >
          <option v-for="period in billingPeriods" :key="period.value" :value="period.value">
            {{ period.label }}
          </option>
        </select>
      </div>
    </div>

    <div v-if="loading" class="text-center text-lg text-neutral-600">Loading plans...</div>
    <div v-else-if="error" class="text-center text-lg text-red-600">Error: {{ error }}</div>
    <div v-else-if="!plans || plans.length === 0" class="text-center text-lg text-neutral-600">No pricing plans available.</div>
    <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div
        v-for="plan in plans"
        :key="plan.name"
        :class="[
            'hover-lift rounded-2xl p-8 border-2 transition-all duration-300',
            plan.is_recommended 
              ? 'border-primary-800 bg-white shadow-xl relative transform scale-105' 
              : 'border-neutral-200 bg-white hover:border-primary-200'
          ]"
      >
        <!-- Recommended badge -->
            <div v-if="plan.is_recommended" class="absolute -top-4 left-1/2 transform -translate-x-1/2">
            <span class="gradient-bg text-white px-6 py-2 rounded-full text-sm font-semibold">
              Most Popular
            </span>
          </div>

           <div v-if="plan.is_recommended" class="absolute -top-4 left-1/2 transform -translate-x-1/2">
            <span class="gradient-bg text-white px-6 py-2 rounded-full text-sm font-semibold">
              Most Popular
            </span>
          </div>
    

        <div class="p-6">
          <h3 class="text-lg font-semibold text-neutral-900">{{ plan.name }}</h3>
          
          <div class="mt-4 flex items-baseline text-neutral-900">
            <span class="text-4xl font-bold tracking-tight">
              ${{ getPriceForPeriod(plan) !== null ? getPriceForPeriod(plan) : 'N/A' }}
            </span>
            <span class="ml-1 text-xl font-semibold">/{{ getPeriodLabel }}</span>
          </div>
          
          <p class="mt-6 text-neutral-500 text-sm">Everything you need to get started with web hosting</p>
          
          <ul class="mt-6 space-y-4">
            <li
              v-for="feature in plan.features"
              :key="feature.name"
              class="flex items-start text-sm"
            >
              <svg class="h-5 w-5 text-primary-500 mr-3 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
              <!-- Display structured features -->
              <span class="text-neutral-600"><span class="font-medium text-neutral-800">{{ feature.value }}</span> {{ feature.name }}</span>
            </li>
          </ul>
          
               <button 
              :class="[
                'w-full py-4 px-6 rounded-xl font-semibold text-lg transition-all hover:scale-105 mb-8',
                plan.is_recommended 
                  ? 'gradient-bg text-white shadow-lg hover:opacity-90' 
                  : 'border-2 border-primary-800 text-primary-800 hover:bg-primary-800 hover:text-white'
              ]"
              @click="addToCart(plan)"
            >
              Get Started
              
            </button>
        </div>
      </div>
    </div>



    <!-- Features comparison -->
    <div class="mt-16">
      <h2 class="text-2xl font-bold text-neutral-900 text-center mb-8">Compare Features</h2>

      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="border-t border-neutral-200">
              <th class="py-3 px-6 text-left text-sm font-medium text-neutral-500 uppercase tracking-wider">Feature</th>
              <th 
                v-for="plan in plans" 
                :key="plan.name"
                class="py-3 px-6 text-center text-sm font-medium text-neutral-500 uppercase tracking-wider"
              >
                {{ plan.name }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-200">
            <tr v-for="feature in allComparisonFeatures" :key="feature.name">
              <td class="py-4 px-6 text-sm text-neutral-800 font-medium">{{ feature.name }}</td>
              <td 
                v-for="(value, index) in feature.values" 
                :key="index"
                class="py-4 px-6 text-center text-sm text-neutral-600"
              >
                <template v-if="['Yes', 'Unlimited', 'Wildcard', 'Included'].includes(String(value))">
                  <svg class="h-6 w-6 text-primary-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </template>
                <template v-else-if="value === '—'">
                  <span class="text-neutral-400">—</span>
                </template>
                <template v-else>
                  {{ value }}
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

  </div>
</template>

<style scoped>


.animate-on-scroll {
  opacity: 1;
  transform: translateY(30px);
  transition: all 0.6s ease-out;
}

.animate-on-scroll.animate {
  opacity: 1;
  transform: translateY(0);
}

.gradient-text {
  background: linear-gradient(135deg, #272465 0%, #2fb698 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.gradient-bg {
  background: linear-gradient(135deg, #272465 0%, #2fb698 100%);
  color: white;
  border-radius: 8px;
  border-color: white;
}

.glass-effect {
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.code-block {
  background: #1e1e1e;
  color: #d4d4d4;
  font-family: 'Fira Code', 'Consolas', 'Monaco', monospace;
  border-radius: 8px;
  padding: 1.5rem;
  overflow-x: auto;
}

.hover-lift {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.hover-lift:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
}

</style>

