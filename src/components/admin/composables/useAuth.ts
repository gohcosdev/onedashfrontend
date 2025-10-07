import { ref } from 'vue'
import type { User } from '@/types'

const currentUser = ref<User | null>({
  id: '1',
  username: 'admin',
  role: 'admin'
})

export function useAuth() {
  const login = (username: string, password: string): boolean => {
    // Mock authentication - in real app, this would call your Django API
    if (username === 'admin' && password === 'admin') {
      currentUser.value = {
        id: '1',
        username: 'admin',
        role: 'admin'
      }
      return true
    }
    return false
  }

  const logout = () => {
    currentUser.value = null
  }

  const isAdmin = () => {
    return currentUser.value?.role === 'admin'
  }

  const isLoggedIn = () => {
    return currentUser.value !== null
  }

  return {
    currentUser,
    login,
    logout,
    isAdmin,
    isLoggedIn
  }
}