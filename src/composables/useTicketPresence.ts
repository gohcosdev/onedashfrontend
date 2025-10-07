import { ref, computed, onUnmounted } from 'vue';
import { get, post } from '@/services/api';

export interface StaffPresence {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  last_seen: string;
  is_editing: boolean;
}

export function useTicketPresence(ticketId: number) {
  const activeStaff = ref<StaffPresence[]>([]);
  const currentUserId = ref<number | null>(null);
  const isLoading = ref(false);
  const updateInterval = ref<number | null>(null);

  // Get display name for staff member
  const getStaffDisplayName = (staff: StaffPresence): string => {
    if (staff.first_name && staff.last_name) {
      return `${staff.first_name} ${staff.last_name}`;
    }
    return staff.username || staff.email;
  };

  // Get other staff (excluding current user)
  const otherStaff = computed(() => {
    return activeStaff.value.filter(staff => staff.id !== currentUserId.value);
  });

  // Check if anyone else is viewing
  const hasOtherViewers = computed(() => otherStaff.value.length > 0);

  // Check if anyone else is editing
  const hasOtherEditors = computed(() => {
    return otherStaff.value.some(staff => staff.is_editing);
  });

  // Get list of other viewers
  const otherViewerNames = computed(() => {
    return otherStaff.value.map(getStaffDisplayName);
  });

  // Fetch current presence
  const fetchPresence = async () => {
    try {
      isLoading.value = true;
      const response = await get(`helpdesk/api/staff/tickets/${ticketId}/presence/`, { requiresAuth: true });
      activeStaff.value = response.active_staff || [];
      currentUserId.value = response.current_user_id || null;
    } catch (error) {
      console.error('Failed to fetch ticket presence:', error);
      activeStaff.value = [];
    } finally {
      isLoading.value = false;
    }
  };

  // Update presence (heartbeat)
  const updatePresence = async (isEditing: boolean = false) => {
    try {
      await post(`helpdesk/api/staff/tickets/${ticketId}/presence/`, {
        is_editing: isEditing
      }, { requiresAuth: true });
    } catch (error) {
      console.error('Failed to update presence:', error);
    }
  };

  // Start presence tracking
  const startTracking = async () => {
    // Initial fetch
    await fetchPresence();
    
    // Send initial presence
    await updatePresence(false);

    // Set up periodic updates (every 10 seconds)
    updateInterval.value = window.setInterval(async () => {
      await updatePresence(false);
      await fetchPresence();
    }, 10000);
  };

  // Stop presence tracking
  const stopTracking = () => {
    if (updateInterval.value) {
      clearInterval(updateInterval.value);
      updateInterval.value = null;
    }
  };

  // Mark as editing
  const setEditing = async (isEditing: boolean) => {
    await updatePresence(isEditing);
  };

  // Cleanup on unmount
  onUnmounted(() => {
    stopTracking();
  });

  return {
    activeStaff,
    otherStaff,
    hasOtherViewers,
    hasOtherEditors,
    otherViewerNames,
    isLoading,
    startTracking,
    stopTracking,
    updatePresence,
    setEditing,
    getStaffDisplayName
  };
}

