<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { get, post, put } from '@/services/api';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';
import Badge from '../components/ui/Badge.vue';
import Loader from '@/components/admin/components/Loader.vue';
import { useRouter } from 'vue-router';
import { useTimeTracking } from '@/composables/useTimeTracking';
import { useTicketPresence } from '@/composables/useTicketPresence';
import { ClockIcon, UserGroupIcon, DocumentTextIcon, ArrowPathIcon } from '@heroicons/vue/24/outline';
import RichTextEditor from '@/components/common/RichTextEditor.vue';
import HtmlContent from '@/components/common/HtmlContent.vue';

interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
}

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
}

interface UserRepresentation {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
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
  associated_service: {
    id: number;
    name: string;
    product_domain: string;
  } | null;
  is_note: boolean;
}

interface FollowUpAttachment {
  id: number;
  file: string;
  filename: string;
  mime_type: string;
  size: number;
}

// API state
const tickets = ref<Ticket[]>([]);
const isLoading = ref(true);
const apiError = ref(false);
const selectedTicket = ref<Ticket | null>(null);
const ticketFollowUps = ref<FollowUp[]>([]);

// Dialogs state
const newTicketDialog = ref(false);
const newReplyDialog = ref(false);
const newNoteDialog = ref(false);

// Form state
const newTicketTitle = ref('');
const newTicketDescription = ref('');
const newTicketPriority = ref<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
const newTicketQueueId = ref<number | null>(null);
const newTicketAttachment = ref<File | null>(null);
const newReplyComment = ref('');
const newNoteComment = ref('');
const newReplyAttachment = ref<File | null>(null);
const newNoteAttachment = ref<File | null>(null);
const newReplyStatus = ref<number | null>(null);

// User management
const users = ref<User[]>([]);
const loadingUsers = ref(true);
const userSearchQuery = ref('');
const newTicketSubmitterEmail = ref('');
const selectedUserName = ref('');

// Time tracking and presence (initialized when ticket is selected)
let timeTracking: ReturnType<typeof useTimeTracking> | null = null;
let presenceTracking: ReturnType<typeof useTicketPresence> | null = null;
const isTrackingTime = ref(false);
const elapsedTime = ref('00:00:00');
const totalTimeSpent = ref('00:00:00');
const activeStaffMembers = ref<any[]>([]);
const showPresenceWarning = ref(false);

// Activity log
interface Activity {
  id: number;
  action_type: string;
  action_display: string;
  description: string;
  timestamp: string;
  staff: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  } | null;
  metadata: any;
}
const activities = ref<Activity[]>([]);
const loadingActivities = ref(false);
const showActivityLog = ref(false);

// Ticket merging
const showMergeDialog = ref(false);
const selectedTicketsForMerge = ref<number[]>([]);
const mergeTargetTicketId = ref<number | null>(null);
const mergingTickets = ref(false);

// Filter and search
const statusFilter = ref('all');
const searchQuery = ref('');
const awaitingApi = ref(false);

// Pagination
const currentPage = ref(1);
const totalTickets = ref(0);
const itemsPerPage = ref(10);
const sortOrder = ref('-created');

// Status constants
const OPEN_STATUS_NUMERIC = 1;
const REOPENED_STATUS_NUMERIC = 2;
const RESOLVED_STATUS_NUMERIC = 3;
const CLOSED_STATUS_NUMERIC = 4;
const PENDING_STATUS_NUMERIC = 7;

const queuesList = ref<{ id: number; title: string }[]>([]);
const newAttachment = ref<File | null>(null);

const sortOptions = [
  { label: 'Newest First', value: '-created' },
  { label: 'Oldest First', value: 'created' },
  { label: 'Priority (High to Low)', value: 'priority' },
  { label: 'Priority (Low to High)', value: '-priority' },
  { label: 'Status', value: 'status' },
  { label: 'Title (A-Z)', value: 'title' },
  { label: 'ID (Ascending)', value: 'id' },
  { label: 'ID (Descending)', value: '-id' },
];

const replyStatusOptions = [
  { label: 'Pending', value: PENDING_STATUS_NUMERIC },
  { label: 'Open', value: OPEN_STATUS_NUMERIC },
  { label: 'Resolved', value: RESOLVED_STATUS_NUMERIC },
  { label: 'Closed', value: CLOSED_STATUS_NUMERIC },
];

const router = useRouter();

// Computed properties
const filteredUsers = computed(() => {
  // Ensure users.value is always an array
  const userList = Array.isArray(users.value) ? users.value : [];
  if (!userSearchQuery.value) return userList;
  const query = userSearchQuery.value.toLowerCase();
  return userList.filter(user =>
    user.username?.toLowerCase().includes(query) ||
    user.email?.toLowerCase().includes(query) ||
    user.first_name?.toLowerCase().includes(query) ||
    user.last_name?.toLowerCase().includes(query)
  );
});

const totalPages = computed(() => {
  if (totalTickets.value === 0 || itemsPerPage.value === 0) return 0;
  return Math.ceil(totalTickets.value / itemsPerPage.value);
});

