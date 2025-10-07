<template>
  <div class="payment-page">
    <div class="payment-grid">
      <section class="payment-panel">
        <div class="panel-inner">
          <header class="panel-header">
            <span class="panel-step">Step 3 · Payment</span>
            <h2>Complete your purchase</h2>
            <p>Choose how you'd like to pay. Your billing details will be shared securely with the selected provider.</p>
            <div v-if="paymentStatus === 'processing'" class="status-chip status-processing">Processing your payment…</div>
            <div v-else-if="paymentStatus === 'success'" class="status-chip status-success">Payment successful! Redirecting…</div>
            <div v-else-if="paymentStatus === 'failed'" class="status-chip status-failed">Payment failed. Try a different method.</div>
          </header>

          <div class="panel-body">
            <Loader :is-loading="stripeLoading" />
            <BasePayment
              :source-type="'checkout'"
              :source-id="basketId"
              :billing-address="billingAddressForStripe"
              :processor="selectedProcessor"
              :paypalPaymentType="paypalPaymentType"
              @paymentSuccess="handlePaymentRedirect"
              @update:processorChange="onProcessorChange"
            />
          </div>

          <footer class="panel-footer">
            <p class="footer-title">We keep your data safe</p>
            <ul class="assurance-list">
              <li>🔒 256-bit SSL encryption</li>
              <li>🛡️ PCI-compliant payment providers</li>
              <li>🤝 Cancel or update anytime</li>
            </ul>
          </footer>
        </div>
      </section>

      <aside class="summary-panel">
        <div class="summary-card">
          <h3>Order summary</h3>
          <Cart
            @checkout-click="handleCheckoutClick"
            :nextActionLink="'/checkout'"
          />
        </div>

        <div class="support-card">
          <h4>Need help?</h4>
          <p>Our billing specialists are standing by. Reach out via chat or email support@7steps.com.</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { Country } from 'country-state-city';
import { usePayment } from '../composables/usePayment';
import Loader from '../../../components/Loader.vue';
import Cart from '../../../components/ShoppingCart.vue';
import BasePayment from '../../Billing/BasePayment.vue';

interface BillingAddress {
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  country: string;
  state: string;
  zipCode: string;
  phone: string;
}

interface CheckoutModel {
  payment: {
    method: string;
    savedPaymentId: string | null;
  };
  billing: BillingAddress;
  shipping: any;
  account: any;
}

const props = defineProps({
  modelValue: {
    type: Object as () => CheckoutModel,
    required: true,
    default: () => ({
      payment: {
        method: 'stripe',
        savedPaymentId: null
      },
      billing: {
        firstName: '',
        lastName: '',
        address1: '',
        address2: '',
        city: '',
        country: '',
        state: '',
        zipCode: '',
        phone: ''
      },
      shipping: {},
      account: {}
    })
  }
});

const emit = defineEmits(['update:modelValue', 'back', 'submit']);

const {
  stripeLoading,
  paymentProcessors,
  paymentContext,
  initializeStripe,
  initializePaypal,
  fetchPaymentMethods,
  fetchPaymentProcessors,
  uninitializePaypal
} = usePayment(props, emit);

const normalizeProcessorName = (value?: string | null) => (value ?? '').toString().replace(/[\s_-]/g, '').toLowerCase();

const paypalPaymentType = ref<'subscription' | 'one_time'>('subscription');
const paymentStatus = ref<'processing' | 'success' | 'failed' | null>(null);
const selectedProcessor = ref('Stripe');
const basketId = ref('current-basket');

const countries = computed(() =>
  Country.getAllCountries().map(country => ({
    name: country.name,
    isoCode: country.isoCode
  }))
);

const billingAddressForStripe = computed(() => {
  const billing = (props.modelValue.billing || {
    firstName: '',
    lastName: '',
    address1: '',
    address2: '',
    city: '',
    country: '',
    state: '',
    zipCode: '',
    phone: ''
  }) as BillingAddress;

  const selectedCountry = countries.value.find(country => country.name === billing.country);
  const countryCode = selectedCountry?.isoCode || 'US';

  return {
    name: `${billing.firstName} ${billing.lastName}`.trim(),
    address: {
      line1: billing.address1 || '',
      line2: billing.address2 || '',
      city: billing.city || '',
      state: billing.state || '',
      postal_code: billing.zipCode || '',
      country: countryCode
    },
    phone: billing.phone || ''
  };
});

const router = useRouter();

const handleCheckoutClick = (link: string) => {
  if (link) {
    router.push(link);
  }
};

