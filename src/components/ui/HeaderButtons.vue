<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue';
import { v4 as uuidv4 } from 'uuid'
import { useUserContextStore } from "@/store/userContext";
import { useShoppingCartStore, cartUpdateTrigger } from '@/store/shoppingCart'
import { useNotifications } from '@/composables/useNotifications'
import { get, post } from '@/services/api';
import { handleLogout } from '@/services/auth';
import HeaderActionBtns from './HeaderActionBtns.vue';
import { useRouter } from 'vue-router'

// Component instance ID for debugging
const componentId = Math.random().toString(36).substr(2, 9)
console.log(`🔧 HeaderButtons instance created: ${componentId}`)

// Initialize the router and Pinia store
const router = useRouter();
const shoppingCartStore = useShoppingCartStore();
const userContextStore = useUserContextStore();
// Notification composable
const {
  notifications,
  unreadCount,
  recentNotifications,
  isLoading: notificationsLoading,
  markAsRead,
  markAllAsRead,
  getNotificationPreview,
  fetchNotifications
} = useNotifications();

// UI state for showing/hiding the cart dropdown
const showCart = ref(false);
const topUpAccountRef = ref(null);
const cartDropdownRef = ref(null);
const notificationsDropdownRef = ref(null);
const showNotifications = ref(false);
const showCreditDropdown = ref(false);
const topUpAmount = ref(50.00);

const accountBalance = ref<number | null>(null);
const accountCurrency = ref<string>('CAD');
const isToppingUp = ref(false)
const topUpError = ref<string | null>(null)
const isRefreshingBalance = ref(false)
const hasMounted = ref(false) // Track if component has mounted to prevent duplicate interval setup

const BALANCE_REFRESH_DEBOUNCE_MS = 7000;
let activeBalanceRequest: Promise<void> | null = null;
let lastBalanceFetchTimestamp = 0;
let pendingForcedBalanceRefresh = false;
let balanceRefreshTimeout: ReturnType<typeof setTimeout> | null = null;

const scheduleBalanceFetch = (force: boolean, delay: number) => {
  if (typeof window === 'undefined') return;

  if (balanceRefreshTimeout) {
    clearTimeout(balanceRefreshTimeout);
    balanceRefreshTimeout = null;
  }

  balanceRefreshTimeout = window.setTimeout(() => {
    balanceRefreshTimeout = null;
    fetchAccountBalance(force);
  }, Math.max(delay, 0));
};

const toggleNotifications = () => {
  showNotifications.value = !showNotifications.value;
  
  // Mark notifications as read when dropdown is opened
  if (showNotifications.value && unreadCount.value > 0) {
    setTimeout(() => {
      markAllAsRead();
    }, 1000); // Mark as read after 1 second of viewing
  }
};

const handleNotificationClick = async (notification: any) => {
  await markAsRead(notification.id);
  
  // You can add navigation logic here based on notification type
  // For example, if it's an invoice notification, navigate to the invoice
  if (notification.notification.includes('invoice')) {
    // Extract invoice number from notification content if needed
    // router.push(`/invoice/${invoiceNumber}`);
  }
};

const refreshNotifications = async () => {
  await fetchNotifications();
};

// Get notification type styling
const getNotificationTypeClass = (type: string) => {
  const classes = {
    'info': 'bg-blue-500',
    'warning': 'bg-yellow-500',
    'error': 'bg-red-500',
    'success': 'bg-green-500',
    'invoice': 'bg-purple-500',
    'payment': 'bg-green-500',
    'service': 'bg-indigo-500',
    'system': 'bg-gray-500'
  }
  return classes[type as keyof typeof classes] || 'bg-blue-500'
}

// Utility function to format relative time
const formatRelativeTime = (dateString: string | undefined) => {
  if (!dateString) return 'Just now';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  
  return date.toLocaleDateString();
};

const toggleCreditDropdown = () => {
  showCreditDropdown.value = !showCreditDropdown.value;
};

