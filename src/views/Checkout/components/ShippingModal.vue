<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps({
  modelValue: {
    type: Object,
    required: true
  },
  countries: {
    type: Array,
    required: true
  },
  states: {
    type: Array,
    required: true
  }
});

const emit = defineEmits(['update:modelValue', 'close', 'save']);

const shipping = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const save = () => {
  emit('save');
  emit('close');
};
</script>

<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
      <div class="p-6">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg  text-gray-900">Edit Shipping Address</h3>
          <button 
            @click="$emit('close')" 
            class="text-gray-400 hover:text-gray-500"
          >
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="shippingFirstName" class="input-label">First Name *</label>
              <input 
                type="text" 
                id="shippingFirstName" 
                v-model="shipping.shipping.firstName"
                class="input-field"
              >
            </div>
            <div>
              <label for="shippingLastName" class="input-label">Last Name *</label>
              <input 
                type="text" 
                id="shippingLastName" 
                v-model="shipping.shipping.lastName"
                class="input-field"
              >
            </div>
          </div>
          
          <!-- Other shipping fields -->
          
          <div class="mt-6 flex justify-end space-x-3">
            <button 
              @click="$emit('close')"
              class="secondary-button"
            >
              Cancel
            </button>
            <button 
              @click="save"
              class="primary-button"
            >
              Save Address
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
