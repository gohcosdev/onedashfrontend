<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { fetchSessionInfo } from '../../../services/auth';
// 1. Import 'post' for the impersonation action
import { get, post } from '@/services/api.ts'; 
import { auth, stopImpersonation } from '@/services/auth'; 
import { navigateTo } from "@/services/navigate"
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
  id: number;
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
  password?: string;
  date_joined?: string;
  last_login?: string;
}

import UserEditForm from './UserEditForm.vue';
// 2. Import a new icon for the impersonate button
import { DocumentTextIcon, MagnifyingGlassIcon, UserIcon, PencilSquareIcon, ArrowRightOnRectangleIcon } from '@heroicons/vue/24/outline';

const users = ref<User[]>([]);
const loading = ref(true);
const searchQuery = ref('');
const currentPage = ref(1);
const itemsPerPage = 10;
const showEditModal = ref(false);
const selectedUser = ref<User | null>(null);

// Helper function to create default permissions
const createDefaultPermissions = (): UserPermissions => ({
  can_manage_profile: false,
  can_access_directory: false,
  can_view_products: false,
  can_manage_credentials: false,
  can_use_sso: false,
  can_monitor_domains: false,
  can_manage_domains: false,
  can_access_invoices: false,
  can_process_quotes: false,
  can_access_helpdesk: false,
  can_manage_partners: false,
  can_access_email: false,
  can_process_orders: false,
});

// This is a placeholder to know who is currently logged in.
// In a real app, you'd get this from your auth store (e.g., Pinia).
const currentUser = ref<User | null>({ 
  id: 3, 
  username: 'admin', 
  email: 'admin@example.com', 
  first_name: 'Super', 
  last_name: 'Admin', 
  is_active: true, 
  is_staff: true, 
  is_superuser: true,
  permissions: createDefaultPermissions()
});

const filteredUsers = computed(() => {
  // Ensure users.value is always an array
  const userList = Array.isArray(users.value) ? users.value : [];
  let filtered = userList;
  
  if (searchQuery.value) {
    filtered = filtered.filter(user => 
      user.username?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      user.first_name?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(searchQuery.value.toLowerCase())
    );
  }
  
  return filtered;
});