const handleTopUp = async () => {
  if (isToppingUp.value) return
  topUpError.value = null
  isToppingUp.value = true
  try {
    const idemKey = uuidv4()
    // The billing_term can be dynamic here if needed, e.g., based on a UI switch
    const response = await post("frontend-app/add-balance/", 
      { 
        amount: topUpAmount.value,
        billing_term: "One-Time" // Or could be "Monthly"
      },
      { headers: { 'Idempotency-Key': idemKey }}
    )
    if (response?.invoice_number) {
      // Refresh account balance after successful top-up
      await fetchAccountBalance(true)
      console.log('Balance refreshed after top-up')
      
      router.push(`/invoice/${response.invoice_number}`)
      showCreditDropdown.value = false
    } else {
      topUpError.value = response?.error || 'Top-up failed'
    }
  } catch (e:any) {
    topUpError.value = e?.message || 'Network error'
  } finally {
    isToppingUp.value = false
  }
};
const formatCurrency = (value: number | null, currency: string) => {
  if (value === null) return 'Loading...';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(value);
};

// Fetch account balance with proper error handling and caching
const fetchAccountBalance = async (forceRefresh = false) => {
  const now = Date.now();

  if (activeBalanceRequest) {
    if (forceRefresh) {
      pendingForcedBalanceRefresh = true;
    }
    return activeBalanceRequest;
  }

  if (!forceRefresh && lastBalanceFetchTimestamp && now - lastBalanceFetchTimestamp < BALANCE_REFRESH_DEBOUNCE_MS) {
    const delay = BALANCE_REFRESH_DEBOUNCE_MS - (now - lastBalanceFetchTimestamp);
    scheduleBalanceFetch(false, delay);
    return;
  }

  if (forceRefresh && lastBalanceFetchTimestamp && now - lastBalanceFetchTimestamp < BALANCE_REFRESH_DEBOUNCE_MS) {
    pendingForcedBalanceRefresh = true;
    const delay = BALANCE_REFRESH_DEBOUNCE_MS - (now - lastBalanceFetchTimestamp);
    scheduleBalanceFetch(true, delay);
    return;
  }
  
  isRefreshingBalance.value = true

  activeBalanceRequest = (async () => {
    try {
      const data = await get('api/account/balance/')
      console.log("Fetched account balance:", data)
      if (data && typeof data.balance !== 'undefined') {
        accountBalance.value = parseFloat(data.balance)
        accountCurrency.value = data.currency || 'CAD'
        console.log('Account balance updated:', accountBalance.value, accountCurrency.value)
      }
    } catch (error) {
      console.error("Error fetching account balance:", error)
      accountBalance.value = 0
      accountCurrency.value = 'CAD'
    } finally {
      isRefreshingBalance.value = false
      lastBalanceFetchTimestamp = Date.now()
      activeBalanceRequest = null

      if (pendingForcedBalanceRefresh) {
        pendingForcedBalanceRefresh = false
        fetchAccountBalance(true)
      }
    }
  })()

  return activeBalanceRequest
}

// Route-aware refresh intervals
let balanceRefreshInterval: number | null = null
let cartRefreshInterval: number | null = null
let notificationRefreshInterval: number | null = null

// Clear all intervals
const clearAllIntervals = () => {
  if (balanceRefreshInterval) {
    clearInterval(balanceRefreshInterval)
    balanceRefreshInterval = null
  }
  if (cartRefreshInterval) {
    clearInterval(cartRefreshInterval)
    cartRefreshInterval = null
  }
  if (notificationRefreshInterval) {
    clearInterval(notificationRefreshInterval)
    notificationRefreshInterval = null
  }
}

