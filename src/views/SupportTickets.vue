<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router'; // Import useRoute
import { get, post, put } from '@/services/api'; // Assuming these services are correctly configured
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import Badge from '../components/ui/Badge.vue';
import Loader from '@/components/Loader.vue';
import RichTextEditor from '../components/common/RichTextEditor.vue';
import HtmlContent from '../components/common/HtmlContent.vue';

// Types for our tickets
interface Ticket {
  id: number;
  title: string;
  status: 'Open' | 'Reopened' | 'Resolved' | 'Closed' | 'Pending';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  created: string;
  modified: string;
  submitter_email: string;
  assigned_to?: string;
  queue?: {
    id: number;
    title: string;
  };
  associated_service?: any; // Define more strictly if possible
}

interface UserRepresentation {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

interface FollowUpAttachment {
  id: number;
  file: string;
  filename: string;
  mime_type: string;
  size: number;
}

interface FollowUp {
  id: number;
  ticket: number;
  title: string;
  comment: string;
  date: string;
  user: UserRepresentation | null;
  public: boolean;
  followupattachment_set: FollowUpAttachment[];
}

// API state
const tickets = ref<Ticket[]>([]);
const isLoading = ref(true);
const apiError = ref(false);
const selectedTicket = ref<Ticket | null>(null);
const ticketFollowUps = ref<FollowUp[]>([]);

// New ticket/reply state
const newTicketDialog = ref(false);
const newReplyDialog = ref(false);
const newTicketTitle = ref('');
const newTicketDescription = ref('');
const newTicketPriority = ref<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
const newTicketQueueId = ref<number | null>(null);
const newTicketAttachment = ref<File | null>(null);
const newTicketAssociatedServiceId = ref<number | null>(null);
const newReplyComment = ref('');
const newReplyStatus = ref<number | null>(null);

const OPEN_STATUS_NUMERIC = 1;
const RESOLVED_STATUS_NUMERIC = 3;
const CLOSED_STATUS_NUMERIC = 4;
const PENDING_STATUS_NUMERIC = 7;

const newReplyAttachment = ref<File | null>(null);
const newAttachment = ref<File | null>(null);

interface UserProductService {
  id: number;
  name: string | null;
  product_domain: string | null;
}
const queuesList = ref<{ id: number; title: string }[]>([]);
const userProductServices = ref<UserProductService[]>([]);

// Filter and search controls
const statusFilter = ref('all');
const searchQuery = ref('');
const awaitingApi = ref(false);

// Pagination state
const currentPage = ref(1);
const totalTickets = ref(0);
const itemsPerPage = ref(10);

// Sorting state
const sortOrder = ref('-created');
const sortOptions = [
  { label: 'Newest First', value: '-created' },
  { label: 'Oldest First', value: 'created' },
  { label: 'Priority (High to Low)', value: 'priority' },
  { label: 'Priority (Low to High)', value: '-priority' },
  { label: 'Status', value: 'status' },
  { label: 'Title (A-Z)', value: 'title' },
];

const replyStatusOptions = [
  { label: 'Keep Open / Reopen', value: OPEN_STATUS_NUMERIC },
];

// Simple modal state and function
const showModal = ref(false);
const modalMessage = ref('');

const showInfoModal = (message: string) => {
  modalMessage.value = message;
  showModal.value = true;
};

// Format date helper
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'Invalid Date';
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

const uploadNewAttachmentToTicket = async (ticketId: number) => {
  if (!newAttachment.value) return;
  try {
    awaitingApi.value = true;
    const formData = new FormData();
    formData.append('file', newAttachment.value);
    await post(`helpdesk/api/user/tickets/${ticketId}/upload_attachment/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    await fetchFollowUps(ticketId);
    newAttachment.value = null;
    showInfoModal('Attachment uploaded successfully.');
  } catch (error: any) {
    console.error('Failed to upload attachment:', error);
    showInfoModal('Failed to upload attachment. Please try again.');
  } finally {
    awaitingApi.value = false;
  }
};

const handleFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files && input.files.length > 0) {
    newAttachment.value = input.files[0];
  }
};

const handleReplyFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  newReplyAttachment.value = input.files && input.files.length > 0 ? input.files[0] : null;
};

const handleNewTicketFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  newTicketAttachment.value = input.files && input.files.length > 0 ? input.files[0] : null;
};

const fetchUserProductServices = async () => {
  try {
    const response = await get('api/product-list/');
    userProductServices.value = Array.isArray(response) ? response : [];
  } catch (error) {
    console.error('Failed to fetch user products/services:', error);
    userProductServices.value = [];
  }
};

const getNumericStatusForApi = (statusString: string): string => {
  switch (statusString.toLowerCase()) {
    case 'open': return '1,2';
    case 'pending': return '7';
    case 'resolved': return '3';
    case 'closed': return '4';
    default: return '';
  }
};

const fetchTickets = async () => {
  try {
    isLoading.value = true;
    apiError.value = false;
    const params = new URLSearchParams();
    params.append('page', currentPage.value.toString());
    params.append('page_size', itemsPerPage.value.toString());
    params.append('ordering', sortOrder.value);
    if (searchQuery.value) params.append('search', searchQuery.value);
    if (statusFilter.value !== 'all') {
      const numericStatus = getNumericStatusForApi(statusFilter.value);
      if (numericStatus) params.append('status', numericStatus);
    }
    const getResponse = await get(`helpdesk/api/user/tickets/?${params.toString()}`);
    tickets.value = getResponse.results || [];
    totalTickets.value = getResponse.count || 0;
  } catch (error) {
    console.error('Failed to fetch tickets:', error);
    apiError.value = true;
    tickets.value = [];
    totalTickets.value = 0;
  } finally {
    isLoading.value = false;
  }
};

const fetchSpecificTicketAndFollowUps = async (ticketId: number) => {
  try {
    isLoading.value = true;
    apiError.value = false;
    const ticketResponse = await get(`helpdesk/api/user/tickets/${ticketId}/`);
    selectedTicket.value = ticketResponse;
    await fetchFollowUps(ticketId);
  } catch (error) {
    console.error(`Failed to fetch ticket ${ticketId}:`, error);
    apiError.value = true;
    selectedTicket.value = null;
    // Optionally, redirect or show a specific error message
    showInfoModal(`Could not load ticket #${ticketId}. It may not exist or you may not have permission to view it.`);
  } finally {
    isLoading.value = false;
  }
};

const fetchAndSetQueues = async () => {
  try {
    // This endpoint should fetch all available queues for the 'New Ticket' dialog.
        const response = await get('helpdesk/api/queues/');

    queuesList.value = Array.isArray(response) ? response : [];
    if (queuesList.value.length > 0 && newTicketQueueId.value === null) {
      newTicketQueueId.value = queuesList.value[0].id;
    }
  } catch (error) {
    console.error('Failed to fetch queues:', error);
    apiError.value = true;
    queuesList.value = [];
    if (tickets.value.length > 0) {
      const uniqueQueues = new Map<number, { id: number; title: string }>();
      tickets.value.forEach(ticket => {
        if (ticket.queue && typeof ticket.queue === 'object' && ticket.queue.id && ticket.queue.title) {
          if (!uniqueQueues.has(ticket.queue.id)) {
            uniqueQueues.set(ticket.queue.id, { id: ticket.queue.id, title: ticket.queue.title });
          }
        }
      });
      queuesList.value = Array.from(uniqueQueues.values());
      if (queuesList.value.length > 0 && newTicketQueueId.value === null) {
        newTicketQueueId.value = queuesList.value[0].id;
      }
    }
  }
};

const fetchFollowUps = async (ticketId: number) => {
  try {
    const getResponse = await get(`helpdesk/api/user/tickets/${ticketId}/followups/`);
    const response = getResponse.results;
    ticketFollowUps.value = Array.isArray(response) ? response : [];
  } catch (error) {
    console.error(`Failed to fetch follow-ups for ticket ${ticketId}:`, error);
    ticketFollowUps.value = [];
  }
};

const totalPages = computed(() => Math.ceil(totalTickets.value / itemsPerPage.value));

const viewTicket = async (ticket: Ticket) => {
  selectedTicket.value = ticket;
  await fetchFollowUps(ticket.id);
};

const backToList = async () => {
  selectedTicket.value = null;
  ticketFollowUps.value = [];
  await fetchTickets(); // Re-fetch the list
};

const createTicket = async () => {
  try {
    awaitingApi.value = true;
    if (!newTicketQueueId.value) {
      showInfoModal('Please select a department.');
      awaitingApi.value = false;
      return;
    }
    const priorityMap: { [key: string]: number } = { 'Critical': 1, 'High': 2, 'Medium': 3, 'Low': 4, 'Very Low': 5 };
    const ticketPriorityInt = priorityMap[newTicketPriority.value] || 3;
    const formData = new FormData();
    formData.append('title', newTicketTitle.value);
    formData.append('description', newTicketDescription.value);
    formData.append('priority', ticketPriorityInt.toString());
    formData.append('queue', newTicketQueueId.value.toString());
    if (newTicketAttachment.value) formData.append('attachments', newTicketAttachment.value);
    if (newTicketAssociatedServiceId.value !== null) formData.append('associated_service', newTicketAssociatedServiceId.value.toString());
    await post('helpdesk/api/user/tickets/', formData);
    newTicketDialog.value = false;
    newTicketTitle.value = '';
    newTicketDescription.value = '';
    newTicketPriority.value = 'Medium';
    newTicketQueueId.value = queuesList.value.length > 0 ? queuesList.value[0].id : null;
    newTicketAttachment.value = null;
    newTicketAssociatedServiceId.value = null;
    await fetchTickets();
    showInfoModal('Ticket created successfully! It may take a moment to appear.');
  } catch (error: any) {
    console.error('Failed to create ticket:', error.response ? error.response : error);
    showInfoModal('Failed to create ticket. Please try again.');
  } finally {
    awaitingApi.value = false;
  }
};

const submitReply = async () => {
  if (!selectedTicket.value) return;
  try {
    awaitingApi.value = true;
    const formData = new FormData();
    formData.append('ticket', selectedTicket.value.id.toString());
    formData.append('comment', newReplyComment.value);
    formData.append('public', 'true');
    if (newReplyAttachment.value) formData.append('attachments', newReplyAttachment.value);
    if (newReplyStatus.value !== null) formData.append('new_status', newReplyStatus.value.toString());
    await post(`helpdesk/api/user/tickets/${selectedTicket.value.id}/followups/`, formData);
    newReplyDialog.value = false;
    newReplyComment.value = '';
    newReplyAttachment.value = null;
    newReplyStatus.value = OPEN_STATUS_NUMERIC;
    await fetchFollowUps(selectedTicket.value.id);
    await fetchTickets();
    showInfoModal('Reply submitted successfully!');
  } catch (error: any) {
    console.error('Failed to submit reply:', error.response ? error.response : error);
    showInfoModal('Failed to submit reply. Please try again.');
  } finally {
    awaitingApi.value = false;
  }
};

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
    fetchTickets();
  }
};

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    fetchTickets();
  }
};

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--;
    fetchTickets();
  }
};

