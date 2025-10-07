<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';

interface Props {
  modelValue: boolean;
  title?: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  closable?: boolean;
  showFooter?: boolean;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'primary' | 'success' | 'danger' | 'warning';
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  subtitle: '',
  maxWidth: 'md',
  closable: true,
  showFooter: true,
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  confirmVariant: 'primary',
  loading: false
});

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'confirm': [];
  'cancel': [];
  'close': [];
}>();

const modalContent = ref<HTMLElement | null>(null);

const maxWidthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  full: 'max-w-full'
};

const confirmVariantClasses = {
  primary: 'bg-primary-600 hover:bg-primary-700 text-white',
  success: 'bg-green-600 hover:bg-green-700 text-white',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  warning: 'bg-yellow-600 hover:bg-yellow-700 text-white'
};

const closeModal = () => {
  emit('update:modelValue', false);
  emit('close');
};

const handleConfirm = () => {
  emit('confirm');
};

const handleCancel = () => {
  emit('cancel');
  closeModal();
};

const handleBackdropClick = (event: MouseEvent) => {
  if (props.closable && event.target === event.currentTarget) {
    closeModal();
  }
};

const handleEscapeKey = (event: KeyboardEvent) => {
  if (props.closable && event.key === 'Escape' && props.modelValue) {
    closeModal();
  }
};

watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onMounted(() => {
  document.addEventListener('keydown', handleEscapeKey);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleEscapeKey);
  document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="modelValue"
        class="modal-backdrop"
        @click="handleBackdropClick"
      >
        <Transition name="modal-slide">
          <div
            v-if="modelValue"
            ref="modalContent"
            class="modal-container"
            :class="maxWidthClasses[maxWidth]"
            role="dialog"
            aria-modal="true"
            :aria-labelledby="title ? 'modal-title' : undefined"
          >
            <!-- Header -->
            <div v-if="title || subtitle || closable" class="modal-header">
              <div class="flex-1">
                <h3 v-if="title" id="modal-title" class="modal-title">
                  {{ title }}
                </h3>
                <p v-if="subtitle" class="modal-subtitle">
                  {{ subtitle }}
                </p>
              </div>
              <button
                v-if="closable"
                type="button"
                class="modal-close-button"
                @click="closeModal"
                aria-label="Close modal"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="w-5 h-5"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            <!-- Body -->
            <div class="modal-body">
              <slot></slot>
            </div>

            <!-- Footer -->
            <div v-if="showFooter || $slots.footer" class="modal-footer">
              <slot name="footer">
                <div class="flex justify-end gap-3">
                  <button
                    type="button"
                    class="modal-button modal-button-secondary"
                    @click="handleCancel"
                    :disabled="loading"
                  >
                    {{ cancelText }}
                  </button>
                  <button
                    type="button"
                    class="modal-button modal-button-primary"
                    :class="confirmVariantClasses[confirmVariant]"
                    @click="handleConfirm"
                    :disabled="loading"
                  >
                    <svg
                      v-if="loading"
                      class="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {{ confirmText }}
                  </button>
                </div>
              </slot>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Backdrop */
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 9999;
  overflow-y: auto;
}

/* Modal Container - Stripe-inspired styling */
.modal-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25),
              0 10px 20px -5px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-height: calc(100vh - 2rem);
  display: flex;
  flex-direction: column;
  position: relative;
  margin: auto;
  animation: modalEnter 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalEnter {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* Header */
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 24px 24px 16px;
  border-bottom: 1px solid #e5e7eb;
  gap: 1rem;
}

.modal-title {
  font-size: 20px;
  font-weight: 600;
  color: #0a2540;
  line-height: 1.4;
  margin: 0;
}

.modal-subtitle {
  font-size: 14px;
  color: #6b7280;
  margin-top: 4px;
  line-height: 1.5;
}

.modal-close-button {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: transparent;
  border: none;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s ease;
}

.modal-close-button:hover {
  background-color: #f3f4f6;
  color: #111827;
}

.modal-close-button:active {
  background-color: #e5e7eb;
}

/* Body */
.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  color: #374151;
  font-size: 15px;
  line-height: 1.6;
}

/* Custom scrollbar for modal body */
.modal-body::-webkit-scrollbar {
  width: 8px;
}

.modal-body::-webkit-scrollbar-track {
  background: #f9fafb;
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 4px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* Footer */
.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
  background-color: #f9fafb;
  border-bottom-left-radius: 12px;
  border-bottom-right-radius: 12px;
}

/* Buttons */
.modal-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 20px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  outline: none;
}

.modal-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-button-secondary {
  background-color: white;
  color: #374151;
  border: 1px solid #d1d5db;
}

.modal-button-secondary:hover:not(:disabled) {
  background-color: #f9fafb;
  border-color: #9ca3af;
}

.modal-button-secondary:active:not(:disabled) {
  background-color: #f3f4f6;
}

.modal-button-primary {
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

.modal-button-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.modal-button-primary:active:not(:disabled) {
  transform: translateY(0);
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-slide-enter-active,
.modal-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-slide-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}

.modal-slide-leave-to {
  opacity: 0;
  transform: scale(0.98) translateY(-5px);
}

/* Responsive adjustments */
@media (max-width: 640px) {
  .modal-container {
    border-radius: 0;
    max-height: 100vh;
    margin: 0;
  }

  .modal-header,
  .modal-body,
  .modal-footer {
    padding-left: 16px;
    padding-right: 16px;
  }

  .modal-footer {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
}

/* Dark mode support (optional) */
@media (prefers-color-scheme: dark) {
  .modal-container {
    background: #1a1a1a;
  }

  .modal-title {
    color: #f9fafb;
  }

  .modal-subtitle {
    color: #9ca3af;
  }

  .modal-header,
  .modal-footer {
    border-color: #374151;
  }

  .modal-body {
    color: #d1d5db;
  }

  .modal-close-button {
    color: #9ca3af;
  }

  .modal-close-button:hover {
    background-color: #374151;
    color: #f9fafb;
  }

  .modal-button-secondary {
    background-color: #1a1a1a;
    color: #d1d5db;
    border-color: #374151;
  }

  .modal-button-secondary:hover:not(:disabled) {
    background-color: #374151;
    border-color: #6b7280;
  }
}
</style>