// Helper functions
const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    console.warn('Invalid date string received by formatDate:', dateString);
    return 'Invalid Date';
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getAgeColorClass = (createdDateString: string) => {
  if (!createdDateString) return '';
  const createdDate = new Date(createdDateString);
  const now = new Date();
  const diffInMilliseconds = now.getTime() - createdDate.getTime();
  const diffInHours = diffInMilliseconds / (1000 * 60 * 60);

  if (diffInHours < 3) return 'bg-green-500';
  if (diffInHours >= 3 && diffInHours < 4) return 'bg-orange-500';
  return 'bg-red-500';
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

// Modal functions
const showModal = ref(false);
const modalMessage = ref('');
const modalTimeout = ref<NodeJS.Timeout | null>(null);

const showInfoModal = (message: string, autoClose = true) => {
  modalMessage.value = message;
  showModal.value = true;
  // Focus the close button after modal opens
  setTimeout(() => {
    const closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) closeBtn.focus();
  }, 100);
  // Auto-close modal after 2.5s if enabled
  if (autoClose) {
    if (modalTimeout.value) clearTimeout(modalTimeout.value);
    modalTimeout.value = setTimeout(() => {
      closeModal();
    }, 2500);
  }
};

const closeModal = () => {
  showModal.value = false;
  modalMessage.value = '';
  if (modalTimeout.value) {
    clearTimeout(modalTimeout.value);
    modalTimeout.value = null;
  }
};

// Keyboard accessibility: close modal on Escape
const handleKeydown = (event: KeyboardEvent) => {
  if (showModal.value && event.key === 'Escape') {
    closeModal();
  }
};
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', handleKeydown);
}

// File handling
const handleFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (input.files && input.files.length > 0) {
    newAttachment.value = input.files[0];
  }
};

const handleReplyFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  newReplyAttachment.value = input.files?.[0] || null;
};

const handleNoteFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  newNoteAttachment.value = input.files?.[0] || null;
};

const handleNewTicketFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  newTicketAttachment.value = input.files?.[0] || null;
};

// API functions
const fetchTickets = async () => {
  try {
    isLoading.value = true;
    apiError.value = false;

    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      page_size: itemsPerPage.value.toString(),
      ordering: sortOrder.value,
      ...(searchQuery.value && { search: searchQuery.value }),
      ...(statusFilter.value !== 'all' && { status: getNumericStatusForApi(statusFilter.value) })
    });

    const getResponse = await get(`helpdesk/api/staff/tickets/?${params.toString()}`);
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

const formatUserName = (user: UserRepresentation) => {
  if (user.first_name && user.last_name) {
    return `${user.first_name} ${user.last_name}`;
  }
  return user.username || user.email || 'Anonymous';
};

const fetchUsers = async () => {
  try {
    loadingUsers.value = true;
    const response = await get('api/users/');
    // Ensure we always set an array
    if (Array.isArray(response)) {
      users.value = response;
    } else if (response && Array.isArray(response.users)) {
      // UserManagementView returns { users: [...], total_count: ..., can_invite_users: ... }
      users.value = response.users;
    } else if (response && Array.isArray(response.results)) {
      users.value = response.results;
    } else {
      console.warn('Unexpected users API response format:', response);
      users.value = [];
    }
  } catch (error) {
    console.error('Failed to fetch users:', error);
    showInfoModal('Could not load the user list. You may not be able to create a ticket.');
    users.value = [];
  } finally {
    loadingUsers.value = false;
  }
};

const fetchAndSetQueues = async () => {
  try {
    const response = await get('helpdesk/api/queues/');
    // If the API returns { results: [...] }
    const queues = Array.isArray(response.results) ? response.results : response;
    queuesList.value = queues.map((q: any) => ({ id: q.id, title: q.title }));
    if (queuesList.value.length > 0 && !newTicketQueueId.value) {
      newTicketQueueId.value = queuesList.value[0].id;
    }
  } catch (error) {
    console.error('Failed to fetch queues:', error);
    queuesList.value = [];
  }
};

const fetchFollowUps = async (ticketId: number) => {
  try {
    const getResponse = await get(`helpdesk/api/staff/tickets/${ticketId}/followups/`);
    ticketFollowUps.value = Array.isArray(getResponse.results) ? getResponse.results : [];
  } catch (error) {
    console.error(`Failed to fetch follow-ups for ticket ${ticketId}:`, error);
    ticketFollowUps.value = [];
  }
};

