<script setup lang="ts">
import { ref } from 'vue';
import Modal from './Modal.vue';

// Basic Modal
const showBasicModal = ref(false);

// Confirmation Modal
const showConfirmModal = ref(false);

// Success Modal
const showSuccessModal = ref(false);

// Warning Modal
const showWarningModal = ref(false);

// Danger Modal
const showDangerModal = ref(false);

// Loading Modal
const showLoadingModal = ref(false);
const isLoading = ref(false);

// Large Modal
const showLargeModal = ref(false);

// Custom Footer Modal
const showCustomFooterModal = ref(false);

// No Footer Modal
const showNoFooterModal = ref(false);

// Handle actions
const handleConfirm = () => {
  console.log('Confirmed!');
  showConfirmModal.value = false;
};

const handleDelete = () => {
  console.log('Deleted!');
  showDangerModal.value = false;
};

const handleLoadingAction = async () => {
  isLoading.value = true;
  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 2000));
  isLoading.value = false;
  showLoadingModal.value = false;
  window.alert('Action completed!');
};

const handleOption1 = () => {
  window.alert('Option 1 clicked');
};

const handleOption2 = () => {
  window.alert('Option 2 clicked');
};
</script>

<template>
  <div class="examples-container">
    <h1 class="text-3xl font-bold mb-8">Modal Component Examples</h1>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <!-- Basic Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Basic Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Simple modal with title and content</p>
        <button @click="showBasicModal = true" class="btn-primary">
          Open Basic Modal
        </button>
      </div>

      <!-- Confirmation Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Confirmation Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Modal with confirm/cancel actions</p>
        <button @click="showConfirmModal = true" class="btn-primary">
          Open Confirmation
        </button>
      </div>

      <!-- Success Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Success Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Success variant with green button</p>
        <button @click="showSuccessModal = true" class="btn-success">
          Open Success Modal
        </button>
      </div>

      <!-- Warning Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Warning Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Warning variant with yellow button</p>
        <button @click="showWarningModal = true" class="btn-warning">
          Open Warning Modal
        </button>
      </div>

      <!-- Danger Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Danger Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Danger variant for destructive actions</p>
        <button @click="showDangerModal = true" class="btn-danger">
          Open Danger Modal
        </button>
      </div>

      <!-- Loading Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Loading State</h3>
        <p class="text-sm text-gray-600 mb-4">Modal with loading spinner</p>
        <button @click="showLoadingModal = true" class="btn-primary">
          Open Loading Modal
        </button>
      </div>

      <!-- Large Modal -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Large Modal</h3>
        <p class="text-sm text-gray-600 mb-4">Extra large modal with more content</p>
        <button @click="showLargeModal = true" class="btn-primary">
          Open Large Modal
        </button>
      </div>

      <!-- Custom Footer -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">Custom Footer</h3>
        <p class="text-sm text-gray-600 mb-4">Modal with custom footer buttons</p>
        <button @click="showCustomFooterModal = true" class="btn-primary">
          Open Custom Footer
        </button>
      </div>

      <!-- No Footer -->
      <div class="example-card">
        <h3 class="font-semibold mb-2">No Footer</h3>
        <p class="text-sm text-gray-600 mb-4">Modal without footer buttons</p>
        <button @click="showNoFooterModal = true" class="btn-primary">
          Open No Footer
        </button>
      </div>
    </div>

    <!-- Modal Implementations -->

    <!-- Basic Modal -->
    <Modal
      v-model="showBasicModal"
      title="Basic Modal"
      subtitle="This is a simple modal example"
      confirm-text="OK"
      cancel-text="Close"
      @confirm="showBasicModal = false"
    >
      <p>This is the content of a basic modal. You can put any content here.</p>
      <p class="mt-2">Click "OK" or "Close" to dismiss the modal.</p>
    </Modal>

    <!-- Confirmation Modal -->
    <Modal
      v-model="showConfirmModal"
      title="Confirm Action"
      subtitle="Please confirm your choice"
      confirm-text="Yes, Continue"
      cancel-text="No, Cancel"
      @confirm="handleConfirm"
    >
      <div class="flex items-start gap-3">
        <svg class="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <div>
          <p class="font-medium mb-2">Are you sure you want to proceed?</p>
          <p class="text-sm text-gray-600">This action will update your settings. You can change them back later if needed.</p>
        </div>
      </div>
    </Modal>

    <!-- Success Modal -->
    <Modal
      v-model="showSuccessModal"
      title="Success!"
      subtitle="Your operation completed successfully"
      confirm-text="Great!"
      :show-footer="true"
      confirm-variant="success"
      @confirm="showSuccessModal = false"
      @cancel="showSuccessModal = false"
    >
      <div class="text-center">
        <div class="mb-4">
          <svg class="w-16 h-16 text-green-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        </div>
        <p>Your changes have been saved successfully!</p>
        <p class="text-sm text-gray-600 mt-2">All settings have been updated and are now active.</p>
      </div>
    </Modal>

    <!-- Warning Modal -->
    <Modal
      v-model="showWarningModal"
      title="Warning"
      subtitle="Please review this information"
      confirm-text="I Understand"
      confirm-variant="warning"
      @confirm="showWarningModal = false"
    >
      <div class="flex items-start gap-3">
        <svg class="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
        </svg>
        <div>
          <p class="font-medium mb-2">Important Notice</p>
          <p class="text-sm text-gray-600">This action may affect your current configurations. Please make sure you have reviewed all the details before proceeding.</p>
        </div>
      </div>
    </Modal>

    <!-- Danger Modal -->
    <Modal
      v-model="showDangerModal"
      title="Delete Item?"
      subtitle="This action cannot be undone"
      confirm-text="Yes, Delete"
      cancel-text="No, Keep It"
      confirm-variant="danger"
      @confirm="handleDelete"
    >
      <div class="flex items-start gap-3">
        <svg class="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
        </svg>
        <div>
          <p class="font-medium mb-2">This is a destructive action</p>
          <p class="text-sm text-gray-600">Once deleted, this item cannot be recovered. All associated data will be permanently removed from our servers.</p>
        </div>
      </div>
    </Modal>

    <!-- Loading Modal -->
    <Modal
      v-model="showLoadingModal"
      title="Processing"
      subtitle="Please wait while we process your request"
      confirm-text="Process"
      :loading="isLoading"
      @confirm="handleLoadingAction"
    >
      <p>Click "Process" to start a simulated 2-second loading operation.</p>
      <p class="text-sm text-gray-600 mt-2">The button will show a loading spinner while processing.</p>
    </Modal>

    <!-- Large Modal -->
    <Modal
      v-model="showLargeModal"
      title="Large Modal Example"
      subtitle="This modal contains more content"
      max-width="2xl"
      @confirm="showLargeModal = false"
    >
      <div class="space-y-4">
        <section>
          <h4 class="font-semibold mb-2">Section 1: Introduction</h4>
          <p>This is a large modal that can contain multiple sections of content. The modal automatically adjusts its height based on the content.</p>
        </section>

        <section>
          <h4 class="font-semibold mb-2">Section 2: Features</h4>
          <ul class="list-disc list-inside space-y-1 text-sm">
            <li>Automatic height adjustment</li>
            <li>Scrollable content area</li>
            <li>Responsive design</li>
            <li>Custom scrollbar styling</li>
          </ul>
        </section>

        <section>
          <h4 class="font-semibold mb-2">Section 3: Example Table</h4>
          <table class="w-full text-sm border-collapse">
            <thead>
              <tr class="border-b">
                <th class="text-left p-2">Feature</th>
                <th class="text-left p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr class="border-b">
                <td class="p-2">Responsive</td>
                <td class="p-2">✅ Yes</td>
              </tr>
              <tr class="border-b">
                <td class="p-2">Accessible</td>
                <td class="p-2">✅ Yes</td>
              </tr>
              <tr>
                <td class="p-2">Customizable</td>
                <td class="p-2">✅ Yes</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section>
          <h4 class="font-semibold mb-2">Section 4: Additional Info</h4>
          <p>You can add as much content as needed. The modal body becomes scrollable when content exceeds the viewport height.</p>
        </section>
      </div>
    </Modal>

    <!-- Custom Footer Modal -->
    <Modal
      v-model="showCustomFooterModal"
      title="Custom Footer Example"
      subtitle="This modal has a custom footer"
    >
      <template #footer>
        <div class="flex justify-between w-full gap-2">
          <button @click="showCustomFooterModal = false" class="btn-secondary">
            Maybe Later
          </button>
          <div class="flex gap-2">
            <button @click="handleOption1" class="btn-primary">
              Option 1
            </button>
            <button @click="handleOption2" class="btn-success">
              Option 2
            </button>
          </div>
        </div>
      </template>

      <p>This modal uses a custom footer slot with multiple action buttons.</p>
      <p class="text-sm text-gray-600 mt-2">You can customize the footer layout and add as many buttons as needed.</p>
    </Modal>

    <!-- No Footer Modal -->
    <Modal
      v-model="showNoFooterModal"
      title="No Footer Modal"
      subtitle="This modal doesn't have a footer"
      :show-footer="false"
    >
      <div class="text-center space-y-4">
        <div>
          <svg class="w-16 h-16 text-blue-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
        </div>
        <p>This modal doesn't have default footer buttons.</p>
        <p class="text-sm text-gray-600">You can close it using the X button or by clicking outside.</p>
        <button @click="showNoFooterModal = false" class="btn-primary mt-4">
          Got it!
        </button>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.examples-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.example-card {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1.5rem;
  transition: all 0.2s ease;
}

.example-card:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  border-color: #d1d5db;
}

.btn-primary {
  background-color: #0062FF;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.btn-primary:hover {
  background-color: #0052d9;
}

.btn-success {
  background-color: #10b981;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.btn-success:hover {
  background-color: #059669;
}

.btn-warning {
  background-color: #f59e0b;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.btn-warning:hover {
  background-color: #d97706;
}

.btn-danger {
  background-color: #ef4444;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.btn-danger:hover {
  background-color: #dc2626;
}

.btn-secondary {
  background-color: white;
  color: #374151;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid #d1d5db;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background-color: #f9fafb;
  border-color: #9ca3af;
}
</style>
