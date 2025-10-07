import axios from 'axios'
import { getToken, updateToken, isLoggedIn, fetchSessionInfo } from '@/services/auth' // Assuming auth service exports isLoggedIn

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URI,
  withCredentials: true,
})

// --- Axios Interceptors ---

// 1. Request Interceptor: Attaches the token if it exists.
api.interceptors.request.use(
  async (config) => {
    // Only try to update the token if the user is actually logged in.
    // This prevents errors on public pages.
    if (isLoggedIn()) {
      await updateToken() // Assumes updateToken handles its own logic gracefully
     // Fetch session info after token update
    }

    const accessToken = getToken()
    if (accessToken) {
      config.headers['Authorization'] = `Bearer ${accessToken}`
    }

    // Special handling for FormData
    if (config.data instanceof FormData) {
      // Axios will set the correct multipart boundary
      delete config.headers['Content-Type']
    } else if (!config.headers['Content-Type']) {
      // Default to JSON for other requests
      config.headers['Content-Type'] = 'application/json'
    }
    

    return config
  },
  (error) => Promise.reject(error)
)

// 2. Response Interceptor: Handles token expiry (401 errors) by attempting a refresh.
api.interceptors.response.use(
  (response) => response, // On success, just pass the response through
  async (error) => {
    const originalRequest = error.config

    // Enhanced error logging for debugging
    console.group('🚨 API Error Details')
    console.error('Status:', error.response?.status)
    console.error('Status Text:', error.response?.statusText)
    console.error('Response Data:', error.response?.data)
    console.error('Request URL:', originalRequest?.url)
    console.error('Request Method:', originalRequest?.method?.toUpperCase())
    console.error('Request Data:', originalRequest?.data)
    console.error('Request Headers:', originalRequest?.headers)
    console.error('Full Error Object:', error)
    console.groupEnd()

    // If we get a 401, the token might be expired. Try to refresh it once.
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        await updateToken()
        // The next request interceptor will add the new token
       
        return api(originalRequest)
      } catch (refreshError) {
        console.error('Token refresh failed, redirecting to login.', refreshError)
        // Optionally, redirect to login page here
        // window.location.href = '/login';
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

export default api

// --- Date/Time Formatting Functions ---

/**
 * Formats a JavaScript Date object to Django-compatible ISO string
 * Django expects format: YYYY-MM-DDTHH:MM:SS.sssZ (ISO 8601 with timezone)
 */
export const formatDateTimeForDjango = (date: Date | string | null): string | null => {
  if (!date) return null
  
  if (typeof date === 'string') {
    // If it's already a string, try to parse it first
    const parsedDate = new Date(date)
    if (isNaN(parsedDate.getTime())) return null
    return parsedDate.toISOString()
  }
  
  return date.toISOString()
}

/**
 * Formats a JavaScript Date object to Django-compatible date string
 * Django expects format: YYYY-MM-DD for date fields
 */
export const formatDateForDjango = (date: Date | string | null): string | null => {
  if (!date) return null
  
  let dateObj: Date
  if (typeof date === 'string') {
    dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return null
  } else {
    dateObj = date
  }
  
  return dateObj.toISOString().split('T')[0]
}

/**
 * Converts Django datetime string to JavaScript Date object
 * Handles Django's ISO format with timezone
 */
export const parseDateTimeFromDjango = (dateTimeString: string | null): Date | null => {
  if (!dateTimeString) return null
  
  const date = new Date(dateTimeString)
  return isNaN(date.getTime()) ? null : date
}

/**
 * Formats Django datetime string for HTML datetime-local input
 * HTML datetime-local expects: YYYY-MM-DDTHH:MM format (no seconds, no timezone)
 */
export const formatDateTimeForInput = (dateTimeString: string | null): string => {
  if (!dateTimeString) return ''
  
  const date = parseDateTimeFromDjango(dateTimeString)
  if (!date) return ''
  
  // Convert to local time and format for datetime-local input
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

/**
 * Formats Django date string for HTML date input
 * HTML date input expects: YYYY-MM-DD format
 */
export const formatDateForInput = (dateString: string | null): string => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  
  return formatDateForDjango(date) || ''
}

/**
 * Converts HTML datetime-local input value to Django-compatible ISO string
 */
export const parseInputDateTime = (inputValue: string): string | null => {
  if (!inputValue) return null
  
  // HTML datetime-local gives us: YYYY-MM-DDTHH:MM
  // We need to convert to ISO with timezone
  const date = new Date(inputValue)
  if (isNaN(date.getTime())) return null
  
  return formatDateTimeForDjango(date)
}

/**
 * Automatically formats date/datetime fields in an object for Django
 * Looks for common field names and applies appropriate formatting
 */
export const formatObjectForDjango = <T extends Record<string, any>>(obj: T): T => {
  const formatted = { ...obj } as any
  
  // Common date field names
  const dateFields = ['due_date', 'issue_date', 'start_date', 'end_date', 'created_date', 'birth_date']
  const dateTimeFields = ['payment_date', 'created_at', 'updated_at', 'last_login', 'date_joined', 'expires_at']
  
  for (const [key, value] of Object.entries(formatted)) {
    if (value === null || value === undefined || value === '') continue
    
    if (dateFields.includes(key) && (typeof value === 'string' || value instanceof Date)) {
      formatted[key] = formatDateForDjango(value)
    } else if (dateTimeFields.includes(key) && (typeof value === 'string' || value instanceof Date)) {
      formatted[key] = formatDateTimeForDjango(value)
    }
  }
  
  return formatted as T
}

/**
 * Automatically formats date/datetime fields from Django for frontend display
 */
export const formatObjectFromDjango = <T extends Record<string, any>>(obj: T): T => {
  const formatted = { ...obj } as any
  
  // Common date field names
  const dateFields = ['due_date', 'issue_date', 'start_date', 'end_date', 'created_date', 'birth_date']
  const dateTimeFields = ['payment_date', 'created_at', 'updated_at', 'last_login', 'date_joined', 'expires_at']
  
  for (const [key, value] of Object.entries(formatted)) {
    if (!value || typeof value !== 'string') continue
    
    if (dateFields.includes(key)) {
      formatted[key] = formatDateForInput(value)
    } else if (dateTimeFields.includes(key)) {
      formatted[key] = formatDateTimeForInput(value)
    }
  }
  
  return formatted as T
}

// --- Error Handling Functions ---

/**
 * Extracts and formats Django REST Framework validation errors
 */
export const formatDjangoErrors = (error: any): Record<string, string[]> => {
  // Enhanced logging for debugging
  console.group('🔍 Django Error Analysis')
  console.log('Error object:', error)
  console.log('Response status:', error?.response?.status)
  console.log('Response data:', error?.response?.data)
  console.log('Response headers:', error?.response?.headers)
  console.groupEnd()

  if (!error?.response?.data) return { general: ['An unexpected error occurred'] }
  
  const data = error.response.data
  
  // If it's already in the right format
  if (typeof data === 'object' && !Array.isArray(data)) {
    const formattedErrors: Record<string, string[]> = {}
    
    for (const [field, messages] of Object.entries(data)) {
      if (Array.isArray(messages)) {
        formattedErrors[field] = messages.map(String)
      } else if (typeof messages === 'string') {
        formattedErrors[field] = [messages]
      } else {
        formattedErrors[field] = [String(messages)]
      }
    }
    
    return formattedErrors
  }
  
  // If it's a string error message
  if (typeof data === 'string') {
    return { general: [data] }
  }
  
  // If it's an array of errors
  if (Array.isArray(data)) {
    return { general: data.map(String) }
  }
  
  return { general: ['An unexpected error occurred'] }
}

/**
 * Gets a user-friendly error message from Django validation errors
 */
export const getErrorMessage = (error: any): string => {
  const errors = formatDjangoErrors(error)
  
  // Get the first error message
  for (const [field, messages] of Object.entries(errors)) {
    if (messages.length > 0) {
      const fieldName = field === 'general' ? '' : `${field}: `
      return `${fieldName}${messages[0]}`
    }
  }
  
  return 'An unexpected error occurred'
}

// --- API Helper Functions ---

const authGuard = (requiresAuth) => {
  if (requiresAuth && !isLoggedIn()) {
    // You can customize this behavior. Throwing an error is a good default.
    throw new Error('Authentication is required for this action but the user is not logged in.')
  }
}

/**
 * Performs a GET request. Authentication is optional.
 * @param {string} url - The URL to fetch.
 * @param {object} [options] - Optional parameters.
 * @param {boolean} [options.requiresAuth=false] - Set to true to enforce authentication.
 * @param {object} [options.params] - URL query parameters.
 */
export const get = async (url, options = { requiresAuth: false, params: {} }) => {
  authGuard(options.requiresAuth)

  const response = await api.get(url, { params: options.params })
  return response.data
}

/**
 * Performs a POST request. Authentication is required by default.
 * @param {string} url - The URL to post to.
 * @param {*} data - The data to send.
 * @param {object} [options] - Optional parameters.
 * @param {boolean} [options.requiresAuth=true] - Set to false to allow unauthenticated requests.
 */
export const post = async (url, data, options = { requiresAuth: true }) => {
  console.group(`📤 POST Request: ${url}`)
  console.log('Data:', data)
  console.log('Options:', options)
  console.groupEnd()

  authGuard(options.requiresAuth)
  
  try {
    const response = await api.post(url, data)
    console.log(`✅ POST Success: ${url}`, response.data)
    return response.data
  } catch (error) {
    console.error(`❌ POST Failed: ${url}`, error)
    throw error
  }
}

/**
 * Performs a PUT request. Authentication is required by default.
 */
export const put = async (url, data, options = { requiresAuth: true }) => {
  authGuard(options.requiresAuth)
  const response = await api.put(url, data)
  return response.data
}

/**
 * Performs a PATCH request. Authentication is required by default.
 */
export const patch = async (url, data, options = { requiresAuth: true }) => {
  authGuard(options.requiresAuth)
  const response = await api.patch(url, data)
  return response.data
}

/**
 * Performs a DELETE request. Authentication is required by default.
 */
export const del = async (url, options = { requiresAuth: true }) => {
  authGuard(options.requiresAuth)
  const response = await api.delete(url)
  return response.data
}

// --- WebSocket Functions ---

/**
 * Creates an authenticated WebSocket connection for chat
 * @param {string} conversationId - The conversation ID to connect to
 * @returns {Promise<WebSocket>} - Returns a connected WebSocket instance
 */
export async function createWebSocket(conversationId: string): Promise<WebSocket> {
  // Get the base WS URL from environment
  let wsBaseUrl = import.meta.env.VITE_WS_URI || 'ws://localhost:8000'
  
  // Remove trailing slash if present to avoid double slashes
  wsBaseUrl = wsBaseUrl.replace(/\/$/, '')
  
  // Get auth token for WebSocket connection
  const accessToken = getToken()
  
  // Build WebSocket URL with token as query parameter
  // Note: trailing slash goes AFTER conversationId, query params go after that
  const wsUrl = `${wsBaseUrl}/ws/chat/${conversationId}/${accessToken ? `?token=${accessToken}` : ''}`
  
  console.log(`🔌 Creating WebSocket connection to: ${wsUrl}`)
  
  // Create WebSocket connection
  const ws = new WebSocket(wsUrl)
  
  // Return a promise that resolves when connection is established
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      ws.close()
      reject(new Error('WebSocket connection timeout'))
    }, 10000) // 10 second timeout
    
    ws.onopen = () => {
      clearTimeout(timeout)
      console.log('✅ WebSocket connection established')
      resolve(ws)
    }
    
    ws.onerror = (error) => {
      clearTimeout(timeout)
      console.error('❌ WebSocket connection error:', error)
      reject(new Error('WebSocket connection failed'))
    }
  })
}