const uploadAttachment = async (ticketId: number) => {
  if (!newAttachment.value) return;
  
  try {
    awaitingApi.value = true;
    const formData = new FormData();
    formData.append('file', newAttachment.value);
    
    await post(`helpdesk/api/staff/tickets/${ticketId}/upload_attachment/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    await fetchFollowUps(ticketId);
    newAttachment.value = null;
  } catch (error) {
    console.error('Failed to upload attachment:', error);
    showInfoModal('Failed to upload attachment. Please try again.');
  } finally {
    awaitingApi.value = false;
  }
};

// User selection
const selectUser = (user: User) => {
  newTicketSubmitterEmail.value = user.email;
  const fullName = (user.first_name && user.last_name) 
    ? `${user.first_name} ${user.last_name}` 
    : user.username;
  selectedUserName.value = `${fullName} (${user.email})`;
  userSearchQuery.value = '';
};

const clearSelectedUser = () => {
  newTicketSubmitterEmail.value = '';
  selectedUserName.value = '';
};

// Ticket operations
const viewTicket = async (ticket: Ticket) => {
  selectedTicket.value = ticket;
  await fetchFollowUps(ticket.id);

  // Initialize time tracking and presence for this ticket
  initializeTicketTracking(ticket.id);

  // Load activity log
  await fetchActivities(ticket.id);
};

const backToList = () => {
  // Clean up tracking before leaving
  cleanupTicketTracking();

  selectedTicket.value = null;
  ticketFollowUps.value = [];
  activities.value = [];
  showActivityLog.value = false;
};

const createTicket = async () => {
  try {
    awaitingApi.value = true;
    
    if (!newTicketQueueId.value || !newTicketSubmitterEmail.value) {
      showInfoModal(newTicketQueueId.value ? 'Please select a user for the ticket.' : 'Please select a department.');
      return;
    }

    const priorityMap = {
      'Critical': 1,
      'High': 2,
      'Medium': 3,
      'Low': 4,
    };
    const ticketPriorityInt = priorityMap[newTicketPriority.value] || 3;

    const formData = new FormData();
    formData.append('title', newTicketTitle.value);
    formData.append('description', newTicketDescription.value);
    formData.append('priority', ticketPriorityInt.toString());
    formData.append('queue', newTicketQueueId.value.toString());
    formData.append('submitter_email', newTicketSubmitterEmail.value);

    if (newTicketAttachment.value) {
      formData.append('attachments', newTicketAttachment.value);
    }

    await post('helpdesk/api/staff/tickets/', formData);
    
    newTicketDialog.value = false;
    newTicketTitle.value = '';
    newTicketDescription.value = '';
    newTicketPriority.value = 'Medium';
    newTicketQueueId.value = queuesList.value.length > 0 ? queuesList.value[0].id : null;
    newTicketAttachment.value = null;
    clearSelectedUser();
    
    await fetchTickets();
    showInfoModal('Ticket created successfully!');
  } catch (error) {
    console.error('Failed to create ticket:', error);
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

    if (newReplyAttachment.value) {
      formData.append('attachments', newReplyAttachment.value);
    }

    if (newReplyStatus.value !== null) {
      formData.append('new_status', newReplyStatus.value.toString());
    }

    await post(`helpdesk/api/staff/tickets/${selectedTicket.value.id}/followups/`, formData);
    
    newReplyDialog.value = false;
    newReplyComment.value = '';
    newReplyAttachment.value = null;
    newReplyStatus.value = PENDING_STATUS_NUMERIC;
    
    await fetchFollowUps(selectedTicket.value.id);
    await fetchTickets();
    showInfoModal('Reply submitted successfully!');
  } catch (error) {
    console.error('Failed to submit reply:', error.response ? error.response : error);
    showInfoModal('Failed to submit reply. Please try again.');
  } finally {
    awaitingApi.value = false;
  }
};

const submitNote = async () => {
  if (!selectedTicket.value) return;
  try {
    const formData = new FormData();
    formData.append('ticket', selectedTicket.value.id.toString());
    formData.append('comment', newNoteComment.value);
    formData.append('is_note', 'true');
    if (newNoteAttachment.value) {
      formData.append('attachments', newNoteAttachment.value);
    }
     await post(`helpdesk/api/staff/tickets/${selectedTicket.value.id}/followups/`, formData);
    showInfoModal('Note added successfully!');
    newNoteComment.value = '';
    newNoteAttachment.value = null;
    await fetchFollowUps(selectedTicket.value.id);
  } catch (error) {
    showInfoModal('Failed to add note. Please try again.');
  }
};

// Pagination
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

// Event handlers
const handleSortChange = () => {
  currentPage.value = 1;
  fetchTickets();
};

const handleFilterOrSearchChange = () => {
  currentPage.value = 1;
  fetchTickets();
};

// Watchers
watch(newTicketDialog, (isOpening) => {
  if (isOpening && users.value.length === 0) {
    fetchUsers();
  }
});

// Time tracking and presence functions
const initializeTicketTracking = (ticketId: number) => {
  // Initialize time tracking
  timeTracking = useTimeTracking(ticketId);
  isTrackingTime.value = timeTracking.isTracking.value;
  elapsedTime.value = timeTracking.formattedElapsedTime.value;
  totalTimeSpent.value = timeTracking.formattedTotalTime.value;

  // Load total time spent
  timeTracking.loadTotalTime();

  // Watch for changes
  watch(() => timeTracking?.isTracking.value, (val) => {
    isTrackingTime.value = val || false;
  });
  watch(() => timeTracking?.formattedElapsedTime.value, (val) => {
    elapsedTime.value = val || '00:00:00';
  });
  watch(() => timeTracking?.formattedTotalTime.value, (val) => {
    totalTimeSpent.value = val || '00:00:00';
  });

  // Initialize presence tracking
  presenceTracking = useTicketPresence(ticketId);
  presenceTracking.startTracking();

  // Watch for other staff members
  watch(() => presenceTracking?.otherStaff.value, (staff) => {
    activeStaffMembers.value = staff || [];
    showPresenceWarning.value = (staff?.length || 0) > 0;
  }, { immediate: true });
};

const cleanupTicketTracking = () => {
  // Stop time tracking if active
  if (timeTracking?.isTracking.value) {
    timeTracking.stopTracking('Auto-stopped on navigation');
  }

  // Stop presence tracking
  if (presenceTracking) {
    presenceTracking.stopTracking();
  }

  // Reset state
  timeTracking = null;
  presenceTracking = null;
  isTrackingTime.value = false;
  elapsedTime.value = '00:00:00';
  activeStaffMembers.value = [];
  showPresenceWarning.value = false;
};

const startTimeTracking = async () => {
  if (timeTracking) {
    await timeTracking.startTracking();
  }
};

const stopTimeTracking = async () => {
  if (timeTracking) {
    await timeTracking.stopTracking();
    // Reload total time
    await timeTracking.loadTotalTime();
  }
};

// Activity log functions
const fetchActivities = async (ticketId: number) => {
  try {
    loadingActivities.value = true;
    const response = await get(`helpdesk/api/staff/tickets/${ticketId}/activities/`, { requiresAuth: true });
    activities.value = response.activities || [];
  } catch (error) {
    console.error('Failed to fetch activities:', error);
    activities.value = [];
  } finally {
    loadingActivities.value = false;
  }
};

const toggleActivityLog = () => {
  showActivityLog.value = !showActivityLog.value;
};

const getActivityIcon = (actionType: string) => {
  const icons: Record<string, any> = {
    'created': DocumentTextIcon,
    'status_changed': ArrowPathIcon,
    'priority_changed': ArrowPathIcon,
    'assigned': UserGroupIcon,
    'replied': DocumentTextIcon,
    'note_added': DocumentTextIcon,
    'attachment_added': DocumentTextIcon,
    'time_logged': ClockIcon,
    'viewed': UserGroupIcon,
  };
  return icons[actionType] || DocumentTextIcon;
};

const formatActivityTime = (timestamp: string) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
  return date.toLocaleDateString();
};

// Ticket merging functions
const toggleTicketSelection = (ticketId: number) => {
  const index = selectedTicketsForMerge.value.indexOf(ticketId);
  if (index > -1) {
    selectedTicketsForMerge.value.splice(index, 1);
  } else {
    if (selectedTicketsForMerge.value.length < 3) {
      selectedTicketsForMerge.value.push(ticketId);
    } else {
      showInfoModal('You can only merge up to 3 tickets at once');
    }
  }
};

const openMergeDialog = () => {
  if (selectedTicketsForMerge.value.length < 2) {
    showInfoModal('Please select at least 2 tickets to merge');
    return;
  }
  mergeTargetTicketId.value = selectedTicketsForMerge.value[0];
  showMergeDialog.value = true;
};

const mergeTickets = async () => {
  if (!mergeTargetTicketId.value || selectedTicketsForMerge.value.length < 2) {
    showInfoModal('Invalid merge selection');
    return;
  }

  try {
    mergingTickets.value = true;

    // Call merge API
    await post('helpdesk/api/staff/tickets/merge/', {
      target_ticket_id: mergeTargetTicketId.value,
      source_ticket_ids: selectedTicketsForMerge.value.filter(id => id !== mergeTargetTicketId.value)
    }, { requiresAuth: true });

    showInfoModal('Tickets merged successfully!');
    showMergeDialog.value = false;
    selectedTicketsForMerge.value = [];
    mergeTargetTicketId.value = null;

    // Refresh tickets
    await fetchTickets();
  } catch (error) {
    console.error('Failed to merge tickets:', error);
    showInfoModal('Failed to merge tickets. Please try again.');
  } finally {
    mergingTickets.value = false;
  }
};

const cancelMerge = () => {
  showMergeDialog.value = false;
  selectedTicketsForMerge.value = [];
  mergeTargetTicketId.value = null;
};

// Initialize component
onMounted(async () => {
  await fetchTickets();
  await fetchAndSetQueues();
});
</script>

<template>
  <div class="tickets-container">
    <Loader :isLoading="awaitingApi"/>
    
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
    </div>
    
    <div class="tickets-content">
      <div class="header-section">
        <h1 class="header-title">Support Tickets</h1>
        <p class="header-subtitle">View and manage your support requests</p>
      </div>
      
      <div v-if="apiError" class="error-alert">
        <span class="error-icon material-icons">error</span>
        <div>
          <span class="error-title">Connection Issue:</span>
          <span class="error-message">Couldn't reach the API server. Please try again later.</span>
        </div>
      </div>
      
      <div v-else-if="!selectedTicket">
        <div class="controls-section">
          <div class="filter-buttons">
            <button
              @click="statusFilter = 'all'; handleFilterOrSearchChange()"
              :class="['filter-button', statusFilter === 'all' ? 'active' : '']"
            >
              All
            </button>
            <button
              @click="statusFilter = 'open'; handleFilterOrSearchChange()"
              :class="['filter-button', statusFilter === 'open' ? 'active' : '']"
            >
              Open
            </button>
            <button
              @click="statusFilter = 'pending'; handleFilterOrSearchChange()"
              :class="['filter-button', statusFilter === 'pending' ? 'active' : '']"
            >
              Pending
            </button>
            <button
              @click="statusFilter = 'resolved'; handleFilterOrSearchChange()"
              :class="['filter-button', statusFilter === 'resolved' ? 'active' : '']"
            >
              Resolved
            </button>
          </div>
          
          <div class="sort-container">
            <select v-model="sortOrder" @change="handleSortChange" class="sort-select">
              <option v-for="option in sortOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </div>

          <div class="search-container">
            <span class="search-icon material-icons">search</span>
            <input
              v-model="searchQuery"
              @input="handleFilterOrSearchChange"
              type="text"
              placeholder="Search tickets..."
              class="search-input"
            />
          </div>

          <div class="action-buttons">
            <Button
              v-if="selectedTicketsForMerge.length >= 2"
              variant="secondary"
              @click="openMergeDialog"
              class="merge-button"
            >
              <span class="button-icon material-icons">merge_type</span>
              Merge {{ selectedTicketsForMerge.length }} Tickets
            </Button>

            <Button
              variant="primary"
              @click="newTicketDialog = true"
              class="new-ticket-button"
            >
              <span class="button-icon material-icons">add</span>
              New Ticket
            </Button>
          </div>
        </div>
        
        <div v-if="statusFilter !== 'all' || searchQuery" class="filter-summary">
          <span class="summary-label">Filters:</span>
          <span v-if="statusFilter !== 'all'" class="filter-tag">
            Status: {{ statusFilter }}
            <button @click="statusFilter = 'all'; handleFilterOrSearchChange()" class="tag-close material-icons">
              close
            </button>
          </span>
          <span v-if="searchQuery" class="filter-tag">
            Search: "{{ searchQuery }}"
            <button @click="searchQuery = ''; handleFilterOrSearchChange()" class="tag-close material-icons">
              close
            </button>
          </span>
          <button 
            v-if="statusFilter !== 'all' || searchQuery"
            @click="statusFilter = 'all'; searchQuery = ''; handleFilterOrSearchChange()"
            class="clear-all"
          >
            Clear all
          </button>
        </div>
        
        <div class="results-count">
          Showing {{ tickets.length }} of {{ totalTickets }} tickets. Page {{ currentPage }} of {{ totalPages }}
        </div>
        
        <Card class="ticket-list-card">
          <div class="ticket-list">
            <div
              v-for="ticket in tickets"
              :key="ticket.id"
              class="ticket-item"
            >
              <div class="ticket-item-content">
                <div class="ticket-checkbox">
                  <input
                    type="checkbox"
                    :checked="selectedTicketsForMerge.includes(ticket.id)"
                    @click.stop="toggleTicketSelection(ticket.id)"
                    class="merge-checkbox"
                  />
                </div>
                <div class="ticket-main-info" @click="viewTicket(ticket)">
                    <div
                    :class="['w-2 h-2 rounded-full inline-block mr-2', getAgeColorClass(ticket.created)]"
                  ></div>
                  <div class="ticket-id-badge">
                    <span class="ticket-id">ID: {{ ticket.id }}</span>
                    <Badge 
                      :variant="ticket.status === 'Open' ? 'error' : 
                                ticket.status === 'Pending' ? 'warning' : 
                                ticket.status === 'Resolved' ? 'success' : 'neutral'" 
                      size="sm"
                    >
                      {{ ticket.status }}
                    </Badge>
                    <Badge 
                      :variant="ticket.priority === 'High' ? 'error' : 
                                ticket.priority === 'Medium' ? 'warning' : 'neutral'"
                      size="sm"
                      v-if="ticket.priority !== 'Low'"
                    >
                      {{ ticket.priority }}
                    </Badge>
                  </div>
                  <h4 class="ticket-title">{{ ticket.title }}</h4>
                  <p class="ticket-description">{{ (ticket.description || '').substring(0, 100) }}{{ (ticket.description || '').length > 100 ? '...' : '' }}</p>
                  
                  <div class="ticket-meta">
                    <div class="meta-item">
                      <span class="meta-icon material-icons">event</span>
                      <span>Created: {{ formatDate(ticket.created) }}</span>
                    </div>
                    <div class="meta-item" v-if="ticket.assigned_to">
                      <span class="meta-icon material-icons">person</span>
                      <span>Assigned to: {{ ticket.assigned_to }}</span>
                    </div>
                  </div>
                </div>
                
                <div class="ticket-actions">
                  <span class="arrow-icon material-icons">chevron_right</span>
                </div>
              </div>
            </div>
            
            <div v-if="tickets.length === 0 && !isLoading" class="empty-state">
              <span class="empty-icon material-icons">support</span>
              <h3 class="empty-title">No tickets found</h3>
              <p class="empty-message">Try adjusting your filters or create a new ticket</p>
              <Button 
                variant="outlined"
                @click="statusFilter = 'all'; searchQuery = ''; handleFilterOrSearchChange(); newTicketDialog = true"
                class="empty-action"
              >
                Create New Ticket
              </Button>
            </div>
          </div>
        </Card>
        <div v-if="totalPages > 1" class="pagination-controls">
          <Button @click="prevPage" :disabled="currentPage === 1" variant="outlined" size="sm">
            Previous
          </Button>
          <span class="page-info">Page {{ currentPage }} of {{ totalPages }}</span>
          <Button @click="nextPage" :disabled="currentPage === totalPages" variant="outlined" size="sm">
            Next
          </Button>
        </div>
      </div>
     <div v-else class="ticket-detail-container">
        <!-- Ticket detail view -->
        <div class="back-button-container">
          <Button variant="text" size="sm" @click="backToList">
            <span class="button-content">
              <span class="back-icon material-icons">arrow_back</span>
              Back to tickets
            </span>
          </Button>
        </div>

        <!-- Presence Warning -->
        <div v-if="showPresenceWarning" class="presence-warning">
          <UserGroupIcon class="h-5 w-5" />
          <span>
            <strong>{{ activeStaffMembers.map(s => s.first_name || s.username).join(', ') }}</strong>
            {{ activeStaffMembers.length === 1 ? 'is' : 'are' }} currently viewing this ticket
          </span>
        </div>

        <!-- Time Tracking & Activity Bar -->
        <div class="ticket-actions-bar">
          <div class="time-tracking-widget">
            <ClockIcon class="h-5 w-5" />
            <div class="time-info">
              <span class="time-label">Time Spent:</span>
              <span class="time-value">{{ totalTimeSpent }}</span>
            </div>
            <div v-if="isTrackingTime" class="time-info active">
              <span class="time-label">Current:</span>
              <span class="time-value">{{ elapsedTime }}</span>
            </div>
            <Button
              :variant="isTrackingTime ? 'danger' : 'primary'"
              size="sm"
              @click="isTrackingTime ? stopTimeTracking() : startTimeTracking()"
            >
              {{ isTrackingTime ? 'Stop' : 'Start' }}
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            @click="toggleActivityLog"
          >
            <DocumentTextIcon class="h-4 w-4 mr-1" />
            {{ showActivityLog ? 'Hide' : 'Show' }} Activity Log
          </Button>
        </div>

        <!-- Activity Log Panel -->
        <Card v-if="showActivityLog" class="activity-log-panel">
          <h3 class="activity-log-title">Activity Log</h3>
          <div v-if="loadingActivities" class="activity-loading">
            <ArrowPathIcon class="h-5 w-5 animate-spin" />
            Loading activities...
          </div>
          <div v-else-if="activities.length === 0" class="activity-empty">
            No activities recorded yet
          </div>
          <div v-else class="activity-timeline">
            <div
              v-for="activity in activities"
              :key="activity.id"
              class="activity-item"
            >
              <div class="activity-icon">
                <component :is="getActivityIcon(activity.action_type)" class="h-4 w-4" />
              </div>
              <div class="activity-content">
                <p class="activity-description">{{ activity.description }}</p>
                <span class="activity-meta">
                  {{ activity.staff?.username || 'System' }} •
                  {{ formatActivityTime(activity.timestamp) }}
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card class="ticket-detail-card">
          <div class="ticket-header">
            <div class="ticket-header-content">
              <h2 class="ticket-title">{{ selectedTicket.title }}</h2>
              <div class="ticket-status">
                <Badge 
                  :variant="selectedTicket.status === 'Open' ? 'error' : 
                           selectedTicket.status === 'Pending' ? 'warning' : 
                           selectedTicket.status === 'Resolved' ? 'success' : 'neutral'"
                  size="md"
                >
                  {{ selectedTicket.status }}
                </Badge>
                <Badge 
                  :variant="selectedTicket.priority === 'High' ? 'error' : 
                           selectedTicket.priority === 'Medium' ? 'warning' : 'neutral'"
                  size="md"
                  v-if="selectedTicket.priority !== 'Low'"
                >
                  {{ selectedTicket.priority }}
                </Badge>
              </div>
            </div>
            
            <div class="ticket-actions">
              <Button 
                variant="outlined"
                @click="newReplyDialog = true; newReplyStatus = PENDING_STATUS_NUMERIC;"
                class="reply-button"
              >
                <span class="button-icon material-icons">reply</span>
                Add Reply
              </Button>
              
              <Button 
                variant="outlined"
                @click="newNoteDialog = true"
                class="ml-2 note-button"
              >
                <span class="button-icon material-icons">note_add</span>
                Add Note
              </Button>
            </div>
          </div>

          <div class="followups-section">
            <h3 class="section-title">Conversation</h3>
            <div class="followup-list">
              <div class="followup-item original">
                <div class="followup-header">
                  <span class="followup-user">{{ selectedTicket.submitter_email }}</span>
                  <span class="followup-date">{{ formatDate(selectedTicket.created) }}</span>
                </div>
                <div class="followup-content">
                  <HtmlContent :content="selectedTicket.description" />
                </div>
              </div>
              
              <div 
                v-for="followup in ticketFollowUps" 
                :key="followup.id"
                class="followup-item"
                :class="{
                  'note': followup.is_note,
                  'user-reply': followup.user === null && !followup.is_note
                }"
              >
                <div class="followup-header">
                  <span class="followup-user">
                    <span v-if="followup.is_note" class="note-badge">Note</span>
                    {{ followup.user ? formatUserName(followup.user) : 'Support Team' }}
                    <span v-if="followup.user && !followup.is_note" class="staff-label">Staff</span>
                  </span>
                  <span class="followup-date">{{ formatDate(followup.date) }}</span>
                </div>
                <div class="followup-content">
                  <div v-if="followup.associated_service" class="mb-2">
                    <strong>Related Service:</strong>
                    {{ followup.associated_service.name || followup.associated_service.product_domain || `Service ID: ${followup.associated_service.id}` }}
                    <Button
                      variant="text"
                      size="sm"
                      @click.stop="router.push(`/hosting/${followup.associated_service.id}`)"
                      class="ml-2 text-blue-500 hover:text-blue-700"
                    >
                      View Service
                    </Button>
                  </div>
                  <HtmlContent :content="followup.comment" />

                  <div v-if="followup.followupattachment_set && followup.followupattachment_set.length > 0" class="followup-attachments">
                    <strong>Attachments:</strong>
                    <ul>
                      <li v-for="attachment in followup.followupattachment_set" :key="attachment.id">
                        <a :href="attachment.file" target="_blank">{{ attachment.filename }}</a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
            <div v-if="ticketFollowUps.length === 0" class="empty-state-small">
              No conversation history for this ticket.
            </div>
          </div>
        </Card>
      </div>
    </div>
    
    <!-- New Ticket Dialog -->
    <teleport to="body">
      <div v-if="newTicketDialog" class="dialog-overlay">
        <div class="dialog">
          <div class="dialog-header">
            <h3 class="dialog-title">Create New Ticket</h3>
            <button @click="newTicketDialog = false" class="dialog-close material-icons">
              close
            </button>
          </div>
          <div class="dialog-content">
            <div class="form-group">
              <label class="form-label">Title</label>
              <input 
                v-model="newTicketTitle"
                type="text"
                class="form-input"
                placeholder="Brief description of your issue"
              />
            </div>
            
            <div class="form-group">
              <label class="form-label">Priority</label>
              <div class="priority-selector">
                <button 
                  v-for="priority in ['Low', 'Medium', 'High', 'Critical']" 
                  :key="priority"
                  @click="newTicketPriority = priority"
                  :class="['priority-option', newTicketPriority === priority ? 'selected' : '']"
                >
                  {{ priority }}
                </button>
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label" for="new-ticket-queue">Department</label>
              <select id="new-ticket-queue" v-model="newTicketQueueId" class="form-input">
                <option :value="null" disabled>Select a department</option>
                <option v-for="queue in queuesList" :key="queue.id" :value="queue.id">
                  {{ queue.title }}
                </option>
              </select>
              <p v-if="queuesList.length === 0" class="text-xs text-gray-500 mt-1">
                Loading departments... If this persists, no departments found.
              </p>
            </div>

            <div class="form-group">
              <label class="form-label">User</label>
              <div v-if="selectedUserName" class="selected-user-display">
                  <span>{{ selectedUserName }}</span>
                  <button @click="clearSelectedUser" class="clear-user-button material-icons">close</button>
              </div>
              <div v-else>
                  <input
                      v-model="userSearchQuery"
                      type="text"
                      class="form-input"
                      placeholder="Search for user by name or email..."
                  />
                  <div v-if="loadingUsers" class="user-list-loading">Loading...</div>
                  <div v-else-if="userSearchQuery" class="user-list">
                      <div v-if="filteredUsers.length === 0" class="user-list-empty">No users found.</div>
                      <div
                          v-for="user in filteredUsers"
                          :key="user.id"
                          class="user-list-item"
                          @click="selectUser(user)"
                      >
                          <div class="user-info">
                              <span class="user-name">{{ user.first_name }} {{ user.last_name }}</span>
                              <span class="user-email">{{ user.email }}</span>
                          </div>
                      </div>
                  </div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea
                v-model="newTicketDescription"
                class="form-textarea"
                placeholder="Please describe your issue in detail..."
                rows="5"
              ></textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="new-ticket-attachment">Attachment (Optional)</label>
              <input 
                type="file"
                id="new-ticket-attachment"
                @change="handleNewTicketFileSelect"
                class="form-input" 
              />
              <div v-if="newTicketAttachment" class="mt-2 text-sm">
                Selected: {{ newTicketAttachment.name }}
                <button @click="newTicketAttachment = null" class="ml-2 text-xs text-red-600 hover:text-red-800">Clear</button>
              </div>
            </div>
          </div>
          <div class="dialog-actions">
            <Button variant="text" @click="newTicketDialog = false">Cancel</Button>
            <Button 
              variant="primary" 
              @click="createTicket"
              :disabled="!newTicketTitle || !newTicketDescription || !newTicketQueueId || !newTicketSubmitterEmail"
            >
              Create Ticket
            </Button>
          </div>
        </div>
      </div>
    </teleport>

    <!-- Reply Dialog -->
    <teleport to="body">
      <div v-if="newReplyDialog" class="dialog-overlay dialog-fullscreen">
        <div class="dialog dialog-fullscreen-content">
          <div class="dialog-header">
            <h3 class="dialog-title">Add Reply</h3>
            <button @click="newReplyDialog = false" class="dialog-close material-icons">
              close
            </button>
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
              <label class="form-label" for="reply-status">Set Status To</label>
              <select id="reply-status" v-model="newReplyStatus" class="form-input">
                <option v-for="option in replyStatusOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="reply-attachment">Attachment (Optional)</label>
              <input 
                type="file"
                id="reply-attachment"
                @change="handleReplyFileSelect"
                class="form-input" 
              />
              <div v-if="newReplyAttachment" class="mt-2 text-sm">
                Selected: {{ newReplyAttachment.name }}
                <button @click="newReplyAttachment = null" class="ml-2 text-xs text-red-600 hover:text-red-800">Clear</button>
              </div>
            </div>
          </div>
          <div class="dialog-actions">
            <Button variant="text" @click="newReplyDialog = false">Cancel</Button>
            <Button 
              variant="primary" 
              @click="submitReply"
              :disabled="!newReplyComment"
            >
              Submit Reply
            </Button>
          </div>
        </div>
      </div>
    </teleport>

    <!-- Note Dialog -->
    <teleport to="body">
      <div v-if="newNoteDialog" class="dialog-overlay dialog-fullscreen">
        <div class="dialog dialog-fullscreen-content">
          <div class="dialog-header">
            <h3 class="dialog-title">Add Private Note</h3>
            <button @click="newNoteDialog = false" class="dialog-close material-icons">
              close
            </button>
          </div>
          <div class="dialog-content">
            <div class="form-group">
              <label class="form-label">Note Content</label>
              <RichTextEditor
                v-model="newNoteComment"
                placeholder="Type your private note here..."
              />
              <p class="text-xs text-gray-500 mt-1">
                This note will only be visible to staff members.
              </p>
            </div>
            <div class="form-group">
              <label class="form-label" for="note-attachment">Attachment (Optional)</label>
              <input 
                type="file"
                id="note-attachment"
                @change="handleNoteFileSelect"
                class="form-input" 
              />
              <div v-if="newNoteAttachment" class="mt-2 text-sm">
                Selected: {{ newNoteAttachment.name }}
                <button @click="newNoteAttachment = null" class="ml-2 text-xs text-red-600 hover:text-red-800">
                  Clear
                </button>
              </div>
            </div>
          </div>
          <div class="dialog-actions">
            <Button variant="text" @click="newNoteDialog = false">Cancel</Button>
            <Button 
              variant="primary" 
              @click="submitNote"
              :disabled="!newNoteComment"
            >
              Add Note
            </Button>
          </div>
        </div>
      </div>
    </teleport>

    <!-- Merge Tickets Dialog -->
    <teleport to="body">
      <div v-if="showMergeDialog" class="dialog-overlay">
        <div class="dialog">
          <div class="dialog-header">
            <h3 class="dialog-title">Merge Tickets</h3>
            <button @click="cancelMerge" class="dialog-close material-icons">
              close
            </button>
          </div>

          <div class="dialog-body">
            <p class="mb-4">
              Select which ticket should be the target (all other tickets will be merged into this one):
            </p>

            <div class="merge-ticket-list">
              <div
                v-for="ticketId in selectedTicketsForMerge"
                :key="ticketId"
                class="merge-ticket-option"
              >
                <input
                  type="radio"
                  :id="`merge-target-${ticketId}`"
                  :value="ticketId"
                  v-model="mergeTargetTicketId"
                  name="merge-target"
                />
                <label :for="`merge-target-${ticketId}`" class="merge-ticket-label">
                  <strong>Ticket #{{ ticketId }}</strong>
                  <span class="text-sm text-gray-600">
                    {{ tickets.find(t => t.id === ticketId)?.title }}
                  </span>
                </label>
              </div>
            </div>

            <div class="merge-warning">
              <span class="material-icons text-yellow-600">warning</span>
              <div>
                <p>This action will:</p>
                <ul class="list-disc ml-6 mt-2">
                  <li>Move all follow-ups and time entries to the target ticket</li>
                  <li>Mark source tickets as "Duplicate"</li>
                  <li>Link source tickets to the target ticket</li>
                </ul>
                <p class="mt-2">This action cannot be undone.</p>
              </div>
            </div>
          </div>

          <div class="dialog-actions">
            <Button variant="text" @click="cancelMerge">Cancel</Button>
            <Button
              variant="primary"
              @click="mergeTickets"
              :disabled="!mergeTargetTicketId || mergingTickets"
            >
              {{ mergingTickets ? 'Merging...' : 'Merge Tickets' }}
            </Button>
          </div>
        </div>
      </div>
    </teleport>

    <!-- Info Modal -->
    <teleport to="body">
      <div v-if="showModal" class="dialog-overlay dialog-fullscreen">
        <div class="dialog dialog-fullscreen-content">
          <div class="dialog-header">
            <h3 class="dialog-title">Information</h3>
            <button
              id="modal-close-btn"
              class="dialog-close material-icons"
              aria-label="Close"
              @click="closeModal"
            >
              close
            </button>
          </div>
          <div class="dialog-content">
            <p>{{ modalMessage }}</p>
          </div>
          <div class="dialog-actions">
            <Button variant="primary" @click="closeModal">OK</Button>
          </div>
        </div>
      </div>
    </teleport>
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
  height: 100%;
  display: flex;
  flex-direction: column;
}

.tickets-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.note-button {
  background-color: #f0f7ff;
  border-color: #b3d7ff;
}

.followup-item.note {
  background-color: #f5f5f5;
  border-left: 4px solid #666;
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
  color: #ffffff;
}

.header-subtitle {
  font-size: 14px;
  color: #ffffff;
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
  flex: 1;
  overflow-y: auto;
  padding-bottom: 24px;
  min-height: 0; /* Important for flex scrolling */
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
  overflow-x: visible; /* Allow dropdowns to extend beyond content */
  flex-grow: 1;
}

.form-group {
  margin-bottom: 16px;
  position: relative; /* Added to fix user list dropdown positioning */
  overflow: visible; /* Ensure dropdown isn't clipped */
}

/* Ensure RichTextEditor is visible */
.form-group :deep(.rich-text-editor) {
  width: 100%;
  margin-top: 8px;
  min-height: 200px;
}

.form-group :deep(.editor-content) {
  min-height: 150px;
}

.form-group :deep(.editor-loading) {
  min-height: 200px;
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

/* Production-Ready Helpdesk Styles */

/* Presence Warning */
.presence-warning {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  margin-bottom: 16px;
  background: #fef3c7;
  border: 1px solid #fbbf24;
  border-radius: 8px;
  color: #92400e;
  font-size: 14px;
}

.presence-warning svg {
  flex-shrink: 0;
  color: #f59e0b;
}

/* Ticket Actions Bar */
.ticket-actions-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  margin-bottom: 16px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.time-tracking-widget {
  display: flex;
  align-items: center;
  gap: 16px;
}

.time-tracking-widget svg {
  color: #6b7280;
}

.time-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.time-info.active {
  color: #059669;
}

.time-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: #6b7280;
}

.time-value {
  font-size: 16px;
  font-weight: 700;
  font-family: 'Courier New', monospace;
}

/* Activity Log */
.activity-log-panel {
  margin-bottom: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.activity-log-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #111827;
}

.activity-loading,
.activity-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px;
  color: #6b7280;
  font-size: 14px;
}

.activity-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.activity-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 6px;
  transition: background 0.2s;
}

.activity-item:hover {
  background: #f3f4f6;
}

.activity-icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #e5e7eb;
  border-radius: 50%;
  color: #6b7280;
}

.activity-content {
  flex: 1;
}

.activity-description {
  font-size: 14px;
  color: #111827;
  margin-bottom: 4px;
}

.activity-meta {
  font-size: 12px;
  color: #6b7280;
}

/* Merge Functionality */
.action-buttons {
  display: flex;
  gap: 12px;
  align-items: center;
}

.merge-button {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ticket-checkbox {
  display: flex;
  align-items: center;
  padding: 0 12px;
}

.merge-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.merge-ticket-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.merge-ticket-option {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  transition: all 0.2s;
}

.merge-ticket-option:has(input:checked) {
  border-color: #3b82f6;
  background: #eff6ff;
}

.merge-ticket-option input[type="radio"] {
  margin-top: 4px;
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.merge-ticket-label {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
}

.merge-warning {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fef3c7;
  border: 1px solid #fbbf24;
  border-radius: 8px;
  color: #92400e;
  font-size: 14px;
}

.merge-warning .material-icons {
  flex-shrink: 0;
}

.merge-warning ul {
  margin-top: 8px;
}

.merge-warning li {
  margin-bottom: 4px;
}
</style>