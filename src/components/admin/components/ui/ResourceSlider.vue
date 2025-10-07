<script setup lang="ts">
import { ref, computed, defineProps, defineEmits, watch } from 'vue';

const props = defineProps<{
  min: number;
  max: number;
  value: number;
  step?: number;
  label?: string;
  unit?: string;
  pricePerUnit?: number;
}>();

const emit = defineEmits<{
  (e: 'update:value', value: number): void;
}>();

const sliderValue = ref(props.value);

// Computed styles for the slider track fill
const fillPercentage = computed(() => {
  const percentage = ((sliderValue.value - props.min) / (props.max - props.min)) * 100;
  return `${Math.min(Math.max(percentage, 0), 100)}%`;
});

const totalPrice = computed(() => {
  if (props.pricePerUnit) {
    return (sliderValue.value * props.pricePerUnit).toFixed(2);
  }
  return null;
});

// Watch for external value changes
watch(() => props.value, (newValue) => {
  sliderValue.value = newValue;
});

// Emit the update event when the slider value changes
watch(sliderValue, (newValue) => {
  emit('update:value', newValue);
});
</script>

<template>
  <div class="w-full">
    <div v-if="label" class="flex justify-between mb-2">
      <label class="text-sm font-medium text-neutral-700">{{ label }}</label>
      <span class="text-sm text-neutral-500">
        {{ sliderValue }}{{ unit }}
        <span v-if="pricePerUnit" class="ml-1 text-xs text-neutral-400">
          (${{ totalPrice }} / hour)
          )
        </span>
      </span>
    </div>
    
    <div class="relative h-9">
      <div class="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-2 bg-neutral-200 rounded-full overflow-hidden">
        <div
          class="h-full bg-primary-500 rounded-full transition-all duration-200"
          :style="{ width: fillPercentage }"
        ></div>
      </div>
      
      <input
        type="range"
        :min="min"
        :max="max"
        :step="step || 1"
        v-model.number="sliderValue"
        class="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
      />
      
      <div
        class="absolute top-1/2 -translate-y-1/2 h-5 w-5 bg-white border-2 border-primary-500 rounded-full shadow-md transition-all duration-150 transform"
        :style="{ left: fillPercentage }"
      ></div>
    </div>
    
    <div class="flex justify-between mt-1">
      <span class="text-xs text-neutral-500">{{ min }}{{ unit }}</span>
      <span class="text-xs text-neutral-500">{{ max }}{{ unit }}</span>
    </div>
  </div>
</template>

<style scoped>
input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  border: 2px solid #0062FF;
  cursor: pointer;
}
</style>