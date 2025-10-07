<template>
  <div class="toast-examples-container">
    <div class="examples-header">
      <h1>Toast Component Examples</h1>
      <p class="subtitle">Stripe-inspired notification system with shopping cart integration</p>
    </div>

    <div class="examples-grid">
      <!-- Cart Variant -->
      <div class="example-card">
        <h2>Cart Notifications</h2>
        <p>Shopping cart operations with Stripe blue gradient</p>
        <div class="button-group">
          <button @click="showCartAdded" class="btn btn-cart">
            Item Added
          </button>
          <button @click="showCartRemoved" class="btn btn-cart">
            Item Removed
          </button>
          <button @click="showCartUpdated" class="btn btn-cart">
            Quantity Updated
          </button>
        </div>
      </div>

      <!-- Success Variant -->
      <div class="example-card">
        <h2>Success Messages</h2>
        <p>Successful operations with green gradient</p>
        <div class="button-group">
          <button @click="showSuccess" class="btn btn-success">
            Show Success
          </button>
          <button @click="showSuccessNoTitle" class="btn btn-success">
            No Title
          </button>
          <button @click="showSuccessLong" class="btn btn-success">
            Long Message
          </button>
        </div>
      </div>

      <!-- Error Variant -->
      <div class="example-card">
        <h2>Error Messages</h2>
        <p>Error notifications with red gradient</p>
        <div class="button-group">
          <button @click="showError" class="btn btn-error">
            Show Error
          </button>
          <button @click="showErrorCritical" class="btn btn-error">
            Critical Error
          </button>
          <button @click="showErrorValidation" class="btn btn-error">
            Validation Error
          </button>
        </div>
      </div>

      <!-- Warning Variant -->
      <div class="example-card">
        <h2>Warning Messages</h2>
        <p>Warning notifications with orange gradient</p>
        <div class="button-group">
          <button @click="showWarning" class="btn btn-warning">
            Show Warning
          </button>
          <button @click="showWarningStock" class="btn btn-warning">
            Low Stock
          </button>
          <button @click="showWarningUnsaved" class="btn btn-warning">
            Unsaved Changes
          </button>
        </div>
      </div>

      <!-- Info Variant -->
      <div class="example-card">
        <h2>Info Messages</h2>
        <p>Informational notifications with blue gradient</p>
        <div class="button-group">
          <button @click="showInfo" class="btn btn-info">
            Show Info
          </button>
          <button @click="showInfoUpdate" class="btn btn-info">
            Update Available
          </button>
          <button @click="showInfoTip" class="btn btn-info">
            Pro Tip
          </button>
        </div>
      </div>

      <!-- Position Options -->
      <div class="example-card">
        <h2>Position Options</h2>
        <p>Different toast positions on screen</p>
        <div class="button-group">
          <button @click="showTopRight" class="btn btn-primary">
            Top Right
          </button>
          <button @click="showTopCenter" class="btn btn-primary">
            Top Center
          </button>
          <button @click="showTopLeft" class="btn btn-primary">
            Top Left
          </button>
          <button @click="showBottomRight" class="btn btn-primary">
            Bottom Right
          </button>
          <button @click="showBottomCenter" class="btn btn-primary">
            Bottom Center
          </button>
          <button @click="showBottomLeft" class="btn btn-primary">
            Bottom Left
          </button>
        </div>
      </div>

      <!-- Duration Options -->
      <div class="example-card">
        <h2>Duration Options</h2>
        <p>Different auto-dismiss durations</p>
        <div class="button-group">
          <button @click="showDuration2s" class="btn btn-primary">
            2 Seconds
          </button>
          <button @click="showDuration5s" class="btn btn-primary">
            5 Seconds
          </button>
          <button @click="showDuration10s" class="btn btn-primary">
            10 Seconds
          </button>
          <button @click="showNoDismiss" class="btn btn-primary">
            No Auto-Dismiss
          </button>
        </div>
      </div>

      <!-- Advanced Options -->
      <div class="example-card">
        <h2>Advanced Options</h2>
        <p>Custom configurations</p>
        <div class="button-group">
          <button @click="showNoProgress" class="btn btn-primary">
            No Progress Bar
          </button>
          <button @click="showNoClose" class="btn btn-primary">
            No Close Button
          </button>
          <button @click="showMultiple" class="btn btn-primary">
            Multiple Toasts
          </button>
          <button @click="clearAllToasts" class="btn btn-danger">
            Clear All
          </button>
        </div>
      </div>

      <!-- Real-World Examples -->
      <div class="example-card example-card-wide">
        <h2>Real-World Scenarios</h2>
        <p>Common use cases in e-commerce applications</p>
        <div class="button-group">
          <button @click="simulateAddToCart" class="btn btn-cart">
            Add Product to Cart
          </button>
          <button @click="simulateCheckout" class="btn btn-success">
            Complete Checkout
          </button>
          <button @click="simulatePaymentError" class="btn btn-error">
            Payment Failed
          </button>
          <button @click="simulateLowStock" class="btn btn-warning">
            Low Stock Warning
          </button>
          <button @click="simulateShipping" class="btn btn-info">
            Shipping Update
          </button>
        </div>
      </div>
    </div>

    <!-- Toast Component -->
    <Toast ref="toastRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Toast from './Toast.vue'
