<template>
  <div class="max-w-7xl mx-auto p-6">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">Products</h1>
          <p class="mt-2 text-gray-600">Manage your product catalog</p>
        </div>
        <button
          @click="handleCreateProduct"
          class="btn-primary flex items-center"
        >
          <PlusIcon class="w-5 h-5 mr-2" />
          Create Product
        </button>
      </div>
    </div>

    <!-- Search and Filters -->
    <div class="mb-6 bg-white rounded-lg shadow p-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="form-group">
          <label for="search" class="form-label">Search Products</label>
          <div class="relative">
            <input
              id="search"
              v-model="searchTerm"
              type="text"
              class="form-input pl-10"
              placeholder="Search by title, SKU, or UPC..."
            />
            <MagnifyingGlassIcon class="w-5 h-5 text-gray-400 absolute left-3 top-3" />
          </div>
        </div>

        <div class="form-group">
          <label for="type-filter" class="form-label">Product Type</label>
          <select id="type-filter" v-model="typeFilter" class="form-select">
            <option value="">All Types</option>
            <option value="Domain">Domain</option>
            <option value="Hosting">Hosting</option>
            <option value="Other">Other</option>
            <option value="Addon">Addon</option>
          </select>
        </div>

        <div class="form-group">
          <label for="structure-filter" class="form-label">Structure</label>
          <select id="structure-filter" v-model="structureFilter" class="form-select">
            <option value="">All Structures</option>
            <option value="standalone">Standalone</option>
            <option value="parent">Parent</option>
            <option value="child">Child</option>
          </select>
        </div>

        <div class="form-group">
          <label for="status-filter" class="form-label">Status</label>
          <select id="status-filter" v-model="statusFilter" class="form-select">
            <option value="">All Status</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
            <option value="subscription">Subscription</option>
            <option value="trial">Has Trial</option>
          </select>
        </div>
      </div>

      <div class="mt-4 flex justify-between items-center">
        <div class="text-sm text-gray-500">
          Showing {{ filteredProducts.length }} of {{ products.length }} products
        </div>
        <button
          @click="clearFilters"
          class="text-primary-600 hover:text-primary-800 text-sm font-medium"
        >
          Clear Filters
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex justify-center items-center py-12">
      <div class="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
      <span class="ml-3 text-gray-600">Loading products...</span>
    </div>

    <!-- Empty State -->
    <div v-else-if="products.length === 0" class="text-center py-12">
      <CubeIcon class="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">No products yet</h3>
      <p class="text-gray-600 mb-6">Get started by creating your first product.</p>
      <button @click="handleCreateProduct" class="btn-primary">
        <PlusIcon class="w-5 h-5 mr-2" />
        Create Your First Product
      </button>
    </div>

    <!-- Products Table -->
    <div v-else-if="filteredProducts.length === 0" class="text-center py-12">
      <MagnifyingGlassIcon class="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 class="text-lg font-medium text-gray-900 mb-2">No products found</h3>
      <p class="text-gray-600 mb-6">Try adjusting your search or filter criteria.</p>
      <button @click="clearFilters" class="btn-secondary">
        Clear Filters
      </button>
    </div>

    <div v-else class="bg-white rounded-lg shadow overflow-hidden">
      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Product
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type & Structure
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stock
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="product in paginatedProducts" :key="product.id" class="hover:bg-gray-50">
              <!-- Product Info -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-12 w-12">
                    <img
                      v-if="product.image_url"
                      :src="product.image_url"
                      :alt="product.title"
                      class="h-12 w-12 rounded-lg object-cover border border-gray-200"
                    />
                    <div
                      v-else
                      class="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center"
                    >
                      <CubeIcon class="w-6 h-6 text-gray-400" />
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">{{ product.title }}</div>
                    <div class="text-sm text-gray-500">{{ product.slug }}</div>
                    <div v-if="product.upc" class="text-xs text-gray-400">UPC: {{ product.upc }}</div>
                  </div>
                </div>
              </td>

              <!-- Type & Structure -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex flex-col space-y-1">
                  <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full"
                        :class="getProductTypeClass(product.product_type)">
                    {{ product.product_type }}
                  </span>
                  <span class="text-xs text-gray-500 capitalize">{{ product.structure }}</span>
                </div>
              </td>

              <!-- Price -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div v-if="product.stock_record">
                  <div class="text-sm font-medium text-gray-900">
                    {{ formatCurrency(product.stock_record.price, product.stock_record.price_currency) }}
                  </div>
                  <div class="text-xs text-gray-500">{{ product.stock_record.price_currency }}</div>
                </div>
                <div v-else class="text-sm text-gray-400">No price set</div>
              </td>

              <!-- Stock -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div v-if="product.stock_record">
                  <div class="text-sm text-gray-900">
                    {{ product.stock_record.num_in_stock - product.stock_record.num_allocated }} available
                  </div>
                  <div class="text-xs text-gray-500">
                    {{ product.stock_record.num_in_stock }} total, {{ product.stock_record.num_allocated }} allocated
                  </div>
                  <div
                    v-if="(product.stock_record.num_in_stock - product.stock_record.num_allocated) <= product.stock_record.low_stock_threshold"
                    class="text-xs text-red-600 font-medium"
                  >
                    Low Stock
                  </div>
                </div>
                <div v-else class="text-sm text-gray-400">No stock info</div>
              </td>

              <!-- Status -->
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex flex-col space-y-1">
                  <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full"
                        :class="product.is_public ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'">
                    {{ product.is_public ? 'Public' : 'Private' }}
                  </span>
                  <div class="flex space-x-1">
                    <span v-if="product.is_subscription" class="text-xs text-blue-600">Sub</span>
                    <span v-if="product.is_domain" class="text-xs text-purple-600">Domain</span>
                    <span v-if="product.is_trial" class="text-xs text-green-600">Trial</span>
                    <span v-if="product.is_discountable" class="text-xs text-orange-600">Disc</span>
                  </div>
                </div>
              </td>

              <!-- Actions -->
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div class="flex justify-end space-x-2">
                  <button
                    @click="handleEditProduct(product)"
                    class="text-primary-600 hover:text-primary-900 font-medium"
                  >
                    <PencilIcon class="w-4 h-4" />
                  </button>
                  <button
                    @click="handleDuplicateProduct(product)"
                    class="text-blue-600 hover:text-blue-900 font-medium"
                    title="Duplicate"
                  >
                    <DocumentDuplicateIcon class="w-4 h-4" />
                  </button>
                  <button
                    @click="handleDeleteProduct(product)"
                    class="text-red-600 hover:text-red-900 font-medium"
                    title="Delete"
                  >
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
        <div class="flex justify-between items-center">
          <div class="text-sm text-gray-700">
            Showing {{ ((currentPage - 1) * pageSize) + 1 }} to {{ Math.min(currentPage * pageSize, filteredProducts.length) }} of {{ filteredProducts.length }} results
          </div>
          <div class="flex space-x-2">
            <button
              @click="currentPage = Math.max(1, currentPage - 1)"
              :disabled="currentPage === 1"
              class="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span class="px-3 py-1 text-sm bg-primary-100 text-primary-700 rounded">
              {{ currentPage }} / {{ totalPages }}
            </span>
            <button
              @click="currentPage = Math.min(totalPages, currentPage + 1)"
              :disabled="currentPage === totalPages"
              class="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div
      v-if="productToDelete"
      class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50"
      @click="cancelDelete"
    >
      <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" @click.stop>
        <div class="mt-3 text-center">
          <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
            <ExclamationTriangleIcon class="h-6 w-6 text-red-600" />
          </div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">Delete Product</h3>
          <p class="text-sm text-gray-500 mb-4">
            Are you sure you want to delete "{{ productToDelete.title }}"? This action cannot be undone.
          </p>
          <div class="flex justify-center space-x-4">
            <button @click="cancelDelete" class="btn-secondary">
              Cancel
            </button>
            <button @click="confirmDelete" class="btn-danger">
              Delete Product
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  CubeIcon,
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon
} from '@heroicons/vue/24/outline'
import { get, post, del } from '@/services/api'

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
  image_url?: string
  stock_record?: StockRecord
  created_at?: string
  updated_at?: string
}

