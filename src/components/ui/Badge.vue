<script setup lang="ts">
import { defineProps } from 'vue';

defineProps<{
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md';
}>();
</script>

<template>
  <span
    :class="[
      'inline-flex items-center rounded-full text-xs font-medium',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-0.5 text-sm',
      {
        'bg-neutral-100 text-neutral-800': variant === 'default' || !variant,
        'bg-primary-100 text-primary-800': variant === 'primary',
        'bg-green-100 text-green-800': variant === 'success',
        'bg-yellow-100 text-yellow-800': variant === 'warning',
        'bg-red-100 text-red-800': variant === 'error'
      }
    ]"
  >
    <slot></slot>
  </span>
</template>