// Setup intervals based on current route
const setupRefreshIntervals = (currentPath: string) => {
  console.log(`⚙️ [${componentId}] setupRefreshIntervals called for path:`, currentPath)
  
  // Clear existing intervals first
  clearAllIntervals()
  
  // Determine refresh intervals based on route
  let balanceInterval = 20000 // Default: 20 seconds
  let cartInterval = 20000     // Default: 20 seconds
  
  // High-frequency routes (checkout flow)
  if (['/add-services', '/checkout', '/invoices'].includes(currentPath)) {
    balanceInterval = 5000  // 5 seconds
    cartInterval = 5000     // 5 seconds
    console.log('High-frequency refresh mode (5s)')
  }
  // Dashboard - special handling (will be done separately)
  else if (currentPath === '/dashboard') {
    balanceInterval = 20000  // 20 seconds
    cartInterval = 20000     // 20 seconds
    console.log('Dashboard refresh mode (20s)')
  }
  // Other routes - medium frequency
  else {
    balanceInterval = 15000  // 15 seconds
    cartInterval = 15000     // 15 seconds
    console.log('Standard refresh mode (15s)')
  }
  
  // Setup balance refresh
  console.log(`⏰ [${componentId}] Creating balance interval: ${balanceInterval}ms`)
  balanceRefreshInterval = setInterval(() => {
    if (!document.hidden) {
      console.log(`💰 [${componentId}] Balance interval fired`)
      fetchAccountBalance()
    }
  }, balanceInterval)
  
  // Setup cart refresh
  console.log(`⏰ [${componentId}] Creating cart interval: ${cartInterval}ms`)
  cartRefreshInterval = setInterval(() => {
    if (!document.hidden) {
      console.log(`🛒 [${componentId}] Cart interval fired`)
      shoppingCartStore.fetchCart()
    }
  }, cartInterval)
  
  // Setup notification refresh (always 60 seconds)
  notificationRefreshInterval = setInterval(() => {
    if (!document.hidden) {
      fetchNotifications()
    }
  }, 60000) // 60 seconds
}

// Fetch cart items when the component is first created
onMounted(async() => {
  console.log(`🚀 [${componentId}] HeaderButtons mounted, fetching initial data...`)
  
  const currentPath = router.currentRoute.value.path
  
  // Initial fetch
  await Promise.all([
    shoppingCartStore.fetchCart(),
    fetchAccountBalance()
  ])
  
  // Dashboard special handling: refresh after 5 seconds
  if (currentPath === '/dashboard') {
    console.log('Dashboard: scheduling refresh in 5 seconds...')
    setTimeout(async () => {
      if (router.currentRoute.value.path === '/dashboard') {
        console.log('Dashboard: executing scheduled refresh')
        await Promise.all([
          shoppingCartStore.fetchCart(),
          fetchAccountBalance()
        ])
      }
    }, 5000)
  }
  
  // Setup route-aware intervals
  setupRefreshIntervals(currentPath)
  
  // Mark as mounted to allow route watcher to run
  hasMounted.value = true
  
  // Listen for cart update events from other components
  const handleCartUpdate = async (event: any) => {
    const detail = event?.detail || {};
    console.log('Cart updated from external source:', detail);

    // Skip refresh if the event was emitted by the latest store fetch
    if (detail.timestamp && detail.timestamp === shoppingCartStore.lastUpdated) {
      return;
    }

    const force = detail.forceRefresh === true;
    await shoppingCartStore.fetchCart({ force });
  }
  
  const handleCartItemRemoved = async (event: any) => {
    const detail = event?.detail || {};
    console.log('Cart item removed:', detail)

    if (detail.timestamp && detail.timestamp === shoppingCartStore.lastModified) {
      return;
    }

    const force = detail.forceRefresh === true;
    await shoppingCartStore.fetchCart({ force });
  }
  
  const handleCheckoutComplete = async (event: any) => {
    console.log('Checkout completed:', event.detail)
    // Refresh both cart and account balance after checkout
    await Promise.all([
      shoppingCartStore.fetchCart({ force: true }),
      fetchAccountBalance(true)
    ])
    // Close cart dropdown if open
    showCart.value = false
  }
  
  const handleBalanceUpdated = async (event: any) => {
    console.log('Balance updated:', event.detail)
    // Refresh account balance
    await fetchAccountBalance(true)
  }
  
  // Add event listeners for cart and balance updates
  window.addEventListener('cart-updated', handleCartUpdate)
  window.addEventListener('cart-item-removed', handleCartItemRemoved)
  window.addEventListener('checkout-complete', handleCheckoutComplete)
  window.addEventListener('balance-updated', handleBalanceUpdated)
  
  // Cleanup event listeners
  onBeforeUnmount(() => {
    window.removeEventListener('cart-updated', handleCartUpdate)
    window.removeEventListener('cart-item-removed', handleCartItemRemoved)
    window.removeEventListener('checkout-complete', handleCheckoutComplete)
    window.removeEventListener('balance-updated', handleBalanceUpdated)
  })
});

