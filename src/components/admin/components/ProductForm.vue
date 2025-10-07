<template>
  <div class="max-w-4xl mx-auto p-6">
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-gray-900">Create New Product</h1>
      <p class="mt-2 text-gray-600">Add a new product to your catalog with all necessary details.</p>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <!-- Basic Information -->
      <div class="form-section">
        <div class="flex items-center mb-4">
          <InformationCircleIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">Basic Information</h2>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="form-group">
            <label for="title" class="form-label">Product Title *</label>
            <input
              id="title"
              v-model="product.title"
              type="text"
              class="form-input"
              :class="{ 'border-red-300 focus:border-red-500 focus:ring-red-500': errors.title }"
              placeholder="Enter product title"
              required
            />
            <p v-if="errors.title" class="mt-1 text-sm text-red-600">{{ errors.title }}</p>
          </div>

          <div class="form-group">
            <label for="slug" class="form-label">Slug</label>
            <input
              id="slug"
              v-model="product.slug"
              type="text"
              class="form-input"
              placeholder="Auto-generated from title"
            />
          </div>

          <div class="form-group">
            <label for="upc" class="form-label">UPC/ISBN</label>
            <input
              id="upc"
              v-model="product.upc"
              type="text"
              class="form-input"
              placeholder="Universal Product Code"
            />
          </div>

          <div class="form-group">
            <label for="structure" class="form-label">Product Structure</label>
            <select id="structure" v-model="product.structure" class="form-select">
              <option value="standalone">Stand-alone product</option>
              <option value="parent">Parent product</option>
              <option value="child">Child product</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="description" class="form-label">Description</label>
          <textarea
            id="description"
            v-model="product.description"
            class="form-textarea"
            rows="4"
            placeholder="Detailed product description"
          ></textarea>
        </div>
      </div>

      <!-- Product Images -->
      <div class="form-section">
        <div class="flex items-center mb-4">
          <PhotoIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">Product Images</h2>
        </div>
        
        <ImageUpload @images-updated="handleImagesUpdate" />
      </div>

      <!-- Product Type & Categorization -->
      <div class="form-section">
        <div class="flex items-center mb-4">
          <TagIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">Product Type & Categories</h2>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="form-group">
            <label for="product_type" class="form-label">Product Type</label>
            <select id="product_type" v-model="product.product_type" class="form-select">
              <option value="Domain">Domain</option>
              <option value="Hosting">Hosting</option>
              <option value="Other">Other</option>
              <option value="Addon">Addon</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Product Flags</label>
            <div class="space-y-2 mt-2">
              <label class="flex items-center">
                <input
                  v-model="product.is_public"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700">Is Public</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="product.is_subscription"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700">Is Subscription</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="product.is_domain"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700">Is Domain</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="product.is_discountable"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700">Is Discountable</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- Trial Settings -->
      <div v-if="product.is_subscription" class="form-section">
        <div class="flex items-center mb-4">
          <ClockIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">Trial Settings</h2>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="form-group">
            <label class="flex items-center">
              <input
                v-model="product.is_trial"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span class="ml-2 text-sm text-gray-700">Offer Trial Period</span>
            </label>
          </div>
          
          <div v-if="product.is_trial" class="form-group">
            <label for="trial_period_days" class="form-label">Trial Period (Days)</label>
            <input
              id="trial_period_days"
              v-model="product.trial_period_days"
              type="number"
              class="form-input"
              min="1"
              placeholder="30"
            />
          </div>
        </div>
      </div>

      <!-- Pricing & Stock -->
      <div class="form-section">
        <div class="flex items-center mb-4">
          <CurrencyDollarIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">Pricing & Stock</h2>
        </div>
        
        <StockRecordForm 
          :initial-stock="stockRecord" 
          @stock-updated="handleStockUpdate" 
        />
      </div>

      <!-- SEO Settings -->
      <div class="form-section">
        <div class="flex items-center mb-4">
          <GlobeAltIcon class="w-6 h-6 text-primary-500 mr-2" />
          <h2 class="text-xl font-semibold text-gray-900">SEO Settings</h2>
        </div>
        
        <div class="space-y-4">
          <div class="form-group">
            <label for="meta_title" class="form-label">Meta Title</label>
            <input
              id="meta_title"
              v-model="product.meta_title"
              type="text"
              class="form-input"
              placeholder="SEO optimized title"
            />
          </div>
          
          <div class="form-group">
            <label for="meta_description" class="form-label">Meta Description</label>
            <textarea
              id="meta_description"
              v-model="product.meta_description"
              class="form-textarea"
              rows="3"
              placeholder="SEO meta description"
            ></textarea>
          </div>
          
          <div class="form-group">
            <label for="meta_keywords" class="form-label">Meta Keywords</label>
            <input
              id="meta_keywords"
              v-model="product.meta_keywords"
              type="text"
              class="form-input"
              placeholder="keyword1, keyword2, keyword3"
            />
          </div>
        </div>
      </div>

      <!-- Form Actions -->
      <div class="flex justify-end space-x-4 pt-6 border-t border-gray-200">
        <button type="button" @click="handleCancel" class="btn-secondary">
          Cancel
        </button>
        <button type="submit" class="btn-primary" :disabled="isSubmitting">
          <span v-if="isSubmitting" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
          {{ isSubmitting ? (isEditing ? 'Updating...' : 'Creating...') : (isEditing ? 'Update Product' : 'Create Product') }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import {
  InformationCircleIcon,
  PhotoIcon,
  TagIcon,
  ClockIcon,
  CurrencyDollarIcon,
  GlobeAltIcon
} from '@heroicons/vue/24/outline'
import ImageUpload from './ImageUpload.vue'
import StockRecordForm from './StockRecordForm.vue'
import { get, post, put, formatDjangoErrors, getErrorMessage } from '@/services/api'

interface StockRecord {
  partner_sku: string
  price_currency: string
  price: number
  num_in_stock: number
  num_allocated: number
  low_stock_threshold: number
}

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
  stock_record?: StockRecord
}

