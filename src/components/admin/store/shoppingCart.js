// store/shoppingCart.js

import { defineStore } from 'pinia';
import { get, post } from '@/services/api'; // Assuming post is for the delete

const CART_FETCH_THROTTLE_MS = 750;
let cartFetchPromise = null;
let lastCartFetchTimestamp = 0;

export const useShoppingCartStore = defineStore('shoppingCart', {
  state: () => ({
    items: [], // Will hold the full line objects from Oscar's basket API
    isLoading : false
  }),
  
  getters: {
    // Getter remains the same
    getItems: (state) => state.items,


    
    // This getter is no longer needed, as domain info is on the items themselves
    // getDomains: (state) => state.domains, 
  },

  actions: {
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

      this.isLoading = true

      cartFetchPromise = (async () => {
        try {
          // This endpoint should serialize all necessary data for each line,
          // including product_class_name and product_domain.
          this.items = await get('api/cart-lines/');
          console.log('Cart state updated:', this.items);
        } catch (error) {
          console.error('Failed to fetch cart:', error);
          this.items = []; // Clear items on error
        } finally {
          this.isLoading = false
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
        // This should call an endpoint designed to delete a line by its ID.
        // Oscar's default basket API often uses: DELETE /api/baskets/{basket_id}/lines/{line_id}/
        // We'll use a POST to a custom URL as per your `removeRegularProduct`.
        await post('api/delete-line/', { line_id: lineId });
        
        // After successfully deleting, refresh the cart state from the backend.
        await this.fetchCart({ force: true });
      } catch (error) {
        console.error(`Failed to remove line ${lineId} from cart:`, error);
      }
    },

    // DEPRECATED: The complex logic from these methods is moved to the new domainStore.
    // REMOVED: async addToCart(...)
    // REMOVED: async removeFromCart(...)
    // REMOVED: async removeRegularProduct(...)
  },
});