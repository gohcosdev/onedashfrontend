<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full">
      <!-- Success State -->
      <div v-if="success" class="card p-8 text-center animate-fade-in">
        <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
          <CheckCircle class="h-8 w-8 text-green-600" />
        </div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">
          Account Activated!
        </h2>
        <p class="text-gray-600 mb-6">
          Your account has been successfully activated. You can now log in with your credentials.
        </p>
        <button
          @click="goToLogin"
          class="btn btn-primary w-full"
        >
          Go to Login
        </button>
      </div>

      <!-- Form State -->
      <div v-else class="card p-8">
        <div class="text-center mb-8">
          <h2 class="text-3xl font-bold text-gray-900">
            Welcome!
          </h2>
          <p class="mt-2 text-gray-600">
            Set your password to activate your account
          </p>
        </div>

        <!-- Error Message -->
        <div v-if="error" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <div class="flex">
            <div class="flex-shrink-0">
              <AlertCircle class="h-5 w-5 text-red-400" />
            </div>
            <div class="ml-3">
              <p class="text-sm text-red-800">{{ error }}</p>
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="initialLoading" class="flex flex-col items-center justify-center py-12">
          <Loader2 class="h-8 w-8 text-blue-600 animate-spin mb-4" />
          <p class="text-gray-600">Validating invitation...</p>
        </div>

        <!-- Invalid Token State -->
        <div v-else-if="invalidToken" class="text-center">
          <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
            <XCircle class="h-8 w-8 text-red-600" />
          </div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">
            Invalid or Expired Invitation
          </h3>
          <p class="text-gray-600 mb-6">
            This invitation link is invalid or has expired. Please contact your administrator to resend the invitation.
          </p>
          <button
            @click="goToHome"
            class="btn btn-secondary"
          >
            Go to Home
          </button>
        </div>

        <!-- Password Form -->
        <form v-else @submit.prevent="handleSubmit" class="space-y-6">
          <div>
            <label for="password" class="block text-sm font-medium text-gray-700 mb-1">
              New Password
            </label>
            <input
              id="password"
              v-model="password"
              type="password"
              required
              class="input-field"
              placeholder="Enter a secure password"
              :disabled="loading"
            />
            <p class="mt-1 text-xs text-gray-500">
              Must be at least 8 characters long
            </p>
          </div>

          <div>
            <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              v-model="confirmPassword"
              type="password"
              required
              class="input-field"
              placeholder="Confirm your password"
              :disabled="loading"
            />
          </div>

          <!-- Password Strength Indicator -->
          <div v-if="password" class="space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-gray-600">Password Strength:</span>
              <span :class="passwordStrengthColor">{{ passwordStrengthLabel }}</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div
                class="h-2 rounded-full transition-all duration-300"
                :class="passwordStrengthColor"
                :style="{ width: `${passwordStrength}%` }"
              ></div>
            </div>
          </div>

          <button
            type="submit"
            :disabled="loading || !password || !confirmPassword"
            class="btn btn-primary w-full"
          >
            <Loader2 v-if="loading" class="h-4 w-4 mr-2 animate-spin" />
            Activate Account
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { CheckCircle, AlertCircle, Loader2, XCircle } from 'lucide-vue-next';
import { userApi } from '../api/userApi';

const route = useRoute();
const router = useRouter();

const password = ref('');
const confirmPassword = ref('');
const loading = ref(false);
const initialLoading = ref(true);
const error = ref<string | null>(null);
const success = ref(false);
const invalidToken = ref(false);

const token = computed(() => route.query.token as string);

// Password strength calculation
const passwordStrength = computed(() => {
  if (!password.value) return 0;
  
  let strength = 0;
  
  // Length
  if (password.value.length >= 8) strength += 25;
  if (password.value.length >= 12) strength += 25;
  
  // Complexity
  if (/[a-z]/.test(password.value)) strength += 12.5;
  if (/[A-Z]/.test(password.value)) strength += 12.5;
  if (/[0-9]/.test(password.value)) strength += 12.5;
  if (/[^a-zA-Z0-9]/.test(password.value)) strength += 12.5;
  
  return Math.min(strength, 100);
});

const passwordStrengthLabel = computed(() => {
  if (passwordStrength.value < 25) return 'Weak';
  if (passwordStrength.value < 50) return 'Fair';
  if (passwordStrength.value < 75) return 'Good';
  return 'Strong';
});

const passwordStrengthColor = computed(() => {
  if (passwordStrength.value < 25) return 'bg-red-500 text-red-700';
  if (passwordStrength.value < 50) return 'bg-orange-500 text-orange-700';
  if (passwordStrength.value < 75) return 'bg-yellow-500 text-yellow-700';
  return 'bg-green-500 text-green-700';
});

const validateToken = async () => {
  if (!token.value) {
    invalidToken.value = true;
    initialLoading.value = false;
    return;
  }
  
  // Token exists, allow user to proceed
  initialLoading.value = false;
};

const handleSubmit = async () => {
  error.value = null;
  
  // Validate passwords match
  if (password.value !== confirmPassword.value) {
    error.value = 'Passwords do not match';
    return;
  }
  
  // Validate password length
  if (password.value.length < 8) {
    error.value = 'Password must be at least 8 characters long';
    return;
  }
  
  loading.value = true;
  
  try {
    await userApi.acceptInvitation(token.value, password.value, confirmPassword.value);
    success.value = true;
  } catch (err: any) {
    error.value = err.response?.data?.error || 'Failed to activate account. Please try again.';
  } finally {
    loading.value = false;
  }
};

const goToLogin = () => {
  router.push('/login');
};

const goToHome = () => {
  router.push('/');
};

onMounted(() => {
  validateToken();
});
</script>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.5s ease-in-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card {
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
}

.input-field {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  transition: all 0.15s ease-in-out;
}

.input-field:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.input-field:disabled {
  background-color: #f3f4f6;
  cursor: not-allowed;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  border-radius: 0.375rem;
  transition: all 0.15s ease-in-out;
  cursor: pointer;
  border: none;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background-color: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #2563eb;
}

.btn-secondary {
  background-color: #6b7280;
  color: white;
}

.btn-secondary:hover:not(:disabled) {
  background-color: #4b5563;
}
</style>