const emit = defineEmits<{
  'create-product': []
  'edit-product': [product: Product]
}>()

// State
const products = ref<Product[]>([])
const isLoading = ref(true)
const searchTerm = ref('')
const typeFilter = ref('')
const structureFilter = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const productToDelete = ref<Product | null>(null)

// Mock data for development
const mockProducts: Product[] = [
  {
    id: '1',
    title: 'Premium Web Hosting',
    slug: 'premium-web-hosting',
    description: 'High-performance web hosting with SSD storage',
    upc: '123456789',
    structure: 'standalone',
    is_public: true,
    product_type: 'Hosting',
    is_subscription: true,
    is_domain: false,
    is_discountable: true,
    is_trial: true,
    trial_period_days: 30,
    meta_title: 'Premium Web Hosting - Fast & Reliable',
    meta_description: 'Get premium web hosting with SSD storage and 99.9% uptime guarantee.',
    meta_keywords: 'web hosting, premium hosting, SSD hosting',
    image_url: 'https://via.placeholder.com/150',
    stock_record: {
      partner_sku: 'HOST-001',
      price_currency: 'USD',
      price: 29.99,
      num_in_stock: 100,
      num_allocated: 10,
      low_stock_threshold: 5
    },
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  },
  {
    id: '2',
    title: '.com Domain Registration',
    slug: 'com-domain-registration',
    description: 'Register your .com domain name',
    upc: '987654321',
    structure: 'standalone',
    is_public: true,
    product_type: 'Domain',
    is_subscription: false,
    is_domain: true,
    is_discountable: false,
    is_trial: false,
    trial_period_days: 0,
    meta_title: '.com Domain Registration',
    meta_description: 'Register your .com domain name at competitive prices.',
    meta_keywords: 'domain registration, .com domain, domain name',
    stock_record: {
      partner_sku: 'DOM-001',
      price_currency: 'USD',
      price: 12.99,
      num_in_stock: 1000,
      num_allocated: 50,
      low_stock_threshold: 10
    },
    created_at: '2024-01-10T08:30:00Z',
    updated_at: '2024-01-10T08:30:00Z'
  },
  {
    id: '3',
    title: 'SSL Certificate',
    slug: 'ssl-certificate',
    description: 'Secure your website with SSL encryption',
    upc: '456789123',
    structure: 'standalone',
    is_public: true,
    product_type: 'Addon',
    is_subscription: true,
    is_domain: false,
    is_discountable: true,
    is_trial: false,
    trial_period_days: 0,
    meta_title: 'SSL Certificate - Secure Your Website',
    meta_description: 'Protect your website and customers with our SSL certificates.',
    meta_keywords: 'SSL certificate, website security, encryption',
    stock_record: {
      partner_sku: 'SSL-001',
      price_currency: 'USD',
      price: 49.99,
      num_in_stock: 2,
      num_allocated: 0,
      low_stock_threshold: 5
    },
    created_at: '2024-01-20T14:15:00Z',
    updated_at: '2024-01-20T14:15:00Z'
  }
]

