<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { patch } from '@/services/api'; // Make sure 'patch' is imported from your api service
import { XMarkIcon, UserIcon, CameraIcon } from '@heroicons/vue/24/outline';
import { CheckIcon } from '@heroicons/vue/24/solid';
import defaultAvatar from '@/icons/default-avatar.png'
import md5 from 'crypto-js/md5';

interface UserPermissions {
  can_manage_profile: boolean;
  can_access_directory: boolean;
  can_view_products: boolean;
  can_manage_credentials: boolean;
  can_use_sso: boolean;
  can_monitor_domains: boolean;
  can_manage_domains: boolean;
  can_access_invoices: boolean;
  can_process_quotes: boolean;
  can_access_helpdesk: boolean;
  can_manage_partners: boolean;
  can_access_email: boolean;
  can_process_orders: boolean;
  keycloak_roles?: any;
}

interface User {
  id: string | number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  // Profile fields
  phone?: string;
  job_title?: string;
  company?: string;
  department?: string;
  bio?: string;
  location?: string;
  timezone?: string;
  avatar_url?: string;
  // Permissions
  permissions: UserPermissions;
  password?: string; // Add this for the input field to bind to
  date_joined?: string;
  last_login?: string;
}

const props = defineProps<{
  user: User | null; // The user object to be edited
}>();

const emit = defineEmits(['user-updated', 'close']);

const editingUser = ref<User | null>(null);
const loading = ref(false);
const saveError = ref<string | null>(null);
const saveSuccess = ref(false);

// New refs for password fields
const newPassword = ref('');
const confirmPassword = ref('');
const passwordError = ref<string | null>(null); // To display password match errors

// Avatar handling
const fileInput = ref<HTMLInputElement | null>(null);
const avatarFile = ref<File | null>(null);
const previewAvatar = ref<string | null>(null);

// Permission labels
const PERMISSION_LABELS: Record<keyof Omit<UserPermissions, 'keycloak_roles'>, string> = {
  can_manage_profile: 'Profile Management',
  can_access_directory: 'Directory Access',
  can_view_products: 'Product & Service Viewing',
  can_manage_credentials: 'Credential Management',
  can_use_sso: 'SSO Authentication',
  can_monitor_domains: 'Domain Monitoring',
  can_manage_domains: 'Domain Administration',
  can_access_invoices: 'Invoice Access',
  can_process_quotes: 'Quote Processing',
  can_access_helpdesk: 'Help Desk Access',
  can_manage_partners: 'Partner Management',
  can_access_email: 'Email Access',
  can_process_orders: 'Order Processing'
};

// Watch for changes in the 'user' prop and update 'editingUser'
watch(() => props.user, (newUser) => {
  if (newUser) {
    // Create a deep copy. IMPORTANT: Do NOT copy the existing hashed password into the form.
    // It should always be empty for security, prompting the user to type a new one.
    editingUser.value = { 
      ...newUser, 
      password: '',
      permissions: { ...newUser.permissions }
    }; // Ensure password field is empty
    newPassword.value = ''; // Reset new password field
    confirmPassword.value = ''; // Reset confirm password field
    passwordError.value = null; // Clear password errors
    saveError.value = null; // Clear general errors
    saveSuccess.value = false; // Clear success state
    avatarFile.value = null;
    previewAvatar.value = null;
  } else {
    editingUser.value = null;
  }
}, { immediate: true });

