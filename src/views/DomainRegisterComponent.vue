<template>
  <div class="main-container">
    <div class="domain-container">
      <!-- Radio Options Section -->
      <div class="radio-section">
        <h2 class="section-title">Domain Options</h2>
        <div class="radio-grid">
          <div
            v-for="option in domainOptions"
            :key="option.value"
            class="radio-card"
            :class="{ 'radio-card-active': setRegistrationIntention === option.value }"
            @click="setRegistrationIntention = option.value"
          >
            <input
              type="radio"
              :id="option.value"
              v-model="setRegistrationIntention"
              :value="option.value"
              class="hidden"
            />
            <div class="radio-content">
              <component :is="option.icon" class="radio-icon" />
              <label :for="option.value">{{ option.label }}</label>
            </div>
          </div>
        </div>
      </div>

      <!-- Domain Search Section -->
      <div class="search-section flex justify-start flex-col">
        <div class="search-container w-full md:w-[60%]">
         
          <div class="search-input-wrapper">
            <!-- Search Icon -->
            <div class="search-icon">
              <Search :size="20" />
            </div>

            <!-- Input -->
            <input
              id="mainSearchInput"
              v-model="searchedDomain"
              type="text"
              placeholder="Find your perfect domain"
              class="domain-search-input"
              @input="validateDomainInput"
              @keyup.enter="handleSearch"
              @keydown.escape="clearInput"
              @dblclick="clearInput"
            />

            <!-- Clear Button -->
            <!-- <button
              v-if="searchedDomain"
              @click="clearInput"
              class="clear-button"
              aria-label="Clear domain input"
              title="Clear (Esc / Double‑click)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 pointer-events-none" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm2.53-10.47a.75.75 0 00-1.06-1.06L10 9.94 8.53 7.47a.75.75 0 10-1.06 1.06L8.94 11l-1.47 1.47a.75.75 0 101.06 1.06L10 12.06l1.47 1.47a.75.75 0 101.06-1.06L11.06 11l1.47-1.47z" clip-rule="evenodd" />
              </svg>
            </button> -->

            <!-- Extension Selector -->
            <div class="extension-wrapper">
              <ExtensionSelect
                v-model="selectedExtensionStr"
                class="extension-select"
                :extensions="extensionStrings"
                default-ext=".com"
              />
            </div>

            <!-- Search Button -->
            <button
              @click="handleSearch"
              :disabled="domainStore.isLoading"
              class="search-button"
              title="Search domain"
            >
              <Loader2 v-if="domainStore.isLoading" :size="20" class="animate-spin" />
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none"
               viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>

          <!-- Alerts -->
          <div v-if="invalidAlert" class="alert warning">
        <AlertCircle :size="16" />
        <span>Domain names can only contain letters, numbers, and hyphens.</span>
          </div>
          <div v-if="noSearchInput" class="alert warning">
        <AlertCircle :size="16" />
        <span>Please enter a domain name to search.</span>
          </div>
        </div>

        <!-- EPP Code Input -->
        <div v-if="setRegistrationIntention === 'TransferDomain'" class="epp-container">
          <div class="epp-input-container">
        <label class="epp-label">Authorization (EPP) Code</label>
        <input
          id="eppCodeElement"
          v-model="eppCode"
          class="epp-input"
          :class="{ 'input-error': eppInputError }"
          placeholder="Enter EPP code from your current registrar"
          required
        />
          </div>
          <div v-if="eppInputError" class="alert warning">
        <AlertCircle :size="16" />
        <span>An EPP code is required for domain transfers.</span>
          </div>
        </div>
         

      <!-- Loader -->
      <Loader :is-loading="domainStore.isLoading && !resultsVisible" />

      <!-- Results Section -->
      <div v-if="resultsVisible" class="results-section">
        <div class="results-grid">
          <div class="suggestions-column">
        <DomainSuggestions />
          </div>
          <div class="cart-column">
        <BillingTerm
          :availability="domainStore.availability"
          :searched-domain="domainStore.searchedDomain.split('.')[0]"
          :domain-price="domainStore.domainPrice"
          :extension="'.' + domainStore.searchedDomain.split('.').pop()"
          :register-intention="setRegistrationIntention"
          @action-complete="handleActionComplete"
        />
        <ShoppingCart :showCheckout="canProceed" to="/checkout" class="shopping-cart" continuePosition="top" />
          </div>
        </div>
      </div>

    </div>
  </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { get } from '@/services/api';
