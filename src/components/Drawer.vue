<template>
  <teleport to="body">
    <transition name="drawer-fade">
      <div
        v-if="visible"
        class="drawer-overlay"
        @click="close"
      ></div>
    </transition>
    <transition :name="transitionName">
      <div v-if="visible" :class="['drawer-panel', positionClass]">
        <div class="drawer-header">
          <h3 class="drawer-title">{{ header }}</h3>
          <button class="drawer-close-btn" @click="close">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="drawer-content">
          <slot></slot>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { computed, watch, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  header: {
    type: String,
    default: 'Header',
  },
  position: {
    type: String,
    default: 'right',
    validator: (value) => ['left', 'right'].includes(value),
  },
});

const emit = defineEmits(['update:visible']);

const close = () => {
  emit('update:visible', false);
};

const positionClass = computed(() => `drawer-${props.position}`);
const transitionName = computed(() => `drawer-slide-${props.position}`);

const handleKeydown = (event) => {
  if (event.key === 'Escape' && props.visible) {
    close();
  }
};

watch(() => props.visible, (isVisible) => {
  if (isVisible) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown);
  // Ensure body scroll is restored if component is unmounted while visible
  document.body.style.overflow = '';
});
</script>

<style scoped>
.drawer-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
}

.drawer-panel {
  position: fixed;
  top: 0;
  bottom: 0;
  width: 90%;
  max-width: 400px;
  background-color: white;
  box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.drawer-right {
  right: 0;
}

.drawer-left {
  left: 0;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.drawer-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
}

.drawer-close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #94a3b8;
  padding: 0.5rem;
  border-radius: 50%;
  transition: all 0.2s;
}
.drawer-close-btn:hover {
  background-color: #f1f5f9;
  color: #1e293b;
}

.drawer-content {
  flex-grow: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

/* Transitions */
.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.3s ease;
}
.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}

.drawer-slide-right-enter-active,
.drawer-slide-right-leave-active,
.drawer-slide-left-enter-active,
.drawer-slide-left-leave-active {
  transition: transform 0.3s ease-out;
}

.drawer-slide-right-enter-from,
.drawer-slide-right-leave-to {
  transform: translateX(100%);
}

.drawer-slide-left-enter-from,
.drawer-slide-left-leave-to {
  transform: translateX(-100%);
}
</style>
