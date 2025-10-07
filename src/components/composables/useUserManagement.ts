import { ref, computed  } from 'vue';
import type { User, UserInvite, UserPermissions } from '../../types/user';
import { userApi } from '../../api/userApi';
import { PERMISSION_LABELS, DEFAULT_PERMISSIONS } from '../../types/user';

export function useUserManagement() {
  const users = ref<User[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const currentPage = ref(1);
  const totalUsers = ref(0);
  const useMockData = ref(false); // Default to false for now

  // Environment-based editable fields
  const allowedEditFields = computed(() => {
    // Default fields if no environment variable is set
    const defaultFields = 'firstName,lastName,role,email,phone,company,department';
    return defaultFields.split(',').map((field: string) => field.trim());
  });

  const loadUsers = async (page = 1) => {
    loading.value = true;
    error.value = null;
    
    try {
      console.log('🔄 Loading users from API...');
      console.log('🔄 Loading state:', loading.value);
      const response = await userApi.getUsers(page);
      console.log('✅ API response received:', response);
      
      // Map users and ensure they have proper status derived from is_active
      users.value = response.map(user => ({
        ...user,
        status: user.is_active ? 'active' : 'suspended', // Derive status from is_active
        permissions: user.permissions ? {
          ...DEFAULT_PERMISSIONS,
          ...user.permissions
        } : DEFAULT_PERMISSIONS
      }));
      totalUsers.value = response.length; // Since Django returns array, use length
      currentPage.value = page;
      console.log(`✅ Successfully loaded ${users.value.length} users`);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.message || 'Failed to load users';
      error.value = errorMessage;
      console.error('❌ Error loading users:', err);
      console.error('❌ Error message:', err.message);
      console.error('❌ Error details:', err.response?.data);
    } finally {
      loading.value = false;
    }
  };

  const inviteUser = async (invite: UserInvite): Promise<boolean> => {
    loading.value = true;
    error.value = null;
    
    try {
      // Prepare invitation data
      const invitationData = {
        email: invite.email,
        first_name: invite.firstName || '',
        last_name: invite.lastName || '',
        job_title: invite.jobTitle || '',
        department: invite.department || '',
        permissions: invite.permissions || invite.initial_permissions || {},
        send_invite_email: true,
        custom_message: invite.message || ''
      };
      
      // Send invitation via API
      const response = await userApi.inviteUser(invitationData as UserInvite);
      
      // Refresh user list to include the new invited user
      await loadUsers();
      
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to invite user';
      console.error('Error inviting user:', err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const updateUser = async (id: string, userData: Partial<User>): Promise<boolean> => {
    loading.value = true;
    error.value = null;
    
    try {
      const response = await userApi.updateUser(id, userData);

      const userIndex = users.value.findIndex(u => u.id === id);
      if (userIndex !== -1) {
        users.value[userIndex] = response;
      }
      return true;
    } catch (err) {
      error.value = 'Failed to update user';
      console.error('Error updating user:', err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const updateUserPermissions = async (id: string, permissions: Partial<UserPermissions>): Promise<boolean> => {
    loading.value = true;
    error.value = null;
    
    try {
      // Filter out keycloak_roles from the update
      const permissionsToUpdate = Object.entries(permissions).reduce((acc, [key, value]) => {
        if (key !== 'keycloak_roles') {
          acc[key] = value;
        }
        return acc;
      }, {} as Partial<UserPermissions>);

      const response = await userApi.updateUserPermissions(id, permissionsToUpdate);
      
      // Update local state with response
      const userIndex = users.value.findIndex(u => u.id === id);
      if (userIndex !== -1) {
        users.value[userIndex] = {
          ...users.value[userIndex],
          permissions: {
            ...users.value[userIndex].permissions,
            ...response.permissions
          }
        };
      }
      
      return true;
    } catch (err) {
      error.value = 'Failed to update permissions';
      console.error('Error updating permissions:', err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const deleteUser = async (id: string): Promise<boolean> => {
    loading.value = true;
    error.value = null;
    
    try {
      await userApi.deleteUser(id);
      users.value = users.value.filter(u => u.id !== id);
      totalUsers.value--;
      return true;
    } catch (err) {
      error.value = 'Failed to delete user';
      console.error('Error deleting user:', err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  const getUserPermissions = async (id: string): Promise<UserPermissions | null> => {
    try {
      const response = await userApi.getUserPermissions(id);
      return response.permissions;
    } catch (err) {
      console.error('Failed to fetch user permissions:', err);
      return null;
    }
  };

  const pendingInvitations = ref<any[]>([]);
  const invitationsLoading = ref(false);

  const loadPendingInvitations = async (page = 1) => {
    invitationsLoading.value = true;
    try {
      const response = await userApi.getPendingInvitations(page);
      pendingInvitations.value = response.results || [];
      return response;
    } catch (err) {
      console.error('Failed to load pending invitations:', err);
      error.value = 'Failed to load pending invitations';
      return { results: [], count: 0 };
    } finally {
      invitationsLoading.value = false;
    }
  };

  const resendInvitation = async (invitationId: string, customMessage?: string): Promise<boolean> => {
    loading.value = true;
    error.value = null;
    
    try {
      await userApi.resendInvite(invitationId, customMessage);
      // Refresh pending invitations list
      await loadPendingInvitations();
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to resend invitation';
      console.error('Error resending invitation:', err);
      return false;
    } finally {
      loading.value = false;
    }
  };

  return {
    users,
    loading,
    error,
    currentPage,
    totalUsers,
    useMockData,
    allowedEditFields,
    loadUsers,
    inviteUser,
    updateUser,
    updateUserPermissions,
    deleteUser,
    getUserPermissions,
    pendingInvitations,
    invitationsLoading,
    loadPendingInvitations,
    resendInvitation,
  }
}