// Watch for cart updates from the store's update trigger
watch(cartUpdateTrigger, async (newValue, oldValue) => {
  console.log('Cart update trigger changed:', { newValue, oldValue })
  // This will automatically trigger reactivity for computed properties
  
  // If cart was just cleared (checkout completed), refresh balance too
  if (shoppingCartStore.items.length === 0 && oldValue !== undefined) {
    console.log('Cart cleared, refreshing account balance')
    await fetchAccountBalance(true)
  }
}, { immediate: true })

// Watch for cart items changes
watch(() => shoppingCartStore.items, (newItems, oldItems) => {
  console.log('Cart items changed:', {
    newCount: newItems.length,
    oldCount: oldItems?.length || 0
  })
  
  // If cart becomes empty after having items (checkout complete)
  if (oldItems && oldItems.length > 0 && newItems.length === 0) {
    console.log('Cart emptied - likely checkout completed')
    // Refresh balance to show updated amount
    fetchAccountBalance(true)
  }
}, { deep: true })

// Watch for route changes to refresh data and update intervals
watch(() => router.currentRoute.value.path, async (newPath, oldPath) => {
  // Prevent running on initial component creation (before onMounted)
  if (!hasMounted.value) {
    console.log(`⏭️ [${componentId}] Route watcher fired before mount, skipping`)
    return
  }
  
  console.log(`🔄 [${componentId}] Route changed:`, { from: oldPath, to: newPath })
  
  // Only setup new intervals if route actually changed
  if (newPath !== oldPath) {
    // Setup new intervals based on new route
    setupRefreshIntervals(newPath)
    
    // Dashboard - immediate refresh when navigating TO dashboard (not on mount)
    if (newPath === '/dashboard' && oldPath) {
      console.log(`📊 [${componentId}] Navigated to dashboard, immediate refresh`)
      await Promise.all([
        shoppingCartStore.fetchCart({ force: true }),
        fetchAccountBalance(true)
      ])
      
      // Note: The 5s delayed refresh is only done in onMounted, not here
      // This prevents duplicate timeouts
    }
  }
  // Refresh cart and balance when returning from checkout
  else if (oldPath?.includes('checkout') && !newPath.includes('checkout')) {
    console.log('Returned from checkout, refreshing cart and balance')
    await Promise.all([
      shoppingCartStore.fetchCart({ force: true }),
      fetchAccountBalance(true)
    ])
  }
  // Refresh balance after viewing invoice
  else if (oldPath?.includes('invoice') && !newPath.includes('invoice')) {
    console.log('Returned from invoice, refreshing balance')
    await fetchAccountBalance(true)
  }
  // Immediate refresh when entering high-frequency routes
  else if (['/add-services', '/checkout', '/invoices'].includes(newPath)) {
    console.log('Entered high-frequency route, immediate refresh')
    await Promise.all([
      shoppingCartStore.fetchCart({ force: true }),
      fetchAccountBalance(true)
    ])
  }
});

// --- Computed properties pulling live data from the store ---

// Get the array of cart items directly from the store's state
const cartItems = computed(() => {
  // Access the update trigger to ensure reactivity
  cartUpdateTrigger.value; // This triggers reactivity
  return shoppingCartStore.items;
});

// Calculate the total number of individual items in the cart
const itemsCount = computed(() => {
  // Use store getter for consistency
  return shoppingCartStore.itemsCount;
});

// Calculate the total price of all items in the cart
const totalAmount = computed(() => {
  // Use store getter for consistency
  return shoppingCartStore.totalAmount;
});

// Cleanup intervals and event listeners on unmount
onBeforeUnmount(() => {
  console.log(`🗑️ [${componentId}] HeaderButtons unmounting, cleaning up...`)
  clearAllIntervals()
  
  // Remove event listeners (they were added in onMounted)
  window.removeEventListener('cart-updated', () => {})
  window.removeEventListener('cart-item-removed', () => {})
  window.removeEventListener('checkout-complete', () => {})
  window.removeEventListener('balance-updated', () => {})
})

// --- UI Methods ---

const toggleCart = () => {
  showCart.value = !showCart.value;
};

