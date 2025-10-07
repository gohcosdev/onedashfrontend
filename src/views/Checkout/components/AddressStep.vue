<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue';
import { Country } from 'country-state-city';
import { useUserContextStore } from '@/store/userContext';
const userContextStore = useUserContextStore();
// The user provided the real composable, so we assume this import works.
// Note: You might need to adjust the path based on your project structure.
import { useAddress } from '../composables/useAddress';
import { formatPhoneToE164, formatPhoneForDisplay } from '../../../utils/phone';

const formErrors = ref<Record<string, string>>({});

// NEW: Validation function that checks required fields before saving.
const validateAndSave = () => {
  // 1. Reset errors on each submission attempt.
  formErrors.value = {};
  const billing = props.modelValue.billing;
  const requiredFields: (keyof typeof billing)[] = [
    'firstName', 'lastName', 'address1', 'city', 'country', 'state', 'zipCode', 'phone'
  ];

  // 2. Check each required field and add an error message if it's empty.
  requiredFields.forEach(field => {
    const fieldKey = String(field);
    if (!billing[field as keyof typeof billing]) {
      // Create a user-friendly field name (e.g., 'firstName' -> 'First name')
      const fieldName = fieldKey
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (char: string) => char.toUpperCase());
      formErrors.value[fieldKey] = `${fieldName} is required.`;
    }
  });

  // 3. If the errors object is empty, proceed with normalizing phone and saving the address.
  if (Object.keys(formErrors.value).length === 0) {
    handlePhoneBlur();
    saveNewAddress();
  }
};


const showAddressForm = computed(() => {
  return showNewAddressForm.value || userAddresses.value.length === 0;
});

// Computed property to ensure shipping object is always defined
const shippingData = computed(() => {
  return props.modelValue.shipping || { sameAsBilling: true };
});

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
    default: () => ({
      billing: {
        firstName: '', lastName: '', company: '', address1: '', address2: '',
        city: '', country: '', state: '', zipCode: '', phone: ''
      },
      shipping: { sameAsBilling: true },
      account: { email: '' },
    })
  }
});

// Added 'open-shipping-modal' as it's emitted by the real composable.
const emit = defineEmits(['update:modelValue', 'back', 'continue', 'open-shipping-modal']);

// The placeholder useAddress implementation has been removed.
// We now call the real composable which is imported from your project.
const {
  countries,
  states,
  userAddresses,
  selectedAddressId,
  showNewAddressForm,
  addressLoading,
  addressError,
  fetchUserAddresses,
  selectExistingAddress,
  saveNewAddress,
  resetBillingForm,
  toggleShippingAddress,
  openShippingModal,
  editingAddressId,
  isEditingAddress,
  setAddressForEditing,
  cancelAddressEdit
} = useAddress(props, emit);

const getAddressId = (address: Record<string, any>) => String(address?.pk ?? address?.id ?? '');
const isAddressSelected = (address: Record<string, any>) => selectedAddressId.value === getAddressId(address);

// Helper to safely pull possible key variants
const pickVal = (obj: any, keys: string[]) =>
  keys.map(k => obj?.[k]).find(v => typeof v === 'string' && v.trim().length) || '';

// Prefill billing + account email (only if currently empty)
const prefillFromUserContext = () => {
  const user = userContextStore.user;
  if (!user) return;

  const firstName = pickVal(user, ['firstName', 'firstname', 'first_name']);
  const lastName  = pickVal(user, ['lastName', 'lastname', 'last_name']);
  const email     = pickVal(user, ['email', 'Email', 'user_email']);
  const phone     = pickVal(user, ['phone', 'phone_number', 'telephone']);

  const billing = { ...props.modelValue.billing };

  let mutated = false;

  if (!billing.firstName && firstName) { billing.firstName = firstName; mutated = true; }
  if (!billing.lastName && lastName)   { billing.lastName = lastName; mutated = true; }

  // If you also want to prefill phone later, add similar logic.

  const account = { ...(props.modelValue.account || {}) };
  if ((!account.email || !account.email.length) && email) {
    account.email = email;
    mutated = true;
  }

  if (!billing.phone && phone) {
    billing.phone = phone;
    mutated = true;
  }

  if (mutated) {
    emit('update:modelValue', {
      ...props.modelValue,
      billing,
      account
    });
  }
};

// Fetch and prefill on mount
onMounted(async () => {
  try {
    await userContextStore.fetchUserContext();
    prefillFromUserContext();
  } catch (e) {
    console.warn('Could not fetch user context for prefill', e);
  }
});

// In case user context arrives later or changes
watch(
  () => userContextStore.user,
  () => prefillFromUserContext(),
  { immediate: false }
);

const formatAddressPhone = (address: Record<string, any>) => {
  const phoneValue = address.phone_number || address.phone || '';
  if (!phoneValue) return '';
  return formatPhoneForDisplay(phoneValue, address.country, countries.value);
};

