<template>
  <div class="fixed inset-0 bg-white bg-opacity-50 flex items-center justify-center z-50" @click.self="handleBackdropClick">
    <div class="card w-full max-w-md mx-4 animate-slide-up">
      <div class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-gray-900">Invite New User</h2>
          <button @click="handleClose" class="text-gray-400 hover:text-gray-600">
            <X class="h-5 w-5" />
          </button>
        </div>

        <form @submit.prevent="handleInvite" class="space-y-4">
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              required
              class="input-field"
              placeholder="user@company.com"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="firstName" class="block text-sm font-medium text-gray-700 mb-1">
                First Name
              </label>
              <input
                id="firstName"
                v-model="form.firstName"
                type="text"
                class="input-field"
                placeholder="John"
              />
            </div>
            <div>
              <label for="lastName" class="block text-sm font-medium text-gray-700 mb-1">
                Last Name
              </label>
              <input
                id="lastName"
                v-model="form.lastName"
                type="text"
                class="input-field"
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <label for="role" class="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select id="role" v-model="form.role" class="input-field">
              <option value="user">User</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-3">
              Permissions
            </label>
            <div class="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-md p-3">
              <div
                v-for="(label, key) in PERMISSION_LABELS"
                :key="key"
                class="flex items-center"
              >
                <input
                  :id="key"
                  v-model="form.permissions[key]"
                  type="checkbox"
                  class="h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
                />
                <label :for="key" class="ml-2 text-sm text-gray-700">
                  {{ label }}
                </label>
              </div>
            </div>
          </div>

          <div>
            <label for="message" class="block text-sm font-medium text-gray-700 mb-1">
              Welcome Message (Optional)
            </label>
            <textarea
              id="message"
              v-model="form.message"
              rows="3"
              class="input-field"
              placeholder="Welcome to our team! You'll receive an invitation email shortly."
            ></textarea>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-3">
              Email Template Customization (Optional)
            </label>
            <div class="space-y-3 border border-gray-200 rounded-md p-3 bg-gray-50">
              <div>
                <label for="emailSubject" class="block text-xs font-medium text-gray-600 mb-1">
                  Subject Line
                </label>
                <input
                  id="emailSubject"
                  v-model="form.emailSubject"
                  type="text"
                  class="input-field text-sm"
                  placeholder="Welcome to our team!"
                />
                <p class="text-xs text-gray-500 mt-1">Leave blank to use default subject</p>
              </div>
              <div>
                <label for="emailGreeting" class="block text-xs font-medium text-gray-600 mb-1">
                  Custom Greeting
                </label>
                <input
                  id="emailGreeting"
                  v-model="form.emailGreeting"
                  type="text"
                  class="input-field text-sm"
                  placeholder="Hi there,"
                />
              </div>
            </div>
          </div>

          <div class="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              @click="handleClose"
              class="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="loading"
              class="btn btn-primary"
            >
              <Loader2 v-if="loading" class="h-4 w-4 mr-2 animate-spin" />
              Send Invitation
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <!-- Confirmation Dialog -->
  <div 
    v-if="showConfirmDialog" 
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]"
    @click.self="showConfirmDialog = false"
  >
    <div class="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4">
      <div class="flex items-start mb-4">
        <div class="flex-shrink-0">
          <AlertCircle class="h-6 w-6 text-yellow-600" />
        </div>
        <div class="ml-3">
          <h3 class="text-lg font-medium text-gray-900">Discard changes?</h3>
          <p class="mt-2 text-sm text-gray-600">
            You have unsaved changes in the invitation form. Are you sure you want to close without sending?
          </p>
        </div>
      </div>
      <div class="flex justify-end space-x-3">
        <button
          @click="showConfirmDialog = false"
          class="btn btn-secondary"
        >
          Continue Editing
        </button>
        <button
          @click="confirmClose"
          class="btn bg-red-600 hover:bg-red-700 text-white"
        >
          Discard
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue';
import { X, Loader2, AlertCircle } from 'lucide-vue-next';
import type { UserInvite } from '../types/user';
import { DEFAULT_PERMISSIONS, PERMISSION_LABELS } from '../types/user';

const emit = defineEmits<{
  close: [];
  invite: [invite: UserInvite];
}>();

const loading = ref(false);
const showConfirmDialog = ref(false);

const form = reactive<UserInvite>({
  email: '',
  firstName: '',
  lastName: '',
  role: 'user',
  permissions: { ...DEFAULT_PERMISSIONS },
  message: '',
  emailSubject: '',
  emailGreeting: ''
});

// Check if form has any data
const hasFormData = computed(() => {
  return form.email.trim() !== '' ||
         (form.firstName && form.firstName.trim() !== '') ||
         (form.lastName && form.lastName.trim() !== '') ||
         (form.message && form.message.trim() !== '') ||
         (form.emailSubject && form.emailSubject.trim() !== '') ||
         (form.emailGreeting && form.emailGreeting.trim() !== '') ||
         form.role !== 'user' ||
         JSON.stringify(form.permissions) !== JSON.stringify(DEFAULT_PERMISSIONS);
});

const handleBackdropClick = () => {
  if (hasFormData.value) {
    showConfirmDialog.value = true;
  } else {
    emit('close');
  }
};

const handleClose = () => {
  if (hasFormData.value) {
    showConfirmDialog.value = true;
  } else {
    emit('close');
  }
};

const confirmClose = () => {
  showConfirmDialog.value = false;
  emit('close');
};

const handleInvite = async () => {
  loading.value = true;
  try {
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API call
    const invite = { ...form };
    emit('invite', invite);
    
    // Reset form
    form.email = '';
    form.firstName = '';
    form.lastName = '';
    form.role = 'user';
    form.permissions = { ...DEFAULT_PERMISSIONS };
    form.message = '';
    form.emailSubject = '';
    form.emailGreeting = '';
  } finally {
    loading.value = false;
  }
};
</script>