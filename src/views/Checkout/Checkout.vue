<script setup lang="ts">
import { ref } from 'vue';
import AccountStep from './components/AccountStep.vue';
import AddressStep from './components/AddressStep.vue';
import PaymentStep from './components/PaymentStep.vue';
import Timeline from './components/Timeline.vue';
import ShippingModal from './components/ShippingModal.vue';
import { useCheckoutForm } from './composables/useCheckoutForm';

const {
  currentStep,
  steps,
  formData,
  showShippingModal,
  goToStep,
  validateCurrentStep,
  saveShippingAddress,
  closeShippingModal
} = useCheckoutForm();
</script>

<template>
  <div class="checkout-container">
    <!-- Main Layout -->
    <div class="layout-container">
      <!-- Main Form Content -->
      <div class="form-container">
        <div class="form-card">
          <!-- Step 1: Account Information -->
          <AccountStep 
            v-if="currentStep === 'account'" 
            v-model="formData.account"
            @continue="goToStep('address')"
          />
          
          <!-- Step 2: Billing & Shipping -->
          <AddressStep 
            v-if="currentStep === 'address'" 
            v-model="formData"
            @back="goToStep('account')"
            @continue="goToStep('payment')"
         
          />
          
          <!-- Step 3: Payment Method -->
          <PaymentStep 
            v-if="currentStep === 'payment'" 
            v-model="formData"
            @back="goToStep('address')"
          />
        </div>
      </div>
      
      <!-- Vertical Timeline -->
      <div class="timeline-container">
        <Timeline 
          :steps="steps" 
          :current-step="currentStep" 
          @go-to-step="goToStep" 
        />
      </div>
    </div>
    
    <!-- Shipping Address Modal -->
    <ShippingModal
      v-if="showShippingModal"
      v-model="formData.shipping"
      :countries="countries"
      :states="states"
      @close="closeShippingModal"
      @save="saveShippingAddress"
    />
  </div>
</template>

<style scoped>

.checkout-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
}

.layout-container {
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.form-container {
  flex: 1;
  margin-right: 20px;
}

.timeline-container {
  flex-shrink: 0;
  width: 250px; /* Adjust width as needed */
  position: sticky;
  top: 20px; /* Keeps it towards the top */
}

:root {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.5;
  font-weight: 400;

  color-scheme: light dark;
  color: rgba(0, 0, 0, 0.87);
  background-color: #f6f8fa;

  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

@media (prefers-color-scheme: dark) {
  :root {
    color: rgba(255, 255, 255, 0.87);
    background-color: #1a1a1a;
  }
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

#app {
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.editor-content p {
  margin-bottom: 0.5rem;
}

.editor-content ul,
.editor-content ol {
  padding-left: 1.5rem;
  margin-bottom: 0.5rem;
}

.editor-content ul {
  list-style-type: disc;
}

.editor-content ol {
  list-style-type: decimal;
}

.editor-content a {
  color: #3B82F6;
  text-decoration: underline;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

@media (prefers-color-scheme: dark) {
  ::-webkit-scrollbar-thumb {
    background: #4b5563;
  }
  
  ::-webkit-scrollbar-thumb:hover {
    background: #6b7280;
  }
}



</style>
