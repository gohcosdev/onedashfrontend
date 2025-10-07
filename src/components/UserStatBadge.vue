<template>
  <span :class="badgeClasses" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium">
    <component :is="statusIcon" class="h-3 w-3 mr-1" />
    {{ status }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { CheckCircle, Clock, AlertCircle } from 'lucide-vue-next';

const props = defineProps<{
  status: 'active' | 'pending' | 'suspended';
}>();

const badgeClasses = computed(() => {
  switch (props.status) {
    case 'active':
      return 'bg-green-100 text-green-800';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'suspended':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
});

const statusIcon = computed(() => {
  switch (props.status) {
    case 'active':
      return CheckCircle;
    case 'pending':
      return Clock;
    case 'suspended':
      return AlertCircle;
    default:
      return Clock;
  }
});
</script>