import BillingTerm from '@/components/DomainBillingPeriod.vue';
import DomainSuggestions from '@/components/domainSuggestionResults.vue';
import ShoppingCart from '@/components/ShoppingCart.vue';
import Loader from '@/components/Loader.vue';
import { useDomainStore } from '@/store/domainStore';
import { useShoppingCartStore } from '@/store/shoppingCart';
import { useCartTotalStore } from '@/store/cartTotal';
import mainUIBtns from '@/components/ui/mainUIBtns.vue';
import ExtensionSelect from './ExtensionSelect.vue';

import { Globe, Send, KeyRound, Search, AlertCircle, Loader2 } from 'lucide-vue-next';

const router = useRouter();
const domainStore = useDomainStore();
const shoppingCartStore = useShoppingCartStore();
const cartTotalStore = useCartTotalStore();

const searchedDomain = ref('');
const extensionOptions = ref([]);
const selectedExtensionKey = ref('0'); // keep original logic
const setRegistrationIntention = ref('NewDomain');
const eppCode = ref('');

const noSearchInput = ref(false);
const invalidAlert = ref(false);
const eppInputError = ref(false);
const resultsVisible = ref(false);

const selectedExtension = computed(() => {
  const selected = extensionOptions.value.find(opt => opt.key === selectedExtensionKey.value);
  return selected ? selected.label : '.com';
});

// Bridge: ExtensionSelect needs a direct string model; we keep original key logic
const extensionStrings = computed(() => extensionOptions.value.map(o => o.label));

const selectedExtensionStr = computed({
  get() {
    return selectedExtension.value;
  },
  set(val) {
    const match = extensionOptions.value.find(o => o.label === val);
    if (match) selectedExtensionKey.value = match.key;
  }
});

const canProceed = computed(() => shoppingCartStore.hasDomainItems);

const fullDomainName = computed(() => `${searchedDomain.value}${selectedExtension.value}`);

const domainOptions = [
  { label: 'Register a New Domain', value: 'NewDomain', icon: Globe },
  { label: 'Transfer Your Domain', value: 'TransferDomain', icon: Send },
  { label: 'Use Existing Domain', value: 'ExistingDomain', icon: KeyRound },
];

const validateDomainInput = () => {
  invalidAlert.value = false;
  noSearchInput.value = false;
  const invalidChars = /[^a-zA-Z0-9-]/g;
  if (invalidChars.test(searchedDomain.value)) {
    searchedDomain.value = searchedDomain.value.replace(invalidChars, '');
    invalidAlert.value = true;
  }
  if (searchedDomain.value.includes('.')) {
    searchedDomain.value = searchedDomain.value.split('.')[0];
  }
};

const handleSearch = async () => {
  noSearchInput.value = !searchedDomain.value.trim();
  eppInputError.value = setRegistrationIntention.value === 'TransferDomain' && !eppCode.value.trim();
  if (noSearchInput.value || eppInputError.value) return;

  resultsVisible.value = false;
  const payload = {
    intention: setRegistrationIntention.value,
    domain_name: fullDomainName.value,
    billingTerm: 'Annually',
    eppCode: eppCode.value,
  };
  await domainStore.searchDomainAvailability(payload);
  if (!domainStore.error) resultsVisible.value = true;
};

const handleActionComplete = async () => {
  console.log('Action complete can proceed to checkout.');
  // kept for possible future use
};

const fetchExtensions = async () => {
  try {
    const response = await get('api/available-domain-extension-list/');
    extensionOptions.value = response.map((ext, i) => ({ key: String(i), label: ext.extension }));
  } catch (e) {
    console.error('Failed to fetch domain extensions:', e);
    extensionOptions.value = [{ key: '0', label: '.com' }];
  }
};

const clearInput = () => {
  searchedDomain.value = '';
  noSearchInput.value = false;
  invalidAlert.value = false;
  resultsVisible.value = false;
};

onMounted(() => {
  shoppingCartStore.fetchCart();
  fetchExtensions();
});

watch(setRegistrationIntention, () => {
  resultsVisible.value = false;
});
</script>

<style scoped>