const handleSortChange = () => {
  currentPage.value = 1;
  fetchTickets();
};

const handleFilterOrSearchChange = () => {
  currentPage.value = 1;
  fetchTickets();
};

const route = useRoute();

onMounted(async () => {
  const routeTicketId = route.params.id as string | undefined;
  if (routeTicketId) {
    await fetchSpecificTicketAndFollowUps(Number(routeTicketId));
  } else {
    await fetchTickets();
  }
  await fetchUserProductServices();
  await fetchAndSetQueues();
});
</script>

<template>
  <div class="tickets-container">
    <Loader :isLoading="awaitingApi"/>

    <div v-if="showModal" class="dialog-overlay">
      <div class="dialog">
        <div class="dialog-header">
          <h3 class="dialog-title">Information</h3>
          <button @click="showModal = false" class="dialog-close material-icons">close</button>
        </div>
        <div class="dialog-content"><p>{{ modalMessage }}</p></div>
        <div class="dialog-actions">
          <button variant="primary" @click="showModal = false">OK</button>
        </div>
      </div>
    </div>

    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
    </div>

    <div class="tickets-content">
      <div class="header-section">
        <h1 class="header-title">Support Tickets</h1>
        <p class="header-subtitle">View and manage your support requests</p>
      </div>
      
      <div v-if="apiError && !selectedTicket" class="error-alert">
        <span class="error-icon material-icons">error</span>
        <div>
          <span class="error-title">Connection Issue:</span>
          <span class="error-message">Couldn't reach the API server. Please try again later.</span>
        </div>
      </div>
      
      <div v-else-if="!selectedTicket || (apiError && !selectedTicket)">
        <!-- Controls section -->
        <div class="controls-section">
          <div class="filter-buttons">
            <button @click="statusFilter = 'all'; handleFilterOrSearchChange()" :class="['filter-button', statusFilter === 'all' ? 'active' : '']">All</button>
            <button @click="statusFilter = 'open'; handleFilterOrSearchChange()" :class="['filter-button', statusFilter === 'open' ? 'active' : '']">Open</button>
            <button @click="statusFilter = 'pending'; handleFilterOrSearchChange()" :class="['filter-button', statusFilter === 'pending' ? 'active' : '']">Pending</button>
            <button @click="statusFilter = 'resolved'; handleFilterOrSearchChange()" :class="['filter-button', statusFilter === 'resolved' ? 'active' : '']">Resolved</button>
          </div>
          <div class="sort-container">
            <select v-model="sortOrder" @change="handleSortChange" class="sort-select">
              <option v-for="option in sortOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </div>
          <div class="search-container">
            <span class="search-icon material-icons">search</span>
            <input v-model="searchQuery" @input="handleFilterOrSearchChange" type="text" placeholder="Search tickets..." class="search-input"/>
          </div>
          <button variant="primary" @click="newTicketDialog = true" class="new-ticket-button">
            <span class="button-icon material-icons">add</span>New Ticket
          </button>
        </div>
        
        <div v-if="statusFilter !== 'all' || searchQuery" class="filter-summary">
          <span class="summary-label">Filters:</span>
          <span v-if="statusFilter !== 'all'" class="filter-tag">Status: {{ statusFilter }}<button @click="statusFilter = 'all'; handleFilterOrSearchChange()" class="tag-close material-icons">close</button></span>
          <span v-if="searchQuery" class="filter-tag">Search: "{{ searchQuery }}"<button @click="searchQuery = ''; handleFilterOrSearchChange()" class="tag-close material-icons">close</button></span>
          <button v-if="statusFilter !== 'all' || searchQuery" @click="statusFilter = 'all'; searchQuery = ''; handleFilterOrSearchChange()" class="clear-all">Clear all</button>
        </div>
        
        <div class="results-count">Showing {{ tickets.length }} of {{ totalTickets }} tickets. Page {{ currentPage }} of {{ totalPages }}</div>
        
        <Card class="ticket-list-card">
          <div class="ticket-list">
            <div v-for="ticket in tickets" :key="ticket.id" class="ticket-item" @click="viewTicket(ticket)">
              <div class="ticket-item-content">
                <div class="ticket-main-info">
                  <div class="ticket-id-badge">
                    <span class="ticket-id">ID: {{ ticket.id }}</span>
                    <Badge :variant="ticket.status === 'Open' ? 'error' : ticket.status === 'Pending' ? 'warning' : ticket.status === 'Resolved' ? 'success' : 'neutral'" size="sm">{{ ticket.status }}</Badge>
                    <Badge :variant="ticket.priority === 'High' ? 'error' : ticket.priority === 'Medium' ? 'warning' : 'neutral'" size="sm" v-if="ticket.priority !== 'Low'">{{ ticket.priority }}</Badge>
                  </div>
                  <h4 class="ticket-title">{{ ticket.title }}</h4>
                  <p class="ticket-description">{{ (ticket.description || '').substring(0, 100) }}{{ (ticket.description || '').length > 100 ? '...' : '' }}</p>
                  <div class="ticket-meta">
                    <div class="meta-item"><span class="meta-icon material-icons">event</span><span>Created: {{ formatDate(ticket.created) }}</span></div>
                    <div class="meta-item" v-if="ticket.assigned_to"><span class="meta-icon material-icons">person</span><span>Assigned to: {{ ticket.assigned_to }}</span></div>
                  </div>
                </div>
                <div class="ticket-actions"><span class="arrow-icon material-icons">chevron_right</span></div>
              </div>
            </div>
            <div v-if="tickets.length === 0 && !isLoading" class="empty-state">
              <span class="empty-icon material-icons">support</span>