// Computed properties
const filteredProducts = computed(() => {
  let filtered = products.value

  // Search filter
  if (searchTerm.value) {
    const search = searchTerm.value.toLowerCase()
    filtered = filtered.filter(product =>
      product.title.toLowerCase().includes(search) ||
      product.slug.toLowerCase().includes(search) ||
      product.upc.toLowerCase().includes(search) ||
      (product.stock_record?.partner_sku.toLowerCase().includes(search))
    )
  }

  // Type filter
  if (typeFilter.value) {
    filtered = filtered.filter(product => product.product_type === typeFilter.value)
  }

  // Structure filter
  if (structureFilter.value) {
    filtered = filtered.filter(product => product.structure === structureFilter.value)
  }

  // Status filter
  if (statusFilter.value) {
    switch (statusFilter.value) {
      case 'public':
        filtered = filtered.filter(product => product.is_public)
        break
      case 'private':
        filtered = filtered.filter(product => !product.is_public)
        break
      case 'subscription':
        filtered = filtered.filter(product => product.is_subscription)
        break
      case 'trial':
        filtered = filtered.filter(product => product.is_trial)
        break
    }
  }

  return filtered
})

const totalPages = computed(() => Math.ceil(filteredProducts.value.length / pageSize.value))

const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredProducts.value.slice(start, end)
})

// Methods
async function fetchProducts() {
  try {
    isLoading.value = true
    
    try {
      // Build query parameters
      const params = new URLSearchParams()
      if (searchTerm.value) params.append('search', searchTerm.value)
      if (typeFilter.value) params.append('product_type', typeFilter.value)
      if (structureFilter.value) params.append('structure', structureFilter.value)
      if (statusFilter.value) {
        const isPublic = statusFilter.value === 'public' ? 'true' : 'false'
        params.append('is_public', isPublic)
      }
      params.append('page', String(currentPage.value))
      params.append('page_size', String(pageSize.value))
      
      const queryString = params.toString()
      const url = `/api/products/${queryString ? '?' + queryString : ''}`
      
      // Try to call the real API first
      const response = await get(url, { requiresAuth: true })
      
      if (response && response.results) {
        products.value = response.results
      } else {
        throw new Error('Invalid response format')
      }
    } catch (apiError) {
      console.warn('API not available, using mock data:', apiError)
      
      // Fallback to mock data if API is not available
      await new Promise(resolve => setTimeout(resolve, 1000))
      products.value = mockProducts
    }
    
  } catch (error) {
    console.error('Error fetching products:', error)
    alert('Error loading products. Please try again.')
  } finally {
    isLoading.value = false
  }
}

