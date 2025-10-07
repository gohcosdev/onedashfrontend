import { reactive } from 'vue'
import Keycloak from 'keycloak-js'
import { get, post } from './api'
// --- Configuration ---
// It's clean to keep these at the top.
const keycloakConfig = {
  url: import.meta.env.VITE_AUTHENTICATION_URL || 'http://localhost:8080',
  realm: 'master', // or your custom realm
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'hcos-frontend',
}

// --- Reactive State ---
// This object will be exported and used throughout your Vue app.
// Components can react to changes in isAuthenticated, userProfile, etc.
export const auth = reactive({
  isAuthenticated: false,
  userProfile: null, // This will be the profile of the impersonated user
  token: null,
  keycloak: new Keycloak(keycloakConfig),
  // ✨ New properties for impersonation
  isImpersonating: false,
  realUser: null, // This will hold the staff member's profile
})
// --- Methods ---

/**
 * Initializes Keycloak and silently checks for an existing session.
 * This function should be called once when your application starts.
 * @returns {Promise<void>}
 */
// const keycloakConfig = {
//   url: import.meta.env.VITE_AUTHENTICATION_URL,
//   realm: 'master', // or your custom realm
//   clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'hcos-frontend',
// }

export const fetchSessionInfo = async () => {
  try {
    const response = await get('/api/users/me/'); // Call the new endpoint
    const { user, is_impersonating, real_user } = response;
    

    auth.isAuthenticated = true;
    auth.userProfile = user; // The user the app is currently acting as
    auth.isImpersonating = is_impersonating;
    auth.realUser = response.user.real_user

  } catch (error) {
    console.error("Failed to fetch user session info:", error);
    // Potentially handle logout if the session is invalid
    //handleLogout();
  }
}

const keycloak = new Keycloak(keycloakConfig)

export const initKeycloak = (onAuthenticatedCallback, isRegistration = false) => {
  const initOptions = {
    onLoad: 'login-required',
    pkceMethod: 'S256',
    flow: 'standard',
    checkLoginIframe: false,
    enableLogging: true,
    useLocalStorage: true
  }


  keycloak.init(initOptions)
    .then(async (authenticated) => {
      if (!authenticated && isRegistration) {
        // Redirect to registration page if not authenticated and registration flag is true
        await handleRegister()
      } else if (authenticated) {
        localStorage.setItem('kc-token', keycloak.token)
   
        onAuthenticatedCallback()
       
       

      } else {
        // Default login flow
        keycloak.login()
      }
    })
    .catch((error) => {
      console.error("Authentication Failed", error)
    })
}


/**
 * Triggers the Keycloak login process in a popup window.
 */
export const handleLogin = async () => {
  try {
    // This is the key change for the popup experience
    await keycloak.login({ promiseType: 'native' })
    
    // After a successful login in the popup
    auth.isAuthenticated = true
    auth.token = keycloak.token
    auth.userProfile = await keycloak.loadUserProfile()
    localStorage.setItem('kc-token', auth.token)

  } catch (error) {
    console.error("Login was cancelled or failed", error)
  }
}

/**
 * Triggers the Keycloak registration process in a popup window.
 */
export const handleRegister = async () => {
  try {
    // Also use promiseType: 'native' for a registration popup
    await keycloak.register({ promiseType: 'native' })
    
    // You might want to automatically log the user in after registration,
    // or simply let them log in manually. For now, we'll just log a success.
    console.log("Registration popup was shown.")
    
  } catch (error) {
    console.error("Registration was cancelled or failed", error)
  }
}

/**
 * Logs the user out.
 */
export const handleLogout = () => {
  const logoutOptions = {
    redirectUri: window.location.origin, // Redirect to home page after logout
  }
  keycloak.logout(logoutOptions).then(() => {
    auth.isAuthenticated = false
    auth.userProfile = null
    auth.token = null
    localStorage.removeItem('kc-token')
  })
}

/**
 * A simple token refresh function.
 */
export const updateToken = (successCallback) => {

  return keycloak.updateToken(200) // Refresh token if it expires within 5 seconds
    .then(successCallback)
    .catch(() => {
      console.error('Failed to refresh token')
      // Handle token refresh failure (e.g., redirect to login)
    })
}

export const startImpersonation = async (userId) => {
  try {
    const response = await post('/api/impersonate/start/', { user_id: userId });
    const { impersonation_context } = response

    if (impersonation_context.impersonation_details.impersonation_session_id) {
      auth.isImpersonating = impersonation_context.is_impersonating
      auth.realUser = impersonation_context.real_user
      return impersonation_context
    }

  } catch (error) {
    console.error('Impersonation failed:', error);

  }
}

    






export const stopImpersonation = async () => {
  try {
    const response = await post('/api/impersonate/stop/');
    const impersonation_context  = response;

    auth.isImpersonating = impersonation_context.is_impersonating;
    auth.userProfile = impersonation_context.user_profile;
    auth.realUser = impersonation_context.real_user;

    // Update current user state
   
    window.location.reload();
    return response;

  } catch (error) {
    console.error('Stop impersonation failed:', error);
    throw error;
  }
};
export const getToken = () => keycloak.token
export const getUsername = () => keycloak.tokenParsed?.given_name
export const isLoggedIn = () => keycloak.authenticated
export const userID = () => keycloak.tokenParsed?.sub
export default keycloak
