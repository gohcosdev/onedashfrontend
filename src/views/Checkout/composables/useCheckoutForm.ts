import { ref, watch } from 'vue';
import { Country, State } from 'country-state-city';
import { loadFormData, saveFormData, defaultFormData } from '../formUtils';

export const useCheckoutForm = () => {
  const currentStep = ref('account');
  const showShippingModal = ref(false);
  const formData = ref(loadFormData());
  
  const steps = ref([
    { id: 'account', name: 'Account Information', status: 'current' },
    { id: 'address', name: 'Billing & Shipping', status: 'upcoming' },
    { id: 'payment', name: 'Payment Method', status: 'upcoming' },
  ]);

  // Countries and states
  const countries = ref(Country.getAllCountries().map(c => ({
    name: c.name,
    isoCode: c.isoCode
  })));
  
  const states = ref([]);

  const updateStates = () => {
    const selectedCountry = countries.value.find(c => c.name === formData.value.billing.country);
    states.value = selectedCountry ? State.getStatesOfCountry(selectedCountry.isoCode).map(s => s.name) : [];
  };

  watch(() => formData.value.billing.country, updateStates);

  // Navigation
  const goToStep = (stepId: string) => {
    if (validateCurrentStep()) {
      currentStep.value = stepId;
      updateStepStatus();
    }
  };

  const updateStepStatus = () => {
    steps.value.forEach(step => {
      if (step.id === currentStep.value) {
        step.status = 'current';
      } else if (steps.value.findIndex(s => s.id === currentStep.value) > 
                steps.value.findIndex(s => s.id === step.id)) {
        step.status = 'complete';
      } else {
        step.status = 'upcoming';
      }
    });
  };

  // Validation
  const validateCurrentStep = () => {
    if (currentStep.value === 'account') {
      // Validate account step: firstName, lastName, and email are required
      const account = formData.value.account || {};
      const billing = formData.value.billing || {};

      const firstName = (account.firstName || billing.firstName || '').trim();
      const lastName = (account.lastName || billing.lastName || '').trim();
      const email = (account.email || formData.value.email || '').trim();

      if (!firstName || !firstName.trim()) {
        console.error('First name is required');
        return false;
      }
      if (!lastName || !lastName.trim()) {
        console.error('Last name is required');
        return false;
      }
      if (!email || !email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        console.error('Valid email is required');
        return false;
      }
      
      // Ensure firstName and lastName are propagated to billing for Stripe
      if (!formData.value.billing) {
        formData.value.billing = {};
      }
      formData.value.billing.firstName = firstName;
      formData.value.billing.lastName = lastName;

      if (!formData.value.account) {
        formData.value.account = {} as any;
      }
      formData.value.account.firstName = firstName;
      formData.value.account.lastName = lastName;
      formData.value.account.email = email;
      
      return true;
    }
    
    if (currentStep.value === 'address') {
      // Validate billing address: all required fields must be filled
      const billing = formData.value.billing;
      
      if (!billing) {
        console.error('Billing address is required');
        return false;
      }
      
      const requiredFields = ['firstName', 'lastName', 'address1', 'city', 'country', 'state', 'zipCode', 'phone'];
      for (const field of requiredFields) {
        if (!billing[field] || !String(billing[field]).trim()) {
          console.error(`${field} is required in billing address`);
          return false;
        }
      }
      
      return true;
    }
    
    // Payment step doesn't need pre-validation
    return true;
  };

  // Shipping modal
  const openShippingModal = () => showShippingModal.value = true;
  const closeShippingModal = () => showShippingModal.value = false;
  const saveShippingAddress = () => {
    formData.value.shipping.sameAsBilling = false;
    closeShippingModal();
  };

  // Watch form data for changes
  watch(formData, () => saveFormData(formData.value), { deep: true });

  return {
    currentStep,
    steps,
    formData,
    countries,
    states,
    showShippingModal,
    goToStep,
    validateCurrentStep,
    saveShippingAddress,
    closeShippingModal
  };
};