const getGravatarUrl = (email?: string) => {
  if (!email) return '/default-gravatar.jpg';
  const hash = md5(email.trim().toLowerCase());
  return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=128`;
};

const getAvatarUrl = computed(() => {
  if (previewAvatar.value) return previewAvatar.value; // unsaved preview
  if (editingUser.value?.avatar_url) return editingUser.value.avatar_url; // from backend
  if (editingUser.value?.email) return getGravatarUrl(editingUser.value.email);
  return defaultAvatar;
});

const triggerFileUpload = () => fileInput.value?.click();

const handleFileUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) {
    avatarFile.value = file;
    const reader = new FileReader();
    reader.onload = e => { previewAvatar.value = e.target?.result as string; };
    reader.readAsDataURL(file);
  }
};

const saveUser = async () => {
  if (!editingUser.value || !editingUser.value.id) {
    saveError.value = 'No user selected for editing.';
    return;
  }

  // Password validation logic
  passwordError.value = null; // Clear previous password errors
  if (newPassword.value) { // Only validate if user is trying to change password
    if (newPassword.value !== confirmPassword.value) {
      passwordError.value = 'New password and confirm password do not match.';
      return; // Stop the save process
    }
    // Optional: Add more password validation here (e.g., minimum length, complexity)
    if (newPassword.value.length < 8) { // Example: minimum 8 characters
        passwordError.value = 'Password must be at least 8 characters long.';
        return;
    }
  }

  loading.value = true;
  saveError.value = null;
  saveSuccess.value = false;

  try {
    const url = `api/users/${editingUser.value.id}/`;
    
    // Prepare data to send
    const dataToSend: any = {
      username: editingUser.value.username,
      email: editingUser.value.email,
      first_name: editingUser.value.first_name,
      last_name: editingUser.value.last_name,
      is_active: editingUser.value.is_active,
      is_staff: editingUser.value.is_staff,
      is_superuser: editingUser.value.is_superuser,
      // Profile fields
      phone: editingUser.value.phone,
      job_title: editingUser.value.job_title,
      company: editingUser.value.company,
      department: editingUser.value.department,
      bio: editingUser.value.bio,
      location: editingUser.value.location,
      timezone: editingUser.value.timezone,
      // Permissions
      permissions: editingUser.value.permissions
    };

    // Add password to dataToSend ONLY if it's provided
    if (newPassword.value) {
      dataToSend.password = newPassword.value;
    }

    const response = await patch(url, dataToSend); // Use patch for partial updates

    console.log('User updated successfully:', response);
    saveSuccess.value = true;
    emit('user-updated'); // Notify parent component to refresh list
  } catch (error: any) {
    console.error('Failed to save user:', error);
    saveError.value = 'Failed to save user.';
    if (error.response && error.response.data) {
      // Display specific DRF validation errors
      saveError.value += ': ' + JSON.stringify(error.response.data);
    }
  } finally {
    loading.value = false;
  }
};

const updatePermission = (key: keyof UserPermissions, value: boolean) => {
  if (editingUser.value && key !== 'keycloak_roles') {
    editingUser.value.permissions[key] = value;
  }
};

const enableAllPermissions = () => {
  if (editingUser.value) {
    Object.keys(PERMISSION_LABELS).forEach(key => {
      updatePermission(key as keyof UserPermissions, true);
    });
  }
};

const disableAllPermissions = () => {
  if (editingUser.value) {
    Object.keys(PERMISSION_LABELS).forEach(key => {
      updatePermission(key as keyof UserPermissions, false);
    });
  }
};

const activePermissionsCount = computed(() => {
  if (!editingUser.value) return 0;
  return Object.entries(editingUser.value.permissions)
    .filter(([key, value]) => key !== 'keycloak_roles' && value)
    .length;
});

const totalPermissions = computed(() => Object.keys(PERMISSION_LABELS).length);

const closeForm = () => {
  emit('close');
};
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-4xl p-6 relative overflow-y-auto max-h-[90vh]">
      <button 
        @click="closeForm" 
        class="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
      >
        <XMarkIcon class="w-6 h-6" />
      </button>

      <h2 class="text-2xl font-bold mb-6 text-gray-800">Edit User: {{ editingUser?.username }}</h2>

      <form @submit.prevent="saveUser" class="space-y-6">
        <!-- Profile Photo Section -->
        <div class="bg-gray-50 rounded-lg p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">Profile Photo</h3>
          <div class="flex items-center space-x-6">
            <div class="relative">
              <div class="w-24 h-24 rounded-full overflow-hidden bg-gray-200 border-2 border-gray-300">
                <img 
                  v-if="getAvatarUrl" 
                  :src="getAvatarUrl" 
                  alt="Profile" 
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center">
                  <UserIcon class="w-12 h-12 text-gray-400" />
                </div>
              </div>
              <button
                type="button"
                @click="triggerFileUpload"
                class="absolute bottom-0 right-0 bg-white rounded-full p-1 shadow-lg border border-gray-300 hover:bg-gray-50"
              >
                <CameraIcon class="w-4 h-4 text-gray-600" />
              </button>
            </div>
            <div>
              <p class="text-sm text-gray-600 mb-2">Upload a new profile photo</p>
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                @change="handleFileUpload"
                class="hidden"
              />
              <button
                type="button"
                @click="triggerFileUpload"
                class="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Choose File
              </button>
            </div>
          </div>
        </div>

        <!-- Basic Information -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="username" class="block text-sm font-medium text-gray-700">Username</label>
            <input 
              v-model="editingUser!.username"
              type="text"
              id="username"
              required 
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700">Email</label>
            <input 
              v-model="editingUser!.email"
              type="email"
              id="email"
              required 
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="first_name" class="block text-sm font-medium text-gray-700">First Name</label>
            <input 
              v-model="editingUser!.first_name"
              type="text"
              id="first_name"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label for="last_name" class="block text-sm font-medium text-gray-700">Last Name</label>
            <input 
              v-model="editingUser!.last_name"
              type="text"
              id="last_name"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <!-- Professional Information -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="job_title" class="block text-sm font-medium text-gray-700">Job Title</label>
            <input 
              v-model="editingUser!.job_title"
              type="text"
              id="job_title"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label for="company" class="block text-sm font-medium text-gray-700">Company</label>
            <input 
              v-model="editingUser!.company"
              type="text"
              id="company"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="department" class="block text-sm font-medium text-gray-700">Department</label>
            <input 
              v-model="editingUser!.department"
              type="text"
              id="department"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label for="phone" class="block text-sm font-medium text-gray-700">Phone</label>
            <input 
              v-model="editingUser!.phone"
              type="tel"
              id="phone"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="location" class="block text-sm font-medium text-gray-700">Location</label>
            <input 
              v-model="editingUser!.location"
              type="text"
              id="location"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label for="timezone" class="block text-sm font-medium text-gray-700">Timezone</label>
            <input 
              v-model="editingUser!.timezone"
              type="text"
              id="timezone"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <!-- Bio -->
        <div>
          <label for="bio" class="block text-sm font-medium text-gray-700">Bio</label>
          <textarea 
            v-model="editingUser!.bio"
            id="bio"
            rows="3"
            class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 resize-none"
            placeholder="Tell us about yourself..."
          ></textarea>
        </div>

        <!-- User Status -->
        <div class="flex items-center space-x-6">
          <div class="flex items-center">
            <input 
              v-model="editingUser!.is_active"
              type="checkbox"
              id="is_active"
              class="h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
            />
            <label for="is_active" class="ml-2 text-sm font-medium text-gray-700">Active</label>
          </div>
          <div class="flex items-center">
            <input 
              v-model="editingUser!.is_staff"
              type="checkbox"
              id="is_staff"
              class="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <label for="is_staff" class="ml-2 text-sm font-medium text-gray-700">Staff</label>
          </div>
          <div class="flex items-center">
            <input 
              v-model="editingUser!.is_superuser"
              type="checkbox"
              id="is_superuser"
              class="h-4 w-4 text-red-600 rounded border-gray-300 focus:ring-red-500"
            />
            <label for="is_superuser" class="ml-2 text-sm font-medium text-gray-700">Superuser</label>
          </div>
        </div>

        <!-- Password Section -->
        <div class="border-t border-gray-200 pt-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">Change Password</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label for="newPassword" class="block text-sm font-medium text-gray-700">New Password</label>
              <input 
                v-model="newPassword"
                type="password"
                id="newPassword"
                placeholder="Leave empty to keep current password"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700">Confirm Password</label>
              <input 
                v-model="confirmPassword"
                type="password"
                id="confirmPassword"
                placeholder="Confirm new password"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Permissions Section -->
        <div class="border-t border-gray-200 pt-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-medium text-gray-900">User Permissions</h3>
            <div class="text-sm text-gray-500">
              {{ activePermissionsCount }} of {{ totalPermissions }} permissions enabled
            </div>
          </div>
          
          <div class="mb-4 flex space-x-2">
            <button
              type="button"
              @click="enableAllPermissions"
              class="px-3 py-1 text-sm text-green-600 hover:text-green-700 border border-green-600 rounded hover:bg-green-50"
            >
              Enable All
            </button>
            <button
              type="button"
              @click="disableAllPermissions"
              class="px-3 py-1 text-sm text-red-600 hover:text-red-700 border border-red-600 rounded hover:bg-red-50"
            >
              Disable All
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div
              v-for="(label, key) in PERMISSION_LABELS"
              :key="key"
              class="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <div class="flex-1">
                <label :for="`${editingUser?.id}-${key}`" class="text-sm font-medium text-gray-900 cursor-pointer">
                  {{ label }}
                </label>
              </div>
              <div class="flex items-center">
                <input
                  :id="`${editingUser?.id}-${key}`"
                  :checked="editingUser?.permissions[key as keyof UserPermissions]"
                  type="checkbox"
                  @change="updatePermission(key as keyof UserPermissions, ($event.target as HTMLInputElement).checked)"
                  class="h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Error Messages -->
        <div v-if="passwordError" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          {{ passwordError }}
        </div>

        <div v-if="saveError" class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          {{ saveError }}
        </div>

        <div v-if="saveSuccess" class="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
          User updated successfully!
        </div>

        <!-- Action Buttons -->
        <div class="flex justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            @click="closeForm"
            class="px-6 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="px-6 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            <span v-if="loading" class="mr-2">
              <svg class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </span>
            {{ loading ? 'Saving...' : 'Save User' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>