<div class="text-center">

    <div class="relative w-80 h-40 drop-shadow-lg mx-auto">
      <div class="absolute top-0 left-56 w-8 h-8 bg-slate-100 rounded-full -translate-y-1/2 -translate-x-1/2"></div>
      <div class="absolute bottom-0 left-56 w-8 h-8 bg-slate-100 rounded-full translate-y-1/2 -translate-x-1/2"></div>
      
      <div class="w-full h-full flex">
        <div class="flex-grow h-full bg-white border-y-2 border-l-2 border-dashed border-gray-400 rounded-l-lg p-5 flex flex-col justify-between">
 
        
        </div>
        <div class="w-24 h-full bg-white border-y-2 border-r-2 border-dashed border-l-2 border-gray-400 rounded-r-lg flex items-center justify-center">
          <p class="transform -rotate-90 text-xl font-bold tracking-widest text-gray-500">TICKET</p>
        </div>
      </div>
    </div>

    <h3 class="mt-8 text-xl font-semibold text-slate-800">You have no tickets</h3>
    <p class="mt-1 text-slate-500">When you create or are assigned a ticket, it will show up here.</p>
    <button @click="statusFilter = 'all'; searchQuery = ''; handleFilterOrSearchChange(); newTicketDialog = true" class="mt-6 px-5 py-2 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75">
      Create a Ticket
    </button>

  </div>
              <p class="empty-message">Try adjusting your filters or create a new ticket</p>
            </div>
          </div>
        </Card>
        <div v-if="totalPages > 1" class="pagination-controls">
          <button @click="prevPage" :disabled="currentPage === 1" variant="outlined" size="sm">Previous</button>
          <span class="page-info">Page {{ currentPage }} of {{ totalPages }}</span>
          <button @click="nextPage" :disabled="currentPage === totalPages" variant="outlined" size="sm">Next</button>
        </div>
      </div>

      <div v-else class="ticket-detail-container">
        <div class="back-button-container">
          <button variant="text" size="sm" @click="backToList">
            <span class="button-content"><span class="back-icon material-icons">arrow_back</span>Back to tickets</span>
          </button>
        </div>
        
        <Card class="ticket-detail-card">
          <div class="ticket-header">
            <div class="ticket-header-content">
              <h2 class="ticket-title">{{ selectedTicket.title }}</h2>
              <div class="ticket-status">
                <Badge :variant="selectedTicket.status === 'Open' ? 'error' : selectedTicket.status === 'Pending' ? 'warning' : selectedTicket.status === 'Resolved' ? 'success' : 'neutral'" size="md">{{ selectedTicket.status }}</Badge>
                <Badge :variant="selectedTicket.priority === 'High' ? 'error' : selectedTicket.priority === 'Medium' ? 'warning' : 'neutral'" size="md" v-if="selectedTicket.priority !== 'Low'">{{ selectedTicket.priority }}</Badge>
              </div>
            </div>
            <div class="ticket-actions">
              <button variant="outlined" @click="newReplyDialog = true; newReplyStatus = OPEN_STATUS_NUMERIC" class="reply-button">
                <span class="button-icon material-icons">reply</span>Add Reply
              </button>
            </div>
          </div>

          <div class="attachment-section">
            <h3 class="section-title">Attachments</h3>
            <div class="attachment-list" v-if="ticketFollowUps.some(f => f.followupattachment_set && f.followupattachment_set.length > 0)">
              <div v-for="followup in ticketFollowUps.filter(f => f.followupattachment_set && f.followupattachment_set.length > 0)" :key="followup.id" class="followup-attachment-group mb-4">
                <div class="followup-header border-b pb-1 mb-2">
                  <span class="text-xs text-gray-500">Attachments from reply on: {{ formatDate(followup.date) }} by {{ followup.user ? ( (followup.user.first_name && followup.user.last_name ? `${followup.user.first_name} ${followup.user.last_name}` : followup.user.first_name) || followup.user.username || followup.user.email || 'Anonymous' ) : 'Support Team' }}</span>
                </div>
                <div class="pl-2">
                  <div v-for="attachment in followup.followupattachment_set" :key="attachment.id" class="attachment-item mb-1">
                    <a :href="attachment.file" target="_blank" class="attachment-link">
                      <span class="file-icon material-icons">description</span>
                      <span class="file-name">{{ attachment.filename }}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div class="attachment-controls">
              <label for="ticket-attachment" class="button outlined">
                <span class="button-icon material-icons">attach_file</span>Upload Attachment
              </label>
              <input type="file" id="ticket-attachment" @change="handleFileSelect" style="display: none">
              <button v-if="newAttachment" @click="uploadNewAttachmentToTicket(selectedTicket.id)" variant="primary" size="sm">Upload {{ newAttachment.name }}</button>
            </div>
            <div v-if="!ticketFollowUps.some(f => f.followupattachment_set && f.followupattachment_set.length > 0)" class="empty-state-small">No attachments found for this ticket.</div>
          </div>
          
          <div class="ticket-meta-grid">
            <div class="meta-item"><span class="meta-label">Ticket ID:</span><span class="meta-value">{{ selectedTicket.id }}</span></div>
            <div class="meta-item"><span class="meta-label">Created:</span><span class="meta-value">{{ formatDate(selectedTicket.created) }}</span></div>
            <div class="meta-item"><span class="meta-label">Last Updated:</span><span class="meta-value">{{ formatDate(selectedTicket.modified) }}</span></div>
            <div class="meta-item" v-if="selectedTicket.assigned_to"><span class="meta-label">Assigned To:</span><span class="meta-value">{{ selectedTicket.assigned_to }}</span></div>
          </div>
          
          <div class="description-section">
            <h3 class="section-title">Description</h3>
            <div class="description-text">
              <HtmlContent :content="selectedTicket.description" />
            </div>
          </div>

          <div class="followups-section">
            <h3 class="section-title">Conversation</h3>
            <div class="followup-list">
              <div class="followup-item original">
                <div class="followup-header"><span class="followup-user">{{ selectedTicket.submitter_email }}</span><span class="followup-date">{{ formatDate(selectedTicket.created) }}</span></div>
                <div class="followup-content">
                  <HtmlContent :content="selectedTicket.description" />
                </div>
              </div>
              <div v-for="followup in ticketFollowUps" :key="followup.id" class="followup-item" :class="{ staff: followup.user !== selectedTicket.submitter_email }">
                <div class="followup-header"><span class="followup-user">{{ followup.user ? ( (followup.user.first_name && followup.user.last_name ? `${followup.user.first_name} ${followup.user.last_name}` : followup.user.first_name) || followup.user.username || followup.user.email || 'Anonymous' ) : 'Support Team' }}</span><span class="followup-date">{{ formatDate(followup.date) }}</span></div>
                <div class="followup-content">
                  <HtmlContent :content="followup.comment" />
                </div>
                <div v-if="followup.followupattachment_set && followup.followupattachment_set.length > 0" class="followup-attachments">
                  <strong>Attachments:</strong>
                  <ul><li v-for="attachment in followup.followupattachment_set" :key="attachment.id"><a :href="attachment.file" target="_blank">{{ attachment.filename }}</a></li></ul>
                </div>
              </div>
            </div>
            <div v-if="ticketFollowUps.length === 0" class="empty-state-small">No conversation history for this ticket.</div>
          </div>
        </Card>
      </div>
    </div>

    <!-- New Ticket Dialog -->
    <div v-if="newTicketDialog" class="dialog-overlay">
      <div class="dialog">
        <div class="dialog-header">
          <h3 class="dialog-title">Create New Ticket</h3>
          <button @click="newTicketDialog = false" class="dialog-close material-icons">close</button>
        </div>
        <div class="dialog-content">
          <div class="form-group"><label class="form-label">Title</label><input v-model="newTicketTitle" type="text" class="form-input" placeholder="Brief description of your issue"/></div>
          <div class="form-group">
            <label class="form-label">Priority</label>
            <div class="priority-selector"><button v-for="priority in ['Low', 'Medium', 'High', 'Critical']" :key="priority" @click="newTicketPriority = priority" :class="['priority-option', newTicketPriority === priority ? 'selected' : '']">{{ priority }}</button></div>
          </div>
          <div class="form-group">
            <label class="form-label" for="new-ticket-queue">Department</label>
            <select id="new-ticket-queue" v-model="newTicketQueueId" class="form-input">
              <option :value="null" disabled>Select a department</option>
              <option v-for="queue in queuesList" :key="queue.id" :value="queue.id">{{ queue.title }}</option>
            </select>
            <p v-if="queuesList.length === 0" class="text-xs text-gray-500 mt-1">Loading departments... If this persists, no departments found.</p>
          </div>
          <div class="form-group">
            <label class="form-label" for="new-ticket-service">Associated Service (Optional)</label>
            <select id="new-ticket-service" v-model="newTicketAssociatedServiceId" class="form-input">
              <option :value="null">Select a service</option>
              <option v-for="service in userProductServices" :key="service.id" :value="service.id">{{ service.name || service.product_domain || `Service ID: ${service.id}` }}</option>
            </select>
            <p v-if="userProductServices.length === 0" class="text-xs text-gray-500 mt-1">No services found for your account.</p>
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <RichTextEditor
              v-model="newTicketDescription"
              placeholder="Please describe your issue in detail..."
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="new-ticket-attachment">Attachment (Optional)</label>
            <input type="file" id="new-ticket-attachment" @change="handleNewTicketFileSelect" class="form-input"/>
            <div v-if="newTicketAttachment" class="mt-2 text-sm">Selected: {{ newTicketAttachment.name }}<button @click="newTicketAttachment = null" class="ml-2 text-xs text-red-600 hover:text-red-800">Clear</button></div>
          </div>
        </div>
        <div class="dialog-actions">
          <button variant="text" @click="newTicketDialog = false">Cancel</button>
          <button variant="primary" @click="createTicket" :disabled="!newTicketTitle || !newTicketDescription || !newTicketQueueId">Create Ticket</button>
        </div>
      </div>
    </div>
    
    <!-- New Reply Dialog -->
    <div v-if="newReplyDialog" class="dialog-overlay">
      <div class="dialog">
        <div class="dialog-header">
          <h3 class="dialog-title">Add Reply</h3>
          <button @click="newReplyDialog = false" class="dialog-close material-icons">close</button>
        </div>
        <div class="dialog-content">
          <div class="form-group">
            <label class="form-label">Your Reply</label>
            <RichTextEditor
              v-model="newReplyComment"
              placeholder="Type your reply here..."
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="reply-status-user">Set Status To (Optional)</label>
            <select id="reply-status-user" v-model="newReplyStatus" class="form-input">
              <option v-for="option in replyStatusOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="reply-attachment">Attachment (Optional)</label>
            <input type="file" id="reply-attachment" @change="handleReplyFileSelect" class="form-input"/>
            <div v-if="newReplyAttachment" class="mt-2 text-sm">Selected: {{ newReplyAttachment.name }}<button @click="newReplyAttachment = null" class="ml-2 text-xs text-red-600 hover:text-red-800">Clear</button></div>
          </div>
        </div>
        <div class="dialog-actions">
          <button variant="text" @click="newReplyDialog = false">Cancel</button>
          <button variant="primary" @click="submitReply" :disabled="!newReplyComment">Submit Reply</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Main container styles */
