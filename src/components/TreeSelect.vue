<template>
  <div class="relative">
    <!-- Selected value display -->
    <div 
      class="flex items-center justify-between p-3 border rounded-lg cursor-pointer bg-white"
      :class="{
        'border-blue-500 ring-1 ring-blue-500': isOpen,
        'border-gray-300': !isOpen
      }"
      @click="toggleDropdown"
    >
      <span class="truncate">{{ selectedLabel || placeholder }}</span>
      <svg 
        class="w-5 h-5 text-gray-500 transition-transform duration-200"
        :class="{ 'transform rotate-180': isOpen }"
        fill="none" 
        viewBox="0 0 24 24" 
        stroke="currentColor"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </div>

    <!-- Dropdown menu -->
    <div 
      v-show="isOpen"
      class="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto"
      @click.stop
    >
      <!-- Search input -->
      <div class="sticky top-0 p-2 bg-white border-b border-gray-200">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search..."
          class="w-full p-2 text-sm border rounded-md focus:ring-blue-500 focus:border-blue-500"
          @click.stop
        >
      </div>

      <!-- Tree structure -->
      <ul class="py-1">
        <template v-if="filteredOptions.length > 0">
          <li 
            v-for="(option, index) in filteredOptions" 
            :key="index"
            class="px-3 py-2 text-sm cursor-pointer hover:bg-blue-50"
            :class="{
              'bg-blue-100': isSelected(option),
              'font-medium': isSelected(option)
            }"
            @click="selectOption(option)"
          >
            <div class="flex items-center">
              <span>{{ option.label }}</span>
            </div>
          </li>
        </template>
        <li v-else class="px-3 py-2 text-sm text-gray-500">
          No options available
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number, Array],
    default: null
  },
  options: {
    type: Array,
    default: () => [] // Provide empty array as default
  },
  placeholder: {
    type: String,
    default: 'Select...'
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const isOpen = ref(false)
const searchQuery = ref('')

const selectedLabel = computed(() => {
  if (!props.modelValue || !props.options || props.options.length === 0) return ''
  const selected = props.options.find(opt => opt.key === props.modelValue)
  return selected ? selected.label : ''
})

const filteredOptions = computed(() => {
  if (!props.options || props.options.length === 0) return []
  const query = searchQuery.value.toLowerCase()
  return props.options.filter(option => 
    option.label.toLowerCase().includes(query)
  )
})

const isSelected = (option) => {
  return option.key === props.modelValue
}

const selectOption = (option) => {
  emit('update:modelValue', option.key)
  emit('change', option)
  isOpen.value = false
}

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const handleClickOutside = (event) => {
  if (!event.target.closest('.relative')) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)

})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>