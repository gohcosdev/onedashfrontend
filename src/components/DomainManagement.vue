<template>
  <div class="domains-container">
    <!-- Header -->
    <div class="mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-semibold text-gray-900">Domain Management</h2>
          <p class="text-gray-600 mt-1">
            {{ selectedUser ? `Managing domains for ${selectedUser.first_name} ${selectedUser.last_name}` : 'Manage all domains and DNS settings' }}
          </p>
        </div>
        <div class="flex space-x-3">
          <button
            @click="newDomainDialog = true"
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <Plus class="w-4 h-4 mr-2" />
            Add Domain
          </button>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div class="p-4">
        <div class="flex flex-wrap gap-4 items-center">
          <div class="flex space-x-2">
            <button
              v-for="status in statusFilters"
              :key="status.value"
              @click="selectedStatus = status.value"
              :class="[
                'px-3 py-1 text-sm font-medium rounded-full border transition-colors',
                selectedStatus === status.value
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              ]"
            >
              {{ status.label }}
            </button>
          </div>

          <div class="flex-1 max-w-md">
            <div class="relative">
              <Search class="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search domains..."
                class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Domains Table -->
    <div class="bg-white rounded-lg shadow-sm border border-gray-200">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Domain
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Owner
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Registrar
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Expires
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Auto Renew
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-if="loading" v-for="n in 5" :key="n" class="animate-pulse">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-32 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-24 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-6 w-16 bg-gray-200 rounded-full"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-20 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-20 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-6 w-16 bg-gray-200 rounded-full"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-8 w-20 bg-gray-200 rounded"></div>
              </td>
            </tr>
            <tr v-else v-for="domain in filteredDomains" :key="domain.id" class="hover:bg-gray-50">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <Globe class="w-4 h-4 text-gray-400 mr-2" />
                  <div class="text-sm font-medium text-gray-900">{{ domain.domain_name }}</div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">{{ domain.owner_email }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  getStatusColor(domain.status)
                ]">
                  {{ domain.status }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ domain.registrar || 'N/A' }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {{ formatDate(domain.expiry_date) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  domain.auto_renew ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                ]">
                  {{ domain.auto_renew ? 'Yes' : 'No' }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button
                  @click="manageDns(domain)"
                  class="text-blue-600 hover:text-blue-900 mr-3"
                >
                  DNS
                </button>
                <button
                  @click="editDomain(domain)"
                  class="text-green-600 hover:text-green-900"
                >
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- DNS Management Modal -->
    <div v-if="showDnsModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-200">
          <div class="flex justify-between items-center">
            <h3 class="text-lg font-medium text-gray-900">DNS Management - {{ selectedDomain?.domain_name }}</h3>
            <button @click="showDnsModal = false" class="text-gray-400 hover:text-gray-600">
              <X class="w-6 h-6" />
            </button>
          </div>
        </div>
        
        <div class="p-6 overflow-y-auto max-h-[calc(90vh-8rem)]">
          <div class="mb-4">
            <button
              @click="newDnsRecord = true"
              class="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
            >
              <Plus class="w-4 h-4 mr-2" />
              Add DNS Record
            </button>
          </div>

          <!-- DNS Records Table -->
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TTL</th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody class="bg-white divide-y divide-gray-200">
                <tr v-for="record in dnsRecords" :key="record.id" class="hover:bg-gray-50">
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {{ record.type }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ record.name }}
                  </td>
                  <td class="px-6 py-4 text-sm text-gray-900">
                    {{ record.value }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {{ record.ttl }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      @click="editDnsRecord(record)"
                      class="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      Edit
                    </button>
                    <button
                      @click="deleteDnsRecord(record)"
                      class="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Plus, Search, Globe, X } from 'lucide-vue-next';
import { get, post, put, del } from '../services/api';

interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
}

interface Domain {
  id: number;
  domain_name: string;
  owner_email: string;
  status: string;
  registrar: string;
  expiry_date: string;
  auto_renew: boolean;
}

interface DnsRecord {
  id: number;
  type: string;
  name: string;
  value: string;
  ttl: number;
}

interface Props {
  selectedUser?: User | null;
}

const props = defineProps<Props>();

// State
const domains = ref<Domain[]>([]);
const dnsRecords = ref<DnsRecord[]>([]);
const loading = ref(true);
const selectedStatus = ref('');
const searchQuery = ref('');
const newDomainDialog = ref(false);
const showDnsModal = ref(false);
const newDnsRecord = ref(false);
const selectedDomain = ref<Domain | null>(null);

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Expired', label: 'Expired' },
  { value: 'Suspended', label: 'Suspended' }
];

// Computed
const filteredDomains = computed(() => {
  let filtered = domains.value;

  if (selectedStatus.value) {
    filtered = filtered.filter(d => d.status === selectedStatus.value);
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(d => 
      d.domain_name.toLowerCase().includes(query) ||
      d.owner_email.toLowerCase().includes(query)
    );
  }

  if (props.selectedUser) {
    filtered = filtered.filter(d => d.owner_email === props.selectedUser?.email);
  }

  return filtered;
});

// Methods
const fetchDomains = async () => {
  try {
    loading.value = true;
    const response = await get('api/domains/');
    domains.value = response.results || response;
  } catch (error) {
    console.error('Failed to fetch domains:', error);
    // Mock data for development
    domains.value = [
      {
        id: 1,
        domain_name: 'example.com',
        owner_email: 'john@example.com',
        status: 'Active',
        registrar: 'GoDaddy',
        expiry_date: '2024-12-15',
        auto_renew: true
      },
      {
        id: 2,
        domain_name: 'sample.org',
        owner_email: 'jane@example.com',
        status: 'Active',
        registrar: 'Namecheap',
        expiry_date: '2024-08-20',
        auto_renew: false
      }
    ];
  } finally {
    loading.value = false;
  }
};

const fetchDnsRecords = async (domainId: number) => {
  try {
    const response = await get(`api/domains/${domainId}/dns/`);
    dnsRecords.value = response.results || response;
  } catch (error) {
    console.error('Failed to fetch DNS records:', error);
    // Mock data
    dnsRecords.value = [
      { id: 1, type: 'A', name: '@', value: '192.168.1.1', ttl: 3600 },
      { id: 2, type: 'CNAME', name: 'www', value: '@', ttl: 3600 },
      { id: 3, type: 'MX', name: '@', value: 'mail.example.com', ttl: 14400 }
    ];
  }
};

const manageDns = async (domain: Domain) => {
  selectedDomain.value = domain;
  showDnsModal.value = true;
  await fetchDnsRecords(domain.id);
};

const editDomain = (domain: Domain) => {
  console.log('Editing domain:', domain);
};

const editDnsRecord = (record: DnsRecord) => {
  console.log('Editing DNS record:', record);
};

const deleteDnsRecord = async (record: DnsRecord) => {
  if (confirm('Are you sure you want to delete this DNS record?')) {
    try {
      await del(`api/domains/${selectedDomain.value?.id}/dns/${record.id}/`);
      await fetchDnsRecords(selectedDomain.value?.id || 0);
    } catch (error) {
      console.error('Failed to delete DNS record:', error);
    }
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const getStatusColor = (status: string) => {
  const colors = {
    Active: 'bg-green-100 text-green-800',
    Pending: 'bg-yellow-100 text-yellow-800',
    Expired: 'bg-red-100 text-red-800',
    Suspended: 'bg-red-100 text-red-800'
  };
  return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
};

// Lifecycle
onMounted(() => {
  fetchDomains();
});
</script>

<style scoped>
.domains-container {
  min-height: 100vh;
}
</style>