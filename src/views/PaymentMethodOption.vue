<template>
  <label class="flex items-center p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
    <input 
      :value="value" 
      type="radio" 
      class="mr-3 text-blue-600 focus:ring-blue-500"
      :checked="modelValue === value"
      @change="$emit('update:modelValue', value)"
    />
    <div class="flex items-center">
      <component :is="getIconComponent" class="w-8 h-5 mr-3" />
      <span class="font-medium text-gray-900">{{ label }}</span>
    </div>
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import StripeIcon from '@/icons/StripeIcon.vue';
import PaypalIcon from '@/icons/PaypalIcon.vue';
import AccountIcon from '@/icons/AccountIcon.vue';

defineProps({
  value: {
    type: String,
    required: true
  },
  label: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true,
    validator: (value: string) => ['stripe', 'paypal', 'account'].includes(value)
  },
  modelValue: {
    type: String,
    required: true
  }
});

defineEmits(['update:modelValue']);

const getIconComponent = computed(() => {
  const icons = {
    stripe: StripeIcon,
    paypal: PaypalIcon,
    account: AccountIcon
  };
  return icons[props.icon] || StripeIcon;
});
</script>