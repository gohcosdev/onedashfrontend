<template>
  <div class="staff-order-creator p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg my-8">
    <h2 class="text-3xl font-bold text-gray-800 mb-6 border-b pb-4 border-gray-200">Create New Order for Customer</h2>

    <form @submit.prevent="submitOrder" class="space-y-6">
      <div class="form-group">
        <label for="customer" class="block text-gray-700 text-sm font-semibold mb-2">Customer:</label>
        <select v-model="form.userId" id="customer" class="form-select" required>
          <option value="">Select Customer</option>
          <option v-for="user in customers" :key="user.id" :value="user.id">
            {{ user.email }} ({{ user.first_name }} {{ user.last_name }})
          </option>
        </select>
      </div>
      
      <div class="form-group">
        <label for="subscriptionName" class="block text-gray-700 text-sm font-semibold mb-2">Subscription Name (Optional):</label>
        <input type="text" v-model="form.subscriptionName" id="subscriptionName" class="form-input" placeholder="e.g., Customer's Main Web Package" />
      </div>

      <hr class="my-8"/>

      <div class="domain-search-tool p-5 border border-blue-200 bg-blue-50 rounded-lg">
        <h3 class="text-xl font-bold text-gray-800 mb-4">Find a Domain</h3>
        <div class="form-group">
          <label for="domain-search" class="block text-gray-700 text-sm font-semibold mb-2">Search for a domain to add to this order:</label>
          <div class="flex items-center space-x-2">
            <input type="text" v-model="domainSearchQuery" id="domain-search" @keyup.enter="handleDomainSearch" class="form-input flex-grow" placeholder="example.com" />
            <button type="button" @click="handleDomainSearch" :disabled="!form.userId || isSearchingDomains" class="btn-primary whitespace-nowrap">
              {{ isSearchingDomains ? 'Searching...' : 'Search' }}
            </button>
          </div>
          <p v-if="!form.userId" class="text-xs text-red-600 mt-1">Please select a customer before searching for a domain.</p>
        </div>

        <div v-if="domainSearchResults" class="mt-4 space-y-2">
          <div v-for="result in domainSearchResults" :key="result.DomainName" class="flex items-center justify-between p-3 bg-white rounded-md shadow-sm">
            <div class="font-medium text-gray-800">{{ result.DomainName }}</div>
            <div class="flex items-center space-x-4">
              <span class="text-gray-600 font-semibold">${{ result.product_price }}</span>
              <span v-if="result.Availability === 'AVAILABLE'" class="text-green-600 font-bold">Available</span>
              <span v-else class="text-red-600 font-bold">Unavailable</span>
              <button
                v-if="result.Availability === 'AVAILABLE' && result.product_id"
                type="button"
                @click="addDomainToOrder(result)"
                class="btn-success btn-sm"
              >
                Add to Order
              </button>
            </div>
          </div>
        </div>
        <div v-if="domainSearchError" class="mt-4 text-red-600">{{ domainSearchError }}</div>
      </div>


      <h3 class="text-2xl font-bold text-gray-800 mb-4 pt-4 border-t mt-8">Order Lines</h3>
      
      <div v-if="form.lines.length === 0" class="text-center text-gray-500 py-4">No products have been added to the order yet.</div>
      <div v-for="(line, index) in form.lines" :key="index" class="order-line-item p-5 border border-gray-200 rounded-lg shadow-sm bg-gray-50 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-group col-span-full">
            <label :for="'product-' + index" class="block text-gray-700 text-sm font-semibold mb-2">Product:</label>
            <select v-model="line.productId" @change="onProductChange(index)" :id="'product-' + index" class="form-select" required>
              <option value="">Select Product</option>
              <optgroup v-for="(group, groupName) in groupedProducts" :key="groupName" :label="groupName">
                <option v-for="product in group" :key="product.id" :value="product.id">
                  {{ product.title }}
                </option>
              </optgroup>
            </select>
          </div>
          
          <div class="form-group">
            <label :for="'quantity-' + index" class="block text-gray-700 text-sm font-semibold mb-2">Quantity:</label>
            <input type="number" v-model.number="line.quantity" :id="'quantity-' + index" class="form-input" min="1" required />
          </div>

          <div v-if="line.productType" class="form-group">
            <label :for="'billing-term-' + index" class="block text-gray-700 text-sm font-semibold mb-2">Billing Term:</label>
            <select v-model="line.billingTerm" :id="'billing-term-' + index" class="form-select" required>
                <template v-if="line.productType === 'Domain'">
                    <option v-for="term in domainBillingTerms" :key="term.value" :value="term.value">
                        {{ term.label }}
                    </option>
                </template>
                <template v-else>
                    <option v-for="term in productBillingTerms" :key="term.value" :value="term.value">
                        {{ term.label }}
                    </option>
                </template>
            </select>
          </div>

          <div v-if="line.productType === 'Hosting'" class="form-group col-span-full">
              <label :for="'associated-domain-' + index" class="block text-gray-700 text-sm font-semibold mb-2">Associated Domain (Optional):</label>
              <input type="text" v-model="line.associatedDomain" :id="'associated-domain-' + index" class="form-input" placeholder="customer-domain.com" />
              <p class="text-xs text-gray-500 mt-1">Use this if the customer already owns the domain and will update DNS. This will not be billed.</p>
          </div>

          <div v-if="line.productType === 'Domain'" class="col-span-full grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 border-t pt-4 mt-2">
              <div class="form-group col-span-full">
                  <label class="block text-gray-700 text-sm font-semibold mb-2">Domain Action:</label>
                  <div class="flex items-center space-x-6">
                      <label class="flex items-center space-x-2 cursor-pointer"><input type="radio" v-model="line.domainAction" value="register" class="form-radio" /> <span>Register New</span></label>
                      <label class="flex items-center space-x-2 cursor-pointer"><input type="radio" v-model="line.domainAction" value="transfer" class="form-radio" /> <span>Transfer</span></label>
                  </div>
              </div>

              <div class="form-group">
                  <label :for="'domain-name-' + index" class="block text-gray-700 text-sm font-semibold mb-2">Domain Name:</label>
                  <input type="text" v-model="line.domainName" :id="'domain-name-' + index" class="form-input flex-grow" placeholder="example.com" required />
              </div>

              <div v-if="line.domainAction === 'transfer'" class="form-group">
                  <label :for="'epp-code-' + index" class="block text-gray-700 text-sm font-semibold mb-2">EPP Code:</label>
                  <input type="text" v-model="line.eppCode" :id="'epp-code-' + index" class="form-input" placeholder="Required for transfer" required />
              </div>
          </div>
        </div>
        <button type="button" @click="removeLine(index)" class="btn-danger mt-4 w-full md:w-auto">Remove Line</button>
      </div>
      
      <div class="flex items-center justify-between mt-8">
        <button type="button" @click="addLine" class="btn-primary">Add Blank Line</button>
        <button type="submit" :disabled="isSubmitting" class="btn-success">
          {{ isSubmitting ? 'Creating Order...' : 'Create Order' }}
        </button>
      </div>
    </form>

    <div v-if="message" :class="['message mt-6 p-4 rounded-lg font-medium', messageTypeClasses]">
      {{ message }}
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { get, post } from "@/services/api.ts";

