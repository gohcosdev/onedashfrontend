<template>
  <div class="flex flex-col sm:flex-row gap-4 mb-6">
    <div class="relative">
      <input
        type="text"
        class="input pl-10"
        placeholder="Search by name or number..."
        v-model="searchQuery"
        @input="emitFilters"
      />
      <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg class="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
        </svg>
      </div>
    </div>

    <div class="flex-1">
      <select 
        class="input appearance-none bg-white"
        v-model="selectedStatus"
        @change="emitFilters"
      >
        <option value="">All statuses</option>
        <option value="paid">Paid</option>
        <option value="pending">Pending</option>
        <option value="overdue">Overdue</option>
      </select>
    </div>

    <div>
      <select 
        class="input appearance-none bg-white"
        v-model="sortBy"
        @change="emitFilters"
      >
        <option value="date-desc">Newest first</option>
        <option value="date-asc">Oldest first</option>
        <option value="amount-desc">Amount (high to low)</option>
        <option value="amount-asc">Amount (low to high)</option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const searchQuery = ref('');
const selectedStatus = ref('');
const sortBy = ref('date-desc');

const emit = defineEmits(['filter']);

const emitFilters = () => {
  emit('filter', {
    search: searchQuery.value,
    status: selectedStatus.value || null,
    sort: sortBy.value
  });
};

// Initial emit
watch(() => {}, { immediate: true, flush: 'post' }, emitFilters);
</script>