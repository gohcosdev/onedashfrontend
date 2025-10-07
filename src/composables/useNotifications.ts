import { ref, computed, onMounted, onUnmounted } from 'vue'
import { get, post } from '@/services/api'

export interface Notification {
  id: number
  notification_title: string
  notification: string // HTML content
  notification_type: 'info' | 'warning' | 'error' | 'success' | 'invoice' | 'payment' | 'service' | 'system'
  is_read: boolean
  read_at: string | null
  created_at: string
  updated_at: string
  related_object_type: string | null
  related_object_id: number | null
  action_url: string | null
  action_text: string | null
  expires_at: string | null
}

interface NotificationResponse {
  notifications: Notification[]
  unread_count: number
  total_count: number
}

export function useNotifications() {
  const notifications = ref<Notification[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const lastFetchTime = ref<Date | null>(null)
  const totalUnreadCount = ref(0)

  // Computed properties
  const unreadCount = computed(() => {
    return totalUnreadCount.value
  })

  const recentNotifications = computed(() => {
    return notifications.value.slice(0, 10) // Show only the 10 most recent
  })

  // Fetch notifications from the API
  const fetchNotifications = async (options: { 
    type?: string; 
    onlyUnread?: boolean; 
    limit?: number 
  } = {}) => {
    if (isLoading.value) return

    isLoading.value = true
    error.value = null

    try {
      const params = new URLSearchParams()
      if (options.type) params.append('type', options.type)
      if (options.onlyUnread) params.append('unread', 'true')
      if (options.limit) params.append('limit', options.limit.toString())
      
      const url = params.toString() 
        ? `frontend-app/notifications/?${params.toString()}`
        : 'frontend-app/notifications/'
      
      const data: NotificationResponse = await get(url)
      
      if (data && Array.isArray(data.notifications)) {
        notifications.value = data.notifications
        totalUnreadCount.value = data.unread_count || 0
        lastFetchTime.value = new Date()
      } else {
        console.warn('Unexpected notification data format:', data)
        notifications.value = []
        totalUnreadCount.value = 0
      }
    } catch (err: any) {
      console.error('Error fetching notifications:', err)
      error.value = err.message || 'Failed to fetch notifications'
    } finally {
      isLoading.value = false
    }
  }

  // Mark a notification as read
  const markAsRead = async (notificationId: number) => {
    const notification = notifications.value.find(n => n.id === notificationId)
    if (notification && !notification.is_read) {
      try {
        await post('frontend-app/notifications/mark-read/', {
          notification_ids: [notificationId]
        })
        
        notification.is_read = true
        notification.read_at = new Date().toISOString()
        totalUnreadCount.value = Math.max(0, totalUnreadCount.value - 1)
      } catch (err: any) {
        console.error('Error marking notification as read:', err)
      }
    }
  }

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await post('frontend-app/notifications/mark-read/', {
        mark_all: true
      })
      
      notifications.value.forEach(notification => {
        if (!notification.is_read) {
          notification.is_read = true
          notification.read_at = new Date().toISOString()
        }
      })
      totalUnreadCount.value = 0
    } catch (err: any) {
      console.error('Error marking all notifications as read:', err)
    }
  }

  // Clear all notifications
  const clearAll = async () => {
    notifications.value = []
    
    // TODO: Make API call to backend to clear notifications
    // await post('frontend-app/notifications/clear-all/')
  }

  // Delete a specific notification
  const deleteNotification = async (notificationId: number) => {
    const index = notifications.value.findIndex(n => n.id === notificationId)
    if (index !== -1) {
      notifications.value.splice(index, 1)
      
      // TODO: Make API call to backend to delete notification
      // await del(`frontend-app/notifications/${notificationId}/`)
    }
  }

  // Format notification content (strip HTML tags for preview)
  const getNotificationPreview = (notification: Notification, maxLength = 100) => {
    const textContent = notification.notification.replace(/<[^>]*>/g, '')
    return textContent.length > maxLength 
      ? textContent.substring(0, maxLength) + '...'
      : textContent
  }

  // Auto-refresh functionality
  let refreshInterval: number | null = null

  const startAutoRefresh = (intervalMs = 30000) => { // 30 seconds
    if (refreshInterval) {
      clearInterval(refreshInterval)
    }
    refreshInterval = setInterval(fetchNotifications, intervalMs)
  }

  const stopAutoRefresh = () => {
    if (refreshInterval) {
      clearInterval(refreshInterval)
      refreshInterval = null
    }
  }

  // Lifecycle management
  onMounted(() => {
    fetchNotifications()
    startAutoRefresh()
  })

  onUnmounted(() => {
    stopAutoRefresh()
  })

  return {
    // State
    notifications,
    isLoading,
    error,
    lastFetchTime,
    
    // Computed
    unreadCount,
    recentNotifications,
    
    // Methods
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    deleteNotification,
    getNotificationPreview,
    startAutoRefresh,
    stopAutoRefresh
  }
}