.tickets-container {
  font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif;
  color: #202124;
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.note-button {
  background-color: #f0f7ff;
  border-color: #b3d7ff;
}

.followup-item.note {
  background: repeating-linear-gradient(135deg, #f5f5f5, #f5f5f5 10px, #e0e7ef 10px, #e0e7ef 20px);
  border-left: 4px solid #1976d2;
  box-shadow: 0 2px 8px rgba(25, 118, 210, 0.08);
  opacity: 0.95;
}

.note-badge {
  font-size: 0.8em;
  color: #666;
  margin-left: 8px;
  font-style: italic;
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

/* Header styles */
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

/* Error alert */
.error-alert {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: #fce8e6;
  border-radius: 4px;
  margin-bottom: 16px;
  color: #d93025;
}

.error-icon {
  font-size: 20px;
  margin-right: 12px;
}

.error-title {
  font-weight: 500;
  margin-right: 4px;
}

.error-message {
  font-size: 14px;
}

/* Controls section */
.controls-section {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
  align-items: center;
}

.filter-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-button {
  padding: 6px 12px;
  border-radius: 16px;
  font-size: 13px;
  font-weight: 500;
  background-color: #f1f3f4;
  color: #3c4043;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
}

.filter-button.active {
  background-color: #e8f0fe;
  color: #1967d2;
}

.search-container {
  position: relative;
  flex-grow: 1;
  min-width: 200px;
}

.sort-container {
  /* Styles for sort dropdown container */
}

.sort-select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #dadce0;
  font-size: 14px;
  background-color: white;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 18px;
  color: #5f6368;
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 40px;
  border-radius: 8px;
  border: 1px solid #dadce0;
  font-size: 14px;
  transition: border-color 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 2px #e8f0fe;
}

.new-ticket-button {
  margin-left: auto;
}

.button-icon {
  font-size: 18px;
  margin-right: 8px;
}

/* Filter summary */
.filter-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13px;
}

.summary-label {
  font-weight: 500;
  color: #5f6368;
}

.filter-tag {
  display: inline-flex;
  align-items: center;
  background-color: #e8f0fe;
  color: #1967d2;
  border-radius: 16px;
  padding: 4px 8px 4px 12px;
  font-size: 13px;
}

.tag-close {
  font-size: 16px;
  margin-left: 4px;
  background: none;
  border: none;
  cursor: pointer;
  color: inherit;
}

.clear-all {
  color: #1967d2;
  font-weight: 500;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}

/* Results count */
.results-count {
  font-size: 13px;
  color: #5f6368;
  margin-bottom: 8px;
}

/* Ticket list */
.ticket-list-card {
  padding: 0;
  overflow: hidden;
}

.ticket-list {
  display: flex;
  flex-direction: column;
}

.ticket-item {
  padding: 16px 24px;
  cursor: pointer;
  transition: background-color 0.2s;
  border-bottom: 1px solid #f1f3f4;
}

.ticket-item:last-child {
  border-bottom: none;
}

.ticket-item:hover {
  background-color: #f8f9fa;
}

.ticket-item-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.ticket-main-info {
  flex-grow: 1;
}

.ticket-id-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.ticket-id {
  font-size: 12px;
  color: #5f6368;
}

.ticket-title {
  font-size: 16px;
  font-weight: 500;
  margin: 0 0 8px 0;
  color: #202124;
}

.ticket-description {
  font-size: 14px;
  color: #5f6368;
  margin: 0 0 12px 0;
  line-height: 1.4;
}

.ticket-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
  color: #5f6368;
}

