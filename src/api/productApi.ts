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
  images?: File[] // For form handling
  stock_record?: StockRecord
  created_at?: string
  updated_at?: string
}

interface ApiResponse<T> {
  data: T
  message?: string
  status: number
}

interface ProductListResponse {
  results: Product[]
  count: number
  next: string | null
  previous: string | null
}

class ProductApi {
  private baseUrl = '/api/products'

  async getProducts(params?: {
    page?: number
    page_size?: number
    search?: string
    product_type?: string
    structure?: string
    is_public?: boolean
  }): Promise<ApiResponse<ProductListResponse>> {
    const url = new URL(this.baseUrl, window.location.origin)
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.append(key, String(value))
        }
      })
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status
    }
  }

  async getProduct(id: string): Promise<ApiResponse<Product>> {
    const response = await fetch(`${this.baseUrl}/${id}/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status
    }
  }

  async createProduct(formData: FormData): Promise<ApiResponse<Product>> {
    const response = await fetch(`${this.baseUrl}/`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status,
      message: 'Product created successfully'
    }
  }

  async updateProduct(id: string, formData: FormData): Promise<ApiResponse<Product>> {
    const response = await fetch(`${this.baseUrl}/${id}/`, {
      method: 'PUT',
      body: formData,
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status,
      message: 'Product updated successfully'
    }
  }

  async deleteProduct(id: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${this.baseUrl}/${id}/`, {
      method: 'DELETE',
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    return {
      data: undefined,
      status: response.status,
      message: 'Product deleted successfully'
    }
  }

  async bulkDelete(ids: string[]): Promise<ApiResponse<void>> {
    const response = await fetch(`${this.baseUrl}/bulk-delete/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ids }),
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    return {
      data: undefined,
      status: response.status,
      message: `${ids.length} products deleted successfully`
    }
  }

  async duplicateProduct(id: string): Promise<ApiResponse<Product>> {
    const response = await fetch(`${this.baseUrl}/${id}/duplicate/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status,
      message: 'Product duplicated successfully'
    }
  }

  // Stock management methods
  async updateStock(productId: string, stockData: Partial<StockRecord>): Promise<ApiResponse<StockRecord>> {
    const response = await fetch(`${this.baseUrl}/${productId}/stock/`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(stockData),
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    const data = await response.json()
    return {
      data,
      status: response.status,
      message: 'Stock updated successfully'
    }
  }

  // Image management methods
  async uploadImages(productId: string, images: File[]): Promise<ApiResponse<string[]>> {
    const formData = new FormData()
    images.forEach((image, index) => {
      formData.append(`images[${index}]`, image)
    })

    const response = await fetch(`${this.baseUrl}/${productId}/images/`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    const data = await response.json()
    return {
      data: data.image_urls,
      status: response.status,
      message: 'Images uploaded successfully'
    }
  }

  async deleteImage(productId: string, imageId: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${this.baseUrl}/${productId}/images/${imageId}/`, {
      method: 'DELETE',
      credentials: 'include',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`)
    }

    return {
      data: undefined,
      status: response.status,
      message: 'Image deleted successfully'
    }
  }
}

export const productApi = new ProductApi()
export type { Product, StockRecord, ApiResponse, ProductListResponse }