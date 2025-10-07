<template>
  <div class="system-overview">
    <!-- Header -->
    <div class="mb-6">
      <h2 class="text-2xl font-semibold text-gray-900">System Overview</h2>
      <p class="text-gray-600 mt-1">Monitor your hosting platform's key metrics and performance</p>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <HelpCircle class="w-8 h-8 text-red-500" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Open Tickets</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.openTickets }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <Users class="w-8 h-8 text-blue-500" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Total Users</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.totalUsers }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <Package class="w-8 h-8 text-green-500" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Active Services</p>
            <p class="text-2xl font-semibold text-gray-900">{{ stats.activeServices }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <DollarSign class="w-8 h-8 text-purple-500" />
          </div>
          <div class="ml-4">
            <p class="text-sm font-medium text-gray-500">Monthly Revenue</p>
            <p class="text-2xl font-semibold text-gray-900">${{ stats.monthlyRevenue.toLocaleString() }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- Tickets Chart -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Ticket Trends</h3>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <div class="text-center">
            <BarChart3 class="w-12 h-12 mx-auto mb-2" />
            <p>Chart visualization would go here</p>
          </div>
        </div>
      </div>

      <!-- Revenue Chart -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Revenue Trends</h3>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <div class="text-center">
            <TrendingUp class="w-12 h-12 mx-auto mb-2" />
            <p>Chart visualization would go here</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Recent Tickets -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">Recent Tickets</h3>
        </div>
        <div class="divide-y divide-gray-200">
          <div v-for="ticket in recentTickets" :key="ticket.id" class="px-6 py-4">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-gray-900">{{ ticket.title }}</p>
                <p class="text-sm text-gray-500">{{ ticket.customer }}</p>
              </div>
              <div class="text-right">
                <span :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  ticket.priority === 'High' ? 'bg-red-100 text-red-800' :
                  ticket.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                ]">
                  {{ ticket.priority }}
                </span>
                <p class="text-xs text-gray-500 mt-1">{{ ticket.time }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Orders -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">Recent Orders</h3>
        </div>
        <div class="divide-y divide-gray-200">
          <div v-for="order in recentOrders" :key="order.id" class="px-6 py-4">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-gray-900">{{ order.service }}</p>
                <p class="text-sm text-gray-500">{{ order.customer }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-medium text-gray-900">${{ order.amount }}</p>
                <p class="text-xs text-gray-500">{{ order.time }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { 
  HelpCircle, 
  Users, 
  Package, 
  DollarSign, 
  BarChart3, 
  TrendingUp 
} from 'lucide-vue-next';

// State
const stats = ref({
  openTickets: 0,
  totalUsers: 0,
  activeServices: 0,
  monthlyRevenue: 0
});

const recentTickets = ref([
  {
    id: 1,
    title: 'Server performance issues',
    customer: 'john@example.com',
    priority: 'High',
    time: '2 hours ago'
  },
  {
    id: 2,
    title: 'Email configuration help',
    customer: 'jane@example.com',
    priority: 'Medium',
    time: '4 hours ago'
  },
  {
    id: 3,
    title: 'Domain transfer question',
    customer: 'bob@example.com',
    priority: 'Low',
    time: '1 day ago'
  }
]);

const recentOrders = ref([
  {
    id: 1,
    service: 'Premium Hosting',
    customer: 'alice@example.com',
    amount: 99.99,
    time: '1 hour ago'
  },
  {
    id: 2,
    service: 'Domain Registration',
    customer: 'charlie@example.com',
    amount: 14.99,
    time: '3 hours ago'
  },
  {
    id: 3,
    service: 'SSL Certificate',
    customer: 'david@example.com',
    amount: 49.99,
    time: '5 hours ago'
  }
]);

// Methods
const fetchStats = async () => {
  try {
    // Mock data - replace with actual API calls
    stats.value = {
      openTickets: 23,
      totalUsers: 1547,
      activeServices: 892,
      monthlyRevenue: 45230
    };
  } catch (error) {
    console.error('Failed to fetch stats:', error);
  }
};

// Lifecycle
onMounted(() => {
  fetchStats();
});
</script>

<style scoped>
.system-overview {
  min-height: 100vh;
}
</style>