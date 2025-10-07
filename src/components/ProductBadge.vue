<template>
  <span 
    class="product-badge" 
    :class="`badge-${String(status).toLowerCase()}`"
  >
    <span class="badge-dot"></span>
    {{ status }}
  </span>
</template>

<script setup lang="ts">
interface Props {
  status: 'Draft' | 'Active' | 'Suspended' | 'Pending';
}

defineProps<Props>();
</script>

<style scoped>
.product-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  margin-right: 6px;
}

.badge-active {
  background-color: #dcfce7;
  color: #166534;
}

.badge-active .badge-dot {
  background-color: #22c55e;
}

.badge-pending {
  background-color: #fef3c7;
  color: #92400e;
}

.badge-pending .badge-dot {
  background-color: #f59e0b;
  animation: pulse 2s infinite;
}

.badge-suspended {
  background-color: #fee2e2;
  color: #991b1b;
}

.badge-suspended .badge-dot {
  background-color: #ef4444;
}

.badge-draft {
  background-color: #f3f4f6;
  color: #374151;
}

.badge-draft .badge-dot {
  background-color: #6b7280;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
</style>