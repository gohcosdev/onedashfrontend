<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import Card from '../components/ui/Card.vue';
import Button from '../components/ui/Button.vue';

const router = useRouter();

const goToDashboard = () => {
  router.push('/');
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
    <Card class="max-w-md w-full text-center">
      <div class="p-6">
        <div class="w-16 h-16 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-success-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h2 class="text-2xl font-bold text-neutral-900 mb-2">Payment Successful!</h2>
        <p class="text-neutral-600 mb-6">
          Thank you for your purchase. Your payment has been processed successfully.
        </p>
        
        <button 
          variant="primary"
          @click="goToDashboard"
        >
          Go to Dashboard
        </button>
      </div>
    </Card>
  </div>
</template>