import { get, patch } from './request'
import type {
  AdminInvoice,
  AdminSearchResponse,
  AdminService,
  AdminUserResources,
  StaffUserProfile,
} from '../types/admin'

export const searchAdminEntities = async (query: string): Promise<AdminSearchResponse> => {
  const params = { q: query }
  const data = await get('/api/admin/staff/search/', params)
  return data as AdminSearchResponse
}

export const fetchAdminUserResources = async (userId: number): Promise<AdminUserResources> => {
  const data = await get(`/api/admin/staff/users/${userId}/resources/`)
  return data as AdminUserResources
}

export const updateStaffUserProfile = async (
  userId: number,
  payload: Partial<StaffUserProfile> & { permissions?: StaffUserProfile['permissions'] }
) => {
  const data = await patch(`/api/users/${userId}/`, payload)
  return data as StaffUserProfile
}

export const updateAdminService = async (
  serviceId: number,
  payload: Partial<AdminService>
) => {
  const data = await patch(`/api/services/${serviceId}/`, payload)
  return data as AdminService
}

export const updateAdminInvoice = async (
  invoiceNumber: string,
  payload: Partial<AdminInvoice>
) => {
  const data = await patch(`/api/invoices/${invoiceNumber}/`, payload)
  return data as AdminInvoice
}