const paginatedUsers = computed(() => {
  // Ensure filteredUsers is always an array
  const userList = Array.isArray(filteredUsers.value) ? filteredUsers.value : [];
  const startIndex = (currentPage.value - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  return userList.slice(startIndex, endIndex);
});

const totalPages = computed(() => 
  Math.ceil(filteredUsers.value.length / itemsPerPage)
);

const fetchUsers = async () => {
  try {
    loading.value = true;
    console.log('Fetching users from API...');
    const response = await get('helpdesk/api/users/');
    console.log('Users API response:', response);
    
    // Ensure we always have an array
    if (Array.isArray(response)) {
      users.value = response;
    } else if (response && Array.isArray(response.results)) {
      users.value = response.results;
    } else if (response && Array.isArray(response.data)) {
      users.value = response.data;
    } else {
      console.warn('API response is not an array, using fallback data');
      users.value = [
        { id: 1, username: 'john.doe', email: 'john.doe@example.com', first_name: 'John', last_name: 'Doe', is_active: true, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() },
        { id: 2, username: 'jane.smith', email: 'jane.smith@example.com', first_name: 'Jane', last_name: 'Smith', is_active: true, is_staff: true, is_superuser: false, permissions: createDefaultPermissions() },
        { id: 3, username: 'admin', email: 'admin@example.com', first_name: 'Super', last_name: 'Admin', is_active: true, is_staff: true, is_superuser: true, permissions: createDefaultPermissions() },
        { id: 4, username: 'inactive_user', email: 'inactive@example.com', first_name: 'Ina', last_name: 'Ctive', is_active: false, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() },
        { id: 5, username: 'testuser', email: 'test@example.com', first_name: 'Test', last_name: 'User', is_active: true, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() }
      ];
    }
  } catch (error) {
    console.error('Failed to fetch users:', error);
    console.error('Error details:', error.response?.data || error.message);
    
    // Always provide fallback data to prevent slice errors
    users.value = [
      { id: 1, username: 'john.doe', email: 'john.doe@example.com', first_name: 'John', last_name: 'Doe', is_active: true, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() },
      { id: 2, username: 'jane.smith', email: 'jane.smith@example.com', first_name: 'Jane', last_name: 'Smith', is_active: true, is_staff: true, is_superuser: false, permissions: createDefaultPermissions() },
      { id: 3, username: 'admin', email: 'admin@example.com', first_name: 'Super', last_name: 'Admin', is_active: true, is_staff: true, is_superuser: true, permissions: createDefaultPermissions() },
      { id: 4, username: 'inactive_user', email: 'inactive@example.com', first_name: 'Ina', last_name: 'Ctive', is_active: false, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() },
      { id: 5, username: 'testuser', email: 'test@example.com', first_name: 'Test', last_name: 'User', is_active: true, is_staff: false, is_superuser: false, permissions: createDefaultPermissions() }
    ];
  } finally {
    loading.value = false;
  }
};

// 3. ✨ New method to handle the impersonation API call
const impersonateUser = async (userToImpersonate: User) => {
  if (!window.confirm(`Are you sure you want to act as ${userToImpersonate.username}?`)) {
    return;
  }
  
  try {
    const formData = new FormData();
    formData.append('user_id', userToImpersonate.id.toString());
    
    await post('api/impersonate/start/', formData);

    auth.isImpersonating = true;
    auth.userProfile = userToImpersonate;
    auth.realUser = currentUser.value;

    // On success, reload the entire application. This is the simplest
    // and most reliable way to ensure all frontend state (user info,
    // permissions, etc.) is updated to reflect the new identity.

    window.location.href = '/dashboard';

  } catch (error) {
    console.error('Failed to start impersonation:', error);
    alert('An error occurred. You may not have permission to impersonate this user.');
  }
};

const openEditModal = (user: User) => {
  selectedUser.value = { 
    ...user,
    permissions: user.permissions || createDefaultPermissions()
  };
  showEditModal.value = true;
};

const handleUserUpdated = () => {
  showEditModal.value = false;
  selectedUser.value = null;
  fetchUsers();
};

const handleCloseEditModal = () => {
  showEditModal.value = false;
  selectedUser.value = null;
};

onMounted(() => {
  fetchUsers();
  // In a real app, you would also fetch the current user's data here
  // to populate the `currentUser` ref.
});
</script>

<template>

  <div v-if="auth.isImpersonating" class="impersonation-banner">
    <p>
      You are currently acting as <strong>{{ auth.userProfile.username }}</strong>.
      All actions will be performed on their behalf.
    </p>
    <button @click="stopImpersonation">
      Return to your account ({{ auth.realUser.username }})
    </button>
  </div>
  <div class="component-container">
    <div class="component-header">
      <h2 class="component-title">
        <UserIcon class="title-icon" />
        Users Management
      </h2>
      <div class="search-container">
        <MagnifyingGlassIcon class="search-icon" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search users..."
          class="search-input"
        />
      </div>
    </div>

    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>User</th>
            <th>Email</th>
            <th>Name</th>
            <th>Status</th>
            <th>Staff</th>
            <th class="actions-column">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading" v-for="n in 5" :key="n" class="loading-row">
            <td>
              <div class="loading-cell">
                <div class="loading-avatar"></div>
                <div class="loading-text short"></div>
              </div>
            </td>
            <td><div class="loading-text medium"></div></td>
            <td><div class="loading-text short"></div></td>
            <td><div class="loading-pill"></div></td>
            <td><div class="loading-pill"></div></td>
            <td><div class="loading-button"></div></td>
          </tr>
          <tr v-else v-for="user in paginatedUsers" :key="user.id" class="data-row">
            <td class="user-cell">
              <div class="user-avatar">
                <UserIcon class="avatar-icon" />
              </div>
              <div class="user-name">{{ user.username }}</div>
            </td>
            <td class="email-cell">{{ user.email }}</td>
            <td class="name-cell">{{ user.first_name }} {{ user.last_name }}</td>
            <td>
              <span :class="['status-pill', user.is_active ? 'active' : 'inactive']">
                {{ user.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td>
              <span :class="['status-pill', user.is_staff ? 'staff' : 'non-staff']">
                {{ user.is_staff ? 'Yes' : 'No' }}
              </span>
            </td>
            <td class="actions-cell">
              <button
                @click="openEditModal(user)"
                class="action-button"
              >
                <PencilSquareIcon class="button-icon" />
                Manage
              </button>
              <button
                @click="impersonateUser(user)"
                class="action-button impersonate-button"
                :disabled="currentUser?.id === user.id"
                title="Act on behalf of this user"
              >
                <ArrowRightOnRectangleIcon class="button-icon" />
                Impersonate
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="pagination-container">
      <div class="pagination-info">
        Showing {{ (currentPage - 1) * itemsPerPage + 1 }} to {{ Math.min(currentPage * itemsPerPage, filteredUsers.length) }} of {{ filteredUsers.length }} results
      </div>
      <div class="pagination-controls">
        <button
          @click="currentPage--"
          :disabled="currentPage === 1"
          class="pagination-button"
        >
          Previous
        </button>
        <span class="pagination-page">
          Page {{ currentPage }} of {{ totalPages }}
        </span>
        <button
          @click="currentPage++"
          :disabled="currentPage === totalPages"
          class="pagination-button"
        >
          Next
        </button>
      </div>
    </div>

    <UserEditForm 
      v-if="showEditModal" 
      :user="selectedUser" 
      @user-updated="handleUserUpdated" 
      @close="handleCloseEditModal"
    />
  </div>
</template>

<style scoped>
/* Base styles */
.component-container {
  background-color: #ffffff;
  border-radius: 16px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  border: 1px solid #e5e7eb;
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  overflow: hidden;
  transition: all 0.3s ease;
}

.component-container:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.component-header {
  display: flex;
  flex-direction: column;
  padding: 16px 24px;
  border-bottom: 1px solid #dadce0;
}

@media (min-width: 768px) {
  .component-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
}

.component-title {
  font-size: 1.125rem;
  font-weight: 500;
  color: #202124;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.title-icon {
  width: 20px;
  height: 20px;
  color: #5f6368;
}

.search-container {
  position: relative;
  min-width: 200px;
  max-width: 300px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: #5f6368;
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 36px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 0.875rem;
  color: #202124;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #1a73e8;
  box-shadow: 0 0 0 2px rgba(26,115,232,0.2);
}

.table-container {
  overflow-x: auto;
  width: 100%;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 600px;
}

.data-table th {
  text-align: left;
  padding: 14px 16px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #ffffff;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-bottom: 2px solid #667eea;
}

.data-table td {
  padding: 12px 16px;
  font-size: 0.8125rem;
  color: #202124;
  border-bottom: 1px solid #e0e0e0;
}

.actions-column {
  text-align: center;
}

.loading-row {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 0.6;
  }
  50% {
    opacity: 0.3;
  }
}

.loading-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.loading-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #f1f3f4;
}

.loading-text {
  height: 16px;
  border-radius: 4px;
  background-color: #f1f3f4;
}

.loading-text.short {
  width: 80px;
}

.loading-text.medium {
  width: 120px;
}

.loading-pill {
  width: 60px;
  height: 24px;
  border-radius: 12px;
  background-color: #f1f3f4;
  margin: 0 auto;
}

.loading-button {
  width: 80px;
  height: 32px;
  border-radius: 4px;
  background-color: #f1f3f4;
  margin: 0 auto;
}

.data-row:hover {
  background: linear-gradient(to right, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
  transform: scale(1.005);
  transition: all 0.2s ease;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e8f0fe;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-icon {
  width: 16px;
  height: 16px;
  color: #1a73e8;
}

.user-name {
  font-weight: 500;
}

.email-cell {
  color: #5f6368;
}

.name-cell {
  font-weight: 500;
}

.status-pill {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 500;
}

.status-pill.active {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.status-pill.inactive {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
}

.status-pill.staff {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(139, 92, 246, 0.3);
}

.status-pill.non-staff {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
}

/* 5. ✨ Updated styles for the actions cell and new button */
.actions-cell {
  text-align: right;
  white-space: nowrap;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.action-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);
}

.action-button:hover {
  background: linear-gradient(135deg, #5568d3 0%, #6b3fa0 100%);
  box-shadow: 0 6px 12px rgba(102, 126, 234, 0.4);
  transform: translateY(-2px);
}

.action-button:disabled {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%);
  cursor: not-allowed;
  opacity: 0.6;
  box-shadow: none;
  transform: none;
}

.impersonate-button {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  box-shadow: 0 4px 6px rgba(139, 92, 246, 0.3);
}

.impersonate-button:hover:not(:disabled) {
  background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
  box-shadow: 0 6px 12px rgba(139, 92, 246, 0.4);
}

.button-icon {
  width: 14px;
  height: 14px;
}

.pagination-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-top: 1px solid #dadce0;
  gap: 16px;
}

@media (min-width: 640px) {
  .pagination-container {
    flex-direction: row;
  }
}

.pagination-info {
  font-size: 0.8125rem;
  color: #5f6368;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-button {
  padding: 6px 12px;
  background-color: transparent;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 0.8125rem;
  color: #1a73e8;
  cursor: pointer;
  transition: background-color 0.2s;
}

.pagination-button:hover:not(:disabled) {
  background-color: #f8f9fa;
}

.pagination-button:disabled {
  color: #9aa0a6;
  cursor: not-allowed;
  opacity: 0.7;
}

.pagination-page {
  font-size: 0.8125rem;
  color: #5f6368;
  padding: 0 8px;
}

.impersonation-banner {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: #ffffff;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  text-align: center;
  font-size: 0.9rem;
  position: sticky;
  top: 0;
  z-index: 1000;
  box-shadow: 0 4px 6px rgba(139, 92, 246, 0.3);
}
.impersonation-banner p {
  margin: 0;
  font-weight: 500;
}
.impersonation-banner button {
  background-color: #ffffff;
  color: #7c3aed;
  border: 2px solid #ffffff;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.impersonation-banner button:hover {
  background-color: #7c3aed;
  color: #ffffff;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}
</style>