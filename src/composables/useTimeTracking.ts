import { ref, computed, onUnmounted } from 'vue';
import { post, patch } from '@/services/api';

export interface TimeEntry {
  id?: number;
  ticket: number;
  start_time: string;
  end_time?: string;
  duration_seconds: number;
  is_billable: boolean;
  activity_type: string;
  notes: string;
}

export function useTimeTracking(ticketId: number) {
  const startTime = ref<Date | null>(null);
  const elapsedSeconds = ref(0);
  const isTracking = ref(false);
  const currentEntryId = ref<number | null>(null);
  const intervalId = ref<number | null>(null);
  const totalTimeSpent = ref(0); // Total time from all entries

  // Format duration as HH:MM:SS
  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Formatted elapsed time
  const formattedElapsedTime = computed(() => formatDuration(elapsedSeconds.value));
  
  // Formatted total time
  const formattedTotalTime = computed(() => formatDuration(totalTimeSpent.value));

  // Start tracking time
  const startTracking = async () => {
    if (isTracking.value) return;

    try {
      startTime.value = new Date();
      isTracking.value = true;
      elapsedSeconds.value = 0;

      // Start the timer
      intervalId.value = window.setInterval(() => {
        elapsedSeconds.value++;
      }, 1000);

      // Create time entry on backend
      const response = await post(`helpdesk/api/staff/tickets/${ticketId}/time-entries/`, {
        start_time: startTime.value.toISOString(),
        is_billable: true,
        activity_type: 'support'
      }, { requiresAuth: true });

      currentEntryId.value = response.id;
    } catch (error) {
      console.error('Failed to start time tracking:', error);
      stopTracking();
    }
  };

  // Stop tracking time
  const stopTracking = async (notes: string = '') => {
    if (!isTracking.value || !currentEntryId.value) return;

    try {
      const endTime = new Date();
      
      // Stop the timer
      if (intervalId.value) {
        clearInterval(intervalId.value);
        intervalId.value = null;
      }

      // Update time entry on backend
      await patch(`helpdesk/api/staff/tickets/${ticketId}/time-entries/${currentEntryId.value}/`, {
        end_time: endTime.toISOString(),
        duration_seconds: elapsedSeconds.value,
        notes
      }, { requiresAuth: true });

      // Add to total time
      totalTimeSpent.value += elapsedSeconds.value;

      // Reset tracking state
      isTracking.value = false;
      startTime.value = null;
      currentEntryId.value = null;
      elapsedSeconds.value = 0;
    } catch (error) {
      console.error('Failed to stop time tracking:', error);
      // Still reset local state even if API call fails
      isTracking.value = false;
      startTime.value = null;
      currentEntryId.value = null;
      if (intervalId.value) {
        clearInterval(intervalId.value);
        intervalId.value = null;
      }
    }
  };

  // Pause tracking (keeps entry but stops timer)
  const pauseTracking = () => {
    if (intervalId.value) {
      clearInterval(intervalId.value);
      intervalId.value = null;
    }
  };

  // Resume tracking
  const resumeTracking = () => {
    if (isTracking.value && !intervalId.value) {
      intervalId.value = window.setInterval(() => {
        elapsedSeconds.value++;
      }, 1000);
    }
  };

  // Load total time spent from backend
  const loadTotalTime = async () => {
    try {
      const response = await post(`helpdesk/api/staff/tickets/${ticketId}/time-summary/`, {}, { requiresAuth: true });
      totalTimeSpent.value = response.total_seconds || 0;
    } catch (error) {
      console.error('Failed to load total time:', error);
    }
  };

  // Cleanup on unmount
  onUnmounted(() => {
    if (intervalId.value) {
      clearInterval(intervalId.value);
    }
    // Auto-stop tracking if component unmounts
    if (isTracking.value) {
      stopTracking('Auto-stopped on navigation');
    }
  });

  return {
    isTracking,
    elapsedSeconds,
    formattedElapsedTime,
    totalTimeSpent,
    formattedTotalTime,
    startTracking,
    stopTracking,
    pauseTracking,
    resumeTracking,
    loadTotalTime,
    formatDuration
  };
}

