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
          to="/ecommerce/products"
          class="px-4 py-2 bg-white border border-gray-200 rounded-lg text-blue-600 hover:bg-blue-50 text-sm font-medium transition"
        >
          Continue Shopping
        </router-link>
      </div>

      <!-- Items -->
      <div v-else class="space-y-6">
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
                  ${{ parseFloat(item.line_price_incl_tax).toFixed(2) }}
                </span>
                <button
                  class="text-gray-400 hover:text-red-500"
                  @click="requestDeleteItem(item)"
                >
                  <Trash2 :size="16" />
                </button>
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
                <div>
                  <p class="text-sm font-medium text-gray-900">{{ item.product_title }}</p>
                  <p v-if="item.product_description" class="text-xs text-gray-500">
                    {{ item.product_description }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <span class="text-sm font-medium text-gray-900">
                  ${{ parseFloat(item.line_price_incl_tax).toFixed(2) }}
                </span>
                <button
                  class="text-gray-400 hover:text-red-500"
                  @click="requestDeleteItem(item)"
                >
                  <Trash2 :size="16" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div
      v-if="(domainItems.length + productItems.length) > 0"
      class="px-6 py-4 border-t border-gray-100 flex-shrink-0"
    >
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-medium text-gray-900">Total</span>
        <span class="text-lg font-bold text-gray-900">
          ${{ totalPrice.toFixed(2) }}
        </span>
      </div>
      <button
        class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed"
        :disabled="shoppingCartStore.isLoading"
      >
        Checkout
      </button>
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
        <button class="modal-btn cancel" @click="removeItemDrawerVisible = false">Cancel</button>
        <button class="modal-btn confirm" @click="confirmDeleteItem">
          <Loader2 v-if="shoppingCartStore.isLoading" :size="20" class="animate-spin" />
          <span v-else>Remove</span>
        </button>
      </div>
    </Drawer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useShoppingCartStore } from '@/store/shoppingCart'
import { useCartTotalStore } from '@/store/cartTotal'
import { Globe, Trash2, Loader2 } from 'lucide-vue-next'

defineProps({
  className: {
    type: String,
    default: ''
  }
})

const shoppingCartStore = useShoppingCartStore()
const cartTotalStore = useCartTotalStore()

const cartItems = ref([])
const domainItems = ref([])
const productItems = ref([])

const removeItemDrawerVisible = ref(false)
const itemToRemove = ref(null)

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
    await shoppingCartStore.removeLineFromCart(itemToRemove.value.id)
    removeItemDrawerVisible.value = false
    itemToRemove.value = null
    cartTotalStore.fetchAndUpdateTotal()
  }
}

onMounted(() => {
  getCartLines()
})

watch(
  () => shoppingCartStore.items,
  () => {
    getCartLines()
  },
  { deep: true }
)

const totalPrice = computed(() =>
  [...domainItems.value, ...productItems.value].reduce(
    (sum, item) => sum + parseFloat(item.line_price_incl_tax || 0),
    0
  )
)

const totalItems = computed(() =>
  [...domainItems.value, ...productItems.value].reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  )
)
</script>
