<script setup lang="ts">
import { useRouter } from 'vue-router';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';

const router = useRouter();

const goBack = () => {
  router.push('/pricing');
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
    <Card class="max-w-md w-full text-center">
      <div class="p-6">
        <div class="w-16 h-16 bg-error-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-error-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        
        <h2 class="text-2xl font-bold text-neutral-900 mb-2">Payment Cancelled</h2>
        <p class="text-neutral-600 mb-6">
          Your payment was cancelled. No charges were made to your account.
        </p>
        
        <button 
          variant="primary"
          @click="goBack"
        >
          Return to Pricing
        </button>
      </div>
    </Card>
  </div>
</template>