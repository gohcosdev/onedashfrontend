<script setup lang="ts">
import { defineProps } from 'vue';

defineProps<{
  title?: string;
  subtitle?: string;
  bordered?: boolean;
  hover?: boolean;
  padded?: boolean;
}>();
</script>

<template>
  <div 
    :class="[
      'bg-white rounded-md shadow-sm overflow-hidden',
      hover ? 'transition-shadow duration-200 hover:shadow-md' : '',
      bordered ? 'border border-neutral-200' : ''
    ]"
  >
    <div v-if="title || subtitle" :class="['px-5 py-4 border-b border-neutral-200']">
      <h3 v-if="title" class="text-base font-semibold text-neutral-900">{{ title }}</h3>
      <p v-if="subtitle" class="mt-1 text-sm text-neutral-500">{{ subtitle }}</p>
    </div>
    <div :class="[padded !== false ? 'p-5' : '']">
      <slot></slot>
    </div>
  </div>
</template>