interface Props {
  product?: Product | null
  isEditing?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  product: null,
  isEditing: false
})

const emit = defineEmits<{
  'product-saved': []
  'cancel': []
}>()

// Reactive form data with fallback values
const product = reactive<Product>(
  props.product ? { ...props.product } : {
    title: '',
    slug: '',
    description: '',
    upc: '',
    structure: 'standalone',
    is_public: true,
    meta_title: '',
    meta_description: '',
    meta_keywords: '',
    product_type: 'Domain',
    is_subscription: false,
    is_domain: false,
    is_discountable: true,
    is_trial: false,
    trial_period_days: 30,
    images: []
  }
)

const stockRecord = ref<StockRecord>({
  partner_sku: '',
  price_currency: 'USD',
  price: 0,
  num_in_stock: 0,
  num_allocated: 0,
  low_stock_threshold: 10
})

// Initialize stock record from props
if (props.product?.stock_record) {
  Object.assign(stockRecord.value, props.product.stock_record)
}

const errors = reactive({
  title: ''
})

const isSubmitting = ref(false)

// Auto-generate slug from title
watch(() => product.title, (newTitle) => {
  if (!product.slug || product.slug === generateSlug(product.title)) {
    product.slug = generateSlug(newTitle)
  }
})

// Watch for prop changes and update form data
watch(() => props.product, (newProduct) => {
  if (newProduct) {
    // Update product data
    Object.assign(product, {
      title: newProduct.title || '',
      slug: newProduct.slug || '',
      description: newProduct.description || '',
      upc: newProduct.upc || '',
      structure: newProduct.structure || 'standalone',
      is_public: newProduct.is_public ?? true,
      meta_title: newProduct.meta_title || '',
      meta_description: newProduct.meta_description || '',
      meta_keywords: newProduct.meta_keywords || '',
      product_type: newProduct.product_type || 'Domain',
      is_subscription: newProduct.is_subscription ?? false,
      is_domain: newProduct.is_domain ?? false,
      is_discountable: newProduct.is_discountable ?? true,
      is_trial: newProduct.is_trial ?? false,
      trial_period_days: newProduct.trial_period_days || 30,
      images: []
    })
    
    // Update stock record data
    if (newProduct.stock_record) {
      Object.assign(stockRecord.value, newProduct.stock_record)
    } else {
      // Reset to defaults if no stock record
      Object.assign(stockRecord.value, {
        partner_sku: '',
        price_currency: 'USD',
        price: 0,
        num_in_stock: 0,
        num_allocated: 0,
        low_stock_threshold: 10
      })
    }
  }
}, { immediate: true, deep: true })

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function validateForm(): boolean {
  errors.title = ''
  
  if (!product.title.trim()) {
    errors.title = 'Product title is required'
    return false
  }
  
  return true
}

function handleImagesUpdate(images: File[]) {
  product.images = images
}

function handleStockUpdate(stock: StockRecord) {
  stockRecord.value = stock
}

async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  isSubmitting.value = true

  try {
    // Prepare form data for API submission
    const formData = new FormData()
    
    // Add product data
    Object.keys(product).forEach(key => {
      if (key === 'images') {
        product.images?.forEach((image: File, index: number) => {
          formData.append(`images[${index}]`, image)
        })
      } else {
        formData.append(key, String(product[key as keyof Product]))
      }
    })
    
    // Add stock record data
    Object.keys(stockRecord.value).forEach(key => {
      formData.append(`stock_${key}`, String(stockRecord.value[key as keyof StockRecord]))
    })

    // API call
    let response
    if (props.isEditing && product.id) {
      response = await put(`/api/products/${product.id}/`, formData, { requiresAuth: true })
    } else {
      response = await post('/api/products/', formData, { requiresAuth: true })
    }
    
    console.log(`Product ${props.isEditing ? 'updated' : 'created'}:`, response)
    alert(`Product ${props.isEditing ? 'updated' : 'created'} successfully!`)
    
    // Emit success event
    emit('product-saved')
    
  } catch (error) {
    console.error(`Error ${props.isEditing ? 'updating' : 'creating'} product:`, error)
    alert(`Error ${props.isEditing ? 'updating' : 'creating'} product. Please try again.`)
  } finally {
    isSubmitting.value = false
  }
}

function handleCancel() {
  emit('cancel')
}
</script>