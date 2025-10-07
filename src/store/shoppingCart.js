// store/shoppingCart.js

import { defineStore } from 'pinia';
import { get, post } from '@/services/api'; // Assuming post is for the delete
import { useUserContextStore } from '@/store/userContext'; 
import router from '@/router';
import { ref, watch } from 'vue';

// Global reactive cart update trigger
export const cartUpdateTrigger = ref(0);

const CART_FETCH_THROTTLE_MS = 20750;
let cartFetchPromise = null;
let lastCartFetchTimestamp = 0;

export const useShoppingCartStore = defineStore('shoppingCart', {
  state: () => ({
    items: [], // Will hold the full line objects from Oscar's basket API
    isLoading: false,
    lastUpdated: null,
    lastModified: null, // Track when cart was last modified by user action
    basketId: null // Track backend basket ID for sync validation
  }),
  
  getters: {
    getItems: (state) => state.items,

    hasDomainItems: (state) => {
      return state.items.some(item => Array.isArray(item.domains) && item.domains.length > 0);
    },

    hasHostingProducts: (state) => {
      // TRUE if there is at least one item that is NOT a "domain item"
      return state.items.some(item => !(Array.isArray(item.domains) && item.domains.length > 0));
    },

    // Calculate total items count
    itemsCount: (state) => {
      return state.items.reduce((total, item) => total + (item.quantity || 1), 0);
    },

    // Calculate total amount
    totalAmount: (state) => {
      return state.items.reduce((total, item) => total + (item.line_price_incl_tax * (item.quantity || 1)), 0);
    },

    // Get cart update trigger for reactivity
    updateTrigger: () => cartUpdateTrigger.value
  },
      hasHostingProducts: (state) => {
      return state.items.some(item => item?.product_class === 'Hosting');
    },

  actions: {

    /**
     * Determines the next step in the checkout flow and handles navigation
     * Logic:
     * 1. If cart is new (modified within last 2 minutes):
     *    - Has domain but no hosting → /add-services
     *    - Has hosting but no domain → /domain-register
     *    - Has both domain and hosting → /checkout
     * 2. If cart is empty or old → /dashboard
     * 3. Auto-navigates only when appropriate (e.g., user just logged in from GOHCOSLIVE)
     */
    _updateCartNextStep() {
      const userCtx = useUserContextStore();
      const hasDomain = this.hasDomainItems;
      const hasHosting = this.hasHostingProducts;
      const hasItems = this.items.length > 0;
      
      // Check if cart was modified within the last 2 minutes (considered "new")
      const now = new Date();
      const lastModifiedTime = this.lastModified ? new Date(this.lastModified) : null;
      const twoMinutesAgo = new Date(now.getTime() - (2 * 60 * 1000));
      const isCartNew = lastModifiedTime && lastModifiedTime > twoMinutesAgo;
      
      let step = null;
      let shouldAutoNavigate = false;
      
      // Determine next step based on cart contents and freshness
      if (!hasItems) {
        // Empty cart → suggest dashboard, but DON'T auto-navigate (let user go where they want)
        step = '/dashboard';
        shouldAutoNavigate = false; // Don't hijack navigation for empty carts
        console.log('Cart is empty, next step set to dashboard (no auto-navigation)');
      } else if (!isCartNew) {
        // Old cart with items → DON'T auto-navigate, let user navigate freely
        // We'll set a suggested step but not force it
        if (hasDomain && hasHosting) {
          step = '/checkout';
        } else if (hasDomain && !hasHosting) {
          step = '/add-services';
        } else if (hasHosting && !hasDomain) {
          step = '/domain-register';
        }
        shouldAutoNavigate = false; // Don't hijack navigation for old carts
        console.log('Cart is old, next step set to', step, '(no auto-navigation)');
      } else if (isCartNew && hasItems) {
        // Cart has items and is recently modified → ONLY NOW do we auto-navigate
        if (hasDomain && hasHosting) {
          // User has both domain and hosting → ready for checkout
          step = '/checkout';
          shouldAutoNavigate = true;
          console.log('Cart has domain and hosting, redirecting to checkout');
        } else if (hasDomain && !hasHosting) {
          // User has domain but no hosting → add services
          step = '/add-services';
          shouldAutoNavigate = true;
          console.log('Cart has domain but no hosting, redirecting to add-services');
        } else if (hasHosting && !hasDomain) {
          // User has hosting but no domain → register domain
          step = '/domain-register';
          shouldAutoNavigate = true;
          console.log('Cart has hosting but no domain, redirecting to domain-register');
        }
      }
      
      // Update user context with next step
      userCtx.cart_next_step = step;
      
      // Auto-navigate ONLY if appropriate (cart is new and has clear next step)
      if (shouldAutoNavigate && step && isCartNew) {
        const currentPath = router.currentRoute.value.path;
        
        // Don't navigate if we're already on the target route
        if (currentPath !== step) {
          // Protected routes where we should NEVER interrupt the user
          const protectedRoutes = [
            '/checkout', 
            '/add-services', 
            '/domain-register',
            '/payment',
            '/account',
            '/profile'
          ];
          
          // If user is actively on a checkout/shopping flow route, don't interrupt
          if (protectedRoutes.includes(currentPath)) {
            console.log(`User is on ${currentPath}, skipping auto-navigation to preserve flow`);
            return;
          }
          
          // Only auto-navigate from safe routes (dashboard, home, product pages)
          const safeRoutesForRedirect = ['/', '/dashboard', '/products', '/pricing'];
          const isOnSafeRoute = safeRoutesForRedirect.includes(currentPath) || 
                                currentPath.startsWith('/products/') ||
                                currentPath.startsWith('/pricing/');
          
          if (isOnSafeRoute) {
            console.log(`Auto-navigating from ${currentPath} to ${step} (cart is new)`);
            router.push(step).catch(err => {
              // Handle navigation errors gracefully (e.g., duplicate navigation)
              if (err.name !== 'NavigationDuplicated') {
                console.error('Navigation error:', err);
              }
            });
          } else {
            console.log(`User is on ${currentPath}, not auto-navigating to avoid interruption`);
          }
        }
      }
    },


    /**
     * Fetches the current cart lines from the backend.
     * This should be called anytime the cart is modified by another process.
     */
    async fetchCart({ force = false } = {}) {
      const now = Date.now();

      if (cartFetchPromise) {
        return cartFetchPromise;
      }

      if (!force && lastCartFetchTimestamp && now - lastCartFetchTimestamp < CART_FETCH_THROTTLE_MS) {
        return;
      }

      this.isLoading = true;

      cartFetchPromise = (async () => {
        try {
          // Store previous items for comparison
          const previousItems = [...this.items];
          const previousBasketId = this.basketId;

          // Fetch new cart data
          const response = await get('api/cart-lines/');

          // Handle both array response and object response with metadata
          if (Array.isArray(response)) {
            this.items = response;
          } else if (response && Array.isArray(response.items)) {
            this.items = response.items;
            this.basketId = response.basket_id;
            // If backend provides last_updated, use it for better sync
            if (response.last_updated && !this.lastModified) {
              this.lastModified = response.last_updated;
            }
          } else {
            this.items = response || [];
          }

          this.lastUpdated = new Date().toISOString();

          // Check if basket ID changed (indicates potential sync issues)
          if (previousBasketId && this.basketId && previousBasketId !== this.basketId) {
            console.warn('Basket ID changed, potential sync issue detected');
          }

          // Trigger global reactivity update
          cartUpdateTrigger.value++;

          // Emit custom event for other components to listen to
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cart-updated', {
              detail: {
                items: this.items,
                previousItems,
                timestamp: this.lastUpdated,
                basketId: this.basketId,
                source: 'shoppingCartStore.fetchCart'
              }
            }));
          }

          this._updateCartNextStep();
          console.log('Cart state updated:', this.items);
          console.log('Cart next step:', useUserContextStore().cart_next_step);
        } catch (error) {
          console.error('Failed to fetch cart:', error);
          this.items = []; // Clear items on error
          const userCtx = useUserContextStore();
          userCtx.cart_next_step = null; // reset on error
        } finally {
          this.isLoading = false;
          lastCartFetchTimestamp = Date.now();
          cartFetchPromise = null;
        }
      })();

      return cartFetchPromise;
    },

    /**
     * Removes any line from the cart using its unique line ID.
     * This is the NEW, UNIFIED delete action.
     * @param {number} lineId - The primary key of the basket line to remove.
     */
    async removeLineFromCart(lineId) {
      if (!lineId) {
        console.error("removeLineFromCart requires a lineId.");
        return;
      }
      try {
        // Mark the time of this user modification
        this.lastModified = new Date().toISOString();
        
        // Call the endpoint to delete the line
        const response = await post('api/delete-line/', { line_id: lineId });
        
        // Log the response for debugging
        console.log('Delete response:', response);
        
        // After successfully deleting, refresh the cart state from the backend
        await this.fetchCart({ force: true });
        
        // Emit specific removal event
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cart-item-removed', {
            detail: { 
              lineId, 
              timestamp: this.lastModified,
              remainingItems: this.items.length,
              source: 'shoppingCartStore.removeLineFromCart' 
            }
          }));
        }
        
      } catch (error) {
        console.error(`Failed to remove line ${lineId} from cart:`, error);
        // Reset lastModified on error
        this.lastModified = null;
        throw error; // Re-throw to let UI handle the error
      }
    },

    /**
     * Force refresh cart from any component
     */
    async refreshCart() {
      await this.fetchCart({ force: true });
    },

    /**
     * Mark cart as modified (call this when items are added/changed by user action)
     */
    markAsModified() {
      this.lastModified = new Date().toISOString();
      console.log('Cart marked as modified at:', this.lastModified);
    },

    /**
     * Check if cart was recently modified (within 2 minutes)
     */
    wasRecentlyModified() {
      if (!this.lastModified) return false;
      
      const now = new Date();
      const lastModifiedTime = new Date(this.lastModified);
      const twoMinutesAgo = new Date(now.getTime() - (2 * 60 * 1000));
      
      return lastModifiedTime > twoMinutesAgo;
    },

    /**
     * Validate cart sync by checking if items still exist on backend
     */
    async validateCartSync() {
      try {
        // Only validate if we have items to check
        if (this.items.length === 0) return true;
        
  const freshData = await get('api/cart-lines/');
        const freshItems = Array.isArray(freshData) ? freshData : freshData.items || [];
        
        // Compare current items with fresh data
        const currentIds = new Set(this.items.map(item => item.id));
        const freshIds = new Set(freshItems.map(item => item.id));
        
        // Check if there are any discrepancies
        const hasOrphanedItems = this.items.some(item => !freshIds.has(item.id));
        const hasMissingItems = freshItems.some(item => !currentIds.has(item.id));
        
        if (hasOrphanedItems || hasMissingItems) {
          console.warn('Cart sync issue detected, refreshing cart');
          await this.fetchCart({ force: true });
          return false;
        }
        
        return true;
      } catch (error) {
        console.error('Failed to validate cart sync:', error);
        return false;
      }
    },

    /**
     * Start periodic cart sync validation (call this when app starts)
     * NOTE: This is now handled by HeaderButtons.vue with route-aware intervals
     * Keeping this method for backward compatibility but with longer interval
     */
    startSyncValidation() {
      if (typeof window !== 'undefined') {
        // Validate cart sync every 2 minutes (120 seconds) as a safety net
        // Main refresh is handled by HeaderButtons.vue
        setInterval(async () => {
          // Only validate if user has been active recently (not on a different tab)
          if (!document.hidden && this.items.length > 0) {
            await this.validateCartSync();
          }
        }, 120000); // Changed from 130s to 120s (2 minutes)
      }
    },

    /**
     * Get cart update trigger for reactivity in components
     */
    getUpdateTrigger() {
      return cartUpdateTrigger.value;
    }
  },
});

// Export the cart update trigger for use in components
//