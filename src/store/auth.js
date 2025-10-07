import { ref } from 'vue';
import { defineStore } from 'pinia';
import Keycloak from 'keycloak-js';

// --- Keycloak Configuration ---
const keycloakConfig = {
  url: import.meta.env.VITE_AUTHENTICATION_URL,
  realm: 'master', // or your custom realm
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'hcos-frontend',
};

const keycloak = new Keycloak(keycloakConfig);

export const useAuthStore = defineStore('auth', () => {
  // --- STATE ---
  const isAuthenticated = ref(false);
  const user = ref(null); // Will hold user profile info
  const token = ref(null);
  const isLoading = ref(true); // To track the initial loading state

  // --- ACTIONS ---

  /**
   * Initializes the Keycloak instance and sets up authentication state.
   * This should be called once when your application starts.
   * @returns {Promise<void>}
   */
  async function init() {
    try {
      const authenticated = await keycloak.init({
        onLoad: 'login-required', // Or 'check-sso'
        pkceMethod: 'S256',
        checkLoginIframe: false,
      });

      if (authenticated) {
        // Update store state with user info
        isAuthenticated.value = true;
        token.value = keycloak.token;
        user.value = {
          id: keycloak.tokenParsed?.sub,
          username: keycloak.tokenParsed?.preferred_username,
          firstName: keycloak.tokenParsed?.given_name,
          lastName: keycloak.tokenParsed?.family_name,
          email: keycloak.tokenParsed?.email,
        };
        
        // Store token for your api.ts service to use
        localStorage.setItem('kc-token', keycloak.token);

        // Set up automatic token refreshing
        setInterval(async () => {
          try {
            await keycloak.updateToken(70); // Refresh if expires within 70s
            token.value = keycloak.token;
            localStorage.setItem('kc-token', keycloak.token);
          } catch (error) {
            console.error('Failed to refresh token', error);
          }
        }, 60000); // Check every 60 seconds

      } else {
        // Handle unauthenticated case if needed, though 'login-required' usually handles this.
        isAuthenticated.value = false;
      }
    } catch (error) {
      console.error('Keycloak initialization failed', error);
      isAuthenticated.value = false;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Logs the user out.
   */
  function logout() {
    const appUrl = import.meta.env.VITE_APP_URL;
    keycloak.logout({ redirectUri: appUrl });
    // Clear local state
    isAuthenticated.value = false;
    user.value = null;
    token.value = null;
    localStorage.removeItem('kc-token');
  }

  /**
   * Redirects the user to the Keycloak registration page.
   */
  function register() {
    keycloak.register();
  }

  return {
    // State
    isAuthenticated,
    user,
    token,
    isLoading,
    
    // Actions
    init,
    logout,
    register,
  };
});
