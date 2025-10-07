<script setup lang="ts">
import { ref, onMounted, defineProps } from 'vue';

const props = withDefaults(defineProps<{
  delay?: number;
  duration?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;
  rootMargin?: string;
  threshold?: number;
}>(), {
  delay: 0,
  duration: 800,
  direction: 'up',
  distance: 20,
  rootMargin: '0px',
  threshold: 0.1
});

const element = ref<HTMLElement | null>(null);
const isVisible = ref(false);

onMounted(() => {
  if (!window.IntersectionObserver) {
    isVisible.value = true;
    return;
  }
  
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      isVisible.value = true;
      observer.disconnect();
    }
  }, {
    rootMargin: props.rootMargin,
    threshold: props.threshold
  });
  
  if (element.value) {
    observer.observe(element.value);
  }
});

const getTransformValue = () => {
  if (!props.direction || props.direction === 'none') return '';
  
  switch (props.direction) {
    case 'up': return `translateY(${props.distance}px)`;
    case 'down': return `translateY(-${props.distance}px)`;
    case 'left': return `translateX(${props.distance}px)`;
    case 'right': return `translateX(-${props.distance}px)`;
    default: return '';
  }
};
</script>

<template>
  <div 
    ref="element" 
    class="scroll-reveal" 
    :style="{
      '--delay': `${delay}ms`,
      '--duration': `${duration}ms`,
      '--transform-hidden': getTransformValue(),
      opacity: isVisible ? 1 : 0,
      transform: isVisible ? 'none' : getTransformValue()
    }"
  >
    <slot></slot>
  </div>
</template>

<style scoped>
.scroll-reveal {
  transition: opacity var(--duration) ease-out var(--delay), 
              transform var(--duration) ease-out var(--delay);
  will-change: opacity, transform;
}
</style>