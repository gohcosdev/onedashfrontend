import type { User, UserInvite, ApiResponse, PaginatedResponse, UserPermissions } from '../types/user';
import { get, post, put, patch, del } from '@/services/api';

class UserApiService {
  async getUsers(page = 1, pageSize = 20): Promise<User[]> {
    // Using the Django UserManagementView endpoint
    const response = await get('/api/users/', {
      requiresAuth: true,
      params: { page, page_size: pageSize }
    });
    
    // Handle multiple API response formats
    if (Array.isArray(response)) {
      return response;
    } else if (response && Array.isArray(response.users)) {
      // UserManagementView format: { users: [...], total_count: ..., can_invite_users: ... }
      return response.users;
    } else if (response && Array.isArray(response.results)) {
      // Paginated format: { results: [...] }
      return response.results;
    }
    return [];
  }

  async getUser(id: string): Promise<User> {
    return get(`/api/users/${id}/`, { requiresAuth: true });
  }

  async inviteUser(invite: UserInvite): Promise<User> {
    // Use the new backend invitation endpoint
    return post('/api/users/invite/', {
      email: invite.email,
      firstName: invite.firstName || '',
      lastName: invite.lastName || '',
      role: invite.role || 'user',
      permissions: invite.permissions || invite.initial_permissions || {},
      keycloak_roles: [], // Can be populated based on role
      message: invite.message || ''
    }, { requiresAuth: true });
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    // Using the Django getAndUpdateUsers PATCH endpoint
    return patch(`/api/users/${id}/`, userData, { requiresAuth: true });
  }

  async getUserPermissions(id: string): Promise<{ permissions: UserPermissions }> {
    return get(`/api/users/${id}/permissions/`, { requiresAuth: true });
  }

  async updateUserPermissions(id: string, permissions: Partial<UserPermissions>): Promise<{ permissions: UserPermissions }> {
    return patch(`/api/users/${id}/permissions/`, { permissions }, { requiresAuth: true });
  }

  async deleteUser(id: string): Promise<null> {
    return del(`/api/users/${id}/`, { requiresAuth: true });
  }

  async resendInvite(invitationId: string, customMessage?: string): Promise<{ message: string; email?: string; resend_count?: number }> {
    return post(`/api/invitations/${invitationId}/resend/`, { message: customMessage }, { requiresAuth: true });
  }

  async getPendingInvitations(page = 1, pageSize = 20): Promise<PaginatedResponse<any>> {
    const response = await get('/api/invitations/', {
      requiresAuth: true,
      params: { page, page_size: pageSize }
    });
    return response;
  }

  async acceptInvitation(token: string, password: string, confirmPassword: string): Promise<{ message: string; user: User }> {
    return post('/api/invitations/accept/', {
      token,
      password,
      confirm_password: confirmPassword
    }, { requiresAuth: false });
  }
}

export const userApi = new UserApiService();