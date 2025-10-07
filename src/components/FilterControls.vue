<template>
  <div class="filter-controls">
    <div class="filter-section">
      <div class="filter-buttons">
        <button 
          v-for="filter in filters" 
          :key="filter.value"
          @click="$emit('filter-change', filter.value)" 
          :class="['filter-btn', { active: activeFilter === filter.value }]"
        >
          <component :is="filter.icon" class="filter-icon" />
          {{ filter.label }}
          <span v-if="filter.count !== undefined" class="filter-count">{{ filter.count }}</span>
        </button>
      </div>
    </div>

    <div class="search-section">
      <div class="search-container">
        <SearchIcon class="search-icon" />
        <input 
          :value="searchQuery"
          @input="$emit('search-change', $event.target.value)"
          type="text" 
          placeholder="Search products, domains, or IDs..." 
          class="search-input" 
        />
        <button 
          v-if="searchQuery" 
          @click="$emit('search-change', '')"
          class="clear-search"
        >
          <XMarkIcon />
        </button>
      </div>
    </div>
  </div>

  <!-- Active filters -->
  <div v-if="hasActiveFilters" class="active-filters">
    <span class="filters-label">Active filters:</span>
    
    <div class="filter-tags">
      <div v-if="activeFilter !== 'all'" class="filter-tag">
        Status: {{ getFilterLabel(activeFilter) }}
        <button @click="$emit('filter-change', 'all')" class="tag-remove">
          <XMarkIcon />
        </button>
      </div>
      
      <div v-if="searchQuery" class="filter-tag">
        Search: "{{ searchQuery }}"
        <button @click="$emit('search-change', '')" class="tag-remove">
          <XMarkIcon />
        </button>
      </div>
    </div>

    <button 
      @click="clearAllFilters" 
      class="clear-all-btn"
    >
      Clear all filters
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import SearchIcon from '../icons/SearchIcon.vue';
import XMarkIcon from '../icons/XMarkIcon.vue';
import CheckCircleIcon from '../icons/CheckCircleIcon.vue';
import ClockIcon from '../icons/ClockIcon.vue';
import ExclamationTriangleIcon from '../icons/ExclamationTriangleIcon.vue';
import DocumentIcon from '../icons/DocumentIcon.vue';
import Squares2x2Icon from '../icons/Squares2x2Icon.vue';

interface Props {
  activeFilter: string;
  searchQuery: string;
  productCounts: {
    all: number;
    active: number;
    pending: number;
    suspended: number;
    draft: number;
  };
}

const props = defineProps<Props>();

defineEmits<{
  'filter-change': [value: string];
  'search-change': [value: string];
}>();

const filters = computed(() => [
  { value: 'all', label: 'All', icon: Squares2x2Icon, count: props.productCounts.all },
  { value: 'active', label: 'Active', icon: CheckCircleIcon, count: props.productCounts.active },
  { value: 'pending', label: 'Pending', icon: ClockIcon, count: props.productCounts.pending },

]);

const hasActiveFilters = computed(() => {
  return props.activeFilter !== 'all' || props.searchQuery !== '';
});

const getFilterLabel = (value: string) => {
  const filter = filters.value.find(f => f.value === value);
  return filter ? filter.label : value;
};

const clearAllFilters = () => {
  if (props.activeFilter !== 'all') {
    $emit('filter-change', 'all');
  }
  if (props.searchQuery) {
    $emit('search-change', '');
  }
};
</script>

<style scoped>
.filter-controls {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 16px;
}

@media (min-width: 768px) {
  .filter-controls {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
}

.filter-section {
  flex: 1;
}

.filter-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-btn {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
  gap: 8px;
}

.filter-btn:hover {
  background-color: #f1f5f9;
  border-color: #cbd5e1;
}

.filter-btn.active {
  background-color: #4285f4;
  color: white;
  border-color: #4285f4;
  box-shadow: 0 2px 4px rgba(66, 133, 244, 0.2);
}

.filter-icon {
  width: 16px;
  height: 16px;
}

.filter-count {
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  padding: 2px 6px;
  font-size: 12px;
  font-weight: 600;
  min-width: 18px;
  text-align: center;
}

.filter-btn:not(.active) .filter-count {
  background-color: #e2e8f0;
  color: #64748b;
}

.search-section {
  flex: 0 0 300px;
}

.search-container {
  position: relative;
  width: 100%;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 18px;
  height: 18px;
  color: #64748b;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 10px 16px 10px 44px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  font-size: 14px;
  background-color: white;
  transition: all 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: #4285f4;
  box-shadow: 0 0 0 3px rgba(66, 133, 244, 0.1);
}

.clear-search {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background-color: #f8fafc;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  transition: all 0.2s ease;
}

.clear-search:hover {
  background-color: #f1f5f9;
  color: #475569;
}

.clear-search :deep(svg) {
  width: 14px;
  height: 14px;
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background-color: #f8fafc;
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 13px;
}

.filters-label {
  font-weight: 600;
  color: #475569;
}

.filter-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-tag {
  display: inline-flex;
  align-items: center;
  background-color: white;
  color: #4285f4;
  border: 1px solid #e0f2fe;
  border-radius: 16px;
  padding: 4px 8px 4px 12px;
  font-size: 12px;
  font-weight: 500;
  gap: 6px;
}

.tag-remove {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background-color: rgba(66, 133, 244, 0.1);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #4285f4;
  transition: all 0.2s ease;
}

.tag-remove:hover {
  background-color: rgba(66, 133, 244, 0.2);
}

.tag-remove :deep(svg) {
  width: 10px;
  height: 10px;
}

.clear-all-btn {
  color: #4285f4;
  font-weight: 600;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 0;
  transition: color 0.2s ease;
}

.clear-all-btn:hover {
  color: #3367d6;
}
</style>