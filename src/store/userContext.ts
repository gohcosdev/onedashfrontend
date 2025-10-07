import { defineStore } from 'pinia'
import { get } from '@/services/api'
import   keycloak , { getToken } from '@/services/auth'

export const useUserContextStore = defineStore('userContext', {
  state: () => ({
    user: null,
    permissions: [],
    userType: null,
    isLoading: false,
    error: null,
    is_staff: false,
    is_superuser: false,
    cart_next_step: null as string | null
  }),

  getters: {
    isAuthenticated: () => !!getToken(),
    hasPermission: (state) => (perm) => state.permissions.includes(perm),
   
    // Removed redundant is_staff getter
  },

  actions: {
    async fetchUserContext() {
      this.isLoading = true
      this.error = null

      try {
        // Get backend context
        const backendData = await get('/api/context')
        console.log("Backend context received:", backendData)
        
        // Set staff flags - ensure boolean conversion
        this.is_staff = backendData.is_staff === true
        this.is_superuser = backendData.is_superuser === true
        
        console.log('Staff status set:', {
          is_staff: this.is_staff,
          is_superuser: this.is_superuser,
          raw_is_staff: backendData.is_staff
        })

        // Update cart next step if provided by backend
        if (backendData.cart_next_step) {
          this.cart_next_step = backendData.cart_next_step
          console.log('Cart next step updated:', this.cart_next_step)
        }

        // Merge with Keycloak data
        const kcData = keycloak.tokenParsed || {}
        this.user = {
          id: backendData.id,
          username: backendData.username,
          fullName: backendData.full_name,
          firstName: kcData.given_name || backendData.first_name,
          lastName: kcData.family_name || backendData.last_name,
          email: kcData.email || backendData.email,
        }
        this.permissions = backendData.permissions || []
        this.userType = backendData.user_type || null

      } catch (err) {
        console.error('Error fetching user context:', err)
        this.error = err
      } finally {
        this.isLoading = false
      }
    },
  },
})