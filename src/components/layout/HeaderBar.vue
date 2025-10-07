<script setup lang="ts">
import { ref, computed, } from 'vue';
// 1. Import useRouter
import { useRouter } from 'vue-router';


import HeaderBarActions from '../ui/HeaderBarActions.vue';

// 2. Initialize the router
const route = useRouter().currentRoute;
const cartItemsCount = ref(0);

defineEmits<{
  (e: 'toggle-sidebar'): void
}>();


const pageTitle = computed(() => {
  switch (route.path) {
    case '/':
      return 'Dashboard';
    case '/resources':
      return 'Resource Management';
    case '/hosting':
      return 'Hosting Services';
    case '/domains':
      return 'Domain Management';
    case '/support':
      return 'Support Tickets';
    case '/invoices':
      return 'Invoices';
    case '/pricing':
      return 'Pricing Plans';
    
    case '/domain-register':
      return 'Domain Registration';  
    default:
      return 'Dashboard';
  }
});

</script>

<template>
  <header class="bg-white border-b border-neutral-200 z-10">
    <div class="flex items-center justify-between h-16 px-4 md:px-6">
      <div class="flex items-center">
        <!-- Mobile menu button -->
       
        
        <h1 class="text-xl font-semibold text-neutral-900 to-right">{{ pageTitle }}</h1>
      </div>
      
      <div class="flex items-center space-x-4">
        <!-- Credit Balance Dropdown -->
   

        <!-- Search -->
        <div class="hidden md:block relative">
          <input
            type="text"
            placeholder="Search..."
            class="w-64 rounded-md border-neutral-300 bg-neutral-50 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          <div class="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-400">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
        </div>
        
        <!-- Shopping Cart -->
        <HeaderBarActions :items-count="cartItemsCount" />
        

        <!-- Help -->
        <button class="p-1.5 rounded-full text-neutral-500 hover:bg-neutral-100">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
          </svg>
        </button>

        <!-- User Menu -->
     
      </div>
    </div>
  </header>
</template>

<style scoped>
input {
  outline: none;
}
.to-right{
  margin-left: 400px !important;
}
</style>