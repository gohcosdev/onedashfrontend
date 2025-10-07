<script setup lang="ts">
import { onMounted, reactive, watch, computed, ref } from 'vue';
import { useUserContextStore } from '@/store/userContext';
import mainUIBtns from "@/components/ui/mainUIBtns.vue";
const userContextStore = useUserContextStore();

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
    // Provide a comprehensive default structure for modelValue
    // This is crucial to prevent "undefined" errors on initial render
    default: () => ({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      newsletter: false,
      // Ensure other top-level properties expected by the parent are also here
      // e.g., if modelValue also contains 'billing' or 'shipping' from a multi-step form
      billing: { /* default billing structure */ },
      shipping: { /* default shipping structure */ },
      payment: { /* default payment structure */ },
      account: { /* account specific data if distinct from top level */ }
    })
  }
});

const emit = defineEmits(['update:modelValue', 'continue']);

// Validation state
const formErrors = ref({
  firstName: '',
  lastName: '',
  email: ''
});

const hasAttemptedContinue = ref(false);

// Create a reactive state that mirrors modelValue for easier local manipulation
// This is an alternative to directly binding v-model to props.modelValue,
// which can be tricky with complex nested objects.
const localAccountData = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  newsletter: false,
});

const setIfEmpty = (key: keyof typeof localAccountData, value?: string | null) => {
  const trimmedValue = (value ?? '').toString().trim();
  if (!trimmedValue) return;
  const current = (localAccountData[key] ?? '').toString().trim();
  if (!current) {
    (localAccountData as any)[key] = trimmedValue;
  }
};

const applyUserData = (source?: Record<string, any> | null) => {
  if (!source) return;
  setIfEmpty('firstName', source.firstName ?? source.first_name ?? source.given_name);
  setIfEmpty('lastName', source.lastName ?? source.last_name ?? source.family_name);
  setIfEmpty('email', source.email ?? source.user_email);
};

// Function to load data from localStorage
const loadFormData = () => {
  try {
    const savedData = localStorage.getItem('checkoutFormData');
    if (savedData) {
      const formData = JSON.parse(savedData);
      
      // Merge saved data into localAccountData, prioritizing direct properties
      // and handling nested 'billing' if necessary for 'firstName', 'lastName', 'email'
      // Assuming 'firstName', 'lastName', 'email' are top-level properties of the *account* data
      // If they are *always* under 'billing' in localStorage, you need to adjust this.
      
      // Scenario 1: 'firstName' etc. are directly under 'checkoutFormData' (account details)
  localAccountData.firstName = formData.firstName || '';
  localAccountData.lastName = formData.lastName || '';
  localAccountData.email = formData.email || '';

      // Scenario 2 (more likely based on your provided checkoutFormData):
      // 'firstName', 'lastName' are actually nested under 'billing' in localStorage
      // We should extract them from 'billing' if they are the primary source for account fields.
      if (formData.billing) {
        localAccountData.firstName = formData.billing.firstName || localAccountData.firstName;
        localAccountData.lastName = formData.billing.lastName || localAccountData.lastName;
        // If email is also in billing, use it:
        // localAccountData.email = formData.billing.email || '';
      }

      // Passwords and newsletter would not typically be saved in local storage for security reasons,
      // so they should remain empty/false on load.
  localAccountData.password = ''; // Always clear passwords on load
  localAccountData.confirmPassword = '';
      localAccountData.newsletter = formData.newsletter || false;

      // Ensure the parent modelValue is also updated with these loaded values
      // This is crucial for consistency with the parent component's state.
      emit('update:modelValue', {
        ...props.modelValue, // Preserve other modelValue properties
        ...localAccountData // Overlay with loaded account data
      });

    } else {
      // Fallback: If no data in local storage, initialize with default values
      // (This is covered by the `default` prop value, but explicitly setting ensures clarity)
      Object.assign(localAccountData, props.modelValue);
    }
  } catch (e) {
    console.error("Error loading form data from localStorage:", e);
    // Fallback: Use default values from props if localStorage parsing fails
    Object.assign(localAccountData, props.modelValue);
  }
};

// Watch for changes in localAccountData and emit updates to parent
watch(localAccountData, (newValue) => {
  emit('update:modelValue', {
    ...props.modelValue, // Preserve other parts of modelValue
    ...newValue          // Update with current account step data
  });
}, { deep: true }); // Use deep watch for nested changes if localAccountData becomes more complex

