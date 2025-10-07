<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :class="[
            'toast',
            `toast-${toast.variant}`,
            toast.position
          ]"
          @mouseenter="() => pauseToast(toast.id)"
          @mouseleave="() => resumeToast(toast.id)"
        >
          <div class="toast-content">
            <div class="toast-icon">
              <component :is="getIcon(toast.variant)" :size="20" />
            </div>
            <div class="toast-text">
              <h4 v-if="toast.title" class="toast-title">{{ toast.title }}</h4>
              <p class="toast-message">{{ toast.message }}</p>
            </div>
            <button
              v-if="toast.closable"
              class="toast-close"
              @click="removeToast(toast.id)"
              aria-label="Close notification"
            >
              <X :size="16" />
            </button>
          </div>
          <div v-if="toast.showProgress" class="toast-progress">
            <div
              class="toast-progress-bar"
              :style="{
                animationDuration: `${toast.duration}ms`,
                animationPlayState: toast.paused ? 'paused' : 'running'
              }"
            ></div>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, ShoppingCart } from 'lucide-vue-next'

interface Toast {
  id: string
  message: string
  title?: string
  variant: 'success' | 'error' | 'warning' | 'info' | 'cart'
  duration: number
  closable: boolean
  showProgress: boolean
  position: string
  paused: boolean
  timeoutId?: number
  startTime?: number
  remainingTime?: number
}

const toasts = ref<Toast[]>([])
const timers = new Map<string, number>()

const getIcon = (variant: string) => {
  switch (variant) {
    case 'success':
      return CheckCircle2
    case 'error':
      return AlertCircle
    case 'warning':
      return AlertTriangle
    case 'info':
      return Info
    case 'cart':
      return ShoppingCart
    default:
      return Info
  }
}

const addToast = (options: {
  message: string
  title?: string
  variant?: 'success' | 'error' | 'warning' | 'info' | 'cart'
  duration?: number
  closable?: boolean
  showProgress?: boolean
  position?: 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center'
}) => {
  const id = `toast-${Date.now()}-${Math.random()}`
  const toast: Toast = {
    id,
    message: options.message,
    title: options.title,
    variant: options.variant || 'info',
    duration: options.duration || 3000,
    closable: options.closable !== false,
    showProgress: options.showProgress !== false,
    position: options.position || 'top-right',
    paused: false,
    startTime: Date.now(),
    remainingTime: options.duration || 3000
  }

  toasts.value.push(toast)

  // Auto-dismiss after duration
  const timeoutId = window.setTimeout(() => {
    removeToast(id)
  }, toast.duration)

  timers.set(id, timeoutId)

  return id
}

const removeToast = (id: string) => {
  const index = toasts.value.findIndex((t) => t.id === id)
  if (index > -1) {
    toasts.value.splice(index, 1)
  }
  
  const timerId = timers.get(id)
  if (timerId) {
    clearTimeout(timerId)
    timers.delete(id)
  }
}

const pauseToast = (id: string) => {
  const toast = toasts.value.find((t) => t.id === id)
  if (!toast || toast.paused) return

  toast.paused = true
  const timerId = timers.get(id)
  
  if (timerId) {
    clearTimeout(timerId)
    timers.delete(id)
  }

  if (toast.startTime) {
    toast.remainingTime = toast.duration - (Date.now() - toast.startTime)
  }
}

const resumeToast = (id: string) => {
  const toast = toasts.value.find((t) => t.id === id)
  if (!toast || !toast.paused) return

  toast.paused = false
  toast.startTime = Date.now()

  const timeoutId = window.setTimeout(() => {
    removeToast(id)
  }, toast.remainingTime || toast.duration)

  timers.set(id, timeoutId)
}

const clearAll = () => {
  toasts.value.forEach((toast) => {
    const timerId = timers.get(toast.id)
    if (timerId) {
      clearTimeout(timerId)
    }
  })
  toasts.value = []
  timers.clear()
}

// Cleanup on unmount
onUnmounted(() => {
  clearAll()
})

// Expose methods for external use
defineExpose({
  addToast,
  removeToast,
  clearAll
})
</script>

