export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  permissions: UserPermissions;
  date_joined: string;
  last_login?: string;
  // Profile fields
  phone?: string;
  job_title?: string;
  company?: string;
  department?: string;
  bio?: string;
  location?: string;
  timezone?: string;
  avatar?: string;
  avatar_url?: string;
  // Status for display
  status?: 'active' | 'pending' | 'suspended';
  role: 'admin' | 'editor' | 'viewer';
}

export interface UserPermissions {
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
}

export interface UserInvite {
  email: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  department?: string;
  role?: string;
  permissions?: UserPermissions;
  initial_permissions?: Partial<UserPermissions>;
  keycloak_roles?: string[];
  message?: string;
  emailSubject?: string;
  emailGreeting?: string;
}

export interface PendingInvitation {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  status: 'pending' | 'accepted' | 'expired';
  message?: string;
  created_at: string;
  expires_at: string;
  is_expired: boolean;
  invited_by: {
    id: number;
    username: string;
    full_name: string;
    email: string;
  };
  resend_count: number;
  permissions: Partial<UserPermissions>;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  results: T[];
  count: number;
  next?: string;
  previous?: string;
}

export const PERMISSION_LABELS: Record<keyof UserPermissions, string> = {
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

export const DEFAULT_PERMISSIONS: UserPermissions = {
  can_manage_profile: false,
  can_access_directory: false,
  can_view_products: true,  // Default to true as per Django model
  can_manage_credentials: false,
  can_use_sso: true,       // Default to true as per Django model
  can_monitor_domains: false,
  can_manage_domains: false,
  can_access_invoices: false,
  can_process_quotes: false,
  can_access_helpdesk: true, // Default to true as per Django model
  can_manage_partners: false,
  can_access_email: false,
  can_process_orders: false
};