// --- Form and Initial Data State ---
const form = reactive({
  userId: '',
  billingTerm: 'Monthly',
  subscriptionName: '',
  lines: [],
});
const customers = ref([]);
const allProducts = ref([]);
const hostingPackageDefinitions = ref([]);
const isSubmitting = ref(false);
const message = ref('');
const messageType = ref('');

// ✨ NEW: State for the Domain Search Tool
const domainSearchQuery = ref('');
const isSearchingDomains = ref(false);
const domainSearchResults = ref(null);
const domainSearchError = ref('');
// ... other state variables

// ✨ NEW: Centralized billing term definitions based on your Python class
const productBillingTerms = ref([
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'semi_annually', label: 'Semi-Annually' },
    { value: 'annually', label: 'Annually' },
    { value: 'biennially', label: 'Biennially' },
    { value: 'triennially', label: 'Triennially' },
]);

// Generate domain terms dynamically from 1 to 10 years
const domainBillingTerms = ref(
    Array.from({ length: 10 }, (_, i) => {
        const year = i + 1;
        const value = year === 1 ? '1_year' : `${year}_years`;
        const label = year === 1 ? '1 Year' : `${year} Years`;
        return { value, label };
    })
);


// --- Constants & Helpers ---
const PRODUCT_CLASS_MAP = { 1: 'Hosting', 2: 'Domain' };

// UPDATED: createNewLine helper
const createNewLine = () => ({
  productId: '',
  quantity: 1,
  productType: '',
  billingTerm: '', // Start with no selection
  associatedDomain: '',
  domainAction: 'register',
  domainName: '',
  eppCode: '',
});

// --- Computed Properties (no changes) ---
const messageTypeClasses = computed(() => ({
  'bg-green-100 text-green-800 border border-green-200': messageType.value === 'success',
  'bg-red-100 text-red-800 border border-red-200': messageType.value === 'error',
}));
const groupedProducts = computed(() => {
    const groups = { 'Hosting Packages': [], 'Domains': [] };
    const hostingProducts = allProducts.value.filter(p => p.product_class === 1);
    groups['Hosting Packages'] = hostingPackageDefinitions.value.map(pkgDef => {
        const product = hostingProducts.find(p => p.hosting_package_definition === pkgDef.id);
        return product ? { ...product, title: `${pkgDef.name} (${pkgDef.price.monthly}/mo)` } : null;
    }).filter(Boolean);
    allProducts.value.forEach(p => {
        if (p.product_class === 2) { groups['Domains'].push(p); }
    });
    return groups;
});

