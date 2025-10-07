import { ref, onUnmounted, Ref } from 'vue';
import { get, post } from '@/services/api';
import { loadStripe, Stripe, StripeElements } from '@stripe/stripe-js';
import { loadScript, PayPalScriptOptions } from "@paypal/paypal-js";
import  router  from "@/router"
import { Country, State } from 'country-state-city';
const error = ref<string | null>(null);
const reservedContext = ref<any>(null);
// --- TYPE DEFINITIONS ---

interface Invoice {
  id: number | string;
  number: number | string;
  total_amount: string;
  currency: string;
}

interface StripeContext {
  publishable_key: string;
  client_secret: string;
}

interface PayPalContext {
  client_id: string;
  plan_id?: string;
  paypal_plan_id?: string;
  order_id?: string;
  one_time_order_id?: string;
  approval_url?: string; // When present, redirect user for approval instead of rendering buttons
}

interface AccountBalanceContext {
  success: boolean;
  available_balance: string;
  required_amount: string;
  has_sufficient_balance: boolean;
  account_id?: number;
  error?: string;
}

interface PaymentContext {
  stripe?: StripeContext;
  paypal?: PayPalContext;
  account_balance?: AccountBalanceContext;
  invoice?: Invoice;
}

const ACCOUNT_BALANCE_CACHE_MS = 10000;
let cachedAccountBalance: AccountBalanceContext | null = null;
let cachedAccountBalanceTimestamp = 0;
let accountBalanceRequest: Promise<AccountBalanceContext | null> | null = null;

// --- COMPOSABLE ---