const handlePaymentRedirect = () => {
  router.push('/dashboard');
};

const onProcessorChange = (processorName: string) => {
  if (processorName && processorName !== selectedProcessor.value) {
    selectedProcessor.value = processorName;
  }
};

const initializePaymentMethod = async (override?: string) => {
  const processorKey = normalizeProcessorName(override ?? selectedProcessor.value);

  if (processorKey === 'stripe' && paymentContext.value?.stripe) {
    await initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
    return;
  }

  if (processorKey === 'accountbalance') {
    return;
  }

  if (processorKey === 'paypal' && paymentContext.value?.paypal) {
    paypalPaymentType.value = paymentContext.value.paypal?.plan_id ? 'subscription' : 'one_time';
    await uninitializePaypal();
    await initializePaypal(paymentContext.value.paypal, paypalPaymentType.value, {
      type: 'checkout',
      id: basketId.value
    });
  }
};

watch(selectedProcessor, async (newProcessor) => {
  await initializePaymentMethod(newProcessor);
});

watch(
  () => props.modelValue.billing,
  () => {
    if (normalizeProcessorName(selectedProcessor.value) === 'stripe' && paymentContext.value?.stripe) {
      initializeStripe(paymentContext.value.stripe, billingAddressForStripe.value);
    }
  },
  { deep: true }
);

watch(
  () => paymentContext.value,
  (context) => {
    if (context) {
      initializePaymentMethod(selectedProcessor.value);
    }
  }
);

onMounted(async () => {
  await fetchPaymentProcessors();
  await fetchPaymentMethods();

  const available = Array.isArray(paymentProcessors.value) ? paymentProcessors.value : [];
  const preferred = available.find((processor: Record<string, any>) => processor?.is_default) || available[0];
  if (preferred?.name) {
    selectedProcessor.value = preferred.name;
  }

  await initializePaymentMethod(selectedProcessor.value);
});
</script>

<style scoped>
.payment-page {
  min-height: 100vh;
  padding: 48px 24px;
  background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%);
}

.payment-grid {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  gap: 32px;
  grid-template-columns: minmax(0, 1fr) 360px;
}

@media (max-width: 1100px) {
  .payment-grid {
    grid-template-columns: 1fr;
  }
}

.payment-panel {
  display: flex;
}

.panel-inner {
  width: 100%;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: saturate(180%) blur(24px);
  border-radius: 24px;
  box-shadow: 0 32px 80px rgba(15, 23, 42, 0.14);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 32px 32px 0;
}

.panel-step {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6366f1;
}

.panel-step::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #6366f1;
}

.panel-header h2 {
  font-size: 1.875rem;
  font-weight: 700;
  color: #0f172a;
  margin: 12px 0 8px;
}

.panel-header p {
  color: #475569;
  margin: 0;
  max-width: 520px;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  margin-top: 16px;
}

.status-processing {
  background: rgba(250, 204, 21, 0.16);
  color: #b45309;
}

.status-success {
  background: rgba(34, 197, 94, 0.16);
  color: #047857;
}

.status-failed {
  background: rgba(248, 113, 113, 0.18);
  color: #b91c1c;
}

.panel-body {
  position: relative;
  padding: 0 32px 32px;
  flex: 1;
}

.panel-body :deep(#address-element),
.panel-body :deep(#payment-element) {
  border-radius: 18px;
  background: #f8fbff;
  border: 1px solid rgba(99, 102, 241, 0.18);
  padding: 16px;
}

.panel-footer {
  border-top: 1px solid rgba(148, 163, 184, 0.2);
  padding: 24px 32px 32px;
  background: rgba(248, 250, 252, 0.85);
}

.footer-title {
  font-weight: 600;
  font-size: 0.95rem;
  color: #0f172a;
  margin-bottom: 12px;
}

.assurance-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  color: #475569;
  font-size: 0.9rem;
}

.summary-panel {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.summary-card,
.support-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.12);
}

.summary-card h3 {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 16px;
}

.summary-card :deep(.cart-container) {
  max-height: 420px;
  overflow-y: auto;
  padding-right: 4px;
}

.support-card h4 {
  font-size: 1.05rem;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 8px;
}

.support-card p {
  margin: 0;
  color: #475569;
  line-height: 1.55;
  font-size: 0.95rem;
}

@media (max-width: 768px) {
  .payment-page {
    padding: 32px 16px;
  }

  .panel-header {
    padding: 24px 24px 0;
  }

  .panel-body {
    padding: 0 24px 24px;
  }

  .panel-footer {
    padding: 20px 24px 24px;
  }
}
</style>