import { useToast, setToastInstance } from '@/composables/useToast'

const toast = useToast()
const toastRef = ref(null)

onMounted(() => {
  if (toastRef.value) {
    setToastInstance(toastRef.value)
  }
})

// Cart Notifications
const showCartAdded = () => {
  toast.cart('Premium Hosting Plan added to your cart', 'Item Added', {
    duration: 3500,
    position: 'top-right'
  })
}

const showCartRemoved = () => {
  toast.cart('Domain registration removed from your cart', 'Item Removed', {
    duration: 3500,
    position: 'top-right'
  })
}

const showCartUpdated = () => {
  toast.cart('Cart quantity updated to 3 items', 'Cart Updated', {
    duration: 3000,
    position: 'top-right'
  })
}

// Success Messages
const showSuccess = () => {
  toast.success('Your changes have been saved successfully', 'Changes Saved')
}

const showSuccessNoTitle = () => {
  toast.success('Profile updated successfully')
}

const showSuccessLong = () => {
  toast.success(
    'Your account has been successfully created and a confirmation email has been sent to your inbox',
    'Account Created',
    { duration: 5000 }
  )
}

// Error Messages
const showError = () => {
  toast.error('Unable to process your request. Please try again.', 'Error')
}

const showErrorCritical = () => {
  toast.error('Payment processing failed. Your card was not charged.', 'Payment Failed', {
    duration: 7000
  })
}

const showErrorValidation = () => {
  toast.error('Please fill in all required fields before submitting', 'Validation Error')
}

// Warning Messages
const showWarning = () => {
  toast.warning('Your session will expire in 5 minutes', 'Session Expiring')
}

const showWarningStock = () => {
  toast.warning('Only 3 items remaining in stock', 'Low Stock')
}

const showWarningUnsaved = () => {
  toast.warning('You have unsaved changes that will be lost', 'Unsaved Changes', {
    duration: 5000
  })
}

// Info Messages
const showInfo = () => {
  toast.info('Your order is being processed', 'Processing')
}

const showInfoUpdate = () => {
  toast.info('A new version of the app is available', 'Update Available')
}

const showInfoTip = () => {
  toast.info('Use Ctrl+S to save your work quickly', 'Pro Tip', { duration: 4000 })
}

// Position Options
const showTopRight = () => {
  toast.cart('Top Right Position', 'Position Demo', { position: 'top-right' })
}

const showTopCenter = () => {
  toast.cart('Top Center Position', 'Position Demo', { position: 'top-center' })
}

const showTopLeft = () => {
  toast.cart('Top Left Position', 'Position Demo', { position: 'top-left' })
}

const showBottomRight = () => {
  toast.cart('Bottom Right Position', 'Position Demo', { position: 'bottom-right' })
}

const showBottomCenter = () => {
  toast.cart('Bottom Center Position', 'Position Demo', { position: 'bottom-center' })
}

const showBottomLeft = () => {
  toast.cart('Bottom Left Position', 'Position Demo', { position: 'bottom-left' })
}

// Duration Options
const showDuration2s = () => {
  toast.info('This toast will disappear in 2 seconds', 'Quick Toast', { duration: 2000 })
}