<style scoped>
.toast-container {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
}

.toast {
  position: fixed;
  min-width: 320px;
  max-width: 420px;
  background: white;
  border-radius: 12px;
  box-shadow: 
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06),
    0 20px 25px -5px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  pointer-events: auto;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

/* Position variants */
.toast.top-right {
  top: 24px;
  right: 24px;
}

.toast.top-left {
  top: 24px;
  left: 24px;
}

.toast.top-center {
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
}

.toast.bottom-right {
  bottom: 24px;
  right: 24px;
}

.toast.bottom-left {
  bottom: 24px;
  left: 24px;
}

.toast.bottom-center {
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
}

.toast-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  position: relative;
}

.toast-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  color: white;
}

/* Stripe-inspired blue for cart variant */
.toast-cart .toast-icon {
  background: linear-gradient(135deg, #635bff 0%, #4f46e5 100%);
}

.toast-success .toast-icon {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
}

.toast-error .toast-icon {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.toast-warning .toast-icon {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
}

.toast-info .toast-icon {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
}

.toast-text {
  flex: 1;
  min-width: 0;
}

.toast-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 4px 0;
  line-height: 1.4;
}

.toast-message {
  font-size: 14px;
  color: #6b7280;
  margin: 0;
  line-height: 1.5;
}

.toast-close {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  padding: 0;
}

.toast-close:hover {
  background: #f3f4f6;
  color: #4b5563;
}

.toast-close:active {
  transform: scale(0.95);
}

.toast-progress {
  height: 3px;
  background: #f3f4f6;
  overflow: hidden;
}

.toast-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #635bff 0%, #4f46e5 100%);
  animation: toast-progress linear forwards;
  transform-origin: left;
}

@keyframes toast-progress {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

/* Toast transitions */
.toast-enter-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-leave-active {
  transition: all 0.2s cubic-bezier(0.4, 0, 1, 1);
}

.toast-enter-from.top-right,
.toast-enter-from.top-left {
  opacity: 0;
  transform: translateY(-100%) scale(0.95);
}

.toast-enter-from.top-center {
  opacity: 0;
  transform: translate(-50%, -100%) scale(0.95);
}

.toast-enter-from.bottom-right,
.toast-enter-from.bottom-left {
  opacity: 0;
  transform: translateY(100%) scale(0.95);
}

.toast-enter-from.bottom-center {
  opacity: 0;
  transform: translate(-50%, 100%) scale(0.95);
}

.toast-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* Stack spacing */
.toast + .toast {
  margin-top: 12px;
}

/* Hover effect */
.toast:hover {
  box-shadow: 
    0 10px 15px -3px rgba(0, 0, 0, 0.1),
    0 4px 6px -2px rgba(0, 0, 0, 0.05),
    0 25px 50px -12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.toast.top-center:hover {
  transform: translate(-50%, -2px);
}

.toast.bottom-center:hover {
  transform: translate(-50%, 2px);
}

/* Responsive */
@media (max-width: 640px) {
  .toast {
    min-width: calc(100vw - 48px);
    max-width: calc(100vw - 48px);
  }
  
  .toast.top-right,
  .toast.bottom-right {
    right: 16px;
  }
  
  .toast.top-left,
  .toast.bottom-left {
    left: 16px;
  }
  
  .toast.top-center,
  .toast.bottom-center {
    left: 24px;
    right: 24px;
    transform: none;
  }
}

/* Dark mode support */
@media (prefers-color-scheme: dark) {
  .toast {
    background: #1f2937;
    box-shadow: 
      0 4px 6px -1px rgba(0, 0, 0, 0.3),
      0 2px 4px -1px rgba(0, 0, 0, 0.2),
      0 20px 25px -5px rgba(0, 0, 0, 0.3);
  }
  
  .toast-title {
    color: #f9fafb;
  }
  
  .toast-message {
    color: #d1d5db;
  }
  
  .toast-close {
    color: #9ca3af;
  }
  
  .toast-close:hover {
    background: #374151;
    color: #e5e7eb;
  }
  
  .toast-progress {
    background: #374151;
  }
}
</style>
