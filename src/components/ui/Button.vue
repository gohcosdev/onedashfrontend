<script setup lang="ts">
import { defineProps } from 'vue';

defineProps<{
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success' | 'text' | 'ui-back-btn';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  icon?: boolean;
}>();
</script>

<template>
  <button
    :type="type || 'button'"
    :disabled="disabled || loading"
    :class="[
      'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
      fullWidth ? 'w-full' : '',
      icon ? 'p-2' : size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-5 py-3 text-base' : 'px-4 py-2 text-sm',
      {
        'bg-primary-500 text-white hover:bg-primary-600 focus:ring-primary-500 main-ui': variant === 'primary',
        'bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50 focus:ring-primary-500': variant === 'secondary' || !variant,
        'bg-white text-primary-500 border border-primary-500 hover:bg-primary-50 focus:ring-primary-500': variant === 'outline',
        'bg-error-500 text-white hover:bg-error-600 focus:ring-error-500': variant === 'danger',
        'bg-success-500 text-white hover:bg-success-600 focus:ring-success-500': variant === 'success',
        'ui-back-btn' : variant === 'ui-back-btn' || 'utility-btn',
        'bg-transparent text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 focus:ring-primary-500 shadow-none': variant === 'text',
        'opacity-50 cursor-not-allowed': disabled,
        'relative': loading
      }
    ]"
  >
    <span v-if="loading" class="absolute inset-0 flex items-center justify-center">
      <svg class="w-5 h-5 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    </span>
    <span :class="{ 'opacity-0': loading }">
      <slot></slot>
    </span>
  </button>
</template>

<style scoped>

.ui-back-btn {

  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: white;
  color: #2563eb;

}
/* Buttons within Cards in main dashboard component */

.main-ui {
 display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: white;
  color: #2563eb;

 
}
</style>