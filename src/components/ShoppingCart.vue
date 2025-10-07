<template>
  <div
    :class="[
      'w-full max-w-[459px] bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col',
      className
    ]"
  >
    <!-- Header -->
    <div class="px-6 py-4 border-b border-gray-100 flex-shrink-0">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-900">Shopping Cart</h2>
        <span v-if="!shoppingCartStore.isLoading" class="text-sm text-gray-500">
          {{ totalItems }} item{{ totalItems !== 1 ? 's' : '' }}
        </span>
        <span v-else class="text-sm text-gray-500 animate-pulse">Loading...</span>
      </div>
    </div>

    <!-- Featured Product (if provided) -->
 

    <!-- Content -->
    <div class="flex-1 overflow-y-auto px-6 py-2">
      <!-- Loading -->
      <div
        v-if="shoppingCartStore.isLoading"
        class="flex flex-col items-center justify-center h-full text-gray-500"
      >
        <svg
          class="animate-spin h-8 w-8 text-gray-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            class="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            stroke-width="4"
          ></circle>
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 
            0 0 5.373 0 12h4zm2 5.291A7.962 
            7.962 0 014 12H0c0 3.042 1.135 
            5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
        <p class="text-sm mt-2">Loading Cart</p>
      </div>

      <!-- Empty -->
      <div
        v-else-if="domainItems.length === 0 && productItems.length === 0"
        class="flex flex-col items-center justify-center h-full text-gray-500 text-center"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="mb-3 text-gray-300"
        >
          <circle cx="10" cy="20.5" r="1"></circle>
          <circle cx="18" cy="20.5" r="1"></circle>
          <path
            d="M2.5 2.5h3l2.7 12.4a2 2 0 0 0 
            2 1.6h7.7a2 2 0 0 0 2-1.6l1.6-8.4H7.1"
          ></path>
        </svg>
        <h3 class="text-base font-medium text-gray-800 mb-1">Your cart is empty</h3>
        <p class="text-sm text-gray-500 mb-3">Start shopping to add items to your cart</p>
        <router-link
          to="/add-services"
          class="px-4 py-2 bg-white border border-gray-200 rounded-lg text-blue-600 hover:bg-blue-50 text-sm font-medium transition"
        >
          Continue Shopping
        </router-link>
      </div>

      <!-- Items -->
      <div v-else class="space-y-6">

        
    <!-- Top Checkout Button -->
    <div
      v-if="(domainItems.length + productItems.length) > 0 && props.continuePosition === 'top'"
      class="px-6 py-4 border-b border-gray-100 flex-shrink-0"
    >
      <!-- Pricing Summary (Top) -->
      <div class="space-y-2 mb-4">
        <!-- Subtotal (before VAT) -->
        <div class="flex items-center justify-between">
          <span class="text-sm text-gray-600">{{ shouldApplyTax ? 'Subtotal' : 'Total' }}</span>
          <span class="text-sm font-medium text-gray-900">
            ${{ subtotalExclTax.toFixed(2) }}
          </span>
        </div>
        
        <!-- VAT (if applicable) -->
        <div v-if="shouldApplyTax" class="flex items-center justify-between">
          <span class="text-sm text-gray-600">VAT ({{ taxRate }}%)</span>
          <span class="text-sm font-medium text-gray-900">
            ${{ taxAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Trial Discount (if applicable) -->
        <div v-if="hasTrialDiscount" class="flex items-center justify-between">
          <span class="text-sm text-green-600">Trial Discount</span>
          <span class="text-sm font-medium text-green-600">
            -${{ trialDiscountAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Separator -->
        <div class="border-t border-gray-200 my-2"></div>
        
        <!-- Due Today (Payable Amount) -->
        <div class="flex items-center justify-between">
          <span class="text-base font-semibold text-gray-900">Due Today</span>
          <span class="text-lg font-bold text-blue-600">
            ${{ payableAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Trial Info -->
        <div v-if="hasTrialProducts" class="mt-2">
          <p class="text-xs text-gray-500 leading-relaxed">
            <span class="inline-flex items-center">
              <svg class="w-3 h-3 mr-1 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
              </svg>
              Trial products included - full billing starts after trial period
            </span>
          </p>
        </div>

        <!-- VAT Info (Top) -->
        <div v-if="shouldApplyTax" class="mt-2">
          <p class="text-xs text-gray-500 leading-relaxed">
            <span class="inline-flex items-center">
              <svg class="w-3 h-3 mr-1 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
              </svg>
              VAT is calculated at {{ taxRate }}% and included in the total
            </span>
          </p>
        </div>
      </div>
      
      <mainUIBtns
        v-if="showCheckout"
        @click="handleCheckout"
        class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed"
        :disabled="shoppingCartStore.isLoading"
        variant="checkout"
      >
        {{ checkoutButtonLabel }}
      </mainUIBtns>
    </div>

        
        <!-- Domains -->
        <div v-if="domainItems.length">
          <h3 class="text-sm font-semibold text-gray-700 mb-2">Domains</h3>
          <div class="space-y-3">
            <div
              v-for="item in domainItems"
              :key="item.id"
              class="flex items-center justify-between bg-white border border-gray-100 rounded-lg p-3 shadow-sm hover:shadow transition"
            >
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 flex items-center justify-center bg-blue-50 text-blue-600 rounded-lg">
                  <component :is="getIconForExtension(item.product_title)" :size="20" />
                </div>
                <div>
                  <p class="text-sm font-medium text-gray-900">{{ item.product_title }}</p>
                  <div class="flex flex-wrap gap-1 mt-1">
                    <span class="px-2 py-0.5 bg-gray-100 rounded-full text-xs text-gray-600">
                      {{ item.domains[0] }}
                    </span>
                    <span class="px-2 py-0.5 bg-gray-100 rounded-full text-xs text-gray-600">
                      {{ item.product_title }}
                    </span>
                    <span class="px-2 py-0.5 bg-gray-100 rounded-full text-xs text-gray-600">
                      {{ item.billing_term }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-sm font-medium text-gray-900">
                  ${{ parseFloat(item.price_excl_tax).toFixed(2) }}
                </span>
                <mainUIBtns
                  variant="main-ui"
                  @click="requestDeleteItem(item)"
                >
                  <Trash2 :size="16" />
                </mainUIBtns>
              </div>
            </div>
          </div>
        </div>
           
        <!-- Products -->
        <div v-if="productItems.length">
          <h3 class="text-sm font-semibold text-gray-700 mb-2">Products</h3>
          <div class="space-y-3">
            <div
              v-for="item in productItems"
              :key="item.id"
              class="flex items-center justify-between bg-white border border-gray-100 rounded-lg p-3 shadow-sm hover:shadow transition"
            >
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 flex items-center justify-center bg-blue-50 text-blue-600 rounded-lg">
                  <component :is="getIconForExtension('Regular')" :size="20" />
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <p class="text-sm font-medium text-gray-900">{{ item.product_title }}</p>
                    <!-- Trial Badge for products with $0 price -->
                    <span 
                      v-if="parseFloat(item.price_excl_tax) === 0"
                      class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                    >
                      <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                      </svg>
                      Trial
                    </span>
                  </div>
                  <p v-if="item.product_description" class="text-xs text-gray-500">
                    {{ item.product_description }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <div class="text-right">
                  <span 
                    :class="parseFloat(item.price_excl_tax) === 0 ? 'text-sm font-medium text-green-600' : 'text-sm font-medium text-gray-900'"
                  >
                    ${{ parseFloat(item.price_excl_tax).toFixed(2) }}
                  </span>
                  <p v-if="parseFloat(item.price_excl_tax) === 0" class="text-xs text-gray-500">
                    Trial period
                  </p>
                </div>
                <mainUIBtns
                  variant="main-ui"
                  @click="requestDeleteItem(item)"
                >
                  <Trash2 :size="16" />
                </mainUIBtns>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>


    <!-- Footer -->
    <div
      v-if="(domainItems.length + productItems.length) > 0 && props.continuePosition === 'bottom'"
      class="px-6 py-4 border-t border-gray-100 flex-shrink-0"
    >
      <!-- Pricing Summary -->
      <div class="space-y-2 mb-4">
        <!-- Subtotal (before VAT) -->
        <div class="flex items-center justify-between">
          <span class="text-sm text-gray-600">{{ shouldApplyTax ? 'Subtotal' : 'Total' }}</span>
          <span class="text-sm font-medium text-gray-900">
            ${{ subtotalExclTax.toFixed(2) }}
          </span>
        </div>
        
        <!-- VAT (if applicable) -->
        <div v-if="shouldApplyTax" class="flex items-center justify-between">
          <span class="text-sm text-gray-600">VAT ({{ taxRate }}%)</span>
          <span class="text-sm font-medium text-gray-900">
            ${{ taxAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Trial Discount (if applicable) -->
        <div v-if="hasTrialDiscount" class="flex items-center justify-between">
          <span class="text-sm text-green-600">Trial Discount</span>
          <span class="text-sm font-medium text-green-600">
            -${{ trialDiscountAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Separator -->
        <div class="border-t border-gray-200 my-2"></div>
        
        <!-- Due Today (Payable Amount) -->
        <div class="flex items-center justify-between">
          <span class="text-base font-semibold text-gray-900">Due Today</span>
          <span class="text-lg font-bold text-blue-600">
            ${{ payableAmount.toFixed(2) }}
          </span>
        </div>
        
        <!-- Trial Info -->
        <div v-if="hasTrialProducts" class="mt-2">
          <p class="text-xs text-gray-500 leading-relaxed">
            <span class="inline-flex items-center">
              <svg class="w-3 h-3 mr-1 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
              </svg>
              Trial products included - full billing starts after trial period
            </span>
          </p>
        </div>

        <!-- VAT Info (Bottom) -->
        <div v-if="shouldApplyTax" class="mt-2">
          <p class="text-xs text-gray-500 leading-relaxed">
            <span class="inline-flex items-center">
              <svg class="w-3 h-3 mr-1 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
              </svg>
              VAT is calculated at {{ taxRate }}% and included in the total
            </span>
          </p>
        </div>
      </div>
      
      <mainUIBtns
        v-if="showCheckout"
        @click="handleCheckout"
        variant="checkout"
        :disabled="shoppingCartStore.isLoading"
      >
        {{ checkoutButtonLabel }}
      </mainUIBtns>
    </div>

    <!-- Drawer -->
    <Drawer v-model:visible="removeItemDrawerVisible" header="Remove Item" position="right">
      <div class="modal-content">
        <h4>Are you sure?</h4>
        <p>
          Do you want to remove <strong>{{ itemToRemove?.product_title }}</strong> from your cart?
        </p>
      </div>
      <div class="modal-actions">
        <mainUIBtns variant="standard" @click="removeItemDrawerVisible = false">Cancel</mainUIBtns>
        <mainUIBtns variant="danger" @click="confirmDeleteItem">
          <Loader2 v-if="shoppingCartStore.isLoading" :size="20" class="animate-spin" />
          <span v-else>Remove</span>
        </mainUIBtns>
      </div>
    </Drawer>

    <!-- Toast Notifications -->
    <Toast ref="toastRef" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useShoppingCartStore } from '@/store/shoppingCart'
import { useCartTotalStore } from '@/store/cartTotal'
import { Globe, Trash2, Loader2 } from 'lucide-vue-next'
import { navigateTo } from '@/services/navigate'
import RelatedProductCard from '@/components/RelatedProductCard.vue'
import mainUIBtns from "@/components/ui/mainUIBtns.vue"
import Toast from '@/components/ui/Toast.vue'
import { useToast, setToastInstance } from '@/composables/useToast'

const emit = defineEmits(['checkout-click'])

const props = defineProps({
  className: {
    type: String,
    default: ''
  },
  toActionLink: {
    type: String,
    default: '/checkout'
  },
  showCheckout: {
    type: Boolean,
    default: false
  },  
  checkoutButtonLabel: {
    type: String,
    default: 'Continue'
  },
  featuredProduct: {
    type: Object,
    default: null
  },
  continuePosition: {
    type: String,
    default: 'bottom'
  }
})

const shoppingCartStore = useShoppingCartStore()
const cartTotalStore = useCartTotalStore()
const toast = useToast()

const cartItems = ref([])
const domainItems = ref([])
const productItems = ref([])

const removeItemDrawerVisible = ref(false)
const itemToRemove = ref(null)
const toastRef = ref(null)

const getIconForExtension = (extension) => {
  switch (extension?.toUpperCase()) {
    case '.COM':
      return Globe
    default:
      return Globe
  }
}

const getCartLines = () => {
  cartItems.value = shoppingCartStore.getItems || []
  categorizeItems()
}

const categorizeItems = () => {
  domainItems.value = cartItems.value
    .filter((item) => item.domains && item.domains.length > 0)
    .flatMap((item) =>
      item.domains.map((domain) => ({
        ...item,
        domains: [domain],
      }))
    )
  productItems.value = cartItems.value.filter((item) => !item.domains || item.domains.length === 0)
}

const requestDeleteItem = (item) => {
  itemToRemove.value = item
  removeItemDrawerVisible.value = true
}

const confirmDeleteItem = async () => {
  if (itemToRemove.value?.id) {
    const itemTitle = itemToRemove.value.product_title
    const itemPrice = parseFloat(itemToRemove.value.price_excl_tax).toFixed(2)
    
    await shoppingCartStore.removeLineFromCart(itemToRemove.value.id)
    removeItemDrawerVisible.value = false
    itemToRemove.value = null
    cartTotalStore.fetchAndUpdateTotal()
    
    // Show toast notification
    toast.cart(
      `${itemTitle} has been removed from your cart`,
      'Item Removed',
      { 
        duration: 3500,
        position: 'top-right'
      }
    )
  }
}

const handleCheckout = () => {
  if (props.toActionLink){
    navigateTo(props.toActionLink)
  }
  else{
    emit('checkout-click')
  }
  
}

onMounted(() => {
  getCartLines()
  
  // Initialize toast instance
  if (toastRef.value) {
    setToastInstance(toastRef.value)
  }
})

watch(
  () => shoppingCartStore.items,
  (newItems, oldItems) => {
    const oldCount = oldItems?.length || 0
    const newCount = newItems?.length || 0
    
    // Check if item was added (count increased)
    if (newCount > oldCount && !shoppingCartStore.isLoading) {
      const addedItem = newItems[newItems.length - 1]
      if (addedItem) {
        toast.cart(
          `${addedItem.product_title} has been added to your cart`,
          'Item Added',
          { 
            duration: 3500,
            position: 'top-right'
          }
        )
      }
    }
    
    getCartLines()
  },
  { deep: true }
)

const totalPrice = computed(() =>
  [...domainItems.value, ...productItems.value].reduce(
    (sum, item) => sum + parseFloat(item.price_excl_tax || 0),
    0
  )
)

const payableAmount = computed(() => {
  // Get payable_amount from the first cart item (it's the same for all items in the basket)
  const firstItem = [...domainItems.value, ...productItems.value][0]
  return firstItem?.payable_amount ? parseFloat(firstItem.payable_amount) : 0
})

const hasTrialProducts = computed(() => {
  // Check if payable amount is less than total price, indicating trial products
  return payableAmount.value < totalPrice.value
})

const hasTrialDiscount = computed(() => {
  return hasTrialProducts.value && trialDiscountAmount.value > 0
})

const trialDiscountAmount = computed(() => {
  return totalPrice.value - payableAmount.value
})

const totalItems = computed(() =>
  [...domainItems.value, ...productItems.value].reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  )
)

// VAT-related computed properties
const shouldApplyTax = computed(() => {
  const firstItem = [...domainItems.value, ...productItems.value][0]
  return firstItem?.should_apply_tax || false
})

const taxAmount = computed(() => {
  const firstItem = [...domainItems.value, ...productItems.value][0]
  return firstItem?.tax_amount ? parseFloat(firstItem.tax_amount) : 0
})

const taxRate = computed(() => {
  const firstItem = [...domainItems.value, ...productItems.value][0]
  return firstItem?.tax_rate ? parseFloat(firstItem.tax_rate) : 0
})

const subtotalExclTax = computed(() => {
  const firstItem = [...domainItems.value, ...productItems.value][0]
  return firstItem?.total_excl_tax ? parseFloat(firstItem.total_excl_tax) : totalPrice.value
})
</script>
