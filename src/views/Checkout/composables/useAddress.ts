// useAddress.ts
import { ref, watch, onMounted, computed } from 'vue';
import { Country, State } from 'country-state-city';
import { get, post, put } from '../../../services/api';
import { saveSelectedAddressId, getSelectedAddressId, saveFormData } from '../formUtils';
import { formatPhoneToE164, formatPhoneForDisplay } from '../../../utils/phone';

interface UserAddress {
  id?: string | number;
  pk?: string | number;
  first_name?: string;
  last_name?: string;
  company?: string;
  line1?: string;
  line2?: string;
  line4?: string;
  state?: string;
  postcode?: string;
  country: string;
  phone_number?: string;
  phone?: string;
  is_default_for_billing?: boolean;
}

export const useAddress = (props: any, emit: any) => {
  const countries = ref(Country.getAllCountries().map(c => ({
    name: c.name,
    isoCode: c.isoCode
  })));

  const states = ref<string[]>([]);
  const userAddresses = ref<UserAddress[]>([]);
  const normalizeId = (id?: string | number | null) => (id !== undefined && id !== null ? String(id) : null);
  const selectedAddressId = ref<string | null>(normalizeId(getSelectedAddressId()));
  const showNewAddressForm = ref(true);
  const addressLoading = ref(true);
  const addressError = ref<string | null>(null);
  const continuePayment = ref(true);
  const defaultAddress = ref<UserAddress | null>(null);
  const editingAddressId = ref<string | null>(null);
  const isEditingAddress = computed(() => editingAddressId.value !== null);

  // Initialize states based on current country
  const updateStates = () => {
    const currentCountryName = props.modelValue?.billing?.country; // Safely access billing country

    if (currentCountryName) {
      const selectedCountry = countries.value.find(c => c.name === currentCountryName);
      if (selectedCountry) {
        states.value = State.getStatesOfCountry(selectedCountry.isoCode).map(s => s.name);
      } else {
        states.value = [];
      }
      // Reset state if it's no longer valid for the current country
      const currentState = props.modelValue.billing?.state; // Safely access billing state
      if (states.value.length > 0 && currentState && !states.value.includes(currentState)) {
        emit('update:modelValue', {
          ...props.modelValue,
          billing: {
            ...props.modelValue.billing,
            state: ''
          }
        });
      }
    } else {
      states.value = [];
    }
  };

  // Fetch user addresses from API
  const fetchUserAddresses = async () => {
    try {
      addressLoading.value = true;
      addressError.value = null;

  const response = await get('api/addresses/');

  userAddresses.value = Array.isArray(response) ? response as UserAddress[] : [];

      if (userAddresses.value.length > 0) {
        const storedId = normalizeId(selectedAddressId.value);
        const address = userAddresses.value.find(a => normalizeId(a.pk ?? a.id) === storedId) 
          || userAddresses.value.find(a => a.is_default_for_billing)
          || userAddresses.value[0];

        if (address) {
          const resolvedId = normalizeId(address.pk ?? address.id);
          selectedAddressId.value = resolvedId;
          if (resolvedId) {
            saveSelectedAddressId(resolvedId);
          }
          loadAddress(address);
          defaultAddress.value = address;
          showNewAddressForm.value = false;
        } else {
          showNewAddressForm.value = true;
          resetBillingForm();
        }
      } else {
        showNewAddressForm.value = true;
        resetBillingForm();
      }
    } catch (error: any) {
      console.error('Error fetching addresses:', error);
      addressError.value = error.message || 'Failed to load saved addresses';
      showNewAddressForm.value = true;
      resetBillingForm();
    } finally {
      addressLoading.value = false;
    }
  };

  // Select an existing address
  const selectExistingAddress = async (address: UserAddress) => {
    try {
      // Immediately update selectedAddressId for instant UI feedback
      const resolvedId = normalizeId(address?.pk ?? address?.id);
      selectedAddressId.value = resolvedId;
      if (resolvedId) {
        saveSelectedAddressId(resolvedId);
      }

      editingAddressId.value = null;

      // Set as default and update all addresses
      await post(`api/addresses/${selectedAddressId.value}/set-default/`, {
        is_default_for_billing: true
      });
      
      userAddresses.value.forEach(a => {
        a.is_default_for_billing = normalizeId(a.pk ?? a.id) === selectedAddressId.value;
      });

      console.log('Selected address:', address);
      
      // Load address data into form (this calls emit internally)
  loadAddress(address);

      // Hide the new address form since we selected an existing one
      showNewAddressForm.value = false;
      
      // Mark that we can continue with this address selected
      continuePayment.value = true;

    } catch (error: any) {
      console.error('Error setting default address:', error);
      addressError.value = error.message || 'Failed to set the selected address as default';
    }
  };

  // Load address data into form
  const loadAddress = (address: UserAddress, options: { preferAddressNames?: boolean } = {}) => {
    const { preferAddressNames = false } = options;
    const countryObj = Country.getCountryByCode(address.country);
    const countryName = countryObj ? countryObj.name : address.country;

    const stateObj = State.getStatesOfCountry(address.country)
      ?.find(s => s.isoCode === address.state);
    const stateName = stateObj ? stateObj.name : address.state;

    // Preserve firstName and lastName from AccountStep if they exist, otherwise use address data
    const existingFirstName = preferAddressNames ? '' : (props.modelValue?.billing?.firstName || props.modelValue?.firstName);
    const existingLastName = preferAddressNames ? '' : (props.modelValue?.billing?.lastName || props.modelValue?.lastName);

    const existingAccountFirstName = preferAddressNames ? '' : props.modelValue?.account?.firstName;
    const existingAccountLastName = preferAddressNames ? '' : props.modelValue?.account?.lastName;

    const phoneDisplay = formatPhoneForDisplay(address.phone_number || address.phone || '', address.country, countries.value);

    const updatedBilling = {
      firstName: (preferAddressNames ? address.first_name : (existingFirstName || existingAccountFirstName || address.first_name)) || '',
      lastName: (preferAddressNames ? address.last_name : (existingLastName || existingAccountLastName || address.last_name)) || '',
      company: address.company || '',
      address1: address.line1 || '',
      address2: address.line2 || '',
      city: address.line4 || '', // Assuming line4 is city in your backend model
      country: countryName || '',
      state: stateName || '',
      zipCode: address.postcode || '',
      phone: phoneDisplay
    };

    const updatedAccount = { ...(props.modelValue?.account || { email: '' }) } as Record<string, any>;
    if (!updatedAccount.firstName && updatedBilling.firstName) {
      updatedAccount.firstName = updatedBilling.firstName;
    }
    if (!updatedAccount.lastName && updatedBilling.lastName) {
      updatedAccount.lastName = updatedBilling.lastName;
    }
    if (!updatedAccount.phone && updatedBilling.phone) {
      updatedAccount.phone = updatedBilling.phone;
    }

    const updatedModelValue = {
      ...props.modelValue,
      billing: updatedBilling,
      account: updatedAccount,
      phone: updatedBilling.phone || props.modelValue?.phone || ''
    };

    emit('update:modelValue', updatedModelValue);

    // Save to localStorage for persistence
    saveFormData(updatedModelValue);

    // This condition should now be safe due to modelValue default in AddressStep.vue
    if (props.modelValue?.shipping?.sameAsBilling) {
      copyBillingToShipping(updatedBilling);
    }

    updateStates();
  };

  // Save a new address
  const saveNewAddress = async () => {
    try {
      // Get billing data and ensure firstName/lastName are from either billing or account/top-level
      const billingData = props.modelValue.billing;
      const accountData = props.modelValue?.account || {};
      const firstName = (billingData.firstName || accountData.firstName || props.modelValue?.firstName || '').trim();
      const lastName = (billingData.lastName || accountData.lastName || props.modelValue?.lastName || '').trim();
      const phoneInput = billingData.phone || accountData.phone || props.modelValue?.phone || '';

      if (!firstName || !lastName) {
        addressError.value = 'First name and last name are required';
        return;
      }

      const countryObj = countries.value.find(c => c.name === billingData.country);
      if (!countryObj) {
        throw new Error('Invalid country selected');
      }

      const stateObj = State.getStatesOfCountry(countryObj.isoCode)
        .find(s => s.name === billingData.state);
      const stateCode = stateObj ? stateObj.isoCode : billingData.state;

      const formattedPhone = formatPhoneToE164(phoneInput, countryObj.isoCode, countries.value);

      const payload = {
        first_name: firstName,
        last_name: lastName,
        company: billingData.company || '',
        line1: billingData.address1,
        line2: billingData.address2 || '',
        line4: billingData.city, // Assuming line4 is city
        state: stateCode,
        postcode: billingData.zipCode,
        country: countryObj.isoCode,
        phone_number: formattedPhone,
        is_default_for_billing: true
      };

      let response: UserAddress;
      if (editingAddressId.value) {
        response = await put(`api/addresses/${editingAddressId.value}/`, payload);
      } else {
        response = await post('api/addresses/', payload);
      }

      const savedAddress = response as UserAddress;
      const newId = normalizeId(savedAddress?.id ?? savedAddress?.pk);
      selectedAddressId.value = newId;
      if (newId) {
        saveSelectedAddressId(newId);
      }

      if (editingAddressId.value) {
        const index = userAddresses.value.findIndex(a => normalizeId(a.pk ?? a.id) === editingAddressId.value);
        if (index !== -1) {
          userAddresses.value[index] = savedAddress;
        }
        editingAddressId.value = null;
      } else {
        userAddresses.value.push(savedAddress);
      }

      userAddresses.value.forEach(a => {
        a.is_default_for_billing = normalizeId(a.pk ?? a.id) === selectedAddressId.value;
      });

      showNewAddressForm.value = false;
      continuePayment.value = true;

      // Reload the address to ensure consistent state
      loadAddress(savedAddress);
    } catch (error: any) {
      console.error('Error saving address:', error);
      addressError.value = error.message || 'Failed to save the new address';
    }
  };

  // Reset billing form to empty state
  const resetBillingForm = () => {
    const resetModel = {
      ...props.modelValue,
      billing: {
        firstName: '',
        lastName: '',
        company: '',
        address1: '',
        address2: '',
        city: '',
        country: '',
        state: '',
        zipCode: '',
        phone: ''
      },
      phone: ''
    };
    emit('update:modelValue', resetModel);
    saveFormData(resetModel);
    showNewAddressForm.value = true;
    editingAddressId.value = null;
  };

  // Toggle shipping address same as billing
  const toggleShippingAddress = () => {
    const sameAsBilling = !(props.modelValue?.shipping?.sameAsBilling); // Safely toggle
    const updatedModel = {
      ...props.modelValue,
      shipping: {
        ...props.modelValue?.shipping,
        sameAsBilling: sameAsBilling
      }
    };
    emit('update:modelValue', updatedModel);
    saveFormData(updatedModel);

    if (sameAsBilling) {
      copyBillingToShipping(props.modelValue?.billing);
    }
  };

  // Copy billing address to shipping
  const copyBillingToShipping = (billingOverride?: Record<string, any>) => {
    const billingSource = billingOverride || props.modelValue?.billing || {};
    const updatedModel = {
      ...props.modelValue,
      shipping: {
        ...props.modelValue?.shipping,
        ...billingSource,
        sameAsBilling: true
      }
    };
    emit('update:modelValue', updatedModel);
    saveFormData(updatedModel);
  };

  // Open shipping modal (handled by parent)
  const openShippingModal = () => {
    emit('open-shipping-modal');
  };

  // Initial setup: Fetch addresses on component mount
  onMounted(() => {
    fetchUserAddresses();
  });

  // Watch for changes in the billing country to update states list
  watch(() => props.modelValue?.billing?.country, (newCountry, oldCountry) => {
    if (newCountry !== oldCountry) {
      updateStates();
    }
  }, { immediate: true });

  return {
    countries,
    states,
    userAddresses,
    selectedAddressId,
    showNewAddressForm,
    addressLoading,
    addressError,
    continuePayment,
    defaultAddress,
    updateStates,
    fetchUserAddresses,
    selectExistingAddress,
    saveNewAddress,
    resetBillingForm,
    toggleShippingAddress,
    copyBillingToShipping,
    openShippingModal,
    editingAddressId,
    isEditingAddress,
    setAddressForEditing: (address: UserAddress) => {
      const resolvedId = normalizeId(address?.pk ?? address?.id);
      if (!resolvedId) return;
      editingAddressId.value = resolvedId;
      showNewAddressForm.value = true;
      // Ensure the form reflects the address data for editing
      loadAddress(address, { preferAddressNames: true });
      updateStates();
    },
    cancelAddressEdit: () => {
      editingAddressId.value = null;
      showNewAddressForm.value = false;
      if (selectedAddressId.value) {
        const address = userAddresses.value.find(a => normalizeId(a.pk ?? a.id) === selectedAddressId.value);
        if (address) {
          loadAddress(address);
        }
      }
    }
  };
};