.meta-item {
  display: flex;
  align-items: center;
}

.meta-icon {
  font-size: 16px;
  margin-right: 6px;
}

.ticket-actions {
  display: flex;
  align-items: center;
  margin-left: 16px;
}

.arrow-icon {
  font-size: 20px;
  color: #5f6368;
}

/* Empty state */
.empty-state {
  padding: 40px 16px;
  text-align: center;
}

.empty-state-small {
  text-align: center;
  color: #5f6368;
  font-size: 14px;
  padding: 16px;
}

.empty-icon {
  font-size: 48px;
  color: #dadce0;
  margin-bottom: 16px;
}

.empty-title {
  font-size: 16px;
  font-weight: 500;
  color: #202124;
  margin: 0 0 8px 0;
}

.empty-message {
  font-size: 14px;
  color: #5f6368;
  margin: 0 0 16px 0;
}

.empty-action {
  padding: 8px 16px;
  background-color: #1967d2;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
}

.empty-action:hover {
  background-color: #174ea6;
}

/* Ticket detail view */
.back-button-container {
  margin-bottom: 16px;
}

.button-content {
  display: flex;
  align-items: center;
}

.back-icon {
  font-size: 18px;
  margin-right: 8px;
}

/* Ticket Detail Container - Fix scrolling */
.ticket-detail-container {
  height: 100%;
  overflow-y: auto;
  padding-bottom: 24px;
}

