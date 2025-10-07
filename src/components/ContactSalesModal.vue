<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { get, post } from '@/services/api'; // Assuming these services are correctly configured
// import Button from './ui/Button.vue'; // Adjust path if your Button component is elsewhere

interface Queue {
  id: number;
  title: string;
}

const props = defineProps<{
  isVisible: boolean;
}>();

const emit = defineEmits(['close', 'ticketCreated']);

const fullName = ref('');
const email = ref('');
const subject = ref('');
const message = ref('');
const queuesList = ref<Queue[]>([]);
const selectedSalesQueueId = ref<number | null>(null);
const isLoading = ref(false);
const apiError = ref(false);
const modalMessage = ref('');

const showInfoModal = (msg: string) => {
  modalMessage.value = msg;
  apiError.value = true;
};

const fetchQueues = async () => {
  isLoading.value = true; // Show loader while fetching queues
  apiError.value = false; // Clear previous errors
  try { // Fetch queues without requiring authentication
    const response = await get('helpdesk/api/queues/');
    queuesList.value = Array.isArray(response) ? response : [];
    // Attempt to pre-select a 'Sales' or 'General Inquiry' queue if available
    const salesQueue = queuesList.value.find(q => q.title.toLowerCase().includes('sales') || q.title.toLowerCase().includes('general inquiry'));
    if (salesQueue) {
      selectedSalesQueueId.value = salesQueue.id;
    } else if (queuesList.value.length > 0) {
      selectedSalesQueueId.value = queuesList.value[0].id; // Default to first if no sales queue
    }
  } catch (error) {
    console.error('Failed to fetch queues for contact form:', error);
    showInfoModal('Could not load departments. Please try again later.');
  } finally {
    isLoading.value = false; // Hide loader
  }
};

const submitContactForm = async () => {
  if (!fullName.value || !email.value || !subject.value || !message.value || !selectedSalesQueueId.value) {
    showInfoModal('Please fill in all required fields.');
    return;
  }

  isLoading.value = true;
  apiError.value = false;

  try {
    const formData = new FormData();
    formData.append('title', subject.value);
    formData.append('description', message.value);
    formData.append('queue', selectedSalesQueueId.value.toString());
    formData.append('submitter_email', email.value); // For anonymous submission
    formData.append('submitter_name', fullName.value); // For anonymous submission
    formData.append('priority', '3'); // Medium priority for sales inquiries

    // IMPORTANT NOTE ON ANONYMOUS SUBMISSION:
    // The endpoint 'helpdesk/api/tickets/' (without '/user/') is used here,
    // assuming it's a public endpoint that accepts unauthenticated POST requests
    // and uses 'submitter_email'/'submitter_name' for anonymous ticket creation.
    // If your backend's 'helpdesk/api/user/tickets/' endpoint requires authentication,
    // or does not process 'submitter_email'/'submitter_name' for unauthenticated users,
    // you will need a dedicated public API endpoint for anonymous submissions.
    await post('helpdesk/api/tickets/', formData, false); // Pass false for requiresAuth

    showInfoModal('Your inquiry has been submitted successfully!');
    emit('ticketCreated'); // Notify parent component
    // Clear form fields after successful submission
    fullName.value = '';
    email.value = '';
    subject.value = '';
    message.value = '';
    selectedSalesQueueId.value = null; // Reset selected queue
    setTimeout(() => closeModal(), 1500); // Close modal after a short delay
  } catch (error: any) {
    console.error('Failed to submit contact form:', error.response ? error.response : error);
    showInfoModal('Failed to submit your inquiry. Please try again.');
  } finally {
    isLoading.value = false;
  }
};

const closeModal = () => {
  apiError.value = false;
  modalMessage.value = '';
  emit('close');
};

// Watch for visibility changes to fetch queues when modal opens and reset form when it closes
watch(() => props.isVisible, (newVal) => {
  if (newVal) {
    fetchQueues();
  } else {
    // Reset form when modal closes
    fullName.value = '';
    email.value = '';
    subject.value = '';
    message.value = '';
    selectedSalesQueueId.value = null;
    queuesList.value = []; // Clear queues list
    apiError.value = false;
    modalMessage.value = '';
  }
}, { immediate: true }); // immediate: true to fetch on initial visibility if true
</script>

<template>
  <div v-if="isVisible" class="dialog-overlay">
    <div class="dialog">
      <!-- Internal loader for the modal -->
      <div v-if="isLoading" class="loading-overlay-modal">
        <div class="loading-spinner"></div>
      </div>

      <div class="dialog-header">
        <h3 class="dialog-title">Contact Sales</h3>
        <button @click="closeModal" class="dialog-close material-icons">close</button>
      </div>
      <div class="dialog-content">
        <div v-if="apiError" class="error-alert">
          <span class="error-icon material-icons">error</span>
          <div>
            <span class="error-message">{{ modalMessage }}</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="fullName">Your Full Name</label>
          <input v-model="fullName" type="text" id="fullName" class="form-input" placeholder="John Doe" required/>
        </div>
        <div class="form-group">
          <label class="form-label" for="email">Your Email</label>
          <input v-model="email" type="email" id="email" class="form-input" placeholder="john.doe@example.com" required/>
        </div>
        <div class="form-group">
          <label class="form-label" for="subject">Subject</label>
          <input v-model="subject" type="text" id="subject" class="form-input" placeholder="Inquiry about product X" required/>
        </div>
        <div class="form-group">
          <label class="form-label" for="department">Department</label>
          <select id="department" v-model="selectedSalesQueueId" class="form-input" required>
            <option :value="null" disabled>Select a department</option>
            <option v-for="queue in queuesList" :key="queue.id" :value="queue.id">{{ queue.title }}</option>
          </select>
          <p v-if="queuesList.length === 0 && !isLoading" class="text-xs text-gray-500 mt-1">No departments found. Please contact support directly.</p>
        </div>
        <div class="form-group">
          <label class="form-label" for="message">Your Message</label>
          <textarea v-model="message" id="message" class="form-textarea" placeholder="Please describe your inquiry in detail..." rows="5" required></textarea>
        </div>
      </div>
      <div class="dialog-actions">
        <button class="button-text" @click="closeModal">Cancel</button>
        <button class="button-primary" @click="submitContactForm" :disabled="isLoading || !fullName || !email || !subject || !message || !selectedSalesQueueId">Submit Inquiry</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Re-use styles from SupportTickets.vue for consistency */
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
  position: relative; /* Crucial for positioning the internal loader */
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e0e0e0;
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
}

.form-textarea:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 2px #e8f0fe;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px;
  border-top: 1px solid #e0e0e0;
  gap: 8px;
}

/* Basic button styles if Button component is not used */
.button-text {
  background: none;
  border: none;
  padding: 8px 16px;
  cursor: pointer;
  color: #4285f4;
}
.button-primary {
  background-color: #4285f4;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
}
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

.error-message {
  font-size: 14px;
}

/* Loader styles for modal */
.loading-overlay-modal {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10; /* Higher than dialog content, but within dialog */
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
</style>