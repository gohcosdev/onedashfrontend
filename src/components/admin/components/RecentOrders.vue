<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { get } from '@/services/api';
import type { Order } from '@/types';
import { ShoppingBagIcon, ArrowRightIcon, ClockIcon } from '@heroicons/vue/24/outline';
import OrderChart from './OrderChart.vue';

const orders = ref<Order[]>([]);
const loading = ref(true);

const fetchRecentOrders = async () => {
  try {
    loading.value = true;
    const response = await get('api/orders/recent/');
    // Ensure orders.value is always an array
    if (Array.isArray(response)) {
      orders.value = response;
    } else if (response && Array.isArray(response.results)) {
      orders.value = response.results;
    } else {
      console.warn('Recent orders API did not return an array or a .results array:', response);
      orders.value = []; // Default to an empty array if the structure is unexpected
    }
  } catch (error) {
    console.error('Failed to fetch recent orders:', error);
    // Mock data for demonstration
    orders.value = [
      {
        id: 1,
        order_number: 'ORD-2024-001',
        customer_name: 'John Doe',
        product_name: 'Premium Hosting Plan',
        status: 'completed',
        total_amount: 99.99,
        currency: 'USD',
        created_at: '2024-01-22T10:30:00Z',
        payment_status: 'paid'
      },
      {
        id: 2,
        order_number: 'ORD-2024-002',
        customer_name: 'Jane Smith',
        product_name: 'Enterprise SSL Certificate',
        status: 'processing',
        total_amount: 199.99,
        currency: 'USD',
        created_at: '2024-01-22T09:15:00Z',
        payment_status: 'paid'
      },
      {
        id: 3,
        order_number: 'ORD-2024-003',
        customer_name: 'Bob Wilson',
        product_name: 'Basic Hosting Plan',
        status: 'pending',
        total_amount: 49.99,
        currency: 'USD',
        created_at: '2024-01-22T08:45:00Z',
        payment_status: 'pending'
      },
      {
        id: 4,
        order_number: 'ORD-2024-004',
        customer_name: 'Alice Johnson',
        product_name: 'Domain Registration',
        status: 'completed',
        total_amount: 15.99,
        currency: 'USD',
        created_at: '2024-01-21T16:20:00Z',
        payment_status: 'paid'
      },
      {
        id: 5,
        order_number: 'ORD-2024-005',
        customer_name: 'Mike Brown',
        product_name: 'VPS Hosting',
        status: 'failed',
        total_amount: 299.99,
        currency: 'USD',
        created_at: '2024-01-21T14:10:00Z',
        payment_status: 'failed'
      },
      {
        id: 6,
        order_number: 'ORD-2024-006',
        customer_name: 'Sarah Davis',
        product_name: 'Shared Hosting',
        status: 'completed',
        total_amount: 79.99,
        currency: 'USD',
        created_at: '2024-01-20T13:25:00Z',
        payment_status: 'paid'
      },
      {
        id: 7,
        order_number: 'ORD-2024-007',
        customer_name: 'Tom Wilson',
        product_name: 'Cloud Storage',
        status: 'completed',
        total_amount: 29.99,
        currency: 'USD',
        created_at: '2024-01-20T11:15:00Z',
        payment_status: 'paid'
      },
      {
        id: 8,
        order_number: 'ORD-2024-008',
        customer_name: 'Lisa Chen',
        product_name: 'Email Hosting',
        status: 'processing',
        total_amount: 39.99,
        currency: 'USD',
        created_at: '2024-01-19T15:40:00Z',
        payment_status: 'paid'
      }
    ];
  } finally {
    loading.value = false;
  }
};

const orderStats = computed(() => {
  const total = orders.value.length;
  const completed = orders.value.filter(order => order.status === 'completed').length;
  const pending = orders.value.filter(order => order.status === 'pending' || order.status === 'processing').length;
  const failed = orders.value.filter(order => order.status === 'failed').length;
  
  return { total, completed, pending, failed };
});

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    'completed': 'bg-green-100 text-green-800',
    'processing': 'bg-blue-100 text-blue-800',
    'pending': 'bg-yellow-100 text-yellow-800',
    'failed': 'bg-red-100 text-red-800',
    'cancelled': 'bg-gray-100 text-gray-800'
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatCurrency = (amount: number, currency: string = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

onMounted(() => {
  fetchRecentOrders();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Recent Orders List -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200">
      <div class="px-6 py-4 border-b border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <ShoppingBagIcon class="w-5 h-5" />
          Recent Orders
        </h3>
      </div>
    <OrderChart :orders="orders" :loading="loading" />
      <!-- Order Statistics -->
      <div class="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="text-center">
            <div class="text-2xl font-bold text-gray-900">{{ orderStats.total }}</div>
            <div class="text-sm text-gray-500">Total Orders</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-green-600">{{ orderStats.completed }}</div>
            <div class="text-sm text-gray-500">Completed</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-yellow-600">{{ orderStats.pending }}</div>
            <div class="text-sm text-gray-500">Pending</div>
          </div>
          <div class="text-center">
            <div class="text-2xl font-bold text-red-600">{{ orderStats.failed }}</div>
            <div class="text-sm text-gray-500">Failed</div>
          </div>
        </div>
      </div>

      <div class="divide-y divide-gray-200">
        <div v-if="loading" v-for="n in 5" :key="n" class="px-6 py-4 animate-pulse">
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="w-10 h-10 bg-gray-200 rounded-lg"></div>
              <div>
                <div class="h-4 w-24 bg-gray-200 rounded mb-1"></div>
                <div class="h-3 w-32 bg-gray-200 rounded"></div>
              </div>
            </div>
            <div class="text-right">
              <div class="h-4 w-16 bg-gray-200 rounded mb-1"></div>
              <div class="h-6 w-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>

        <div v-else v-for="order in orders.slice(0, 5)" :key="order.id" class="px-6 py-4 hover:bg-gray-50 transition-colors">
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <ShoppingBagIcon class="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div class="text-sm font-medium text-gray-900">
                  {{ order.order_number }}
                </div>
                <div class="text-sm text-gray-500">
                  {{ order.customer_name }} • {{ order.product_name }}
                </div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-sm font-medium text-gray-900">
                {{ formatCurrency(order.total_amount, order.currency) }}
              </div>
              <div class="flex items-center gap-2 mt-1">
                <span :class="['inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', getStatusColor(order.status)]">
                  {{ order.status.charAt(0).toUpperCase() + order.status.slice(1) }}
                </span>
                <span class="text-xs text-gray-500 flex items-center gap-1">
                  <ClockIcon class="w-3 h-3" />
                  {{ formatDate(order.created_at) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="px-6 py-3 bg-gray-50 border-t border-gray-200">
        <button class="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
          <ArrowRightIcon class="w-4 h-4" />
          View All Orders
        </button>
      </div>
    </div>

    <!-- Order Analytics Chart -->

  </div>
</template>