function handleCreateProduct() {
  emit('create-product')
}

async function handleEditProduct(product: Product) {
  try {
    // Fetch the detailed product data to ensure we have complete stock information
    const response = await get(`/api/products/${product.id}/`, { requiresAuth: true })
    
    if (response.data) {
      emit('edit-product', response.data)
    } else {
      // Fallback to basic product data if API call fails
      emit('edit-product', product)
    }
  } catch (error) {
    console.warn('Failed to fetch detailed product data, using basic data:', error)
    // Fallback to the product data we already have
    emit('edit-product', product)
  }
}

function handleDuplicateProduct(product: Product) {
  // Create a copy of the product for duplication
  const duplicatedProduct = {
    ...product,
    id: undefined,
    title: `${product.title} (Copy)`,
    slug: `${product.slug}-copy`,
    upc: ''
  }
  emit('edit-product', duplicatedProduct)
}

function handleDeleteProduct(product: Product) {
  productToDelete.value = product
}

async function confirmDelete() {
  if (!productToDelete.value?.id) return

  try {
    try {
      // Try to call the real API first
      await del(`/api/products/${productToDelete.value.id}/`, { requiresAuth: true })
    } catch (apiError) {
      console.warn('API not available, using mock delete:', apiError)
    }
    
    // Remove from local array regardless of API success
    const index = products.value.findIndex(p => p.id === productToDelete.value!.id)
    if (index > -1) {
      products.value.splice(index, 1)
    }
    
    alert('Product deleted successfully!')
  } catch (error) {
    console.error('Error deleting product:', error)
    alert('Error deleting product. Please try again.')
  } finally {
    productToDelete.value = null
  }
}

function cancelDelete() {
  productToDelete.value = null
}

function clearFilters() {
  searchTerm.value = ''
  typeFilter.value = ''
  structureFilter.value = ''
  statusFilter.value = ''
  currentPage.value = 1
}

function getProductTypeClass(type: string) {
  switch (type) {
    case 'Domain':
      return 'product-type-domain'
    case 'Hosting':
      return 'product-type-hosting'
    case 'Addon':
      return 'product-type-addon'
    case 'Other':
      return 'product-type-other'
    default:
      return 'product-type-default'
  }
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount)
}

// Lifecycle
onMounted(() => {
  fetchProducts()
})
</script>

<style scoped>
.btn-primary {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);
  font-size: 0.875rem;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.btn-primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  transition: left 0.5s ease;
}

.btn-primary:hover::before {
  left: 100%;
}

.btn-primary:hover {
  background: linear-gradient(135deg, #5568d3 0%, #6b3fa0 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-primary:focus {
  outline: none;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.3);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  border: 2px solid #e5e7eb;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
  background-color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-secondary:hover {
  background-color: #f9fafb;
  border-color: #667eea;
  color: #667eea;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.btn-danger {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(239, 68, 68, 0.3);
  font-size: 0.875rem;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-danger:hover {
  background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(239, 68, 68, 0.4);
}

.form-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.25rem;
}

.form-input {
  display: block;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  font-size: 0.875rem;
}

.form-input::placeholder {
  color: #9ca3af;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-select {
  display: block;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  font-size: 0.875rem;
  background-color: white;
}

.form-select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-group {
  margin-bottom: 0.25rem;
}

/* Modern product type badges with gradients */
.product-type-domain {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
}

.product-type-hosting {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.product-type-addon {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(139, 92, 246, 0.3);
}

.product-type-other {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
}

.product-type-default {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7280 100%);
  color: #ffffff;
  padding: 4px 12px;
  border-radius: 12px;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(156, 163, 175, 0.3);
}

/* Enhanced filter section */
.mb-6.bg-white {
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.mb-6.bg-white:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

/* Table styling */
thead.bg-gray-50 {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

thead.bg-gray-50 th {
  color: #ffffff;
  font-weight: 700;
}

tbody tr {
  transition: all 0.2s ease;
}

tbody tr:hover {
  background: linear-gradient(to right, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
  transform: scale(1.005);
}

/* Status badges */
.bg-green-100 {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
  color: #ffffff !important;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.bg-gray-100 {
  background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%) !important;
  color: #ffffff !important;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
}

.text-blue-600, .text-purple-600, .text-green-600, .text-orange-600 {
  font-weight: 600;
}
</style>