const handlePhoneBlur = () => {
  const countryIso = countries.value.find(c => c.name === props.modelValue.billing.country)?.isoCode || null;
  const formatted = formatPhoneToE164(props.modelValue.billing.phone, countryIso, countries.value);
  emit('update:modelValue', {
    ...props.modelValue,
    billing: {
      ...props.modelValue.billing,
      phone: formatted
    }
  });
};

// Redundant watchers and lifecycle hooks that are now handled
// within the real useAddress.ts composable have been removed for clarity.
</script>

<template>
  <div class="bg-gray-50 min-h-screen p-4 sm:p-6 lg:p-8 font-sans">
    <div class="max-w-4xl mx-auto">

      <h1 class="text-2xl sm:text-3xl font-bold text-gray-800 mb-6">Billing & Shipping</h1>

      <div v-if="addressLoading" class="flex justify-center items-center h-64">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
      <div v-else-if="addressError" class="bg-red-100 border-l-4 border-red-500 text-red-700 p-4" role="alert">
        <p class="font-bold">Error</p>
        <p>{{ addressError }}. <button @click="fetchUserAddresses" class="font-semibold underline">Try again</button></p>
      </div>

      <template v-else>
        <div v-if="userAddresses.length > 0 && !showAddressForm" class="mb-8">
            <h2 class="text-lg font-semibold text-gray-700 mb-4">Select a Billing Address</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div v-for="address in userAddresses" :key="getAddressId(address)"
                    class="flex items-start justify-between gap-4 p-4 bg-white border-2 rounded-lg cursor-pointer transition-all duration-200 ease-in-out shadow-sm hover:border-blue-400 hover:shadow-md"
                    :class="{ 
                      'border-blue-500 bg-blue-50 shadow-lg': isAddressSelected(address),
                      'border-gray-200': !isAddressSelected(address)
                    }"
                    @click="selectExistingAddress(address)">
                    <div class="flex-grow">
                        <div class="flex items-center gap-2 mb-1">
                          <p class="font-semibold text-gray-800">{{ address.first_name }} {{ address.last_name }}</p>
                          <span v-if="address.is_default_for_billing" class="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                            Default
                          </span>
                        </div>
                        <p class="text-gray-600 text-sm">{{ address.line1 }}</p>
                        <p v-if="address.line2" class="text-gray-600 text-sm">{{ address.line2 }}</p>
                        <p class="text-gray-600 text-sm">
                            {{ address.line4 }}, {{ address.state }} {{ address.postcode }}
                        </p>
                        <p class="text-gray-600 text-sm">
                            {{ Country.getCountryByCode(address.country)?.name || address.country }}
                        </p>
                        <p v-if="formatAddressPhone(address)" class="text-gray-600 text-sm">
                            {{ formatAddressPhone(address) }}
                        </p>
                    </div>
                    <div class="flex flex-col items-end gap-2">
                      <div v-if="isAddressSelected(address)"
                        class="flex-shrink-0 h-6 w-6 text-white bg-blue-500 rounded-full flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
                            <path fill-rule="evenodd"
                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                clip-rule="evenodd" />
                        </svg>
                      </div>
                      <button type="button" class="text-xs font-semibold text-blue-600 hover:text-blue-800" @click.stop="setAddressForEditing(address)">
                        Edit
                      </button>
                    </div>
                </div>
            </div>
            <button @click="showNewAddressForm = true; resetBillingForm()"
                class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors">
                <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                </svg>
                Add New Address
            </button>
        </div>

        <div v-if="showAddressForm" class="bg-white p-6 sm:p-8 rounded-lg shadow-md mb-8">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <h2 class="text-lg font-semibold text-gray-700">{{ isEditingAddress ? 'Edit Billing Address' : 'New Billing Address' }}</h2>
            <span v-if="isEditingAddress" class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
              Editing saved address
            </span>
          </div>
          <div class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div class="relative">
                  <input type="text" id="billingFirstName" v-model="modelValue.billing.firstName" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.firstName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                  <label for="billingFirstName" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">First Name <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.firstName" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.firstName }}</p>
              </div>
              <div>
                <div class="relative">
                  <input type="text" id="billingLastName" v-model="modelValue.billing.lastName" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.lastName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                  <label for="billingLastName" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">Last Name <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.lastName" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.lastName }}</p>
              </div>
            </div>

            <div class="relative">
              <input type="text" id="billingCompany" v-model="modelValue.billing.company" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border border-gray-300 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder=" " />
              <label for="billingCompany" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">Company (Optional)</label>
            </div>
            
            <div>
              <div class="relative">
                <input type="text" id="billingAddress1" v-model="modelValue.billing.address1" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.address1 ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                <label for="billingAddress1" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">Address Line 1 <span class="text-red-500">*</span></label>
              </div>
              <p v-if="formErrors.address1" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.address1 }}</p>
            </div>

            <div class="relative">
              <input type="text" id="billingAddress2" v-model="modelValue.billing.address2" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border border-gray-300 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder=" " />
              <label for="billingAddress2" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">Apartment, suite, etc. (Optional)</label>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div class="relative">
                  <input type="text" id="billingCity" v-model="modelValue.billing.city" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.city ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                  <label for="billingCity" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">City <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.city" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.city }}</p>
              </div>
              <div>
                <div class="relative">
                  <select id="billingCountry" v-model="modelValue.billing.country" class="block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.country ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" required>
                    <option disabled value="">Select Country</option>
                    <option v-for="country in countries" :key="country.isoCode" :value="country.name">{{ country.name }}</option>
                  </select>
                  <label for="billingCountry" class="absolute text-xs text-gray-500 -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1">Country <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.country" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.country }}</p>
              </div>
              <div>
                <div class="relative">
                  <select id="billingState" v-model="modelValue.billing.state" class="block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.state ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" required :disabled="!modelValue.billing.country || states.length === 0">
                    <option disabled value="">Select State</option>
                    <option v-for="state in states" :key="state" :value="state">{{ state }}</option>
                  </select>
                  <label for="billingState" class="absolute text-xs text-gray-500 -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1">State/Province <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.state" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.state }}</p>
              </div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div class="relative">
                  <input type="text" id="billingZipCode" v-model="modelValue.billing.zipCode" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.zipCode ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                  <label for="billingZipCode" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">ZIP / Postal Code <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.zipCode" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.zipCode }}</p>
              </div>
              <div>
                <div class="relative">
                  <input type="tel" id="billingPhone" v-model="modelValue.billing.phone" @blur="handlePhoneBlur" class="peer block w-full px-3 py-3 text-sm text-gray-900 bg-transparent rounded-md border appearance-none focus:outline-none focus:ring-2 focus:border-blue-500" :class="formErrors.phone ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'" placeholder=" " required />
                  <label for="billingPhone" class="absolute text-gray-500 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 left-1 text-xs peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm">Phone <span class="text-red-500">*</span></label>
                </div>
                <p v-if="formErrors.phone" class="text-xs text-red-600 mt-1 pl-1">{{ formErrors.phone }}</p>
              </div>
            </div>
          </div>
          <div class="mt-8 flex justify-end space-x-3">
            <button v-if="isEditingAddress" @click="cancelAddressEdit" type="button" class="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors">Cancel Edit</button>
            <button v-else-if="userAddresses.length > 0" @click="showNewAddressForm = false" type="button" class="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors">Cancel</button>
            <button @click="validateAndSave" type="button" class="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors">{{ isEditingAddress ? 'Update Address' : 'Save Address' }}</button>
          </div>
        </div>

        <div class="bg-white p-6 sm:p-8 rounded-lg shadow-md">
           <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <h2 class="text-lg font-semibold text-gray-700 mb-4 sm:mb-0">Shipping Address</h2>
                <div class="flex items-center">
                    <input type="checkbox" id="sameAsBilling" :checked="modelValue.shipping?.sameAsBilling ?? true"
                        @change="toggleShippingAddress"
                        class="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500">
                    <label for="sameAsBilling" class="ml-2 block text-sm text-gray-900">Same as billing
                        address</label>
                </div>
            </div>

            <div class="mt-4">
                <div v-if="modelValue.shipping?.sameAsBilling ?? true"
                    class="p-4 bg-gray-50 rounded-md text-sm text-gray-600">
                    <p>Shipping address is the same as the billing address.</p>
                </div>
                <div v-else class="p-4 border border-gray-200 rounded-md relative">
                    <div class="space-y-1 text-sm text-gray-800">
                        <p><span class="font-semibold">{{ modelValue.shipping?.firstName }}
                                {{ modelValue.shipping?.lastName }}</span></p>
                        <p>{{ modelValue.shipping?.address1 }}</p>
                        <p v-if="modelValue.shipping?.address2">{{ modelValue.shipping?.address2 }}</p>
                        <p>{{ modelValue.shipping?.city }}, {{ modelValue.shipping?.state }}
                            {{ modelValue.shipping?.zipCode }}</p>
                        <p>{{ modelValue.shipping?.country }}</p>
                    </div>
                    <button type="button" @click="openShippingModal"
                        class="absolute top-4 right-4 text-sm font-semibold text-blue-600 hover:text-blue-800">Edit</button>
                </div>
            </div>
        </div>
      </template>

      <div class="mt-8 pt-6 border-t border-gray-200 flex justify-between items-center">
        <button @click="$emit('back')" type="button"
            class="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors">Back</button>
        <button @click="$emit('continue')"
            class="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            :disabled="!modelValue.billing.firstName || !modelValue.billing.lastName || !modelValue.billing.address1 || !modelValue.billing.city || !modelValue.billing.country || !modelValue.billing.state || !modelValue.billing.zipCode">
            Continue to Payment
        </button>
      </div>

    </div>
  </div>
</template>

<style scoped>
button {
  background-color: #1a73e8;
  color: white;
  padding: 12px 24px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
</style>
