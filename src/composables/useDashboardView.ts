import { ref, onMounted } from 'vue';

export type DashboardViewMode = 'standard' | 'support';

export function useDashboardView() {
  const viewMode = ref<DashboardViewMode>('standard');
  const isTransitioning = ref(false);

  // Initialize from localStorage
  const initView = () => {
    const saved = localStorage.getItem('dashboardView');
    if (saved === 'standard' || saved === 'support') {
      viewMode.value = saved;
    }
  };

  // Toggle between views
  const toggleView = () => {
    isTransitioning.value = true;
    viewMode.value = viewMode.value === 'standard' ? 'support' : 'standard';
    localStorage.setItem('dashboardView', viewMode.value);
    
    // Reset transition state after animation
    setTimeout(() => {
      isTransitioning.value = false;
    }, 300);
  };

  // Set specific view
  const setView = (mode: DashboardViewMode) => {
    if (mode !== viewMode.value) {
      isTransitioning.value = true;
      viewMode.value = mode;
      localStorage.setItem('dashboardView', mode);
      
      setTimeout(() => {
        isTransitioning.value = false;
      }, 300);
    }
  };

  // Get view label
  const getViewLabel = () => {
    return viewMode.value === 'standard' ? 'Standard Dashboard' : 'Support Center';
  };

  // Get toggle button text
  const getToggleText = () => {
    return viewMode.value === 'standard' ? 'Support View' : 'Dashboard View';
  };

  return {
    viewMode,
    isTransitioning,
    initView,
    toggleView,
    setView,
    getViewLabel,
    getToggleText
  };
}