.domain-container {
  font-family: 'Google Sans', Roboto, Arial, sans-serif;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

/* Section Titles */
.section-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #2d3748;
  margin-bottom: 1.5rem;
}

/* Radio Options Section */
.radio-section {
  margin-bottom: 2rem;
}

.radio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.5rem;
}

.radio-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 0.5rem; /* reduced from 1.5rem */
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 1rem;
  position: relative;
  min-width: 0;
  min-height: 0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.radio-card:hover {
  border-color: #cbd5e0;
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}

.radio-card-active {
  border-color: #4299e1;
  background-color: #ebf8ff;
  box-shadow: 0 0 0 1px #4299e1;
}

/* Container for the icon and label */
.radio-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem; /* reduced from 0.75rem */
}

/* Styling for the SVG icon */
.radio-icon {
  width: 2rem; /* reduced from 3rem */
  height: 2rem; /* reduced from 3rem */
  color: #374151; /* text-gray-700 */
  transition: color 0.2s ease-in-out;
}

/* Change icon color on active state */
.radio-card-active .radio-icon {
  color: #3B82F6; /* text-blue-500 */
}

/* Styling for the label text */
.radio-card label {
  font-weight: 500;
  color: #374151; /* text-gray-700 */
  font-size: 0.95rem; /* reduced from 1rem */
  cursor: pointer;
}

/* Make the actual radio button invisible but accessible */
.hidden {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

/* Search Section */
.search-section {
  margin-bottom: 2rem;
}

.search-container {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

/* Search Input Wrapper - Mobile-first responsive design */
.search-input-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: white;
  border-radius: 12px;
  border: 2px solid #e2e8f0;
  padding: 1rem;
  transition: all 0.2s ease;
}

.search-input-wrapper:hover {
  border-color: #4299e1;
}

.search-input-wrapper:focus-within {
  border-color: #e2e8f0 !important;
  box-shadow: none !important;
}

/* Search Icon */
.search-icon {
  position: absolute;
  left: 1rem;
  top: 1.25rem;
  color: #a0aec0;
  z-index: 2;
  
}

/* Domain Search Input */
.domain-search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 3rem;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  background: transparent;
  color: #2d3748;
  outline: none;
}

.domain-search-input::placeholder {
  color: #a0aec0;
}

.domain-search-input::focus {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

/* When the Max screen width is 1127px remove the placeholder from .domain-search-input */

@media (max-width: 1127px) {
  .domain-search-input::placeholder {
    color: transparent;
  }
}

/* Clear Button */
.clear-button {
  position: absolute;
  right: 1rem;
  top: 12rem;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  border: none;
  border-radius: 50%;
  color: #c5681c;
  cursor: pointer;
  transition: all 0.15s ease;
  z-index: 2;

}

.clear-button:hover {
  background: #e0e7ff;
  color: #4f46e5;
}

/* Extension Wrapper */
.extension-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
  right: 30%;
  margin-left: 5px !important;
  z-index: 100 !important;
}

.extension-select {
  width: 100%;
  max-width: none;
}