// --- Methods ---

const fetchInitialData = async () => {
  try {
    console.log('Fetching initial data...');
    
    // Fetch data sequentially to identify which endpoint fails
    console.log('Fetching users from helpdesk/api/users/...');
    const usersResponse = await get('helpdesk/api/users/');
    console.log('Users response:', usersResponse);
    customers.value = usersResponse;
    
    console.log('Fetching products from api/products/all/...');
    const productsResponse = await get('api/products/all/');
    console.log('Products response:', productsResponse);
    allProducts.value = productsResponse;
    
    console.log('Fetching packages from api/packages/...');
    const packagesResponse = await get('api/packages/');
    console.log('Packages response:', packagesResponse);
    hostingPackageDefinitions.value = packagesResponse;
    
    console.log('All initial data fetched successfully');
  } catch (error) {
    console.error('Error fetching initial data:', error);
    console.error('Error response:', error.response?.data);
    console.error('Error status:', error.response?.status);
    console.error('Error config:', error.config);
    setMessage('Failed to load initial data.', 'error');
  }
};

// ✨ NEW: Handles the domain search action
const handleDomainSearch = async () => {
  if (!domainSearchQuery.value || !form.userId) return;
  isSearchingDomains.value = true;
  domainSearchResults.value = null;
  domainSearchError.value = '';
  try {
    const response = await post('api/domain-check/', {
      intention: 'Search',
      domain_name: domainSearchQuery.value,
      // Pass user_id for staff impersonation context if needed, though search is read-only
      user_id: form.userId 
    });
    const results = [
      {
        DomainName: response.searched_domain,
        Availability: response.is_available.Availability,
        product_price: response.domain_price,
        product_id: allProducts.value.find(p => p.title.toLowerCase() === `.${response.searched_domain.split('.').pop()}`)?.id,
      },
      ...(response.domain_suggestions?.SuggestionsList || [])
    ];
    domainSearchResults.value = results;
  } catch (error) {
    console.error('Error searching domains:', error);
    domainSearchError.value = 'Failed to search for domains. Please try again.';
  } finally {
    isSearchingDomains.value = false;
  }
};

// ✨ NEW: Adds a selected domain from search results to the order form
const addDomainToOrder = (domainInfo) => {
  const newLine = createNewLine();
  newLine.productId = domainInfo.product_id;
  newLine.productType = 'Domain';
  newLine.domainName = domainInfo.DomainName;
  newLine.domainAction = 'register';
  newLine.billingTerm = '1-Year'; // Default billing term
  
  form.lines.push(newLine);

  // Optional: clear search to clean up UI
  domainSearchResults.value = null;
  domainSearchQuery.value = '';
};

const onProductChange = (index) => {
  const line = form.lines[index];
  const product = allProducts.value.find(p => p.id === line.productId);
  if (product) {
    line.productType = PRODUCT_CLASS_MAP[product.product_class] || 'Other';
    // Set a sensible default billing term based on product type
    line.billingTerm = line.productType === 'Domain' ? '1_year' : 'monthly';
    
    // Reset other fields
    line.associatedDomain = '';
    line.domainAction = 'register';
    line.domainName = '';
    line.eppCode = '';
  } else {
    line.productType = '';
    line.billingTerm = '';
  }
};

const addLine = () => {
  form.lines.push(createNewLine());
};

const removeLine = (index) => {
  form.lines.splice(index, 1);
};

// UPDATED: submitOrder no longer sends a top-level billing term
const submitOrder = async () => {
  isSubmitting.value = true;
  message.value = '';
  const payload = {
    user_id: form.userId,
    subscription_name: form.subscriptionName, // Only subscription name is top-level now
    lines: form.lines.map(line => ({
      product_id: line.productId,
      quantity: line.quantity,
      billing_term: line.billingTerm, // Billing term is now part of each line
      ...(line.productType === 'Hosting' && { associated_domain: line.associatedDomain }),
      ...(line.productType === 'Domain' && {
        domain_name: line.domainName,
        epp_code: line.eppCode,
        domain_action: line.domainAction,
      }),
    })),
  };
  try {
    const response = await post('api/staff/orders/create/', payload);
    setMessage(`Order ${response.order_number} created successfully!`, 'success');
    // Reset form
    Object.assign(form, { userId: '', subscriptionName: '', lines: [] });
  } catch (error) {
    const errorData = error.response?.data || {};
    const errorDetails = errorData.details || errorData.error || JSON.stringify(errorData) || error.message;
    setMessage(`Failed to create order: ${errorDetails}`, 'error');
  } finally {
    isSubmitting.value = false;
  }
};
const setMessage = (msg, type) => {
  message.value = msg;
  messageType.value = type;
};

// --- Lifecycle Hook ---
onMounted(fetchInitialData);

</script>

<style scoped>
/* Scoped styles remain unchanged */

</style>