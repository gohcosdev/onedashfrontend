<template>
  <div>
    <!-- Product List View -->
    <ProductList
      v-if="currentView === 'list'"
      @create-product="showCreateForm"
      @edit-product="showEditForm"
    />

    <!-- Product Form View (Create/Edit) -->
    <div v-else-if="currentView === 'form'" class="max-w-4xl mx-auto p-6">
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">
            {{ isEditing ? 'Edit Product' : 'Create New Product' }}
          </h1>
          <p class="mt-2 text-gray-600">
            {{ isEditing ? 'Update product information' : 'Add a new product to your catalog' }}
          </p>
        </div>
        <button
          @click="goBackToList"
          class="btn-secondary"
        >
          <ArrowLeftIcon class="w-5 h-5 mr-2" />
          Back to Products
        </button>
      </div>

      <ProductForm
        :product="selectedProduct"
        :is-editing="isEditing"
        @product-saved="handleProductSaved"
        @cancel="goBackToList"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ArrowLeftIcon } from '@heroicons/vue/24/outline'
import ProductList from './ProductList.vue'
import ProductForm from './ProductForm.vue'

interface Product {
  id?: string
  title: string
  slug: string
  description: string
  upc: string
  structure: 'standalone' | 'parent' | 'child'
  is_public: boolean
  product_type: 'Domain' | 'Hosting' | 'Other' | 'Addon'
  is_subscription: boolean
  is_domain: boolean
  is_discountable: boolean
  is_trial: boolean
  trial_period_days: number
  meta_title: string
  meta_description: string
  meta_keywords: string
  images: File[]
  stock_record?: {
    partner_sku: string
    price_currency: string
    price: number
    num_in_stock: number
    num_allocated: number
    low_stock_threshold: number
  }
}

const currentView = ref<'list' | 'form'>('list')
const isEditing = ref(false)
const selectedProduct = ref<Product | null>(null)

function showCreateForm() {
  selectedProduct.value = null
  isEditing.value = false
  currentView.value = 'form'
}

function showEditForm(product: any) {
  // Convert the product data to match our form structure
  selectedProduct.value = {
    id: product.id,
    title: product.title || '',
    slug: product.slug || '',
    description: product.description || '',
    upc: product.upc || '',
    structure: product.structure || 'standalone',
    is_public: product.is_public ?? true,
    product_type: product.product_type || 'Domain',  // Keep fallback but now API should provide the actual value
    is_subscription: product.is_subscription ?? false,
    is_domain: product.is_domain ?? false,
    is_discountable: product.is_discountable ?? true,
    is_trial: product.is_trial ?? false,
    trial_period_days: product.trial_period_days || 30,
    meta_title: product.meta_title || '',
    meta_description: product.meta_description || '',
    meta_keywords: product.meta_keywords || '',
    images: [],
    // Properly map the stock_record from the API response
    stock_record: product.stock_record || {
      partner_sku: '',
      price_currency: 'USD',
      price: 0,
      num_in_stock: 0,
      num_allocated: 0,
      low_stock_threshold: 10
    }
  }
  isEditing.value = true
  currentView.value = 'form'
}

function goBackToList() {
  currentView.value = 'list'
  selectedProduct.value = null
  isEditing.value = false
}

function handleProductSaved() {
  // Refresh the list and go back
  goBackToList()
}
</script>