/* Search Button */
.search-button {
    /* move the icon slightly upward */
  width: 100%;
  height: 3rem;

  align-items: center;
  justify-content: center;
  background: linear-gradient(to right, #3182ce, #553c9a);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;

  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.search-button:hover:not(:disabled) {
  background: linear-gradient(to right, #2c5282, #44337a);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);

}

/* Make the icon inside the search button slightly smaller on hover */
.search-button:hover:not(:disabled) svg {
  width: 1.5rem !important;
  height: 1.5rem !important;
  transition: width 0.2s, height 0.2s;
}

/* Flashing border effect around the icon on hover */


.search-button:hover:not(:disabled) svg {
  border-radius: 50%;


}

.search-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Tablet and Desktop Styles */
@media (min-width: 768px) {
  .search-input-wrapper {
    flex-direction: row;
    align-items: center;
    gap: 0;
    padding: 0.5rem;
    border-radius: 50px;

  }


  .search-icon {
    position: absolute;
    left: 1.5rem;
    top: 50%;
    transform: translateY(-50%);
  }

  

  .domain-search-input {
    flex: 1;
    padding: 1rem 1.5rem 1rem 4rem;
    font-size: 1.1rem;
  }

  .clear-button {
    position: absolute;
    right: 12rem;
    top: 50%;
    transform: translateY(-50%);
  }

  .extension-wrapper {
    width: auto;
    position: absolute;
    right: 4rem;
    top: 50%;
    transform: translateY(-50%);
  }

  .extension-select {
    width: auto;
    min-width: 6rem;
    color: white;
  }

  .search-button {
    position: absolute;
    right: 0.5rem;
    top: 50%;
    transform: translateY(-50%);
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
  }
}

/* Large Desktop Styles */
@media (min-width: 1024px) {
  .clear-button {
    right: 12rem;
  }


  .extension-wrapper {
    right: 5rem;
  }
}

/* Alerts */
.alert {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  margin-top: 1rem;
  font-size: 0.875rem;
}

.alert.warning {
  background: #fffaf0;
  color: #c05621;
  border: 1px solid #fed7aa;
}

.alert svg {
  flex-shrink: 0;
}

/* EPP Container */
.epp-container {
  margin-top: 1.5rem;
}

.epp-input-container {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1rem;
}

.epp-label {
  font-size: 0.875rem;
  color: #4a5568;
  font-weight: 500;
}

.epp-input {
  padding: 0.75rem 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  font-size: 1rem;
  transition: border-color 0.2s;
}

.epp-input:focus {
  outline: none;
  border-color: #4299e1;
  box-shadow: 0 0 0 1px #4299e1;
}

.input-error {
  border-color: #e53e3e;
}

/* Results Section */
.results-section {
  margin-top: 1.5rem;
}

.results-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.suggestions-column {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.cart-column {
  background: white;
  border-radius: 0.75rem;
  padding: 1.5rem;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.billing-selector {
  margin-bottom: 1.5rem;
  min-width: 100%;
}

.shopping-cart {
  background: #f7fafc;
  border-radius: 0.5rem;
  padding: 1rem;
}


.suggestions-list {
  animation: fadeIn 0.3s ease-out;
}

.p-button {
  min-height: 45px !important;
}

.main-container{
  min-width: 80vw;
  min-height: 100vh
}

/* Important styles */

/*
 * Styles for the Domain Options radio card section.
 * These are intended to be scoped to a specific component.
 */

/* Main container for the radio options */
.radio-section {
  font-family: 'Inter', sans-serif; /* Using a modern, clean font */
  padding: 2rem 0;
  background-color: #f9fafb; /* A very light gray background */
  border-radius: 0.75rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
}

/* Title for the section */
.section-title {
  text-align: center;
  font-size: 1.5rem; /* 24px */
  font-weight: 600;
  color: #111827; /* text-gray-900 */
  margin-bottom: 1.5rem;
}

/* Grid layout for the radio cards */
.radio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  padding: 0 1.5rem;
}

/* Individual radio card styling */
.radio-card {
  position: relative;
  border: 2px solid #e5e7eb; /* border-gray-200 */
  border-radius: 0.5rem; /* 8px */
  padding: 1rem; /* reduced from 1.5rem */
  text-align: center;
  cursor: pointer;
  background-color: #ffffff;
  transition: all 0.2s ease-in-out;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
  min-width: 0;
  min-height: 0;
}

/* Hover state for the cards */
.radio-card:hover {
  border-color: #9ca3af; /* border-gray-400 */
  transform: translateY(-2px);
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
}

/* Active/selected state for the cards */
.radio-card-active {
  border-color: #3B82F6; /* border-blue-500 */
  background-color: #eff6ff; /* bg-blue-50 */
  transform: translateY(-2px) scale(1.02);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.3);
}

/* Container for the icon and label */
.radio-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem; /* reduced from 0.75rem */
}

/* Styling for the SVG icon */
.radio-icon {
  width: 2rem; /* reduced from 3rem */
  height: 2rem; /* reduced from 3rem */
  color: #374151; /* text-gray-700 */
  transition: color 0.2s ease-in-out;
}

/* Change icon color on active state */
.radio-card-active .radio-icon {
  color: #3B82F6; /* text-blue-500 */
}

/* Styling for the label text */
.radio-card label {
  font-weight: 500;
  color: #374151; /* text-gray-700 */
  font-size: 0.95rem; /* reduced from 1rem */
  cursor: pointer;
}

/* Make the actual radio button invisible but accessible */
.hidden {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}



</style>