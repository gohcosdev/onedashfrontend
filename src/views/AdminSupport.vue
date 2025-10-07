<template>
  <div class="ticket-manager">
    <!-- Sidebar for Queues -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <h3>Queues</h3>
        <button @click="openQueueModal" class="new-item-btn" title="New Queue">+</button>
      </div>
      <div v-if="queues.loading">Loading...</div>
      <ul v-else>
        <li
          v-for="queue in queues.data"
          :key="queue.id"
          :class="{ active: selectedQueue && selectedQueue.id === queue.id }"
          @click="selectQueue(queue)"
        >
          {{ queue.title }}
        </li>
      </ul>
    </aside>

    <!-- Main Content for Tickets -->
    <main class="main-content">
      <div v-if="!selectedQueue">
        <h2>Please select a queue to view tickets.</h2>
      </div>
      <div v-else>
        <header class="ticket-header">
            <h2>Tickets for {{ selectedQueue.title }}</h2>
            <button @click="createTicket" class="btn-primary">New Ticket</button>
        </header>

        <div v-if="tickets.loading">Loading tickets...</div>
        <div v-else-if="tickets.data.length === 0">No tickets in this queue.</div>
        <table v-else class="ticket-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Status</th>
              <th>Assigned To</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ticket in tickets.data" :key="ticket.id" @click="viewTicket(ticket)">
              <td>{{ ticket.ticket_url_id }}</td>
              <td>{{ ticket.title }}</td>
              <td>
                <span :class="['status-badge', ticket.priority_css_class]">
                  {{ ticket.status_display }}
                </span>
              </td>
              <td>{{ ticket.assigned_to ? ticket.assigned_to.username : 'Unassigned' }}</td>
              <td>{{ new Date(ticket.created).toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>

    <!-- Ticket Detail Modal -->
    <div v-if="selectedTicket" class="modal-overlay" @click.self="selectedTicket = null">
      <div class="modal-content">
        <h3>{{ selectedTicket.title }}</h3>
        <p><strong>Status:</strong> {{ selectedTicket.status_display }}</p>
        <p><strong>Submitter:</strong> {{ selectedTicket.submitter_email }}</p>
        <hr>
        <h4>Description</h4>
        <div v-html="selectedTicket.description"></div>
        <hr>
        <h4>Follow-ups</h4>
        <ul>
            <li v-for="followup in selectedTicket.followup_set" :key="followup.id">
                <p><strong>{{ followup.user.username }}</strong> on {{ new Date(followup.date).toLocaleString() }}</p>
                <p>{{ followup.comment }}</p>
            </li>
        </ul>
        <button @click="selectedTicket = null" class="btn-secondary">Close</button>
      </div>
    </div>

    <!-- New Queue Creation Modal -->
    <div v-if="showQueueModal" class="modal-overlay" @click.self="closeQueueModal">
      <div class="modal-content large">
        <h3>Create New Queue</h3>
        <form @submit.prevent="handleCreateQueue">
          <div class="form-group">
            <label for="queue-title">Queue Title</label>
            <input id="queue-title" v-model="newQueue.title" type="text" placeholder="e.g., General Support" required />
          </div>

          <div class="form-group">
            <label for="queue-email">Email Address (Username)</label>
            <input id="queue-email" v-model="newQueue.email_address" type="email" placeholder="support@example.com" required />
          </div>

          <div class="form-group">
            <label for="queue-host">Email Hostname</label>
            <input id="queue-host" v-model="newQueue.email_box_host" type="text" placeholder="imap.example.com" required />
          </div>

          <div class="form-group">
            <label for="queue-pass">Email Password</label>
            <input id="queue-pass" v-model="newQueue.email_box_pass" type="password" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="queue-type">Type</label>
              <select id="queue-type" v-model="newQueue.email_box_type">
                <option value="imap">IMAP</option>
                <option value="pop3">POP3</option>
              </select>
            </div>
            <div class="form-group">
              <label for="queue-port">Port</label>
              <input id="queue-port" v-model.number="newQueue.email_box_port" type="number" required />
            </div>
            <div class="form-group checkbox-group">
              <input id="queue-ssl" v-model="newQueue.email_box_ssl" type="checkbox" />
              <label for="queue-ssl">Use SSL</label>
            </div>
          </div>

          <div class="form-group checkbox-group">
            <input id="queue-public" v-model="newQueue.allow_public_submission" type="checkbox" />
            <label for="queue-public">Allow Public Ticket Submission</label>
          </div>

          <div class="form-actions">
            <button type="button" @click="closeQueueModal" class="btn-secondary">Cancel</button>
            <button type="submit" class="btn-primary">Save Queue</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { get, post } from '@/services/api';

// --- State Variables ---
const queues = reactive({ data: [], loading: true });
const tickets = reactive({ data: [], loading: false });
const selectedQueue = ref(null);
const selectedTicket = ref(null);

// State for the new queue modal
const showQueueModal = ref(false);

const getInitialNewQueue = () => ({
  title: '',
  slug: '',
  allow_public_submission: true,
  email_address: '',
  email_box_type: 'imap',
  email_box_host: '',
  email_box_port: 993,
  email_box_ssl: true,
  email_box_user: '',
  email_box_pass: '',
});

const newQueue = ref(getInitialNewQueue());

// --- Watchers for Smart Defaults ---
watch(() => [newQueue.value.email_box_type, newQueue.value.email_box_ssl], ([type, ssl]) => {
  if (type === 'imap') {
    newQueue.value.email_box_port = ssl ? 993 : 143;
  } else if (type === 'pop3') {
    newQueue.value.email_box_port = ssl ? 995 : 110;
  }
});

// --- Lifecycle Hooks ---
onMounted(async () => {
  try {
    const response = await get('api/api/support/queues/');
    queues.data = response;
  } catch (error) {
    console.error("Error fetching queues:", error);
  } finally {
    queues.loading = false;
  }
});

// --- Data Fetching Methods ---
const fetchTicketsForQueue = async (queueId) => {
  tickets.loading = true;
  tickets.data = [];
  try {
    const response = await get(`api/api/support/tickets/?queue=${queueId}`);
    tickets.data = response;
  } catch (error) {
    console.error(`Error fetching tickets for queue ${queueId}:`, error);
  } finally {
    tickets.loading = false;
  }
};

// --- Event Handlers & Methods ---
const selectQueue = (queue) => {
  selectedQueue.value = queue;
  fetchTicketsForQueue(queue.id);
};

const viewTicket = (ticket) => {
  selectedTicket.value = ticket;
};

// --- Queue Creation Methods ---
const openQueueModal = () => {
  newQueue.value = getInitialNewQueue(); // Reset form before opening
  showQueueModal.value = true;
};

const closeQueueModal = () => {
  showQueueModal.value = false;
};

const handleCreateQueue = async () => {
  // Construct the payload with all required fields
  const payload = {
    ...newQueue.value,
    slug: newQueue.value.title.toLowerCase().replace(/\s+/g, '-').slice(0, 50),
    email_box_user: newQueue.value.email_address, // Username is typically the email address
  };

  try {
    const response = await post('api/api/support/queues/', payload);
    queues.data.push(response); // Update UI instantly
    closeQueueModal();
  } catch (error) {
    console.error("Error creating queue:", error);
    alert('Failed to create queue. Please ensure all fields are correct and check the console.');
  }
};

// Placeholder for creating a ticket
const createTicket = () => {
    alert(`Creating a new ticket in the "${selectedQueue.value.title}" queue.`);
    // You would replicate the modal/form pattern here for tickets
};
</script>

<style scoped>
/* --- General & Layout --- */
.ticket-manager { display: flex; font-family: sans-serif; height: 90vh; }
.main-content { flex-grow: 1; padding: 1rem 2rem; overflow-y: auto; }

/* --- Sidebar --- */
.sidebar { width: 250px; background-color: #f4f4f4; padding: 1rem; border-right: 1px solid #ddd; }
.sidebar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.sidebar-header h3 { margin: 0; }
.sidebar ul { list-style: none; padding: 0; }
.sidebar li { padding: 0.75rem; cursor: pointer; border-radius: 4px; }
.sidebar li:hover { background-color: #e0e0e0; }
.sidebar li.active { background-color: #007bff; color: white; }

/* --- Ticket List --- */
.ticket-header { display: flex; justify-content: space-between; align-items: center; }
.ticket-table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
.ticket-table th, .ticket-table td { border-bottom: 1px solid #ddd; padding: 0.8rem; text-align: left; }
.ticket-table tbody tr { cursor: pointer; }
.ticket-table tbody tr:hover { background-color: #f9f9f9; }
.status-badge { padding: 0.2em 0.6em; border-radius: 10px; color: white; background-color: #6c757d; }
.status-badge.warning { background-color: #ffc107; color: black; }
.status-badge.danger { background-color: #dc3545; }
.status-badge.success { background-color: #28a745; }

/* --- Modals --- */
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0, 0, 0, 0.6); display: flex; justify-content: center; align-items: center; z-index: 1000; }
.modal-content { background: white; padding: 2rem; border-radius: 8px; width: 90%; max-width: 500px; }
.modal-content.large { max-width: 600px; }

/* --- Forms & Buttons --- */
.new-item-btn { background: #007bff; color: white; border: none; border-radius: 50%; width: 28px; height: 28px; font-size: 1.2rem; cursor: pointer; line-height: 1; }
.form-group { margin-bottom: 1.2rem; }
.form-group label { display: block; margin-bottom: 0.5rem; font-weight: 500; }
.form-group input[type="text"],
.form-group input[type="email"],
.form-group input[type="password"],
.form-group input[type="number"],
.form-group select {
  width: 100%;
  padding: 0.6rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  box-sizing: border-box; /* Important for consistent sizing */
}
.form-row { display: flex; gap: 1rem; align-items: flex-end; }
.form-row .form-group { flex: 1; }
.checkbox-group { display: flex; align-items: center; margin-top: 1rem; }
.checkbox-group input { width: auto; margin-right: 0.5rem; }
.form-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.5rem; }
.btn-primary { background-color: #007bff; color: white; border: none; padding: 0.6rem 1rem; border-radius: 4px; cursor: pointer; }
.btn-primary:hover { background-color: #0056b3; }
.btn-secondary { background-color: #6c757d; color: white; border: none; padding: 0.6rem 1rem; border-radius: 4px; cursor: pointer; }
.btn-secondary:hover { background-color: #5a6268; }
</style>
