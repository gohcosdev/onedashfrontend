import { ref } from 'vue'

interface ToastOptions {
  message: string
  title?: string
  variant?: 'success' | 'error' | 'warning' | 'info' | 'cart'
  duration?: number
  closable?: boolean
  showProgress?: boolean
  position?: 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center'
}

// Global toast instance
let toastInstance: any = null

export function setToastInstance(instance: any) {
  toastInstance = instance
}

export function useToast() {
  const show = (options: ToastOptions) => {
    if (!toastInstance) {
      console.warn('Toast instance not initialized. Make sure Toast component is mounted.')
      return
    }
    return toastInstance.addToast(options)
  }

  const success = (message: string, title?: string, options?: Partial<ToastOptions>) => {
    return show({
      message,
      title,
      variant: 'success',
      ...options
    })
  }

  const error = (message: string, title?: string, options?: Partial<ToastOptions>) => {
    return show({
      message,
      title,
      variant: 'error',
      ...options
    })
  }

  const warning = (message: string, title?: string, options?: Partial<ToastOptions>) => {
    return show({
      message,
      title,
      variant: 'warning',
      ...options
    })
  }

  const info = (message: string, title?: string, options?: Partial<ToastOptions>) => {
    return show({
      message,
      title,
      variant: 'info',
      ...options
    })
  }

  const cart = (message: string, title?: string, options?: Partial<ToastOptions>) => {
    return show({
      message,
      title,
      variant: 'cart',
      ...options
    })
  }

  const remove = (id: string) => {
    if (!toastInstance) return
    toastInstance.removeToast(id)
  }

  const clearAll = () => {
    if (!toastInstance) return
    toastInstance.clearAll()
  }

  return {
    show,
    success,
    error,
    warning,
    info,
    cart,
    remove,
    clearAll
  }
}
