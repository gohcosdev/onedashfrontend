<template>
  <div class="billing-container">
    <!-- Availability Message for New Domains -->
    <div
      v-if="availability?.Availability === 'AVAILABLE' && registerIntention === 'NewDomain'"
      class="availability-message available"
    >
      <CheckCircle2 :size="20" stroke-width="2" class="availability-icon" />
      <span class="availability-text">
        Domain <strong>{{ fullDomainName }}</strong> is available!
      </span>
    </div>

    <!-- Message for Unavailable Domains -->
    <div
      v-if="availability?.Availability === 'UNAVAILABLE' && registerIntention === 'NewDomain'"
      class="availability-message unavailable"
    >
      <XCircle :size="20" stroke-width="2" class="availability-icon" />
      <span class="availability-text">
        Sorry, <strong>{{ fullDomainName }}</strong> is not available.
      </span>
    </div>

    <!-- Dynamic Label based on user's intention -->
    <label for="domainBillingTerm" class="billing-label">
      {{ labelText }}
    </label>

    <div class="billing-controls">
      <!-- Term Selector (hidden for existing domains) -->
  <TreeSelect
    v-if="registerIntention !== 'ExistingDomain'"
    v-model="selectedBillingTermKey" :options="billingTermOptions"
    placeholder="Select Term"
    class="billing-tree-select"
    />

      <!-- Main Action Button -->
      <CartBtns
        variant="add-cart"
        v-if="isContinueButtonVisible"
        class="continue-button"
        :disabled="domainStore.isLoading"
        @click="handleContinue"
      >
          <Plus :size="18" class="button-icon" />
        <Loader2 v-if="domainStore.isLoading" :size="18" class="button-icon animate-spin" />
         
        <ShoppingCart v-else :size="18" class="button-icon" />
        
        <span>{{ continueButtonText }}</span>
        
        <span v-if="registerIntention !== 'ExistingDomain' && domainPrice" class="price">
          ${{ domainPrice }}
        </span>
      </CartBtns>
    </div>
    <div v-if="domainStore.error" class="error-message">
      {{ domainStore.error }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useDomainStore } from '@/store/domainStore';
import TreeSelect from '@/components/TreeSelect.vue'
import billingTermOptions from '@/objects/billingTermOptions';
import CartBtns from './ui/CartBtns.vue';
import { Plus, Check, Loader2, SearchX } from 'lucide-vue-next';
// --- Helpers to map billingTerm value <-> key ---
function getKeyFromValue(value) {
  const found = billingTermOptions.find(opt => opt.value === value);
  return found ? found.key : billingTermOptions[0].key;
}

function getValueFromKey(key) {
  const found = billingTermOptions.find(opt => opt.key === key);
  return found ? found.value : billingTermOptions[0].value;
}

// Computed for TreeSelect: binds to key, updates store with value
const selectedBillingTermKey = computed({
  get: () => getKeyFromValue(domainStore.billingTerm),
  set: (key) => {
    const value = getValueFromKey(key);
    domainStore.billingTerm = value;
    handleBillingTermChange();
  }
});

const props = defineProps({
  availability: Object,
  searchedDomain: String,
  domainPrice: String,
  extension: String,
  registerIntention: String,
});

const emit = defineEmits(['action-complete']);

const domainStore = useDomainStore();

// Local state for the selected billing term, defaulting to 'Annually'


const fullDomainName = computed(() => `${props.searchedDomain}${props.extension}`);

// --- Computed Properties for Template Logic ---

const labelText = computed(() => {
  switch (props.registerIntention) {
    case 'ExistingDomain':
      return `Continue with your domain: ${fullDomainName.value}`;
    case 'TransferDomain':
      return 'Choose Transfer Term';
    default:
      return 'Choose Registration Term';
  }
});

const continueButtonText = computed(() => {
  return props.registerIntention === 'ExistingDomain' ? 'Use This Domain' : 'Add to Cart';
});

const isContinueButtonVisible = computed(() => {
  if (domainStore.isLoading) return true; // Always show if loading
  if (props.registerIntention === 'ExistingDomain') return true;
  if (props.registerIntention === 'TransferDomain') return true;
  return props.availability?.Availability === 'AVAILABLE';
});

// --- Main Action Handler ---

/**
 * Handles the click on the continue button.
 * It determines which action to call in the domainStore based on the user's intention.
 */
const handleContinue = async () => {
  const payload = {
    domain_name: fullDomainName.value,
    intention: props.registerIntention,
    billingTerm: domainStore.billingTerm,
  };

  try {
    if (props.registerIntention === 'ExistingDomain') {
      await domainStore.associateExistingDomain(payload);
    } else if (props.registerIntention === 'NewDomain' || props.registerIntention === 'TransferDomain') {
      await domainStore.addDomainToCartAndAssociate(payload);
    }
    
    // If the store action was successful, emit an event to the parent component.
    if (!domainStore.error) {
      emit('action-complete');
    }
  } catch (e) {
    // The store will set its own error state, which the template will display.
    console.error("Action failed in component:", e);
  }
};

const handleBillingTermChange = async() => {
    const payload = {
    domain_name: fullDomainName.value,
    intention: props.registerIntention,
    billingTerm: domainStore.billingTerm,
  };
  await domainStore.searchDomainAvailability(payload);
} 

const selectedBillingTerm = computed({
  get: () => domainStore.billingTerm,
  set: (value) => {
    // When the value changes, update the store directly
    domainStore.billingTerm = value;
    // We still call handleBillingTermChange to re-trigger the search
    handleBillingTermChange();
  }
});

</script>

<style scoped>
.billing-container {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  padding: 24px;
  margin-bottom: 24px;
}

/* Availability Messages */
.availability-message {
  display: flex;
  align-items: center;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 24px;
  font-size: 1rem;
  font-weight: 500;
}

.availability-message.available {
  background: #e8f0fe;
  color: #1a73e8;
  padding: 4px 12px;
  border-radius: 16px;
  font-weight: 500;
}

.availability-message.unavailable {
  background-color: #fce8e6;
  color: #a50e0e;
}

.availability-icon {
  margin-right: 12px;
  flex-shrink: 0;
}

.availability-text {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.availability-text-ext {
  background-color: #1a73e8;
  color: white;
  padding: 2px 8px;
  border-radius: 16px;
  font-size: 0.9em;
  font-weight: 500;
}

/* Billing Label */
.billing-label {
  display: block;
  font-size: 1rem;
  font-weight: 500;
  color: #202124;
  margin-bottom: 16px;
}

/* Billing Controls */
.billing-controls {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.billing-tree-select {
  width: 100%;
}

/* Continue Button */


/* Responsive Design */
@media (min-width: 768px) {
  .billing-controls {
    flex-direction: row;
    align-items: center;
  }

  .billing-tree-select {
    width: 60%;
  }

  .continue-button {
    width: 40%;
  }
}

/* TreeSelect Overrides */
:deep(.p-treeselect) {
  width: 100%;
}

:deep(.p-treeselect-label) {
  padding: 12px 16px;
  font-size: 1rem;
  color: #202124;
}

:deep(.p-treeselect-trigger) {
  background: transparent;
}

:deep(.p-treeselect-panel) {
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border: 1px solid #dadce0;
}

:deep(.p-treeselect-item) {
  padding: 8px 16px;
}

:deep(.p-treeselect-item:hover) {
  background: #f8f9fa;
}

:deep(.p-highlight) {
  background: #e8f0fe;
  color: #1a73e8;
}
</style>