.ticket-detail-card {
  padding: 24px;
  margin-bottom: 16px;
}

.ticket-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e0e0e0;
}

.ticket-header-content {
  flex-grow: 1;
}

.ticket-title {
  font-size: 22px;
  font-weight: 400;
  margin: 0 0 8px 0;
}

.ticket-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ticket-actions {
  margin-left: 16px;
}

.reply-button {
  display: flex;
  align-items: center;
}

.ticket-meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}

.meta-item {
  display: flex;
  flex-direction: column;
}

.meta-label {
  font-size: 12px;
  color: #5f6368;
}

.meta-value {
  font-size: 14px;
  color: #202124;
  font-weight: 500;
}

.description-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #202124;
  margin: 0 0 12px 0;
}

.description-text {
  font-size: 14px;
  color: #5f6368;
  line-height: 1.5;
  margin: 0;
  white-space: pre-line;
}

/* Follow-ups section */
.followups-section {
  margin-top: 32px;
}

.followup-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.followup-item {
  padding: 16px;
  border-radius: 8px;
  background-color: #f8f9fa;
}

.followup-item.original {
  background-color: #e8f0fe;
  border-left: 4px solid #1967d2;
}

.followup-item.staff {
  background-color: #fef7e0;
  border-left: 4px solid #f9ab00;
}

