import { ref, watch } from 'vue'

const THEME_STORAGE_KEY = 'admin-dashboard-theme'
const DEFAULT_THEME = 'light'

// Shared reactive state
const isDarkTheme = ref(false)

export function useTheme() {
  const initTheme = () => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
    isDarkTheme.value = savedTheme === 'dark'
  }

  const toggleTheme = () => {
    isDarkTheme.value = !isDarkTheme.value
    localStorage.setItem(THEME_STORAGE_KEY, isDarkTheme.value ? 'dark' : 'light')
  }

  const setTheme = (theme: 'light' | 'dark') => {
    isDarkTheme.value = theme === 'dark'
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }

  // Watch for changes and persist
  watch(isDarkTheme, (newValue) => {
    localStorage.setItem(THEME_STORAGE_KEY, newValue ? 'dark' : 'light')
  })

  return {
    isDarkTheme,
    initTheme,
    toggleTheme,
    setTheme,
  }
}

