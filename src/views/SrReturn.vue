<script setup>
import { onMounted, computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { loadStripe } from "@stripe/stripe-js";
import axios from "axios"; // Or your HTTP client
import SrMessages from "./srMessages.vue";
import { post } from '@/services/api';
const route = useRoute();
const router = useRouter();
const messages = ref([]);
// Extract ONLY the payment_intent_id (no client_secret or pkey in URL)
const clientSecret = ref('');
const makeDefault = ref(false)

const currentRoute = computed(() => {
  return useRoute().query;
});
clientSecret.value = currentRoute.value?.payment_intent_client_secret;
makeDefault.value = currentRoute.value?.make_default === 'true' || false;
const invoice_id = ref(null)

invoice_id.value = currentRoute.value?.invoice_id;

onMounted(async () => {
  if (!clientSecret.value) {
    console.error("No payment_intent_id found in URL");
   // Redirect if missing
    return;
  }


    // 1. Send payment_intent_id to your backend for verification


    // 2. Optional: Confirm with Stripe client-side (only if needed for UI)
    const stripe = await loadStripe("pk_test_51R3OSyIxYDed3ks84F4s0OX904znm32EnUocTgt5XVW2Z60jJS9e0gAXlCJQmZCp3gDMlMDyTEUcJXh41XJCQ8a600hkmFL80Q"); // From env, not URL!
     const {error, paymentIntent} = await stripe.retrievePaymentIntent(
  clientSecret.value,
 );

    
    

   
 if(error) {
     messages.value.push(error.message);
    
  }
    messages.value.push(`Payment ${paymentIntent.status}: ${paymentIntent.id}`)
    messages.value.push(`Payment Method ${paymentIntent.payment_method}`)
   messages.value.push(`Invoice ${invoice_id.value}: ${paymentIntent.id}`)

   const verify = await post(`${import.meta.env.VITE_BACKEND_URI}/payment-providers/api/payment-processors/stripe/verify-payment/${paymentIntent.id}/${invoice_id.value}/`,{
     "processor_name" : "stripe",
    "processor_secret" : paymentIntent.id,
    "payment_intent_id" : paymentIntent.id,
    "invoice_id" : invoice_id.value,
    "make_default" : makeDefault.value
   })
   console.log(verify)
   console.log(paymentIntent)
});
</script>

<template>
  <div class="payment-status">
    <h1>Processing your payment...</h1>
    <p>Please wait while we verify your transaction.</p>
          <sr-messages
        v-if="clientSecret"
        :messages="messages"
      />
  </div>
</template>