<script setup lang="ts">
import { computed, type PropType } from 'vue';
import { useResourceUsage, type ResourceType, type DisplayUnit } from '@/composables/useResourceUsage';

interface Props {
  type: ResourceType;
  value: number;
  serviceName?: string;
  showUnitSelector?: boolean;
  showProgressBar?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const props = withDefaults(defineProps<Props>(), {
  showUnitSelector: false,
  showProgressBar: true,
  size: 'md'
});

const {
  selectedUnits,
  formatResourceValue,
  getUsageColorClass,
  getProgressColorClass,
  switchUnit,
  getDisplayOptions
} = useResourceUsage();

const formattedValue = computed(() => {
  return formatResourceValue(props.type, props.value, props.serviceName);
});

const displayOptions = computed(() => getDisplayOptions());

const availableUnits = computed(() => {
  if (props.type === 'ram') {
    return displayOptions.value.ram.units;
  }
  return [displayOptions.value[props.type].unit];
});

const progressPercentage = computed(() => {
  if (props.type === 'ram' && selectedUnits.value.ram === 'MB') {
    // Convert MB value back to percentage for progress bar
    const totalMB = formattedValue.value.mb_total || 2048;
    return Math.min((formattedValue.value.value / totalMB) * 100, 100);
  }
  return Math.min(formattedValue.value.value, 100);
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return {
        container: 'p-3',
        title: 'text-xs',
        value: 'text-lg',
        progress: 'h-1.5'
      };
    case 'lg':
      return {
        container: 'p-6',
        title: 'text-sm',
        value: 'text-2xl',
        progress: 'h-3'
      };
    default:
      return {
        container: 'p-4',
        title: 'text-sm',
        value: 'text-xl',
        progress: 'h-2'
      };
  }
});

const handleUnitChange = (unit: DisplayUnit) => {
  switchUnit(props.type, unit);
};
</script>

<template>
  <div class="bg-neutral-50 rounded-md" :class="sizeClasses.container">
    <div class="flex justify-between items-start mb-2">
      <div class="flex-1">
        <h4 :class="`font-medium text-neutral-700 ${sizeClasses.title}`">
          {{ displayOptions[type].label }}
        </h4>
        
        <!-- Unit Selector -->
        <div v-if="showUnitSelector && availableUnits.length > 1" class="mt-1">
          <div class="flex gap-1">
            <button
              v-for="unit in availableUnits"
              :key="unit"
              @click="handleUnitChange(unit)"
              :class="`px-2 py-1 text-xs rounded transition-colors ${
                selectedUnits[type] === unit
                  ? 'bg-primary-100 text-primary-700 border border-primary-300'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-50'
              }`"
            >
              {{ unit }}
            </button>
          </div>
        </div>
      </div>
      
      <div class="text-right">
        <span 
          :class="`font-medium ${sizeClasses.value} ${getUsageColorClass(type, formattedValue.value)}`"
        >
          {{ formattedValue.display }}
        </span>
        
        <!-- Show additional MB info for RAM when in percentage mode -->
        <div 
          v-if="type === 'ram' && selectedUnits.ram === '%' && formattedValue.mb_display"
          class="text-xs text-neutral-500 mt-1"
        >
          {{ formattedValue.mb_display }}
        </div>
      </div>
    </div>
    
    <!-- Progress Bar -->
    <div v-if="showProgressBar" :class="`bg-neutral-200 rounded-full overflow-hidden ${sizeClasses.progress}`">
      <div 
        :class="`rounded-full transition-all duration-300 ${getProgressColorClass(type, formattedValue.value)} ${sizeClasses.progress}`"
        :style="`width: ${progressPercentage}%`"
      ></div>
    </div>
    
    <!-- Additional Info for RAM -->
    <div v-if="type === 'ram' && selectedUnits.ram === 'MB'" class="mt-2">
      <div class="flex justify-between text-xs text-neutral-500">
        <span>Used: {{ formattedValue.value }} MB</span>
        <span>Total: {{ formattedValue.mb_total }} MB</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.transition-all {
  transition: all 0.3s ease;
}
</style>