// Validation function
const validateForm = () => {
  formErrors.value = { firstName: '', lastName: '', email: '' };

  const firstName = localAccountData.firstName?.trim();
  const lastName = localAccountData.lastName?.trim();
  const email = localAccountData.email?.trim();

  if (!firstName) {
    formErrors.value.firstName = 'First name is required';
  }

  if (!lastName) {
    formErrors.value.lastName = 'Last name is required';
  }

  if (!email) {
    formErrors.value.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    formErrors.value.email = 'Please enter a valid email address';
  }

  return !formErrors.value.firstName && !formErrors.value.lastName && !formErrors.value.email;
};

// Check if form is valid (for button state)
const isFormValid = computed(() => {
  return true;
  // return localAccountData.firstName?.trim() && 
  //        localAccountData.lastName?.trim() && 
  //        localAccountData.email?.trim() &&
  //        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(localAccountData.email);
});

// Handle continue with validation
const handleContinue = () => {
  hasAttemptedContinue.value = true;
  if (!validateForm()) {
    return;
  }

  emit('update:modelValue', {
    ...props.modelValue,
    ...localAccountData
  });

  emit('continue');
};

// When the component mounts, load data from local storage
onMounted(async () => {
  loadFormData();

  if (!userContextStore.user) {
    await userContextStore.fetchUserContext();
  } else {
    // Refresh context in background but don't block initialization
    userContextStore.fetchUserContext();
  }

  applyUserData(userContextStore.user);
});

watch(
  () => userContextStore.user,
  (user) => {
    applyUserData(user);
  }
);

// Expose localAccountData to the template
// Note: We are using localAccountData for v-model, not props.modelValue directly
// for this component's specific fields.
// The parent receives updates via emit and manages the overall modelValue.
</script>

<template>
  <div class="p-6">
    <h2 class="text-xl font-semibold text-gray-900 mb-6">Account Information</h2>

        <div class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label for="firstName" class="block text-neutral-700">First Name *</label>
                <input 
                  type="text" 
                  id="firstName" 
                  v-model="localAccountData.firstName"
                  :class="[
                    'w-full border-neutral-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent px-3 py-2 rounded-md',
                    hasAttemptedContinue && formErrors.firstName ? 'border-red-500 bg-red-50' : ''
                  ]"
                >
                <p v-if="hasAttemptedContinue && formErrors.firstName" class="text-red-600 text-sm mt-1">
                  {{ formErrors.firstName }}
                </p>
              </div>
              <div>
                <label for="lastName" class="block text-neutral-700">Last Name *</label>
                <input 
                  type="text" 
                  id="lastName" 
                  v-model="localAccountData.lastName"
                  :class="[
                    'w-full border-neutral-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent px-3 py-2 rounded-md',
                    hasAttemptedContinue && formErrors.lastName ? 'border-red-500 bg-red-50' : ''
                  ]"
                >
                <p v-if="hasAttemptedContinue && formErrors.lastName" class="text-red-600 text-sm mt-1">
                  {{ formErrors.lastName }}
                </p>
              </div>
            </div>

            <div>
              <label for="email" class="block text-neutral-700">Email Address *</label>
              <input 
                type="email" 
                id="email" 
                v-model="localAccountData.email"
                :class="[
                  'w-full border-neutral-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent px-3 py-2 rounded-md',
                  hasAttemptedContinue && formErrors.email ? 'border-red-500 bg-red-50' : ''
                ]"
              >
              <p v-if="hasAttemptedContinue && formErrors.email" class="text-red-600 text-sm mt-1">
                {{ formErrors.email }}
              </p>
            </div>

 

            <div class="flex items-center">
              <input type="checkbox" id="newsletter" v-model="localAccountData.newsletter"
                     class="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500">
              <label for="newsletter" class="ml-2 block  text-neutral-700">
                Subscribe to our newsletter
              </label>
            </div>
          </div>

    <div class="mt-8 flex justify-end">
      <mainUIBtns
        @click="handleContinue"
        variant="checkout"
        :disabled="!isFormValid"
        :class="{ 'opacity-50 cursor-not-allowed': !isFormValid }"
      >
        Continue to billing
      </mainUIBtns>
    </div>
  </div>
</template>

<style scoped>
/* Account step styles */
</style>