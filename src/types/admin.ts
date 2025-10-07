export interface StaffUserPermissions {
  can_manage_profile: boolean
  can_access_directory: boolean
  can_view_products: boolean
  can_manage_credentials: boolean
  can_use_sso: boolean
  can_monitor_domains: boolean
  can_manage_domains: boolean
  can_access_invoices: boolean
  can_process_quotes: boolean
  can_access_helpdesk: boolean
  can_manage_partners: boolean
  can_access_email: boolean
  can_process_orders: boolean
  keycloak_roles?: unknown
}

export interface StaffUserProfile {
  id: number
  username: string
  email: string
  first_name?: string | null
  last_name?: string | null
  is_active: boolean
  is_staff: boolean
  is_superuser: boolean
  date_joined?: string | null
  last_login?: string | null
  phone?: string | null
  job_title?: string | null
  company?: string | null
  department?: string | null
  bio?: string | null
  location?: string | null
  timezone?: string | null
  permissions: StaffUserPermissions
  avatar_url?: string | null
}

export interface StaffUserAddress {
  id: number
  first_name: string
  last_name: string
  company?: string | null
  line1: string
  line2?: string | null
  line4?: string | null
  postcode?: string | null
  state?: string | null
  country: string
  phone_number?: string | null
  is_default_for_billing?: boolean
  is_default_for_shipping?: boolean
}

export interface AdminServiceLine {
  id: number
  description?: string | null
  line_description?: string | null
  quantity?: number | null
  amount?: number | null
  unit_price?: number | null
  total_price?: number | null
  category?: string | null
}

export interface AdminService {
  id: number
  name?: string | null
  status?: string | null
  product_domain?: string | null
  billingterm?: string | null
  payment_method?: string | null
  currency?: string | null
  recurring_amount?: number | string | null
  next_billing_date?: string | null
  created?: string | null
  updated?: string | null
  server_type?: string | null
  cpanel_username?: string | null
  plesk_username?: string | null
  lines?: AdminServiceLine[]
  invoice?: AdminInvoice[]
  [key: string]: unknown
}

export interface AdminInvoiceLine {
  id?: number
  amount: number
  quantity: number
  line_description?: string | null
  billingterm?: string | null
}

export interface AdminInvoice {
  id: number
  number: string
  status: string
  due_date?: string | null
  issue_date?: string | null
  payment_date?: string | null
  payment_method?: string | null
  total_amount?: number | string | null
  subscription_total?: number | string | null
  non_subscription_total?: number | string | null
  initial_amount?: number | string | null
  tax_total?: number | string | null
  total_excl_tax?: number | string | null
  billingterm?: string | null
  lines?: AdminInvoiceLine[]
  the_product_and_service?: number | null
  [key: string]: unknown
}

export interface AdminSearchResponse {
  users: StaffUserProfile[]
  services: AdminService[]
}

export interface AdminUserResources {
  user: StaffUserProfile
  services: AdminService[]
  invoices: AdminInvoice[]
  addresses: StaffUserAddress[]
}

export type AdminSearchEntity =
  | ({ type: 'user' } & StaffUserProfile)
  | ({ type: 'service' } & AdminService)
