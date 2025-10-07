<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Card from '../components/ui/Card.vue';
import MainUIBtns from '@/components/ui/mainUIBtns.vue';
import Badge from '../components/ui/Badge.vue';
import { get, post, patch, del } from '@/services/api';
import { useRouter } from 'vue-router';
const router = useRouter()

interface DnsRecord {
  id?: number;
  type?: string;
  record_type?: string;
  name: string;
  value: string;
  ttl: number;
  priority?: number;
}

interface Domain {
  id: number;
  registrar: string;
  domain_name: string;
  domain_extension: string;
  expiry_date: string | null;
  first_payment_amount: number | null;
  recurring_amount: string;
  invoice_number: string | null;
  promotion_code: string | null;
  paypal_subscription_id: string | null;
  subscription_id: string | null;
  name_server_1: string | null;
  name_server_2: string | null;
  name_server_3: string | null;
  name_server_4: string | null;
  name_server_5: string | null;
  basket_id: number;
  created: string;
  registrar_lock: boolean;
  renewal_term: string;
  registration_date: string | null;
  next_due_date: string;
  payment_method: string;
  status: string;
  epp_code: string | null;
  domain_setup: any | null;
  auto_billing: boolean;
  auto_renew: boolean;
  account: any | null;
  the_product: number;
  user: number;
  related_products_and_service: number;
  dns_records?: DnsRecord[]; // Added for DNS management
}

const domains = ref<Domain[]>([]);
const selectedDomain = ref<Domain | null>(null);
const activeTab = ref('overview');
const showNameserverForm = ref(false);
const showDnsForm = ref(false);
const editingDnsRecordIndex = ref<number | null>(null);

const newDnsRecord = ref<DnsRecord>({
  type: 'A',
  name: '',
  value: '',
  ttl: 3600,
  priority: 10
});

const newNameservers = ref<string[]>([]);

// Registrar Contacts
interface RegistrarContact {
  id?: number;
  first_name: string;
  last_name: string;
  organization?: string;
  email: string;
  phone: string;
  fax?: string;
  line1: string;
  line2?: string;
  line3?: string;
  line4: string;
  state: string;
  postcode: string;
  country: number;
  country_name?: string;
}

const registrarContacts = ref<{
  registrant: RegistrarContact | null;
  administrative: RegistrarContact | null;
  technical: RegistrarContact | null;
  billing: RegistrarContact | null;
}>({
  registrant: null,
  administrative: null,
  technical: null,
  billing: null
});

const activeContactType = ref<'registrant' | 'administrative' | 'technical' | 'billing'>('registrant');
const showContactForm = ref(false);
const editingContactType = ref<'registrant' | 'administrative' | 'technical' | 'billing'>('registrant');

const contactTypes = [
  { value: 'registrant' as const, label: 'Registrant Contact' },
  { value: 'administrative' as const, label: 'Administrative Contact' },
  { value: 'technical' as const, label: 'Technical Contact' },
  { value: 'billing' as const, label: 'Billing Contact' }
];

const contactForm = ref<RegistrarContact>({
  first_name: '',
  last_name: '',
  organization: '',
  email: '',
  phone: '',
  fax: '',
  line1: '',
  line2: '',
  line3: '',
  line4: '',
  state: '',
  postcode: '',
  country: 1
});

// Format date helper
const formatDate = (dateString: string | null) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Calculate days until expiry
const daysUntilExpiry = (expiryDate: string | null) => {
  if (!expiryDate) return Infinity;
  const expiry = new Date(expiryDate);
  const today = new Date();
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// View domain details
const viewDomain = async (domain: Domain) => {
  try {
    // Fetch detailed domain information from the API
    const response = await get(`frontend-app/domains/${domain.id}/`);
    const domainData = await response;

    selectedDomain.value = {
      ...domainData,
      dns_records: domainData.dns_records || []
    };

    // Initialize nameservers for editing
    newNameservers.value = [
      domainData.name_server_1 || '',
      domainData.name_server_2 || '',
      domainData.name_server_3 || '',
      domainData.name_server_4 || '',
      domainData.name_server_5 || ''
    ].filter(ns => ns !== '');

    // Load DNS records and registrar contacts
    await loadDnsRecords();
    await loadRegistrarContacts();
  } catch (error) {
    console.error('Failed to fetch domain details:', error);
    // Fallback to using the domain data we already have
    selectedDomain.value = {
      ...domain,
      dns_records: []
    };

    newNameservers.value = [
      domain.name_server_1 || '',
      domain.name_server_2 || '',
      domain.name_server_3 || '',
      domain.name_server_4 || '',
      domain.name_server_5 || ''
    ].filter(ns => ns !== '');
  }
};

// Back to domain list
const backToList = () => {
  selectedDomain.value = null;
  showNameserverForm.value = false;
  showDnsForm.value = false;
  editingDnsRecordIndex.value = null;
};

// Toggle auto-renew
const toggleAutoRenew = async () => {
  if (!selectedDomain.value) return;

  try {
    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/auto-renew/`, {});
    const data = await response;

    selectedDomain.value.auto_renew = data.auto_renew;

    // Update the domain in the list
    const domainIndex = domains.value.findIndex(d => d.id === selectedDomain.value?.id);
    if (domainIndex !== -1) {
      domains.value[domainIndex] = { ...selectedDomain.value };
    }
  } catch (error) {
    console.error('Failed to toggle auto-renew:', error);
    alert('Failed to update auto-renew setting. Please try again.');
  }
};

// Toggle domain lock
const toggleDomainLock = async () => {
  if (!selectedDomain.value) return;

  try {
    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/lock/`, {});
    const data = await response;

    selectedDomain.value.registrar_lock = data.registrar_lock;

    // Update the domain in the list
    const domainIndex = domains.value.findIndex(d => d.id === selectedDomain.value?.id);
    if (domainIndex !== -1) {
      domains.value[domainIndex] = { ...selectedDomain.value };
    }
  } catch (error) {
    console.error('Failed to toggle domain lock:', error);
    alert('Failed to update domain lock setting. Please try again.');
  }
};

