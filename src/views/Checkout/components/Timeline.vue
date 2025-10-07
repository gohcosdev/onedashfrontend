<script setup lang="ts">
defineProps({
  steps: {
    type: Array,
    required: true
  },
  currentStep: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['go-to-step']);
</script>

<template>
  <div class="p-4">
    <h2 class="text-lg font-semibold text-gray-900 mb-6">Checkout Process</h2>
    
    <div class="flow-root">
      <ul class="-mb-8">
        <li 
          v-for="(step, stepIdx) in steps" 
          :key="step.id" 
          class="relative pb-8"
        >
          <div 
            v-if="stepIdx !== steps.length - 1"
            class="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200"
            :class="{
              'bg-blue-500': step.status === 'complete' || steps[stepIdx + 1].status === 'current'
            }"
          />
          
          <div class="relative flex items-start group">
            <div class="flex h-9 items-center">
              <span 
                v-if="step.status === 'complete'"
                class="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-blue-500"
              >
                <svg class="h-5 w-5 " viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" />
                </svg>
              </span>
              <span 
                v-else-if="step.status === 'current'"
                class="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-blue-500 bg-white"
              >
                <span class="h-2.5 w-2.5 rounded-full bg-blue-500" />
              </span>
              <span 
                v-else
                class="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2  bg-white"
              >
                <span class="h-2.5 w-2.5 rounded-full bg-transparent" />
              </span>
            </div>
            
            <div class="ml-4 flex min-w-0 flex-col">
              <button 
                type="button" 
                @click="emit('go-to-step', step.id)"
                class="text-left  "
                :class="{
                  'text-blue-600': step.status === 'current',
                  'text-gray-900': step.status === 'complete',
                  'text-gray-500': step.status === 'upcoming'
                }"
              >
                {{ step.name }}
              </button>
              <p 
                v-if="step.status === 'complete'" 
                class="text-xs text-gray-500"
              >
                Completed
              </p>
              <p 
                v-else-if="step.status === 'current'" 
                class="text-xs text-blue-500"
              >
                In progress
              </p>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
button {
  background: linear-gradient(90deg, #c0c7cc 0%, #f8f5f1 1000%) !important;

  color: black !important;

  font-weight: 600 !important;
  border: none !important;
  border-radius: 8px !important;
  padding: 0.5rem 1.25rem !important;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.15) !important;
  transition: background 0.2s, transform 0.2s !important;
  cursor: pointer !important;
  outline: none !important;
}

button:hover, button:focus {
  background: linear-gradient(90deg, #0757b3 0%, #ffffff 100%) !important;
  transform: translateY(-2px) scale(1.03) !important;
}

button:active {
  background: transparent !important;
  color: black !important;
  border-radius: 50%;
  transform: scale(0.98) !important;
}
</style>