const closeCart = () => {
  showCart.value = false;
};



const isProfileOpen = ref(false);
const dropdownRef = ref(null);



function handleClickOutside(event) {
  // Close profile dropdown if click outside
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    isProfileOpen.value = false;
    

  }
  // Close cart dropdown if click outside
  if (cartDropdownRef.value && !cartDropdownRef.value.contains(event.target)) {
    showCart.value = false;
  }
  // Close notifications dropdown if click outside
  if (notificationsDropdownRef.value && !notificationsDropdownRef.value.contains(event.target)) {
    showNotifications.value = false;
  }

  if (topUpAccountRef.value && !topUpAccountRef.value.contains(event.target)) {
  showCreditDropdown.value = false;
}
}

const handleEditProfile = () => {
  router.push('/edit-profile');
  isProfileOpen.value = false;
};


onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<template>

     <div ref="topUpAccountRef" class="hidden md:block relative">
          <button
            @click="toggleCreditDropdown"
            class="flex items-center space-x-2 px-3 py-1.5 bg-success-50 rounded-md hover:bg-success-100 transition-colors"
          >
            <span class="text-sm font-medium text-success-700">{{ formatCurrency(accountBalance, accountCurrency) }}</span>
            <span class="text-xs text-success-600">Account Balance</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-success-600 ml-1">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          <!-- Credit Top-up Dropdown -->
          <div
            
            v-if="showCreditDropdown"
            class="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg overflow-hidden z-50 border border-neutral-200"
          >
            <div class="p-4">
              <h3 class="text-sm font-semibold text-neutral-900 mb-3">Add to balance</h3>
              <label for="top-up-amount" class="block text-xs font-medium text-neutral-600 mb-1">Amount ({{ accountCurrency }})</label>
              <input
                id="top-up-amount"
                type="number"
                v-model="topUpAmount"
                min="5"
                step="1"
                class="w-full rounded-md border-neutral-300 bg-neutral-50 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div class="px-4 py-2 text-xs text-red-600" v-if="topUpError">{{ topUpError }}</div>
            <div class="px-4 py-3 bg-neutral-50 border-t border-neutral-200">
              <HeaderActionBtns
              variant="main-ui"
              :disabled="isToppingUp"
              @click="handleTopUp"
               class="w-full bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-md text-sm font-medium">
                <span v-if="!isToppingUp">Top Up Balance</span>
                <span v-else>Processing...</span>
              </HeaderActionBtns>
            </div>
          </div>
        </div>

  <div class="flex items-center space-x-4">
    <div class="relative" ref="dropdownRef">
      <button 
        @click="isProfileOpen = !isProfileOpen"
        class="p-2 rounded-full hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
      >
        <span class="sr-only">Open user menu</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      </button>

      <transition
        enter-active-class="transition ease-out duration-100"
        enter-from-class="transform opacity-0 scale-95"
        enter-to-class="transform opacity-100 scale-100"
        leave-active-class="transition ease-in duration-75"
        leave-from-class="transform opacity-100 scale-100"
        leave-to-class="transform opacity-0 scale-95"
      >
           <div 
            v-if="isProfileOpen"
            class="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50"
          >
            <div class="p-3 border-b border-neutral-200">
              <h3 class="text-sm font-semibold text-neutral-900">Profile Settings
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user-round-cog-icon lucide-user-round-cog"><path d="m14.305 19.53.923-.382"/><path d="m15.228 16.852-.923-.383"/><path d="m16.852 15.228-.383-.923"/><path d="m16.852 20.772-.383.924"/><path d="m19.148 15.228.383-.923"/><path d="m19.53 21.696-.382-.924"/><path d="M2 21a8 8 0 0 1 10.434-7.62"/><path d="m20.772 16.852.924-.383"/><path d="m20.772 19.148.924.383"/><circle cx="10" cy="8" r="5"/><circle cx="18" cy="18" r="3"/></svg>

              </h3>
            </div>
            <div class="max-h-96 overflow-y-auto">
              <a href="#" class="block p-4 hover:bg-neutral-50 border-b border-neutral-100">
                <div class="flex">
                  <div class="w-2 h-2 rounded-full bg-primary-500 mt-1.5 mr-3"></div>
                  <div>
                    <HeaderActionBtns
                      variant="main-ui"
                      to="edit-profile"
                      class="w-full bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Edit Profile
                    </HeaderActionBtns>
                     <hr class="my-2 border-t border-neutral-200" />
                     <div>
                    <HeaderActionBtns
                      variant="main-ui"
                      to="user-management"
                      class="w-full bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      User Management
                    </HeaderActionBtns>

                  </div>
                  <div class="my-2">
                    <hr class="border-t border-neutral-200" />
                  </div>

                              <div>
                    <HeaderActionBtns
                      variant="main-ui"
                      @click="handleLogout"
                      class="w-full bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                    >
                      Log Out
                    </HeaderActionBtns>
                  </div>

                  </div>
                </div>
              </a>

            </div>
            <!-- <div class="p-3 border-t border-neutral-200 text-center">
              <a href="#" class="text-xs text-primary-600 hover:text-primary-700 font-medium">View all notifications</a>
            </div> -->
          </div>
      </transition>
    </div>

        <!-- Notifications -->
        <div class="relative" ref="notificationsDropdownRef">
          <button 
            class="p-1.5 rounded-full text-white bg-black hover:bg-black-800 relative"
            @click="toggleNotifications"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="black" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
            <span
              v-if="unreadCount > 0"
              class="absolute top-0 right-0 h-4 w-4 rounded-full bg-error-500 text-black text-xs flex items-center justify-center"
            >
              {{ unreadCount > 99 ? '99+' : unreadCount }}
            </span>
          </button>
          
          <!-- Notification dropdown -->
          <div 
            v-if="showNotifications"
            class="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50 border border-neutral-200"
          >
            <div class="p-3 border-b border-neutral-200 flex items-center justify-between">
              <h3 class="text-sm font-semibold text-neutral-900">Notifications</h3>
              <div class="flex items-center space-x-2">
                <button
                  @click="refreshNotifications"
                  :disabled="notificationsLoading"
                  class="text-xs text-neutral-500 hover:text-neutral-700 disabled:opacity-50"
                  title="Refresh notifications"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" 
                       :class="['w-4 h-4', notificationsLoading && 'animate-spin']">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </svg>
                </button>
                <button
                  v-if="unreadCount > 0"
                  @click="markAllAsRead"
                  class="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  Mark all read
                </button>
              </div>
            </div>
            
            <!-- Loading state -->
            <div v-if="notificationsLoading && recentNotifications.length === 0" class="p-4 text-center">
              <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto"></div>
              <p class="text-sm text-neutral-500 mt-2">Loading notifications...</p>
            </div>
            
            <!-- Empty state -->
            <div v-else-if="recentNotifications.length === 0" class="p-4 text-center text-neutral-500 text-sm">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8 mx-auto mb-2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              No notifications yet
            </div>
            
            <!-- Notifications list -->
            <div v-else class="max-h-96 overflow-y-auto">
              <button
                v-for="notification in recentNotifications"
                :key="notification.id"
                @click="handleNotificationClick(notification)"
                class="block w-full p-4 hover:bg-neutral-50 border-b border-neutral-100 text-left transition-colors"
              >
                <div class="flex">
                  <div 
                    :class="[
                      'w-2 h-2 rounded-full mt-1.5 mr-3 flex-shrink-0',
                      notification.is_read ? 'bg-neutral-300' : getNotificationTypeClass(notification.notification_type)
                    ]"
                  ></div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between">
                      <p class="text-sm text-neutral-900 font-medium truncate">
                        {{ notification.notification_title || 'Notification' }}
                      </p>
                      <span 
                        v-if="notification.notification_type"
                        :class="[
                          'text-xs px-2 py-1 rounded-full ml-2',
                          notification.notification_type === 'error' ? 'bg-red-100 text-red-700' :
                          notification.notification_type === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                          notification.notification_type === 'success' ? 'bg-green-100 text-green-700' :
                          notification.notification_type === 'invoice' ? 'bg-purple-100 text-purple-700' :
                          notification.notification_type === 'payment' ? 'bg-green-100 text-green-700' :
                          'bg-blue-100 text-blue-700'
                        ]"
                      >
                        {{ notification.notification_type }}
                      </span>
                    </div>
                    <p class="text-xs text-neutral-500 mt-1 line-clamp-2">
                      {{ getNotificationPreview(notification, 80) }}
                    </p>
                    <div class="flex items-center justify-between mt-1">
                      <p class="text-xs text-neutral-400">
                        {{ formatRelativeTime(notification.created_at) }}
                      </p>
                      <div v-if="notification.action_url && notification.action_text" class="ml-2">
                        <span class="text-xs text-primary-600 font-medium">
                          {{ notification.action_text }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            </div>
            
            <div class="p-3 border-t border-neutral-200 text-center">
              <!-- <router-link 
                to="/notifications" 
                class="text-xs text-primary-600 hover:text-primary-700 font-medium"
                @click="showNotifications = false"
              >
                View all notifications
              </router-link> -->
            </div>
          </div>
        </div>
        
    
  <div class="relative" ref="cartDropdownRef">
    <button
      @click="toggleCart"
      class="p-1.5 rounded-full text-neutral-500 hover:bg-neutral-100 relative"
    >
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 6h13M7 13L5.4 5M10 19a1 1 0 11-2 0 1 1 0 012 0zm8 0a1 1 0 11-2 0 1 1 0 012 0z" />
      </svg>
      <span
        v-if="itemsCount > 0"
        class="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center"
      >
        {{ itemsCount }}
      </span>
    </button>

    <div
      v-if="showCart"
      class="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-50"
    >
      <div class="p-3 border-b border-neutral-200 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-neutral-900">Shopping Cart</h3>
        <span v-if="shoppingCartStore.isLoading" class="text-xs text-neutral-500">
          <svg class="animate-spin h-4 w-4 inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </span>
      </div>

      <!-- Loading state -->
      <div v-if="shoppingCartStore.isLoading && cartItems.length === 0" class="p-8 text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        <p class="mt-2 text-sm text-neutral-600">Loading cart...</p>
      </div>

      <!-- Empty state -->
      <div v-else-if="cartItems.length === 0" class="p-8 text-center">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-12 h-12 mx-auto text-neutral-400 mb-2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13l-1.5 6h13M7 13L5.4 5M10 19a1 1 0 11-2 0 1 1 0 012 0zm8 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
        <p class="text-sm text-neutral-500">Your cart is empty</p>
        <p class="text-xs text-neutral-400 mt-1">Start shopping to add items</p>
      </div>

      <!-- Cart items -->
      <div v-else>
        <div class="max-h-96 overflow-y-auto divide-y divide-neutral-200">
          <div
            v-for="item in cartItems"
            :key="item.id"
            class="p-4 hover:bg-neutral-50"
          >
            <div class="flex justify-between">
              <div>
                <h4 class="text-sm font-medium text-neutral-900">{{ item.product_title }}</h4>
                <p class="text-xs text-neutral-500">per {{ item.billing_term }}</p>
              </div>
              <div class="text-sm font-medium text-neutral-900">
                ${{ item.line_price_incl_tax.toFixed(2) }}
              </div>
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-neutral-200 bg-neutral-50">
          <div class="flex justify-between items-center mb-4">
            <span class="text-sm font-medium text-neutral-700">Total</span>
            <span class="text-sm font-bold text-neutral-900">${{ totalAmount.toFixed(2) }}</span>
          </div>
            <div>
            <HeaderActionBtns
             :to="userContextStore.cart_next_step || '/checkout'"
              variant="main-ui"
              class="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Proceed to Checkout
            </HeaderActionBtns>
            <div class="my-2">
              <hr class="border-t border-neutral-200" />
            </div>
            <HeaderActionBtns
              to="/edit-cart"
              variant="main-ui"
              class="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Edit Cart
            </HeaderActionBtns>
            <div class="my-2">
              <hr class="border-t border-neutral-200" />
            </div>
            </div>


        </div>
      </div>
    </div>
  </div>
  </div>
</template>

<style scoped>
     .text-black {
    color: #ffffff !important;
    background: #240076 !important;
    padding: 1px !important;
    font-size: 10px !important;
    font-weight: bold !important;
    }

    </style>