const showDuration5s = () => {
  toast.info('This toast will disappear in 5 seconds', 'Standard Toast', { duration: 5000 })
}

const showDuration10s = () => {
  toast.info('This toast will disappear in 10 seconds', 'Long Toast', { duration: 10000 })
}

const showNoDismiss = () => {
  toast.warning('This toast requires manual close', 'Persistent Toast', {
    duration: 30000,
    closable: true
  })
}

// Advanced Options
const showNoProgress = () => {
  toast.info('This toast has no progress bar', 'No Progress', { showProgress: false })
}

const showNoClose = () => {
  toast.warning('This toast has no close button', 'No Close Button', {
    closable: false,
    duration: 4000
  })
}

const showMultiple = () => {
  toast.success('First toast notification', 'Toast 1')
  setTimeout(() => toast.info('Second toast notification', 'Toast 2'), 300)
  setTimeout(() => toast.warning('Third toast notification', 'Toast 3'), 600)
  setTimeout(() => toast.cart('Fourth toast notification', 'Toast 4'), 900)
}

const clearAllToasts = () => {
  toast.clearAll()
  toast.info('All toasts cleared', 'Cleared')
}

// Real-World Scenarios
const simulateAddToCart = () => {
  toast.cart(
    'Premium Cloud Hosting (2 vCPU, 4GB RAM) added to your cart',
    'Item Added',
    { duration: 4000, position: 'top-right' }
  )
}

const simulateCheckout = () => {
  // Show processing
  const processingToast = toast.info('Processing your payment...', 'Please Wait', {
    closable: false,
    duration: 2000
  })
  
  // Show success after delay
  setTimeout(() => {
    toast.success(
      'Your order has been placed successfully. Order #12345',
      'Payment Complete',
      { duration: 5000, position: 'top-center' }
    )
  }, 2000)
}

const simulatePaymentError = () => {
  toast.error(
    'Your card was declined. Please check your payment details and try again.',
    'Payment Failed',
    { duration: 7000, position: 'top-center' }
  )
}

const simulateLowStock = () => {
  toast.warning(
    'Only 2 units of Premium Hosting Plan remaining at this price',
    'Limited Stock',
    { duration: 6000, position: 'bottom-right' }
  )
}

const simulateShipping = () => {
  toast.info(
    'Your order has shipped and is expected to arrive in 3-5 business days',
    'Order Shipped',
    { duration: 5000, position: 'bottom-right' }
  )
}
</script>

<style scoped>
.toast-examples-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 40px 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.examples-header {
  text-align: center;
  margin-bottom: 48px;
}

.examples-header h1 {
  font-size: 36px;
  font-weight: 700;
  color: #1a202c;
  margin: 0 0 12px 0;
}

.subtitle {
  font-size: 18px;
  color: #718096;
  margin: 0;
}

.examples-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
  margin-bottom: 40px;
}

.example-card {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s ease;
}

.example-card:hover {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.example-card-wide {
  grid-column: 1 / -1;
}

.example-card h2 {
  font-size: 20px;
  font-weight: 600;
  color: #2d3748;
  margin: 0 0 8px 0;
}

.example-card p {
  font-size: 14px;
  color: #718096;
  margin: 0 0 20px 0;
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.btn {
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  color: white;
  flex: 1;
  min-width: 120px;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.btn:active {
  transform: translateY(0);
}

.btn-cart {
  background: linear-gradient(135deg, #635bff 0%, #4f46e5 100%);
}

.btn-success {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.btn-error {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.btn-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
}

.btn-info {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.btn-primary {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
}

.btn-danger {
  background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
}

/* Responsive */
@media (max-width: 768px) {
  .examples-header h1 {
    font-size: 28px;
  }

  .subtitle {
    font-size: 16px;
  }

  .examples-grid {
    grid-template-columns: 1fr;
  }

  .button-group {
    flex-direction: column;
  }

  .btn {
    min-width: 100%;
  }
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
  .toast-examples-container {
    background: #0f172a;
  }

  .examples-header h1 {
    color: #f1f5f9;
  }

  .subtitle {
    color: #94a3b8;
  }

  .example-card {
    background: #1e293b;
    border-color: #334155;
  }

  .example-card h2 {
    color: #f1f5f9;
  }

  .example-card p {
    color: #94a3b8;
  }
}
</style>
