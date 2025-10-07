<template>
  <div :class="[
    'p-3 rounded-lg border transition-all duration-200 hover:shadow-sm',
    styles.container
  ]">
    <div class="flex items-start space-x-3">
      <!-- Product Image -->
      <div class="w-12 h-12 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
        <img 
          :src="item.product_image" 
          :alt="item.product_title"
          class="w-full h-full object-cover"
          @error="handleImageError"
        />
      </div>

      <!-- Content -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between">
          <div class="flex-1 min-w-0">
            <div class="flex items-center space-x-2 mb-1">
              <span :class="[
                'inline-flex items-center justify-center w-5 h-5 rounded-full',
                styles.icon
              ]">
                <component :is="iconComponent" class="w-4 h-4" />
              </span>
              <h3 class="text-sm font-medium text-gray-900 truncate">
                {{ item.product_title }}
              </h3>
            </div>
            
            <!-- Domain Display -->
            <div v-if="isDomain && item.domains.length > 0" class="mt-1">
              <span 
                v-for="(domain, index) in item.domains"
                :key="index"
                class="inline-block text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded-full font-medium"
              >
                {{ domain }}
              </span>
            </div>

            <!-- Product Class Badge -->
            <div class="flex items-center space-x-2 mt-1">
              <span :class="[
                'inline-block text-xs px-2 py-1 rounded-full font-medium',
                styles.badge
              ]">
                {{ item.product_class }}
              </span>
              <span v-if="item.billing_term !== 'N/A'" class="text-xs text-gray-500">
                {{ item.billing_term }}
              </span>
            </div>
          </div>

          <!-- Price and Quantity -->
          <div class="text-right ml-3 flex-shrink-0">
            <div class="text-sm font-semibold text-gray-900">
              ${{ item.line_price_incl_tax.toFixed(2) }}
            </div>
            <div class="text-xs text-gray-500 mt-1">
              Qty: {{ item.quantity }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Globe, Package, Shield } from 'lucide-vue-next';
import type { CartItemData } from '../types/cart';

interface Props {
  item: CartItemData;
}

const props = defineProps<Props>();

const isDomain = computed(() => props.item.product_class.toLowerCase() === 'domain');
const isHosting = computed(() => props.item.product_class.toLowerCase() === 'hosting');
const isSecurity = computed(() => props.item.product_class.toLowerCase() === 'security');

const iconComponent = computed(() => {
  if (isDomain.value) return Globe;
  if (isSecurity.value) return Shield;
  return Package;
});

const styles = computed(() => {
  if (isDomain.value) {
    return {
      container: "bg-blue-50 border-blue-200 hover:bg-blue-100",
      icon: "text-blue-600 bg-blue-100",
      badge: "bg-blue-100 text-blue-800"
    };
  }
  if (isSecurity.value) {
    return {
      container: "bg-green-50 border-green-200 hover:bg-green-100",
      icon: "text-green-600 bg-green-100",
      badge: "bg-green-100 text-green-800"
    };
  }
  return {
    container: "bg-gray-50 border-gray-200 hover:bg-gray-100",
    icon: "text-gray-600 bg-gray-100",
    badge: "bg-gray-100 text-gray-800"
  };
});

const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement;
  target.src = 'https://images.pexels.com/photos/1181673/pexels-photo-1181673.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&fit=crop';
};
</script>