export const usePayment = (props?: any, emit?: any) => {
  // --- STATE REFS ---
  const stripe = ref<Stripe | null>(null);
  const elements = ref<StripeElements | null>(null);
  const stripeLoading = ref(false);
  const stripeError = ref<string | null>(null);
  const loading = ref(false);
  
  const paymentMethods = ref<any[]>([]);
  const paymentProcessors = ref<any[]>([]);
  const paymentContext = ref<PaymentContext | null>(null);
  const accountBalanceInfo = ref<any>(null);

  const showNewCardForm = ref(false);
  const selectedPaymentMethod = ref<string | null>(null);
  const selectedProcessor = ref<string | null>(null);
  let addressElementInstance: any = null; // Add this variable

  // --- PRIVATE UTILITY FUNCTIONS ---

  const uninitializeStripe = () => {
    // Destroy the address element instance properly
    if (addressElementInstance) {
      addressElementInstance.destroy();
      addressElementInstance = null;
    }
    
    const paymentElementContainer = document.getElementById('payment-element');
    if (paymentElementContainer) paymentElementContainer.innerHTML = "";
    const addressElementContainer = document.getElementById('address-element');
    if (addressElementContainer) addressElementContainer.innerHTML = "";
    stripe.value = null;
    elements.value = null;
  };

  const uninitializePaypal = () => {
    const paypalContainer = document.getElementById("paypal-button-container");
    if (paypalContainer) paypalContainer.innerHTML = "";
  };

  // --- CORE WORKFLOW METHODS ---

  /**
   * STEP 1: PREPARE
   * Fetches payment context from the backend. Can be for a basket (default)
   * or a specific invoice if a payload is provided.
   * @param payload - Optional object, e.g., { invoice_number: '123' }
   */
  const prepareCheckout = async (payload?: { invoice_number?: string | number }) => {
    stripeLoading.value = true;
    stripeError.value = null;
    try {
      // *** FIX: Pass the payload to the post request ***
      uninitializePaypal();
      //uninitializeStripe();
      const context = await post<PaymentContext>("api/payment/prepare-payment-context/", payload || {});
      console.log("Payment context prepared:", context);  
      paymentContext.value = context;
      reservedContext.value = context; // Store in reservedContext


      return context;
    } catch (error: any) {
      console.error("Error preparing checkout:", error);
      stripeError.value = error.response?.data?.error || error.response?.data?.detail || 'Failed to load payment details. Please refresh the page.';
    } finally {
      stripeLoading.value = false;
    }
  };

  /**
   * STEP 2: SUBMIT ORDER
   * Creates the "Pending" order on the backend before confirming payment.
   * @returns The order number if successful, otherwise null.
   */
const handleOrderSubmission = async (): Promise<string | null> => {
  stripeLoading.value = true;
  try {
    const response = await post('api/payment/submit-order-for-payment/');
    console.log('Full Order Response:', response);
    
    // Handle both possible response formats
    const orderNumber = response.order_number || response.orderNumber;
    console.log(`Extracted Order Number: ${orderNumber} (type: ${typeof orderNumber})`);
    
    // Accept both string and number types, but ensure it's not null/undefined
    if (orderNumber === null || orderNumber === undefined) {
      console.error('No order number received:', orderNumber);
      stripeError.value = "No order number received from server";
      return null;
    }
    
    // Convert to string for consistency
    const orderNumberString = String(orderNumber);
    console.log(`Converted Order Number: ${orderNumberString}`);
    
    return orderNumberString;
  } catch (error: any) {
    console.error('Order submission error:', error);
    stripeError.value = error.response?.data?.detail || "Order submission failed";
    return null;
  } finally {
    stripeLoading.value = false;
  }
};

// unified Initialization 

  const initializePayment = async (source: { type: 'invoice' | 'checkout', id: string | number }) => {
    loading.value = true;
    error.value = null;
    
    try {
      // Clear previous payment UIs
      uninitializeStripe();
      uninitializePaypal();

      // Prepare context based on source type
      const payload = source.type === 'invoice' 
        ? { invoice_number: source.id }
        : {};
      
      const context = await prepareCheckout(payload);
      paymentContext.value = context;

      // Initialize the selected processor
          if (selectedProcessor.value === 'stripe' && context.stripe) {
        await initializeStripe(context.stripe);
      } else if (selectedProcessor.value === 'paypal' && context.paypal) {
        // Smart PayPal payment type detection
        // Prioritize subscription if paypal_plan_id exists, fallback to plan_id
        const hasSubscriptionPlan = context.paypal.paypal_plan_id || context.paypal.plan_id;
        const paymentType = hasSubscriptionPlan ? 'subscription' : 'one_time';
        
        console.log('PayPal payment type determination:', {
          paypal_plan_id: context.paypal.paypal_plan_id,
          plan_id: context.paypal.plan_id,
          determined_type: paymentType
        });
            // If server provided an approval_url (e.g., subscription revise), do not render PayPal buttons here.
            if (!context.paypal.approval_url) {
              await initializePaypal(context.paypal, paymentType, source);
            }
        
        await initializePaypal(
          context.paypal,
          paymentType,
          source // Pass the source through
        );
      } else if (selectedProcessor.value === 'account_balance' && context.account_balance) {
        // Account balance doesn't need external initialization
        console.log('Account balance payment selected:', context.account_balance);
      }

      return context;
    } catch (err: any) {
      error.value = err.message || "Payment initialization failed";
      throw err;
    } finally {
      loading.value = false;
    }
  };
  // --- PROCESSOR-SPECIFIC METHODS ---

  /**
   * Renders the Stripe UI using pre-fetched context.
   * @param stripeContext - The Stripe-specific data from the `prepareCheckout` call.
   */


  /**
   * Confirms the payment with Stripe after the order has been submitted.
   * @returns An object indicating success/error and the paymentIntent.
   */

  const initializeStripe = async (stripeContext?: StripeContext, billingAddress?: any) => {
    if (!stripeContext?.publishable_key || !stripeContext?.client_secret) {
      stripeError.value = "Stripe configuration is missing. Cannot initialize payment form.";
      return;
    }
    
    stripeLoading.value = true;
    try {
      stripe.value = await loadStripe(stripeContext.publishable_key);
      if (!stripe.value) throw new Error('Stripe.js failed to load.');

      elements.value = stripe.value.elements({ clientSecret: stripeContext.client_secret });

      // Clean up existing address element if any
      if (addressElementInstance) {
        try {
          addressElementInstance.destroy();
        } catch (e) {
          console.warn('Error destroying existing address element:', e);
        }
        addressElementInstance = null;
      }

      // --- 1. Always create and mount Address Element with default values (will be hidden) ---
      const addressElementContainer = document.getElementById('address-element');
      if (addressElementContainer && elements.value) {
        let addressDefaults = {};
        
        if (billingAddress && (billingAddress.name || billingAddress.address)) {
          // If billingAddress is already in the correct Stripe format
          if (billingAddress.address && billingAddress.name !== undefined) {
            addressDefaults = {
              name: billingAddress.name || '',
              address: {
                line1: billingAddress.address.line1 || '',
                line2: billingAddress.address.line2 || '',
                city: billingAddress.address.city || '',
                state: billingAddress.address.state || '',
                postal_code: billingAddress.address.postal_code || '',
                country: billingAddress.address.country || 'US',
              }
            };
          } else {
            // Legacy format - convert from old structure
            const countryObj = Country.getAllCountries().find(c => c.name === billingAddress.country);
            const countryCode = countryObj ? countryObj.isoCode : 'US';
            
            let stateCode = billingAddress.state;
            if (countryCode && billingAddress.state) {
                const stateObj = State.getStatesOfCountry(countryCode)?.find(s => s.name === billingAddress.state);
                stateCode = stateObj ? stateObj.isoCode : billingAddress.state;
            }

            addressDefaults = {
              name: `${billingAddress.firstName || ''} ${billingAddress.lastName || ''}`.trim(),
              address: {
                line1: billingAddress.address1 || '',
                line2: billingAddress.address2 || '',
                city: billingAddress.city || '',
                state: stateCode || '',
                postal_code: billingAddress.zipCode || '',
                country: countryCode,
              }
            };
          }
        } else {
          // Provide minimal defaults if no billing address
          addressDefaults = {
            name: '',
            address: {
              line1: '',
              line2: '',
              city: '',
              state: '',
              postal_code: '',
              country: 'US',
            }
          };
        }

        try {
          addressElementInstance = elements.value.create('address', {
            mode: 'billing',
            defaultValues: addressDefaults
          });
          addressElementInstance.mount('#address-element');
        } catch (addressError) {
          console.warn('Failed to create address element:', addressError);
          // Continue without address element
        }
      }

      // --- 2. Create and mount Payment Element ---
      const paymentElementContainer = document.getElementById('payment-element');
      if (!paymentElementContainer) {
        throw new Error('Payment element container not found in DOM. Ensure #payment-element exists.');
      }
      
      try {
        const paymentElement = elements.value.create('payment', {
          layout: 'tabs',
        });
        paymentElement.mount('#payment-element');
      } catch (paymentError) {
        console.error('Failed to create payment element:', paymentError);
        throw paymentError;
      }

    } catch (err: any) {
      console.error("Stripe initialization error:", err);
      stripeError.value = 'Failed to load the credit card form.';
    } finally {
      stripeLoading.value = false;
    }
  };

  /**
   * Confirms the payment with Stripe after the order has been submitted.
   * @returns An object indicating success or error.
   */

  /**
   * Renders the PayPal buttons using pre-fetched context.
   * @param paypalContext - The PayPal-specific data from the `prepareCheckout` call.
   * @param paymentType - Whether this is a 'one_time' payment or a 'subscription'.
   */

  /**
 * Notifies the backend to verify a payment for an INVOICE.
 * The backend will create the Oscar order.
 */
const verifyInvoicePayment = async (
  processorName: string, 
  verificationData: object, 
  invoiceNumber?: string
) => {
  stripeLoading.value = true;
  stripeError.value = null;
  
  try {
    await post('api/payment/verify-payment/', {
      invoice_number: invoiceNumber,
      processor_name: processorName,
      ...verificationData
    });
    
  } catch (error: any) {
    stripeError.value = error.response?.data?.detail || `Failed to verify ${processorName} payment.`;
    throw error; // Re-throw for handling in calling component
  } finally {
    stripeLoading.value = false;
  }
};
 

const initializePaypal = async (

    
    context: PayPalContext,
    paymentType: 'subscription' | 'one_time',
    source: { type: 'invoice' | 'checkout', id: string | number }
  ) => {
    console.log('PayPal initialization context:', {
      paymentType,
      context,
      source,
      hasPaypalPlanId: !!context.paypal_plan_id,
      hasPlanId: !!context.plan_id,
      hasOrderId: !!context.order_id,
      hasOneTimeOrderId: !!context.one_time_order_id
    });
    
    if (!context.client_id) {
      throw new Error("PayPal client ID is missing from configuration.");
    }
      console.log('Running initializePaypal from usePayment.ts Line 265 with Source',source)
    // *** FIX: Variable to hold the Oscar Order Number across PayPal callbacks ***
    let oscarOrderNumber: string | null = null;

    try {
      const paypal = await loadScript({
        clientId: context.client_id,
        vault: paymentType === 'subscription', // vault should be true for subscriptions
        components: 'buttons',
        intent: paymentType === 'one_time' ? 'capture' : undefined
      });

      const container = document.getElementById('paypal-button-container');
      if (!container) {
        console.error("PayPal button container not found in the DOM.");
        return;
      }
      container.innerHTML = ''; // Clear previous buttons

      const buttonOptions: any = {
        style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal' },
        onError: (err: any) => {
          console.error("PayPal Button Error:", err);
          error.value = "An error occurred with PayPal. Please try again.";
        }
      };

      // --- DEFINE SHARED LOGIC ---
      const createOscarOrderIfNeeded = async () => {
          if (source.type === 'checkout') {
              oscarOrderNumber = await handleOrderSubmission();
              if (!oscarOrderNumber) {
                  throw new Error("Failed to create an order on our server before proceeding with PayPal.");
              }
          }
      };

      // --- CONFIGURE FOR SUBSCRIPTION OR ONE-TIME PAYMENT ---
      if (paymentType === 'subscription') {
        // Prioritize paypal_plan_id over plan_id for subscription payments
        const planId = context.paypal_plan_id || context.plan_id;
        
        if (!planId) {
          throw new Error("Subscription payment requested but no PayPal plan ID found in context.");
        }
        
        console.log('Using PayPal plan ID for subscription:', planId);
        
        // --- SUBSCRIPTION LOGIC ---
        buttonOptions.createSubscription = async (data: any, actions: any) => {
          await createOscarOrderIfNeeded();
          console.log(`Creating PayPal subscription. Oscar number: ${oscarOrderNumber}. Plan ID: ${planId}`);
          return actions.subscription.create({ 'plan_id': planId });
        };

        buttonOptions.onApprove = async (data: any) => {
          console.log("PayPal subscription approved:", data);
          const orderOrInvoiceId = source.type === 'checkout' ? oscarOrderNumber : source.id;
          if (!orderOrInvoiceId) {
            console.error("Oscar order/invoice ID not available for verification.");
            // error.value = "Could not verify payment: missing internal order reference.";
            return;
          }
          
          // Prepare payment data - include both subscription ID and order ID if available
          const paymentData: any = {
            paypal_subscription_id: data.subscriptionID,
          };
          
          // Some PayPal subscriptions also return an order ID for setup fees or initial payments
          if (data.orderID) {
            paymentData.paypal_order_id = data.orderID;
            console.log("PayPal subscription also includes order ID:", data.orderID);
          }
          
          const result = await verifyPayment({
            processor_name: 'paypal',
            source_type: source.type,
            source_id: source.id,
            payment_data: paymentData,
            [source.type === 'checkout' ? 'order_number' : 'invoice_number']: orderOrInvoiceId.toString()
          });
          if (result) {
            router.push('/dashboard')
          }          
        };

      } else {
        // --- ONE-TIME PAYMENT LOGIC ---
        if (!context.order_id && !context.one_time_order_id) {
          throw new Error("One-time payment requested but no PayPal order ID found in context.");
        }
        
        const orderId = context.order_id || context.one_time_order_id;
        console.log('Using PayPal order ID for one-time payment:', orderId);
        
        buttonOptions.createOrder = async () => {
          await createOscarOrderIfNeeded();
          console.log(`Creating PayPal order. Oscar number: ${oscarOrderNumber}. PayPal ID: ${orderId}`);
          // The PayPal order was already created on the backend, we just return its ID.
          return orderId;
        };

        buttonOptions.onApprove = async (data: any) => {
          console.log("PayPal order approved:", data);
          // For checkout, we use the stored Oscar order number. For invoice, we use the invoice ID.
          const orderOrInvoiceId = source.type === 'checkout' ? oscarOrderNumber : source.id;
          if (!orderOrInvoiceId) {
            console.error("Oscar order/invoice ID not available for verification.");
            // error.value = "Could not verify payment: missing internal order reference.";
            return;
          }
          const result = await verifyPayment({
            processor_name: 'paypal',
            source_type: source.type,
            source_id: source.id,
            payment_data: {
              paypal_order_id: data.orderID,
            },
            [source.type === 'checkout' ? 'order_number' : 'invoice_number']: orderOrInvoiceId.toString()
          });
          if (result){
            router.push('/dashboard')
          }
        };
      }

      // Render the buttons
      if (paypal && paypal.Buttons) {
        paypal.Buttons(buttonOptions).render('#paypal-button-container');
      }

    } catch (err: any) {
      console.error("Failed to initialize PayPal:", err);
      error.value = err.message || "Failed to load PayPal buttons.";
      throw err;
    }
  };
  // --- STATIC DATA FETCHING ---

 const fetchPaymentMethods = async () => {
    try {
      const response = await get('api/payment/payment-methods/');
      paymentMethods.value = response;
      console.log('Payment methods fetched:', response);
      if (response.length > 0) {
        selectedPaymentMethod.value = response.find(m => m.default)?.id || response[0].id;
      }
    } catch (err) {
      console.error('Failed to load payment methods:', err);
    }
  };
const fetchPaymentProcessors = async () => {
  try {
    const response = await get('api/payment/payment-processors/');
    console.log('Raw API response:', response);
    paymentProcessors.value = response;
    console.log('Payment processors after assignment:', paymentProcessors.value);
  } catch (error) {
    console.error('Error fetching payment processors:', error);
  }
};

  const fetchAccountBalanceInfo = async (force = false) => {
    const now = Date.now();

    if (!force && cachedAccountBalance && now - cachedAccountBalanceTimestamp < ACCOUNT_BALANCE_CACHE_MS) {
      accountBalanceInfo.value = cachedAccountBalance;
      return cachedAccountBalance;
    }

    if (accountBalanceRequest) {
      return accountBalanceRequest;
    }

    accountBalanceRequest = (async () => {
      try {
        const response = await get('api/account/balance/');
        accountBalanceInfo.value = response;
        cachedAccountBalance = response;
        cachedAccountBalanceTimestamp = Date.now();
        console.log('Account balance info fetched:', accountBalanceInfo.value);
        return response;
      } catch (error) {
        console.error('Error fetching account balance info:', error);
        return null;
      } finally {
        accountBalanceRequest = null;
      }
    })();

    return accountBalanceRequest;
  };

  const invalidateAccountBalanceCache = () => {
    cachedAccountBalance = null;
    cachedAccountBalanceTimestamp = 0;
  };

  const selectSavedPayment = async (paymentId: string) => {
    try {
      selectedPaymentMethod.value = paymentId;

    } catch (err) {
      console.error('Failed to select saved payment method:', err);
    }
  };

  const setDefaultPaymentMethod = async (paymentId: string) => {
    try {
      const response = await post(
        `api/payment/payment-methods/${paymentId}/set-default/`,
        { set_default: true }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to set default payment method');
      }
      return response;
    } catch (err) {
      console.error('API Error:', err);
      throw err;
    }
  };
const submitStripePayment = async (
  orderNumber?: string,
  invoiceNumber?: string
): Promise<{ success: boolean; error?: string }> => {
  if (!stripe.value || !elements.value) {
    return { success: false, error: 'Stripe is not initialized' };
  }

  try {
    const { error, paymentIntent } = await stripe.value.confirmPayment({
      elements: elements.value,
      redirect: 'if_required',
      confirmParams: {
        return_url: window.location.origin + '/payment/complete',
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (paymentIntent?.status === 'succeeded') {
      const source_type: 'invoice' | 'checkout' = invoiceNumber ? 'invoice' : 'checkout';
      const source_id = invoiceNumber || orderNumber;
      
      if (!source_id) {
        return { success: false, error: 'Missing order or invoice number' };
      }

      const verificationPayload = {
        processor_name: 'stripe',
        source_type: source_type,
        source_id: source_id.toString(),
        payment_data: {
          payment_intent_id: paymentIntent.id,
        },
        // Legacy fields
        ...(orderNumber && { order_number: orderNumber.toString() }),
        ...(invoiceNumber && { invoice_number: invoiceNumber.toString() }),
      };

      await verifyPayment(verificationPayload);

      return { success: true };
    }

    return { success: false, error: 'Payment not completed' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Payment failed' };
  }
};

const submitAccountBalancePayment = async (
  orderNumber?: string,
  invoiceNumber?: string
): Promise<{ success: boolean; error?: string }> => {
  try {
    console.log('submitAccountBalancePayment called with:', { orderNumber, invoiceNumber });
    
    const source_type: 'invoice' | 'checkout' = invoiceNumber ? 'invoice' : 'checkout';
    const source_id = invoiceNumber || orderNumber;
    
    console.log('Determined source:', { source_type, source_id });
    
    if (!source_id) {
      return { success: false, error: 'Missing order or invoice number' };
    }

    // Validate that source_id is a string or number, not an object
    if (typeof source_id === 'object') {
      console.error('source_id is an object, not a string/number:', source_id);
      return { success: false, error: 'Invalid source ID format' };
    }

    // Get account balance context to validate before processing
    const context = paymentContext.value?.account_balance;
    if (!context?.has_sufficient_balance) {
      return { 
        success: false, 
        error: `Insufficient account balance. Available: $${context?.available_balance}, Required: $${context?.required_amount}` 
      };
    }

    const verificationPayload = {
      processor_name: 'account_balance',
      source_type: source_type,
      source_id: String(source_id), // Ensure it's a string
      payment_data: {
        account_id: context.account_id,
        amount: String(context.required_amount) // Ensure it's a string
      },
      // Legacy fields - ensure they're strings
      ...(orderNumber && { order_number: String(orderNumber) }),
      ...(invoiceNumber && { invoice_number: String(invoiceNumber) }),
    };

    console.log('Verification payload:', verificationPayload);

    await verifyPayment(verificationPayload);
    
    return { success: true };
  } catch (error: any) {
    console.error('Account balance payment error:', error);
    return { success: false, error: error.message || 'Account balance payment failed' };
  }
};


// Unified verification
const verifyPayment = async (data: {
  processor_name: string;
  source_type: 'checkout' | 'invoice';
  source_id: string | number;
  payment_data: {
    payment_intent_id?: string;
    paypal_order_id?: string;
    paypal_subscription_id?: string;
    account_id?: number;
    amount?: string;
  };
  order_number?: string;
  invoice_number?: string;
}) => {
  try {
    await post('api/payment/verify-payment/', data);
  
    return true;
  } catch (err) {
    console.log(err)
    return false;
  }
};

// Service upgrade/downgrade functionality
const initiateServiceUpgrade = async (serviceId: string | number, upgradePlanId: string | number) => {
  try {
    loading.value = true;
    error.value = null;
    
    const response = await post(`api/services/${serviceId}/upgrade/`, {
      new_plan_id: upgradePlanId,
      return_url: `${window.location.origin}/dashboard/services?upgrade_success=true`,
      cancel_url: `${window.location.origin}/dashboard/services?upgrade_cancelled=true`
    });
    
    return response;
  } catch (err: any) {
    error.value = err.response?.data?.error || err.message || "Service upgrade failed";
    throw err;
  } finally {
    loading.value = false;
  }
};

const handleApprovalUrl = (approvalUrl: string) => {
  // Redirect user to PayPal for approval
  window.location.href = approvalUrl;
};

  // --- LIFECYCLE ---

  onUnmounted(() => {
    uninitializeStripe();
    uninitializePaypal();
  });

  // --- EXPORTS ---
  
  return {
    initializePayment,
    // State
    stripeLoading,
    stripeError,
    paymentMethods,
    paymentProcessors,
    paymentContext,
    accountBalanceInfo,
    showNewCardForm,
    selectedPaymentMethod,
    selectedProcessor,
    loading,
    error,

    // Core Methods
    prepareCheckout,
    handleOrderSubmission,
    // Processor Methods
    initializeStripe,
    submitStripePayment,
    submitAccountBalancePayment,
    initializePaypal,
    // Utility Methods
    fetchPaymentMethods,
    fetchPaymentProcessors,
    fetchAccountBalanceInfo,
  invalidateAccountBalanceCache,
    setDefaultPaymentMethod,
    selectSavedPayment,
    uninitializeStripe,
    uninitializePaypal,
    verifyPayment,
    verifyInvoicePayment,
    reservedContext,
    // Service upgrade methods
    initiateServiceUpgrade,
    handleApprovalUrl
  };
};