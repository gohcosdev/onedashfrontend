<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div class="form-group">
      <label for="partner_sku" class="form-label">Partner SKU</label>
      <input
        id="partner_sku"
        v-model="stockRecord.partner_sku"
        type="text"
        class="form-input"
        placeholder="SKU-12345"
      />
    </div>

    <div class="form-group">
      <label for="price_currency" class="form-label">Currency</label>
      <select id="price_currency" v-model="stockRecord.price_currency" class="form-select">
        <option value="USD">USD ($)</option>
        <option value="EUR">EUR (€)</option>
        <option value="GBP">GBP (£)</option>
        <option value="CAD">CAD (C$)</option>
      </select>
    </div>

    <div class="form-group">
      <label for="price" class="form-label">Price</label>
      <div class="relative">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <span class="text-gray-500 sm:text-sm">{{ getCurrencySymbol(stockRecord.price_currency) }}</span>
        </div>
        <input
          id="price"
          v-model="stockRecord.price"
          type="number"
          step="0.01"
          min="0"
          class="form-input pl-8"
          placeholder="0.00"
        />
      </div>
    </div>

    <div class="form-group">
      <label for="num_in_stock" class="form-label">Stock Quantity</label>
      <input
        id="num_in_stock"
        v-model="stockRecord.num_in_stock"
        type="number"
        min="0"
        class="form-input"
        placeholder="0"
      />
    </div>

    <div class="form-group">
      <label for="num_allocated" class="form-label">Allocated Stock</label>
      <input
        id="num_allocated"
        v-model="stockRecord.num_allocated"
        type="number"
        min="0"
        class="form-input"
        placeholder="0"
      />
    </div>

    <div class="form-group">
      <label for="low_stock_threshold" class="form-label">Low Stock Threshold</label>
      <input
        id="low_stock_threshold"
        v-model="stockRecord.low_stock_threshold"
        type="number"
        min="0"
        class="form-input"
        placeholder="10"
      />
      <p class="mt-1 text-sm text-gray-500">Alert when stock falls below this number</p>
    </div>
  </div>

  <!-- Stock Status Indicator -->
  <div class="mt-6 p-4 bg-gray-50 rounded-lg">
    <h3 class="text-sm font-medium text-gray-900 mb-2">Stock Status</h3>
    <div class="flex items-center space-x-6">
      <div class="flex items-center">
        <div class="w-3 h-3 rounded-full mr-2" :class="stockStatusColor"></div>
        <span class="text-sm text-gray-600">{{ stockStatusText }}</span>
      </div>
      <div class="text-sm text-gray-600">
        Available: {{ availableStock }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, computed, watch } from 'vue'

interface StockRecord {
  partner_sku: string
  price_currency: string
  price: number
  num_in_stock: number
  num_allocated: number
  low_stock_threshold: number
}

interface Props {
  initialStock?: StockRecord | null
}

const props = withDefaults(defineProps<Props>(), {
  initialStock: null
})

const stockRecord = reactive<StockRecord>({
  partner_sku: '',
  price_currency: 'USD',
  price: 0,
  num_in_stock: 0,
  num_allocated: 0,
  low_stock_threshold: 10
})

// Initialize with props data if provided
if (props.initialStock) {
  Object.assign(stockRecord, props.initialStock)
}

// Watch for prop changes and update stockRecord
watch(() => props.initialStock, (newStock) => {
  if (newStock) {
    Object.assign(stockRecord, newStock)
  }
}, { deep: true })

const emit = defineEmits<{
  stockUpdated: [stock: StockRecord]
}>()

const availableStock = computed(() => {
  return Math.max(0, stockRecord.num_in_stock - stockRecord.num_allocated)
})

const stockStatusColor = computed(() => {
  if (availableStock.value === 0) return 'bg-red-500'
  if (availableStock.value <= stockRecord.low_stock_threshold) return 'bg-yellow-500'
  return 'bg-green-500'
})

const stockStatusText = computed(() => {
  if (availableStock.value === 0) return 'Out of Stock'
  if (availableStock.value <= stockRecord.low_stock_threshold) return 'Low Stock'
  return 'In Stock'
})

function getCurrencySymbol(currency: string): string {
  const symbols: { [key: string]: string } = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: 'C$'
  }
  return symbols[currency] || '$'
}

// Watch for changes and emit to parent
watch(stockRecord, () => {
  emit('stockUpdated', { ...stockRecord })
}, { deep: true })

// Initial emit
emit('stockUpdated', { ...stockRecord })
</script>