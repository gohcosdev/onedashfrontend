<template>
  <div class="space-y-4">
    <!-- User Cards -->
    <div 
      v-for="user in users" 
      :key="user.id" 
      class="card animate-fade-in"
    >
      <div class="p-4">
        <div class="flex items-start justify-between">
          <div class="flex items-center space-x-4">
            <img
              :src="getAvatarUrl(user)"
              :alt="`${user.first_name} ${user.last_name}`"
              class="h-12 w-12 rounded-full object-cover"
            />
            <div>
              <div class="flex items-center space-x-2">
                <h3 class="text-lg font-medium text-gray-900">
                  {{ user.first_name }} {{ user.last_name }}
                </h3>
                <StatusBadge :status="user.status || (user.is_active ? 'active' : 'suspended')" />
              </div>
              <p class="text-sm text-gray-500">{{ user.username }}</p>
               <p class="text-sm text-gray-500">{{ user.email }}</p>
              <p class="text-xs text-gray-400 capitalize">{{ user.is_staff ? 'Staff' : 'User' }}</p>
              <div class="text-xs text-gray-400 mt-1">
                <span>Joined {{ formatDate(user.date_joined) }}</span>
                <span v-if="user.last_login" class="ml-2">
                  • Last login {{ formatDate(user.last_login) }}
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center space-x-2">
            <button
              @click="$emit('editUser', user)"
              class="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              title="Edit user"
            >
              <Edit class="h-4 w-4" />
            </button>
            
            <button
              v-if="user.status === 'pending'"
              @click="$emit('resendInvite', user.id)"
              class="p-2 text-blue-400 hover:text-blue-600 transition-colors"
              title="Resend invitation"
            >
              <Mail class="h-4 w-4" />
            </button>

            <button
              @click="confirmDelete(user)"
              class="p-2 text-red-400 hover:text-red-600 transition-colors"
              title="Delete user"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Permissions Summary -->
        <div class="mt-4 pt-4 border-t border-gray-200">
          <div class="flex items-center justify-between">
            <div class="text-sm text-gray-600">
              <span class="font-medium">{{ activePermissionsCount(user.permissions) }}</span>
              of {{ totalPermissions }} permissions enabled
            </div>
            <button
              @click="$emit('togglePermissions', user)"
              class="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Manage Permissions
            </button>
          </div>
          
          <!-- Permission Preview -->
          <div class="flex flex-wrap gap-1 mt-2">
            <span
              v-for="key in getActivePermissions(user.permissions)"
              :key="key"
              class="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800"
            >
              {{ PERMISSION_LABELS[key as keyof typeof PERMISSION_LABELS] }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="users.length === 0" class="card p-8 text-center">
      <UserPlus class="h-12 w-12 text-gray-400 mx-auto mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">No users found</h3>
      <p class="text-gray-500 mb-4">Get started by inviting your first team member.</p>
      <button @click="$emit('showInviteModal')" class="btn btn-primary">
        Invite User
      </button>
    </div>

    <!-- Delete Confirmation Modal -->
    <div 
      v-if="userToDelete" 
      class="fixed inset-0 bg-white bg-opacity-50 flex items-center justify-center z-50"
      @click.self="userToDelete = null"
    >
      <div class="card w-full max-w-sm mx-4">
        <div class="p-6">
          <div class="flex items-center mb-4">
            <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <AlertTriangle class="h-6 w-6 text-red-600" />
            </div>
          </div>
          <div class="text-center">
            <h3 class="text-lg leading-6 font-medium text-gray-900 mb-2">
              Delete User
            </h3>
            <p class="text-sm text-gray-500 mb-4">
              Are you sure you want to delete {{ userToDelete.first_name }} {{ userToDelete.last_name }}? 
              This action cannot be undone.
            </p>
          </div>
          <div class="flex space-x-3">
            <button
              @click="userToDelete = null"
              class="flex-1 btn btn-secondary"
            >
              Cancel
            </button>
            <button
              @click="handleDelete"
              class="flex-1 btn btn-danger"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { Edit, Mail, Trash2, UserPlus, AlertTriangle } from 'lucide-vue-next';
import type { User } from '../types/user';
import { PERMISSION_LABELS } from '../types/user';
import StatusBadge from './UserStatBadge.vue';
import md5 from 'crypto-js/md5';
import defaultAvatar from '@/icons/default-avatar.png';
defineProps<{
  users: User[];
}>();

const emit = defineEmits<{
  editUser: [user: User];
  deleteUser: [id: string];
  resendInvite: [id: string];
  showInviteModal: [];
  togglePermissions: [user: User];
}>();

const userToDelete = ref<User | null>(null);

const totalPermissions = Object.keys(PERMISSION_LABELS).length;

const activePermissionsCount = (permissions: User['permissions']) => {
  return Object.values(permissions).filter(Boolean).length;
};

const getActivePermissions = (permissions: User['permissions']) => {
  return Object.entries(permissions)
    .filter(([_, value]) => value)
    .map(([key, _]) => key);
};

const confirmDelete = (user: User) => {
  userToDelete.value = user;
};

const handleDelete = () => {
  if (userToDelete.value) {
    emit('deleteUser', userToDelete.value.id);
    userToDelete.value = null;
  }
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

// --- Avatar URL Logic (same as EditProfile.vue) ---
const getGravatarUrl = (email?: string) => {
  if (!email) return '/default-gravatar.jpg';
  const hash = md5(email.trim().toLowerCase());
  return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=128`;
};

const getAvatarUrl = (user: User) => {
  if (user.avatar_url) return user.avatar_url; // from backend
  if (user.email) return getGravatarUrl(user.email); // gravatar fallback
  return defaultAvatar; // final fallback
};
</script>