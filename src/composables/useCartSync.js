// composables/useCartSync.js
import { useShoppingCartStore } from '@/store/shoppingCart';

/**
 * Composable for cart synchronization across components
 */
export function useCartSync() {
  const cartStore = useShoppingCartStore();

  /**
   * Trigger cart refresh after adding/removing items
   * Call this from any component that modifies the cart
   */
  const syncCart = async () => {
    try {
      await cartStore.refreshCart();
      console.log('Cart synced successfully');
    } catch (error) {
      console.error('Failed to sync cart:', error);
    }
  };

  /**
   * Add item to cart and sync
   */
  const addItemAndSync = async (itemData) => {
    try {
      // Add your add-to-cart API call here
      // await post('api/add-to-cart/', itemData);
      
      // Then sync the cart
      await syncCart();
    } catch (error) {
      console.error('Failed to add item and sync cart:', error);
      throw error;
    }
  };

  /**
   * Remove item from cart and sync
   */
  const removeItemAndSync = async (lineId) => {
    try {
      await cartStore.removeLineFromCart(lineId);
      // removeLineFromCart already calls fetchCart(), so no need to sync again
    } catch (error) {
      console.error('Failed to remove item and sync cart:', error);
      throw error;
    }
  };

  /**
   * Listen for cart updates from external sources
   */
  const onCartUpdate = (callback) => {
    const handleCartUpdate = (event) => {
      callback(event.detail);
    };

    window.addEventListener('cart-updated', handleCartUpdate);
    
    // Return cleanup function
    return () => {
      window.removeEventListener('cart-updated', handleCartUpdate);
    };
  };

  return {
    syncCart,
    addItemAndSync,
    removeItemAndSync,
    onCartUpdate
  };
}
