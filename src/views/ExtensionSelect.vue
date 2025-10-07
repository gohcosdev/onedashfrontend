<template>
  <div class="relative extension-selector" ref="wrapperRef">
    <!-- Toggle Button -->
    <button
      @click.stop="toggleDropdown"
      :aria-expanded="showDropdown.toString()"
      aria-haspopup="listbox"
      aria-controls="ext-dropdown"
      class="flex items-center gap-2 px-3 py-2 text-neutral-700 hover:text-blue-600 transition-colors whitespace-nowrap border-l border-neutral-200 bg-white h-full"
      :class="{'text-blue-600': showDropdown, 'rounded-r-full': !showDropdown}"
    >
      <span class="text-sm font-medium">{{ modelValue || defaultExt }}</span>
      <svg xmlns="http://www.w3.org/2000/svg"
        class="h-4 w-4 transition-transform"
        :class="{'rotate-180': showDropdown}"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- Dropdown -->
    <transition name="slide-fade">
      <div
        v-if="showDropdown"
        id="ext-dropdown"
        class="absolute top-full right-0 mt-1 w-72 min-h-90 bg-white rounded-lg shadow-xl border border-neutral-200 z-50"
        role="listbox"
      >
        <!-- Search -->
        <div class="p-4 border-b border-neutral-100 bg-gray-50 rounded-t-lg">
          <h4 class="text-sm font-semibold text-neutral-800 mb-2">Choose Domain Extension</h4>
          <input
            v-model="search"
            type="text"
            placeholder="Search extensions (e.g., .com, .org)..."
            class="w-full px-4 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm transition"
          />
        </div>

        <!-- Options -->
        <ul class="max-h-60 overflow-y-auto rounded-b-lg">
          <li
            v-for="ext in filtered.slice(0, 50)"
            :key="ext"
            role="option"
            @click="select(ext)"
            class="flex items-center justify-between px-4 py-2 hover:bg-blue-50 cursor-pointer transition-all duration-150 border-b border-neutral-100 last:border-b-0"
            :class="{'bg-blue-100 text-blue-700': modelValue === ext}"
          >
            <div class="flex items-center gap-3">
              <div class="w-7 h-7 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                {{ ext.charAt(1).toUpperCase() }}
              </div>
              <span class="font-mono text-sm font-medium text-neutral-900">{{ ext }}</span>
            </div>
            <svg v-if="modelValue === ext" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-blue-600" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
            </svg>
          </li>
          <li v-if="filtered.length === 0" class="p-4 text-center text-neutral-500 text-sm">
            No extensions found
          </li>
        </ul>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: String,
  extensions: {
    type: Array,
    required: true
  },
  defaultExt: {
    type: String,
    default: '.com'
  }
})
const emit = defineEmits(['update:modelValue'])

const showDropdown = ref(false)
const search = ref('')
const wrapperRef = ref(null)

const filtered = computed(() => {
  if (!search.value) return props.extensions
  return props.extensions.filter(ext => ext.toLowerCase().includes(search.value.toLowerCase()))
})

const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value
}
const select = (ext) => {
  emit('update:modelValue', ext)
  showDropdown.value = false
  search.value = ''
}

// click outside handler
const handleClickOutside = (e) => {
  if (wrapperRef.value && !wrapperRef.value.contains(e.target)) {
    showDropdown.value = false
  }
}
onMounted(() => document.addEventListener('click', handleClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', handleClickOutside))
</script>

<style scoped>
.slide-fade-enter-active {
  transition: all 0.2s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.15s cubic-bezier(1, 0.5, 0.8, 1);
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-10px);
  opacity: 0;
}

button {
 
  font-size: var(--text-lg);

  font-weight: bold;
  user-select: none;
  cursor: pointer;
  outline: none;
  border: 1px solid rgb(126, 116, 116);
  border-radius: 8px;

}

</style>