// Update nameservers
const updateNameservers = async () => {
  if (!selectedDomain.value || newNameservers.value.length === 0) return;

  try {
    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/nameservers/`, {
      nameservers: newNameservers.value
    });
    const data = await response;

    // Update the selected domain's nameservers from response
    if (data.nameservers) {
      selectedDomain.value.name_server_1 = data.nameservers.name_server_1;
      selectedDomain.value.name_server_2 = data.nameservers.name_server_2;
      selectedDomain.value.name_server_3 = data.nameservers.name_server_3;
      selectedDomain.value.name_server_4 = data.nameservers.name_server_4;
      selectedDomain.value.name_server_5 = data.nameservers.name_server_5;
    }

    showNameserverForm.value = false;
    alert('Nameservers updated successfully!');
  } catch (error) {
    console.error('Failed to update nameservers:', error);
    alert('Failed to update nameservers. Please try again.');
  }
};

// Renew domain
const renewDomain = async () => {
  if (!selectedDomain.value) return;

  try {
    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/renew/`, {});
    const data = await response;

    // Show success message with invoice information
    if (data.invoice_number) {
      alert(`Renewal invoice ${data.invoice_number} created successfully! Amount: $${data.amount}`);

      // Optionally redirect to invoices page
      // router.push('/invoices');
    } else {
      alert(data.message || 'Domain renewal initiated successfully!');
    }

    // Refresh domain data
    const domainResponse = await get(`frontend-app/domains/${selectedDomain.value.id}/`);
    const updatedDomain = await domainResponse;

    selectedDomain.value = updatedDomain;

    // Update the domain in the list
    const domainIndex = domains.value.findIndex(d => d.id === selectedDomain.value?.id);
    if (domainIndex !== -1) {
      domains.value[domainIndex] = updatedDomain;
    }
  } catch (error) {
    console.error('Failed to renew domain:', error);
    alert('Failed to initiate domain renewal. Please try again.');
  }
};

// DNS Records Management
// Integrated with backend API for full CRUD operations

const loadDnsRecords = async () => {
  if (!selectedDomain.value) return;

  try {
    const response = await get(`frontend-app/domains/${selectedDomain.value.id}/dns-records/`);
    const data = await response;

    if (data.records) {
      selectedDomain.value.dns_records = data.records;
    }
  } catch (error) {
    console.error('Failed to load DNS records:', error);
    // Don't show alert for loading errors, just log them
  }
};

