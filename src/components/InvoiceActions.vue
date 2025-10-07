<template>
  <div class="flex flex-col sm:flex-row gap-3 w-full justify-center sm:justify-center mb-2">
    <ui-button
      @click="downloadInvoice"
      class="within-utility-component-btn"
      :disabled="isDownloading"
      variant="utility-btn"
    >
      <svg v-if="isDownloading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path class="within-utility-component-btn-icon" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
      </svg>
      <span>{{ isDownloading ? 'Generating...' : 'Download PDF' }}</span>
    </ui-button>
    <ui-button variant="back-btn" @click="navigateTo('/invoices')">Back To Invoices</ui-button>

  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import html2pdf from 'html2pdf.js';
import type { Invoice } from '../types';
import { navigateTo } from '@/services/navigate'
import UiButton from '@/components/ui/Button.vue'
const props = defineProps<{
  invoice: Invoice;
  elementId: string;
}>();

const isDownloading = ref(false);

const downloadInvoice = async () => {
  isDownloading.value = true;
  
  try {
    const element = document.getElementById(props.elementId);
    if (!element) {
      throw new Error('Invoice element not found');
    }
    
    const invoiceNumber = props.invoice.number;
    const filename = `invoice-${invoiceNumber}.pdf`;
    
    const options = {
      margin: 10,
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    await html2pdf().from(element).set(options).save();
  } catch (error) {
    console.error('Error generating PDF:', error);
    // You could add error handling/notification here
  } finally {
    isDownloading.value = false;
  }
};
</script>

<style scoped>

span {
  margin-top: -3px !important;
}
</style>