.followup-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
}

.followup-user {
  font-weight: 500;
  color: #202124;
}

.followup-date {
  color: #5f6368;
}

.followup-content {
  font-size: 14px;
  color: #202124;
  line-height: 1.5;
  white-space: pre-line;
}

/* Dialog styles */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.dialog {
  background-color: white;
  border-radius: 8px;
  width: 100%;
  max-width: 600px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.dialog-title {
  font-size: 18px;
  font-weight: 500;
  margin: 0;
}

.dialog-close {
  font-size: 20px;
  background: none;
  border: none;
  cursor: pointer;
  color: #5f6368;
}

.dialog-content {
  padding: 24px;
  overflow-y: auto;
  flex-grow: 1;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #202124;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 8px 12px;
  border-radius: 4px;
  border: 1px solid #dadce0;
  font-size: 14px;
}

.form-input:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 2px #e8f0fe;
}

.form-textarea {
  width: 100%;
  padding: 12px;
  border-radius: 4px;
  border: 1px solid #dadce0;
  font-size: 14px;
  resize: vertical;
  min-height: 120px;
}

.form-textarea:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 2px #e8f0fe;
}

.priority-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.priority-option {
  padding: 8px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  background: none;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.priority-option.selected {
  border-color: #1967d2;
  background-color: #e8f0fe;
  color: #1967d2;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
  gap: 8px;
  flex-shrink: 0;
}

/* User Selection */
.selected-user-display {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background-color: #e8f0fe;
    border: 1px solid #1967d2;
    border-radius: 4px;
    font-size: 14px;
    color: #174ea6;
}

.clear-user-button {
    background: none;
    border: none;
    cursor: pointer;
    font-size: 18px;
    color: #1967d2;
}

.user-list-loading, .user-list-empty {
    padding: 12px;
    font-size: 14px;
    color: #5f6368;
    text-align: center;
}

.user-list {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid #dadce0;
  border-radius: 4px;
  margin-top: 8px;
  background: #fff;
  position: absolute;
  width: 100%;
  z-index: 2000;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.user-list-item {
    padding: 10px 12px;
    cursor: pointer;
    border-bottom: 1px solid #f1f3f4;
}

.user-list-item:last-child {
    border-bottom: none;
}

.user-list-item:hover {
    background-color: #f8f9fa;
}

.user-info {
    display: flex;
    flex-direction: column;
}

.user-name {
    font-weight: 500;
    font-size: 14px;
}

.user-email {
    font-size: 12px;
    color: #5f6368;
}

.attachment-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #e0e0e0;
}

.attachment-controls {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 16px;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attachment-item {
  display: flex;
  align-items: center;
  padding: 8px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.attachment-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: inherit;
  flex-grow: 1;
}

.file-icon {
  margin-right: 8px;
  color: #5f6368;
}

.file-name {
  font-size: 14px;
}

.loading-text {
  margin-top: 16px;
  color: #5f6368;
}

.empty-secondary-action {
  margin-top: 8px;
}

.followup-attachments {
  margin-top: 12px;
  border-top: 1px dashed #e0e0e0;
  padding-top: 12px;
}

.followup-attachments ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.followup-attachments li {
  margin-bottom: 4px;
}

.followup-attachments a {
  display: inline-flex;
  align-items: center;
  color: #1967d2;
  text-decoration: none;
  font-size: 13px;
}

.followup-attachments a:hover {
  text-decoration: underline;
}

.file-size {
  font-size: 12px;
  color: #5f6368;
  margin-left: 4px;
}

.attachment-preview {
  display: flex;
  align-items: center;
  margin-top: 8px;
  padding: 8px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
}

.page-info {
  font-size: 14px;
  color: #5f6368;
}

.followup-item.staff-reply {
  background-color: #f0f7ff;
  border-left: 4px solid #4285f4;
}

.followup-item.note {
  background-color: #fff8e1;
  border-left: 4px solid #ffb300;
}

.followup-item.user-reply {
  background-color: #f5f5f5;
  border-left: 4px solid #9e9e9e;
}

.followup-item.original {
  background-color: #a8bac5;
  border-left: 4px solid #1967d2;
  color: white;
  font-weight: 500;
}

.followup-item.staff-reply {
  background-color: #f0f7ff;
  border-left: 4px solid #4285f4;
}

.followup-item.note {
  background-color: #fff8e1;
  border-left: 4px solid #ffb300;
}

.followup-item.user-reply {
  background-color: #f5f5f5;
  border-left: 4px solid #9e9e9e;
}

.staff-label {
  display: inline-block;
  background-color: #f68702;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.75rem;
  margin-left: 8px;
}

.note-badge {
  display: inline-block;
  background-color: #ffb300;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.75rem;
  margin-left: 8px;
}

.followup-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  align-items: center;
}

.followup-user {
  font-weight: 500;
  color: #202124;
  display: flex;
  align-items: center;
}

.followup-date {
  color: #5f6368;
}

/* Fullscreen dialog overlay and content */
.dialog-fullscreen {
  align-items: flex-start;
  z-index: 2000;
}

.dialog-fullscreen-content {
  width: 90vw;
  max-width: 90vw;
  height: 90vh;
  max-height: 90vh;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  margin: 5vh auto;
  display: flex;
  flex-direction: column;
}

/* Scrollbar styling for webkit browsers */
.dialog-content::-webkit-scrollbar {
  width: 8px;
}

.dialog-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.dialog-content::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.dialog-content::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* Scrollbar styling for Firefox */
.dialog-content {
  scrollbar-width: thin;
  scrollbar-color: #c1c1c1 #f1f1f1;
}

/* Material Icons fallback */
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

/* Responsive adjustments */
@media (max-width: 768px) {
  .tickets-container {
    padding: 16px;
  }
  
  .controls-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-buttons {
    justify-content: center;
  }
  
  .new-ticket-button {
    margin-left: 0;
  }
  
  .ticket-header {
    flex-direction: column;
    gap: 16px;
  }
  
  .ticket-actions {
    margin-left: 0;
    align-self: flex-start;
  }
  
  .dialog-fullscreen-content {
    width: 95vw;
    height: 95vh;
    margin: 2.5vh auto;
  }
}
</style>