const addDnsRecord = async () => {
  if (!selectedDomain.value || !newDnsRecord.value.name || !newDnsRecord.value.value) return;

  try {
    // Prepare data for API
    const recordData = {
      record_type: newDnsRecord.value.type,
      name: newDnsRecord.value.name,
      value: newDnsRecord.value.value,
      ttl: newDnsRecord.value.ttl || 3600,
      priority: newDnsRecord.value.priority || null
    };

    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/dns-records/`, recordData);
    const data = await response;

    // Add the new record to the local list
    if (!selectedDomain.value.dns_records) {
      selectedDomain.value.dns_records = [];
    }

    if (data.record) {
      selectedDomain.value.dns_records.push(data.record);
    }

    showDnsForm.value = false;
    resetDnsForm();
    alert('DNS record created successfully!');
  } catch (error) {
    console.error('Failed to add DNS record:', error);
    alert('Failed to add DNS record. Please check your input and try again.');
  }
};

const editDnsRecord = (index: number) => {
  if (!selectedDomain.value?.dns_records) return;

  const record = selectedDomain.value.dns_records[index];
  // Map record_type back to type for the form
  newDnsRecord.value = {
    type: record.record_type || record.type,
    name: record.name,
    value: record.value,
    ttl: record.ttl,
    priority: record.priority
  };
  editingDnsRecordIndex.value = index;
  showDnsForm.value = true;
};

const updateDnsRecord = async () => {
  if (!selectedDomain.value?.dns_records || editingDnsRecordIndex.value === null) return;

  try {
    const record = selectedDomain.value.dns_records[editingDnsRecordIndex.value];

    // Prepare data for API
    const recordData = {
      record_type: newDnsRecord.value.type,
      name: newDnsRecord.value.name,
      value: newDnsRecord.value.value,
      ttl: newDnsRecord.value.ttl || 3600,
      priority: newDnsRecord.value.priority || null
    };

    const response = await patch(
      `frontend-app/domains/${selectedDomain.value.id}/dns-records/${record.id}/`,
      recordData
    );
    const data = await response;

    // Update the record in the local list
    if (data.record) {
      selectedDomain.value.dns_records[editingDnsRecordIndex.value] = data.record;
    }

    showDnsForm.value = false;
    resetDnsForm();
    alert('DNS record updated successfully!');
  } catch (error) {
    console.error('Failed to update DNS record:', error);
    alert('Failed to update DNS record. Please check your input and try again.');
  }
};

const deleteDnsRecord = async (index: number) => {
  if (!selectedDomain.value?.dns_records) return;

  if (!confirm('Are you sure you want to delete this DNS record?')) {
    return;
  }

  try {
    const record = selectedDomain.value.dns_records[index];

    await del(`frontend-app/domains/${selectedDomain.value.id}/dns-records/${record.id}/`);

    // Remove the record from the local list
    selectedDomain.value.dns_records.splice(index, 1);
    alert('DNS record deleted successfully!');
  } catch (error) {
    console.error('Failed to delete DNS record:', error);
    alert('Failed to delete DNS record. Please try again.');
  }
};

const resetDnsForm = () => {
  newDnsRecord.value = {
    type: 'A',
    name: '',
    value: '',
    ttl: 3600,
    priority: 10
  };
  editingDnsRecordIndex.value = null;
};

const submitDnsForm = () => {
  if (editingDnsRecordIndex.value !== null) {
    updateDnsRecord();
  } else {
    addDnsRecord();
  }
};

// Registrar Contacts Management
const loadRegistrarContacts = async () => {
  if (!selectedDomain.value) return;

  try {
    const response = await get(`frontend-app/domains/${selectedDomain.value.id}/contacts/`);
    const data = await response;

    if (data.contacts) {
      registrarContacts.value = data.contacts;
    }
  } catch (error) {
    console.error('Failed to load registrar contacts:', error);
  }
};

const editContact = (contactType: 'registrant' | 'administrative' | 'technical' | 'billing') => {
  editingContactType.value = contactType;

  const existingContact = registrarContacts.value[contactType];
  if (existingContact) {
    contactForm.value = { ...existingContact };
  } else {
    // Reset form for new contact
    contactForm.value = {
      first_name: '',
      last_name: '',
      organization: '',
      email: '',
      phone: '',
      fax: '',
      line1: '',
      line2: '',
      line3: '',
      line4: '',
      state: '',
      postcode: '',
      country: 1
    };
  }

  showContactForm.value = true;
};

const saveContact = async () => {
  if (!selectedDomain.value) return;

  // Validate required fields
  if (!contactForm.value.first_name || !contactForm.value.last_name ||
      !contactForm.value.email || !contactForm.value.phone ||
      !contactForm.value.line1 || !contactForm.value.line4 ||
      !contactForm.value.state || !contactForm.value.postcode) {
    alert('Please fill in all required fields');
    return;
  }

  try {
    const response = await post(`frontend-app/domains/${selectedDomain.value.id}/contacts/`, {
      contact_type: editingContactType.value,
      contact_data: contactForm.value
    });

    const data = await response;

    if (data.contact) {
      registrarContacts.value[editingContactType.value] = data.contact;
      showContactForm.value = false;
      alert(`${editingContactType.value.charAt(0).toUpperCase() + editingContactType.value.slice(1)} contact saved successfully!`);
    }
  } catch (error) {
    console.error('Failed to save contact:', error);
    alert('Failed to save contact. Please check your input and try again.');
  }
};

// waiting API response
const isLoading = ref(true);

// Fetch domains on mount
onMounted(async () => {
  try {
    const response = await get('api/user-domains/');
    domains.value = await response;
    isLoading.value = false;
  } catch (error) {
    console.error('Failed to fetch domains:', error);
  }
});
</script>

<template>
  <div class="domain-management-container p-4 sm:p-6 md:p-8 max-w-4xl mx-auto">
    <!-- Loading state -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
    </div>

    <!-- Main content -->
    <div class="domain-management-content">
      <div class="header-section">
        <h1 class="header-title">Domain Management</h1>
        <p class="header-subtitle">Manage your domain names, DNS records, and settings.</p>
      </div>

      <!-- Domain list view -->
      <div v-if="!selectedDomain">
        <Card class="domain-list-card">
          <div class="domain-list">
            <div v-if="domains.length != 0"
              v-for="domain in domains" 
              :key="domain.id"
              class="domain-item"
              @click="viewDomain(domain)"
            >

              <div class="domain-item-content">
                <div>
                  <h3 class="domain-name">{{ domain.domain_name }}</h3>
                  <div class="domain-meta">
                    <Badge 
                      :variant="domain.status === 'Active' ? 'success' : domain.status === 'Expired' ? 'error' : 'warning'" 
                      size="sm"
                    >
                      {{ domain.status }}
                    </Badge>
                    <span class="meta-divider">•</span>
                    <span class="meta-text">
                      Registrar: {{ domain.registrar }}
                    </span>
                    <span class="meta-divider">•</span>
                    <span class="meta-text">
                      {{ domain.auto_renew ? 'Auto-renew enabled' : 'Auto-renew disabled' }}
                    </span>
                  </div>
                </div>
                <MainUIBtns variant="standard" size="sm">Manage</MainUIBtns>
              </div>
            </div>
            <div v-else class="text-center py-10 ">
             <div class="text-center">

    <div class="w-96 h-60 bg-white border-2 border-dashed border-gray-400 rounded-lg shadow-lg flex flex-col mx-auto">
      <div class="h-9 bg-slate-50 border-b-2 border-dashed border-gray-400 rounded-t-md flex items-center px-4">
        <div class="flex space-x-2">
          <span class="block w-3 h-3 border border-gray-400/50 rounded-full bg-red-400"></span>
          <span class="block w-3 h-3 border border-gray-400/50 rounded-full bg-yellow-400"></span>
          <span class="block w-3 h-3 border border-gray-400/50 rounded-full bg-green-400"></span>
        </div>
      </div>
      <div class="p-5 flex-grow">
        <div class="w-full h-9 bg-slate-50 border-2 border-dashed border-gray-300 rounded-md flex items-center px-3">
          <div class="w-1/2 h-3 bg-slate-200 rounded-sm"></div>
        </div>
      </div>
    </div>

    <h3 class="mt-6 text-xl font-semibold text-slate-800">No Domains Found</h3>
    <p class="mt-1 text-slate-500">Get started by adding your first domain.</p>
    <MainUIBtns class="mt-6 px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75">
      Add Domain
    </MainUIBtns>

  </div>
                </div>
          </div>
        </Card>
      </div>

      <!-- Domain detail view -->
      <div v-else>
        <div class="back-MainUIBtns-container">
          <MainUIBtns variant="standard" size="sm" @click="backToList" class="within-utility-component-btn">
            <span class="MainUIBtns-content">
              <span class="back-icon">arrow_back</span>
              Back to domains
            </span>
          </MainUIBtns>
        </div>

        <Card class="domain-detail-card">
          <!-- Domain header -->
          <div class="domain-header">
            <div class="domain-header-content">
              <h2 class="domain-title">{{ selectedDomain.domain_name }}</h2>
              <div class="domain-status">
                <Badge 
                  :variant="selectedDomain.status === 'Active' ? 'success' : selectedDomain.status === 'Expired' ? 'error' : 'warning'"
                >
                  {{ selectedDomain.status }}
                </Badge>
                <span class="status-divider">•</span>
                <span class="status-text">
                  Registrar: {{ selectedDomain.registrar }}
                </span>
              </div>
            </div>
            <div class="domain-actions">
              <MainUIBtns 
                variant="standard"
                size="sm"
                @click="toggleDomainLock"
              >
                {{ selectedDomain.registrar_lock ? 'Unlock Domain' : 'Lock Domain' }}
              </MainUIBtns>
              <MainUIBtns 
                v-if="daysUntilExpiry(selectedDomain.expiry_date) <= 90"
                variant="standard"
                size="sm"
                @click="renewDomain"
              >
                Renew Domain
              </MainUIBtns>
            </div>
          </div>

          <!-- Domain settings -->
          <div class="domain-settings-grid">
            <div class="settings-card">
              <h3 class="settings-card-title">Registration Details</h3>
              <div class="settings-details">
                <div class="detail-row">
                  <span class="detail-label">Registration Date:</span>
                  <span class="detail-value">{{ formatDate(selectedDomain.registration_date) }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Expiry Date:</span>
                  <span class="detail-value">{{ formatDate(selectedDomain.expiry_date) }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Days Until Expiry:</span>
                  <span 
                    class="detail-value"
                    :class="{
                      'expiry-critical': daysUntilExpiry(selectedDomain.expiry_date) <= 30,
                      'expiry-warning': daysUntilExpiry(selectedDomain.expiry_date) <= 90 && daysUntilExpiry(selectedDomain.expiry_date) > 30,
                      'expiry-normal': daysUntilExpiry(selectedDomain.expiry_date) > 90
                    }"
                  >
                    {{ daysUntilExpiry(selectedDomain.expiry_date) }} days
                  </span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Renewal Term:</span>
                  <span class="detail-value">{{ selectedDomain.renewal_term }}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Recurring Amount:</span>
                  <span class="detail-value">${{ selectedDomain.recurring_amount }}</span>
                </div>
              </div>
            </div>

            <div class="settings-card">
              <div class="auto-renew-header">
                <h3 class="settings-card-title">Auto-Renewal</h3>
                <label class="toggle-switch">
                  <input 
                    type="checkbox" 
                    v-model="selectedDomain.auto_renew"
                    @change="toggleAutoRenew"
                  >
                  <span class="slider"></span>
                </label>
              </div>
              <p class="auto-renew-description">
                {{ selectedDomain.auto_renew 
                  ? 'Domain will automatically renew before expiration.' 
                  : 'Domain will not automatically renew.' 
                }}
              </p>
            </div>
          </div>

          <!-- DNS Records Section -->
          <div class="section-container">
            <div class="section-header">
              <h3 class="section-title">DNS Records</h3>
              <MainUIBtns 
                variant="standard"
                size="sm"
                @click="showDnsForm = true; resetDnsForm()"
              >
                Add DNS Record
              </MainUIBtns>
            </div>

            <!-- DNS Record Form -->
            <div v-if="showDnsForm" class="form-card">
              <h4 class="form-title">
                {{ editingDnsRecordIndex !== null ? 'Edit DNS Record' : 'Add DNS Record' }}
              </h4>
              <div class="form-grid">
                <div class="form-field">
                  <label class="field-label">Type</label>
                  <select
                    v-model="newDnsRecord.type"
                    class="field-input"
                  >
                    <option value="A">A (Address)</option>
                    <option value="AAAA">AAAA (IPv6 Address)</option>
                    <option value="CNAME">CNAME (Canonical Name)</option>
                    <option value="MX">MX (Mail Exchange)</option>
                    <option value="TXT">TXT (Text)</option>
                    <option value="NS">NS (Nameserver)</option>
                  </select>
                </div>

                <div class="form-field">
                  <label class="field-label">Name</label>
                  <input
                    v-model="newDnsRecord.name"
                    type="text"
                    class="field-input"
                    placeholder="@ for root domain"
                  />
                </div>

                <div class="form-field">
                  <label class="field-label">Value</label>
                  <input
                    v-model="newDnsRecord.value"
                    type="text"
                    class="field-input"
                    :placeholder="newDnsRecord.type === 'A' ? '192.0.2.1' : 'example.com'"
                  />
                </div>

                <div class="form-field">
                  <label class="field-label">TTL (seconds)</label>
                  <input
                    v-model.number="newDnsRecord.ttl"
                    type="number"
                    class="field-input"
                    min="60"
                    step="60"
                  />
                </div>

                <div v-if="newDnsRecord.type === 'MX'" class="form-field">
                  <label class="field-label">Priority</label>
                  <input
                    v-model.number="newDnsRecord.priority"
                    type="number"
                    class="field-input"
                    min="0"
                  />
                </div>
              </div>

              <div class="form-actions">
                <MainUIBtns 
                  variant="standard"
                  size="sm"
                  @click="showDnsForm = false; resetDnsForm()"
                >
                  Cancel
                </MainUIBtns>
                <MainUIBtns 
                  variant="standard"
                  size="sm"
                  @click="submitDnsForm"
                >
                  {{ editingDnsRecordIndex !== null ? 'Update Record' : 'Add Record' }}
                </MainUIBtns>
              </div>
            </div>

            <!-- DNS Records Table -->
            <div v-if="selectedDomain.dns_records && selectedDomain.dns_records.length > 0" class="records-table-container">
              <table class="records-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name</th>
                    <th>Value</th>
                    <th>TTL</th>
                    <th class="actions-column">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(record, index) in selectedDomain.dns_records" :key="index">
                    <td>{{ record.type }}</td>
                    <td>{{ record.name }}</td>
                    <td>{{ record.value }}</td>
                    <td>{{ record.ttl }}</td>
                    <td class="actions-cell">
                      <MainUIBtns variant="text" size="sm" @click="editDnsRecord(index)">Edit</MainUIBtns>
                      <MainUIBtns variant="text" size="sm" class="delete-MainUIBtns" @click="deleteDnsRecord(index)">Delete</MainUIBtns>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="empty-state">
              No DNS records configured for this domain
            </div>
          </div>

          <!-- Nameservers Section -->
          <div class="section-container">
            <div class="section-header">
              <h3 class="section-title">Nameservers</h3>
              <MainUIBtns 
                variant="standard"
                size="sm"
                @click="showNameserverForm = true"
              >
                Update Nameservers
              </MainUIBtns>
            </div>

            <!-- Nameserver Form -->
            <div v-if="showNameserverForm" class="form-card">
              <h4 class="form-title">Update Nameservers</h4>
              <div class="nameserver-form">
                <div v-for="(_ns, index) in newNameservers" :key="index" class="nameserver-field">
                  <label class="field-label">Nameserver {{ index + 1 }}</label>
                  <input
                    v-model="newNameservers[index]"
                    type="text"
                    class="field-input"
                    placeholder="ns1.example.com"
                  />
                </div>
                <MainUIBtns 
                  variant="standard"
                  size="sm"
                  @click="newNameservers.push('')"
                  v-if="newNameservers.length < 5"
                  class="add-nameserver-MainUIBtns"
                >
                  Add Nameserver
                </MainUIBtns>
              </div>

              <div class="form-actions">
                <MainUIBtns 
                  variant="standard"
                  size="sm"
                  @click="showNameserverForm = false"
                >
                  Cancel
                </MainUIBtns>
                <MainUIBtns 
                  variant="standard"
                  size="sm"
                  @click="updateNameservers"
                >
                  Update Nameservers
                </MainUIBtns>
              </div>
            </div>

            <!-- Current Nameservers -->
            <div class="nameservers-list">
              <div v-if="selectedDomain.name_server_1" class="nameserver-item">
                <span class="nameserver-label">Nameserver 1:</span>
                <span class="nameserver-value">{{ selectedDomain.name_server_1 }}</span>
              </div>
              <div v-if="selectedDomain.name_server_2" class="nameserver-item">
                <span class="nameserver-label">Nameserver 2:</span>
                <span class="nameserver-value">{{ selectedDomain.name_server_2 }}</span>
              </div>
              <div v-if="selectedDomain.name_server_3" class="nameserver-item">
                <span class="nameserver-label">Nameserver 3:</span>
                <span class="nameserver-value">{{ selectedDomain.name_server_3 }}</span>
              </div>
              <div v-if="selectedDomain.name_server_4" class="nameserver-item">
                <span class="nameserver-label">Nameserver 4:</span>
                <span class="nameserver-value">{{ selectedDomain.name_server_4 }}</span>
              </div>
              <div v-if="selectedDomain.name_server_5" class="nameserver-item">
                <span class="nameserver-label">Nameserver 5:</span>
                <span class="nameserver-value">{{ selectedDomain.name_server_5 }}</span>
              </div>
              <div v-if="!selectedDomain.name_server_1 && !selectedDomain.name_server_2 && !selectedDomain.name_server_3 && !selectedDomain.name_server_4 && !selectedDomain.name_server_5" class="empty-state">
                No nameservers configured
              </div>
            </div>
          </div>

          <!-- Registrar Contacts Section -->
          <div class="section-container">
            <div class="section-header">
              <h3 class="section-title">Registrar Contacts</h3>
              <MainUIBtns
                variant="standard"
                size="sm"
                @click="loadRegistrarContacts"
              >
                Refresh Contacts
              </MainUIBtns>
            </div>

            <!-- Contact Types Tabs -->
            <div class="contact-tabs">
              <button
                v-for="type in contactTypes"
                :key="type.value"
                :class="['contact-tab', { active: activeContactType === type.value }]"
                @click="activeContactType = type.value"
              >
                {{ type.label }}
              </button>
            </div>

            <!-- Contact Form/Display -->
            <div class="contact-content">
              <div v-if="registrarContacts[activeContactType]" class="contact-display">
                <div class="contact-info-grid">
                  <div class="contact-field">
                    <span class="field-label">Name:</span>
                    <span class="field-value">
                      {{ registrarContacts[activeContactType].first_name }}
                      {{ registrarContacts[activeContactType].last_name }}
                    </span>
                  </div>
                  <div class="contact-field" v-if="registrarContacts[activeContactType].organization">
                    <span class="field-label">Organization:</span>
                    <span class="field-value">{{ registrarContacts[activeContactType].organization }}</span>
                  </div>
                  <div class="contact-field">
                    <span class="field-label">Email:</span>
                    <span class="field-value">{{ registrarContacts[activeContactType].email }}</span>
                  </div>
                  <div class="contact-field" v-if="registrarContacts[activeContactType].phone">
                    <span class="field-label">Phone:</span>
                    <span class="field-value">{{ registrarContacts[activeContactType].phone }}</span>
                  </div>
                  <div class="contact-field">
                    <span class="field-label">Address:</span>
                    <span class="field-value">
                      {{ registrarContacts[activeContactType].line1 }}<br>
                      <span v-if="registrarContacts[activeContactType].line2">{{ registrarContacts[activeContactType].line2 }}<br></span>
                      {{ registrarContacts[activeContactType].line4 }}, {{ registrarContacts[activeContactType].state }} {{ registrarContacts[activeContactType].postcode }}<br>
                      {{ registrarContacts[activeContactType].country_name }}
                    </span>
                  </div>
                </div>
                <MainUIBtns
                  variant="standard"
                  size="sm"
                  @click="editContact(activeContactType)"
                  class="edit-contact-btn"
                >
                  Edit {{ contactTypes.find(t => t.value === activeContactType)?.label }}
                </MainUIBtns>
              </div>
              <div v-else class="empty-state">
                No {{ activeContactType }} contact information available
                <MainUIBtns
                  variant="standard"
                  size="sm"
                  @click="editContact(activeContactType)"
                  class="add-contact-btn"
                >
                  Add {{ contactTypes.find(t => t.value === activeContactType)?.label }}
                </MainUIBtns>
              </div>
            </div>

            <!-- Contact Edit Form Modal -->
            <div v-if="showContactForm" class="modal-overlay" @click.self="showContactForm = false">
              <div class="modal-content contact-form-modal">
                <h4 class="form-title">Edit {{ contactTypes.find(t => t.value === editingContactType)?.label }}</h4>
                <div class="contact-form">
                  <div class="form-row">
                    <div class="form-field">
                      <label class="field-label">First Name *</label>
                      <input v-model="contactForm.first_name" type="text" class="field-input" required />
                    </div>
                    <div class="form-field">
                      <label class="field-label">Last Name *</label>
                      <input v-model="contactForm.last_name" type="text" class="field-input" required />
                    </div>
                  </div>
                  <div class="form-field">
                    <label class="field-label">Organization</label>
                    <input v-model="contactForm.organization" type="text" class="field-input" />
                  </div>
                  <div class="form-row">
                    <div class="form-field">
                      <label class="field-label">Email *</label>
                      <input v-model="contactForm.email" type="email" class="field-input" required />
                    </div>
                    <div class="form-field">
                      <label class="field-label">Phone *</label>
                      <input v-model="contactForm.phone" type="tel" class="field-input" required />
                    </div>
                  </div>
                  <div class="form-field">
                    <label class="field-label">Address Line 1 *</label>
                    <input v-model="contactForm.line1" type="text" class="field-input" required />
                  </div>
                  <div class="form-field">
                    <label class="field-label">Address Line 2</label>
                    <input v-model="contactForm.line2" type="text" class="field-input" />
                  </div>
                  <div class="form-row">
                    <div class="form-field">
                      <label class="field-label">City *</label>
                      <input v-model="contactForm.line4" type="text" class="field-input" required />
                    </div>
                    <div class="form-field">
                      <label class="field-label">State/Province *</label>
                      <input v-model="contactForm.state" type="text" class="field-input" required />
                    </div>
                  </div>
                  <div class="form-row">
                    <div class="form-field">
                      <label class="field-label">Postal Code *</label>
                      <input v-model="contactForm.postcode" type="text" class="field-input" required />
                    </div>
                    <div class="form-field">
                      <label class="field-label">Country *</label>
                      <input v-model="contactForm.country" type="number" class="field-input" placeholder="Country ID" required />
                    </div>
                  </div>
                </div>
                <div class="form-actions">
                  <MainUIBtns variant="standard" size="sm" @click="showContactForm = false">Cancel</MainUIBtns>
                  <MainUIBtns variant="standard" size="sm" @click="saveContact">Save Contact</MainUIBtns>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Google Material Design inspired styles */
.domain-management-container {
  font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif;
  color: #202124;
  padding: 24px;

  margin: 0 auto;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f1f1f1;
  border-top: 4px solid #4285f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.header-section {
  margin-bottom: 24px;
}

.header-title {
  font-size: 28px;
  font-weight: 400;
  margin: 0 0 8px 0;
  color: #202124;
}

.header-subtitle {
  font-size: 14px;
  color: #5f6368;
  margin: 0;
}

.domain-list-card {
  padding: 0;
  overflow: hidden;
}

.domain-list {
  display: flex;
  flex-direction: column;
}

.domain-item {
  padding: 16px 24px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.domain-item:hover {
  background-color: #f8f9fa;
}

.domain-item-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.domain-name {
  font-size: 16px;
  font-weight: 500;
  margin: 0 0 8px 0;
}

.domain-meta {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #5f6368;
}

.meta-divider {
  margin: 0 8px;
  color: #dadce0;
}

.meta-text {
  font-size: 13px;
}

.back-MainUIBtns-container {
  margin-bottom: 16px;
}

.MainUIBtns-content {
  display: flex;
  align-items: center;
}

.back-icon {
  font-family: 'Material Icons';
  font-size: 18px;
  margin-right: 8px;
}

.domain-detail-card {
  padding: 24px;
}

.domain-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e0e0e0;
}

.domain-title {
  font-size: 22px;
  font-weight: 400;
  margin: 0 0 8px 0;
}

.domain-status {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #5f6368;
}

.status-divider {
  margin: 0 8px;
  color: #dadce0;
}

.status-text {
  font-size: 14px;
}

.domain-actions {
  display: flex;
  gap: 8px;
}

.domain-settings-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

@media (min-width: 768px) {
  .domain-settings-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.settings-card {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
}

.settings-card-title {
  font-size: 14px;
  font-weight: 500;
  color: #3c4043;
  margin: 0 0 16px 0;
}

.settings-details {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.detail-label {
  color: #5f6368;
}

.detail-value {
  color: #202124;
  font-weight: 500;
}

.expiry-critical {
  color: #d93025;
}

.expiry-warning {
  color: #f9ab00;
}

.expiry-normal {
  color: #188038;
}

.auto-renew-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.auto-renew-description {
  font-size: 13px;
  color: #5f6368;
  margin: 0;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 42px;
  height: 24px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 24px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 16px;
  width: 16px;
  left: 4px;
  bottom: 4px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background-color: #4285f4;
}

input:checked + .slider:before {
  transform: translateX(18px);
}

.section-container {
  margin-bottom: 32px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  font-size: 18px;
  font-weight: 400;
  margin: 0;
}

.form-card {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.form-title {
  font-size: 14px;
  font-weight: 500;
  color: #3c4043;
  margin: 0 0 16px 0;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

@media (min-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-label {
  font-size: 12px;
  color: #5f6368;
}

.field-input {
  padding: 8px 12px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.field-input:focus {
  outline: none;
  border-color: #4285f4;
}

select.field-input {
  height: 36px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.records-table-container {
  overflow-x: auto;
}

.records-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.records-table th {
  text-align: left;
  padding: 12px 16px;
  background-color: #f8f9fa;
  color: #5f6368;
  font-weight: 500;
  border-bottom: 1px solid #e0e0e0;
}

.records-table td {
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
}

.actions-column {
  text-align: right;
}

.actions-cell {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.delete-MainUIBtns {
  color: #d93025;
}

.empty-state {
  padding: 16px;
  text-align: center;
  color: #5f6368;
  font-size: 13px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.nameserver-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 16px;
}

.nameserver-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.add-nameserver-MainUIBtns {
  align-self: flex-start;
}

.nameservers-list {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 16px;
}

.nameserver-item {
  display: flex;
  font-size: 13px;
  padding: 8px 0;
}

.nameserver-label {
  color: #5f6368;
  min-width: 100px;
}

.nameserver-value {
  color: #202124;
  font-weight: 500;
}

/* Material Icons fallback */
/* Registrar Contacts Styles */
.contact-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  border-bottom: 1px solid #e0e0e0;
}

.contact-tab {
  padding: 12px 16px;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-size: 14px;
  color: #5f6368;
  transition: all 0.2s;
}

.contact-tab:hover {
  color: #1a73e8;
  background-color: #f1f3f4;
}

.contact-tab.active {
  color: #1a73e8;
  border-bottom-color: #1a73e8;
  font-weight: 500;
}

.contact-content {
  padding: 16px 0;
}

.contact-display {
  position: relative;
}

.contact-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.contact-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.contact-field .field-label {
  font-size: 12px;
  font-weight: 500;
  color: #5f6368;
  text-transform: uppercase;
}

.contact-field .field-value {
  font-size: 14px;
  color: #202124;
}

.edit-contact-btn,
.add-contact-btn {
  margin-top: 16px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  padding: 24px;
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
}

.contact-form-modal {
  max-width: 700px;
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 16px 0;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

@font-face {
  font-family: 'Material Icons';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/materialicons/v140/flUhRq6tzZclQEJ-Vdg-IuiaDsNc.woff2) format('woff2');
}

.material-icons {
  font-family: 'Material Icons';
  font-weight: normal;
  font-style: normal;
  font-size: 24px;
  line-height: 1;
  letter-spacing: normal;
  text-transform: none;
  display: inline-block;
  white-space: nowrap;
  word-wrap: normal;
  direction: ltr;
  -webkit-font-feature-settings: 'liga';
  -webkit-font-smoothing: antialiased;
}
</style>