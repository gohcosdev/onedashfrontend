<template>
  <div class="min-h-screen bg-gray-50 py-8">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">User Management</h1>
            <p class="mt-2 text-gray-600">
              Manage team members, permissions, and access controls
            </p>
          </div>
          <button
            @click="showInviteModal = true"
            class="btn btn-primary flex items-center"
          >
            <UserPlus class="h-4 w-4 mr-2" />
            Invite User
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div class="card p-6">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <Users class="h-8 w-8 text-blue-600" />
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Total Users</p>
              <p class="text-2xl font-bold text-gray-900">{{ totalUsers }}</p>
            </div>
          </div>
        </div>

        <div class="card p-6">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <CheckCircle class="h-8 w-8 text-green-600" />
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Active</p>
              <p class="text-2xl font-bold text-gray-900">{{ activeUsersCount }}</p>
            </div>
          </div>
        </div>

        <div class="card p-6">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <Clock class="h-8 w-8 text-yellow-600" />
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Pending</p>
              <p class="text-2xl font-bold text-gray-900">{{ pendingUsersCount }}</p>
            </div>
          </div>
        </div>

        <div class="card p-6">
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <AlertCircle class="h-8 w-8 text-red-600" />
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Suspended</p>
              <p class="text-2xl font-bold text-gray-900">{{ suspendedUsersCount }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Environment Info -->
      <div v-if="useMockData" class="mb-6">
        <div class="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div class="flex">
            <div class="flex-shrink-0">
              <Info class="h-5 w-5 text-blue-400" />
            </div>
            <div class="ml-3">
              <p class="text-sm text-blue-700">
                <strong>Demo Mode:</strong> Using mock data. Set <code class="bg-blue-100 px-1 rounded">VITE_API_BASE_URL</code> 
                in your environment to connect to a real Django API.
              </p>
              <p class="text-sm text-blue-600 mt-1">
                Editable fields: <code class="bg-blue-100 px-1 rounded">{{ allowedEditFields.join(', ') }}</code>
                (configurable via <code class="bg-blue-100 px-1 rounded">VITE_ALLOWED_EDIT_FIELDS</code>)
                )
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading && users.length === 0" class="flex justify-center py-12">
        <div class="flex items-center">
          <Loader2 class="h-6 w-6 text-blue-600 animate-spin mr-3" />
          <span class="text-gray-600">Loading users...</span>
        </div>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="card p-6 border-red-200 bg-red-50">
        <div class="flex">
          <div class="flex-shrink-0">
            <AlertCircle class="h-5 w-5 text-red-400" />
          </div>
          <div class="ml-3">
            <h3 class="text-sm font-medium text-red-800">Error</h3>
            <div class="mt-2 text-sm text-red-700">
              <p>{{ error }}</p>
            </div>
            <div class="mt-4">
              <button @click="loadUsers()" class="btn btn-secondary text-sm">
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- User List -->
      <div v-else>
        <!-- Pending Invitations Panel -->
        <PendingInvitationsPanel
          v-if="showPendingInvitations && pendingInvitations.length > 0"
          :invitations="pendingInvitations"
          :loading="invitationsLoading"
          @refresh="handleRefreshInvitations"
          @resend="handleResendInvitation"
        />

         <div v-if="expandedUsers.size > 0" class="mt-6 space-y-4">
          <UserPermissionsPanel
            v-for="user in expandedUsersList"
            :key="`permissions-${user.id}`"
            :user="user"
            :loading="loading"
            @update-permissions="handleUpdatePermissions"
          />
        </div>

        <UserList
          :users="users"
          @edit-user="handleEditUser"
          @delete-user="handleDeleteUser"
          @resend-invite="handleResendInvite"
          @show-invite-modal="showInviteModal = true"
          @toggle-permissions="handleTogglePermissions"
        />

        <!-- Permissions Panels -->
       
      </div>

      <!-- Modals -->
      <UserInviteModal
        v-if="showInviteModal"
        @close="showInviteModal = false"
        @invite="handleInviteUser"
      />

      <UserEditForm
        v-if="editingUser"
        :user="editingUser"
        @close="editingUser = null"
        @user-updated="handleUserUpdated"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { 
  UserPlus, 
  Users, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Loader2, 
  Info 
} from 'lucide-vue-next';
import { useUserManagement } from './composables/useUserManagement';
import type { User, UserInvite, UserPermissions } from '../types/user';

import UserList from './UserList.vue';
import UserInviteModal from './UserInviteModal.vue';
import UserEditForm from './admin/components/UserEditForm.vue';
import UserPermissionsPanel from './UserPermissionsPanel.vue';
import PendingInvitationsPanel from './PendingInvitationsPanel.vue';

// Composable
const {
  users,
  loading,
  error,
  totalUsers,
  useMockData,
  allowedEditFields,
  loadUsers,
  inviteUser,
  updateUser,
  updateUserPermissions,
  deleteUser,
  pendingInvitations,
  invitationsLoading,
  loadPendingInvitations,
  resendInvitation
} = useUserManagement();

// Local state
const showInviteModal = ref(false);
const editingUser = ref<User | null>(null);
const expandedUsers = ref(new Set<string>());
const showPendingInvitations = ref(true);

// Computed
const activeUsersCount = computed(() => 
  users.value.filter(u => u.status === 'active').length
);

const pendingUsersCount = computed(() => 
  users.value.filter(u => u.status === 'pending').length
);

const suspendedUsersCount = computed(() => 
  users.value.filter(u => u.status === 'suspended').length
);

const expandedUsersList = computed(() => 
  users.value.filter(user => expandedUsers.value.has(user.id))
);

// Event handlers
const handleInviteUser = async (invite: UserInvite) => {
  const success = await inviteUser(invite);
  if (success) {
    showInviteModal.value = false;
  }
};

const handleEditUser = (user: User) => {
  editingUser.value = user;
};

const handleUserUpdated = async () => {
  // Refresh the user list when a user is updated
  await loadUsers();
  editingUser.value = null;
};

const handleDeleteUser = async (id: string) => {
  if (confirm('Are you sure you want to delete this user?')) {
    await deleteUser(id);
  }
};

const handleResendInvite = async (id: string) => {
  await resendInvitation(id);
  await loadPendingInvitations();
};

const handleResendInvitation = async (invitationId: string, message?: string) => {
  const success = await resendInvitation(invitationId, message);
  if (success) {
    await loadPendingInvitations();
  }
};

const handleRefreshInvitations = async () => {
  await loadPendingInvitations();
};

const handleTogglePermissions = (user: User) => {
  if (expandedUsers.value.has(user.id)) {
    expandedUsers.value.delete(user.id);
  } else {
    expandedUsers.value.add(user.id);
  }
};

const handleUpdatePermissions = async (id: string, permissions: Partial<UserPermissions>) => {
  await updateUserPermissions(id, permissions);
};

// Initialize
onMounted(() => {
  loadUsers();
  loadPendingInvitations();
});
</script>