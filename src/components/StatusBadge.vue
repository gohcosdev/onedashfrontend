<template>
  <span :class="['badge', badgeClass]">
    {{ capitalizedStatus }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getStatusBadgeClass } from '../utils/formatters';

const props = defineProps<{
  status: string;
}>();

const badgeClass = computed(() => {
  return getStatusBadgeClass(props.status);
});

const capitalizedStatus = computed(() => {
  return props.status.charAt(0).toUpperCase() + props.status.slice(1);
});
</script>