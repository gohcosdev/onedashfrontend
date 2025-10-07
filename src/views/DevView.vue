<template>
  <div class="google-style-container">
    <h1 class="google-header">API Request Tester</h1>
    
    <div class="request-section">
      <div class="input-group">
        <label for="endpoint" class="input-label">Endpoint URL</label>
        <div class="input-container">
          <input
            id="endpoint"
            v-model="endpoint"
            type="text"
            placeholder="e.g. frontend-app/data no quotation marks"
            class="google-input"
          />
        </div>
      </div>

      <div class="input-group">
        <label for="method" class="input-label">HTTP Method</label>
        <div class="input-container">
          <select id="method" v-model="method" class="google-select">
            <option value="get">GET</option>
            <option value="post">POST</option>
            <option value="patch">PATCH</option>
          </select>
        </div>
      </div>

      <div class="input-group">
        <label for="requestBody" class="input-label">Request Body (JSON)</label>
        <div class="input-container">
          <textarea
            id="requestBody"
            v-model="requestBody"
            placeholder='{"key": "value"}'
            class="google-textarea"
            rows="4"
          ></textarea>
        </div>
      </div>

      <button @click="showAlert">Testing Alerts</button>

      <button @click="makeRequest" class="google-button" :disabled="isLoading">
        <span v-if="!isLoading">Send Request</span>
        <span v-else class="loading-spinner">Processing...</span>
      </button>
    </div>

    <div v-if="response || error" class="response-section">
      <h2 class="response-header">Response</h2>
      
      <div v-if="error" class="error-response">
        <p class="error-message">{{ error }}</p>
      </div>
      
      <div v-else class="success-response">
        <pre class="response-data">{{ formattedResponse }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { get, post, patch } from '@/services/api';


// Alerts Testing

import { inject } from 'vue';

const swal = inject('$swal'); // Inject the globally registered SweetAlert2 instance

const showAlert = () => {
  swal.fire({
    title: 'Hello Vue 3!',
    text: 'This is a SweetAlert2 message from the Composition API.',
    icon: 'success',
    confirmButtonText: 'Cool',
  });
};



const endpoint = ref('');
const method = ref('get');
const requestBody = ref('');
const response = ref(null);
const error = ref(null);
const isLoading = ref(false);

const formattedResponse = computed(() => {
  try {
    return JSON.stringify(response.value, null, 2);
  } catch {
    return response.value;
  }
});

const makeRequest = async () => {
  if (!endpoint.value) {
    error.value = 'Please enter an endpoint URL';
    return;
  }

  isLoading.value = true;
  error.value = null;
  response.value = null;

  try {
    let requestData = null;
    if (requestBody.value) {
      try {
        requestData = JSON.parse(requestBody.value);
      } catch (e) {
        throw new Error('Invalid JSON in request body');
      }
    }

    let result;
    switch (method.value) {
      case 'get':
        result = await get(endpoint.value);
        break;
      case 'post':
        result = await post(endpoint.value, requestData);
        break;
      case 'patch':
        result = await patch(endpoint.value, requestData);
        break;
      default:
        throw new Error('Unsupported method');
    }

    // Directly assign the response without .data or .json()
    response.value = result;
  } catch (err) {
    error.value = err.message || 'An error occurred during the request';
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped>
.google-style-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px;
  font-family: 'Roboto', 'Arial', sans-serif;
  color: #202124;
}

.google-header {
  font-size: 24px;
  font-weight: 400;
  margin-bottom: 24px;
  color: #1a73e8;
  border-bottom: 1px solid #dadce0;
  padding-bottom: 16px;
}

.request-section {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 1px 2px 0 rgba(60, 64, 67, 0.3), 0 2px 6px 2px rgba(60, 64, 67, 0.15);
  padding: 24px;
  margin-bottom: 24px;
}

.input-group {
  margin-bottom: 20px;
}

.input-label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #5f6368;
}

.input-container {
  position: relative;
}

.google-input,
.google-select,
.google-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #dadce0;
  border-radius: 4px;
  font-size: 14px;
  transition: border 0.2s;
  background-color: #fff;
}

.google-input:focus,
.google-select:focus,
.google-textarea:focus {
  border-color: #1a73e8;
  outline: none;
  box-shadow: 0 0 0 2px #e8f0fe;
}

.google-textarea {
  resize: vertical;
  min-height: 80px;
}

.google-button {
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, box-shadow 0.2s;
}

.google-button:hover {
  background-color: #1765cc;
  box-shadow: 0 1px 2px 0 rgba(60, 64, 67, 0.3), 0 1px 3px 1px rgba(60, 64, 67, 0.15);
}

.google-button:disabled {
  background-color: #e8f0fe;
  color: #9aa0a6;
  cursor: not-allowed;
}

.loading-spinner {
  display: inline-flex;
  align-items: center;
}

.loading-spinner::after {
  content: "";
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-left: 8px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top-color: white;
  animation: spin 1s ease-in-out infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.response-section {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 1px 2px 0 rgba(60, 64, 67, 0.3), 0 2px 6px 2px rgba(60, 64, 67, 0.15);
  padding: 24px;
}

.response-header {
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 16px;
  color: #1a73e8;
}

.response-data {
  background-color: #f8f9fa;
  padding: 16px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.error-response {
  background-color: #fce8e6;
  padding: 16px;
  border-radius: 4px;
  border-left: 4px solid #d93025;
}

.error-message {
  color: #d93025;
  margin: 0;
  font-size: 14px;
}
</style>