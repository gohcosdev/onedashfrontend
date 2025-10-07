<template>

    
  <div class="min-h-screen bg-gray-50">
    <!-- Top Navigation Bar -->
    <nav class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-full px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16">
          <!-- Logo and Title -->
          <div class="flex items-center">
            <div class="flex-shrink-0 flex items-center">
              <Cloud class="h-8 w-8 text-blue-600 mr-3" />
              <h1 class="text-xl font-semibold text-gray-900">Hosting Dashboard</h1>
            </div>
          </div>

          <!-- Top Menu Items -->
          <div class="hidden md:flex items-center space-x-8">
            <button 
              v-for="menuItem in topMenuItems" 
              :key="menuItem.id"
              @click="activeTopMenu = menuItem.id"
              :class="[
                'px-3 py-2 text-sm font-medium rounded-md transition-colors',
                activeTopMenu === menuItem.id 
                  ? 'bg-blue-50 text-blue-600' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              ]"
            >
              <component :is="menuItem.icon" class="w-4 h-4 mr-2 inline" />
              {{ menuItem.label }}
            </button>
          </div>

          <!-- User Profile -->
          <div class="flex items-center space-x-4">
            <div class="relative">
              <button class="flex items-center space-x-2 text-gray-700 hover:text-gray-900">
                <User class="w-5 h-5" />
                <span class="text-sm font-medium">Staff Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <!-- Main Content Area -->
    <div class="flex">
      <!-- Sidebar -->
      <div class="w-64 bg-white shadow-sm min-h-screen">
        <div class="p-4">
          <!-- User Selection -->
          <div class="mb-6">
            <label class="block text-sm font-medium text-gray-700 mb-2">Select User</label>
            <div class="relative">
              <input
                v-model="userSearchQuery"
                type="text"
                placeholder="Search users..."
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                @focus="showUserDropdown = true"
                @blur="hideUserDropdown"
              />
              <Search class="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
              
              <!-- User Dropdown -->
              <div v-if="showUserDropdown && filteredUsers.length > 0" class="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                <div 
                  v-for="user in filteredUsers" 
                  :key="user.id"
                  @mousedown="selectUser(user)"
                  class="px-3 py-2 hover:bg-gray-50 cursor-pointer"
                >
                  <div class="text-sm font-medium text-gray-900">{{ user.first_name }} {{ user.last_name }}</div>
                  <div class="text-xs text-gray-500">{{ user.email }}</div>
                </div>
              </div>
            </div>
            
            <!-- Selected User Display -->
            <div v-if="selectedUser" class="mt-3 p-3 bg-blue-50 rounded-md">
              <div class="flex justify-between items-start">
              
                <div>
                  <div class="text-sm font-medium text-blue-900">{{ selectedUser.first_name }} {{ selectedUser.last_name }}</div>
                  <div class="text-xs text-blue-700">{{ selectedUser.email }}</div>
                  <div class="text-xs text-blue-600">ID: {{ selectedUser.id }}</div>
                </div>
                <button @click="clearSelectedUser" class="text-blue-600 hover:text-blue-800">
                  <X class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- Navigation Menu -->
          <nav class="space-y-2">
            <button
              v-for="menuItem in sidebarMenuItems"
              :key="menuItem.id"
              @click="activeView = menuItem.id"
              :class="[
                'w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                activeView === menuItem.id
                  ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              ]"
            >
              <component :is="menuItem.icon" class="w-5 h-5 mr-3" />
              {{ menuItem.label }}
              <span v-if="menuItem.badge" class="ml-auto bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded-full">
                {{ menuItem.badge }}
              </span>
            </button>
          </nav>
        </div>
      </div>

      <!-- Main Content -->
      <div class="flex-1 p-6">
        <!-- Support Tickets View -->
        <div v-if="activeView === 'dashboard'">
          <!-- <TicketList :selected-user="selectedUser" /> -->
          <Dashboard />

        </div>

        <!-- Invoices View -->
        <div v-if="activeView === 'invoices'">
          <InvoiceList :selected-user="selectedUser" />
        </div>

        <!-- Products & Services View -->
        <div v-if="activeView === 'products'">
          <ProductsAndServices :selected-user="selectedUser" />
        </div>

        <!-- Users Management View -->
        <div v-if="activeView === 'users'">
          <UsersList @user-selected="selectUser" />
        </div>

        <!-- Domain Management View -->
        <div v-if="activeView === 'domains'">
          <DomainManagement :selected-user="selectedUser" />
        </div>

        <!-- System Overview (Dashboard) -->
        <div v-if="activeView === 'dashboard'">
          <SystemOverview />
        </div>

        <!-- Domain Registration View -->
        <div v-if="activeView === 'register'">
          <DomainRegisterComponent />
        </div>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import Dashboard from '@/views/Dashboard.vue'


import { 
  Cloud, 
  User, 
  Search, 
  X, 
  LayoutDashboard, 
  Users, 
  FileText, 
  Package, 
  HelpCircle, 
  Globe,
  Settings,
  ShoppingCart,
  Server,
  Palette
} from 'lucide-vue-next';
import { get } from '../services/api';
import TicketList from './TicketList.vue';
import InvoiceList from './InvoiceList.vue';
import ProductsAndServices from './ProductsAndServices.vue';
import UsersList from './UsersList.vue';
import DomainManagement from './DomainManagement.vue';
import SystemOverview from './SystemOverview.vue';
 import DomainRegisterComponent from '@/views/DomainRegisterComponent.vue'
// User interface
interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff?: boolean;
  is_active?: boolean;
  date_joined?: string;
}

// State
const activeView = ref('dashboard');
const activeTopMenu = ref('system');
const selectedUser = ref<User | null>(null);
const userSearchQuery = ref('');
const showUserDropdown = ref(false);
const users = ref<User[]>([]);
const loading = ref(false);

// Top menu items
const topMenuItems = [
  { id: 'system', label: 'System Functions', icon: Settings },
  { id: 'domains', label: 'Domain Management', icon: Globe },
  { id: 'orders', label: 'Order Management', icon: ShoppingCart },
  { id: 'hosting', label: 'Hosting Plans', icon: Server },
  { id: 'interface', label: 'Interface Management', icon: Palette },
];

// Sidebar menu items
const sidebarMenuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tickets', label: 'Support Tickets', icon: HelpCircle, badge: '3' },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'products', label: 'Products & Services', icon: Package },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'domains', label: 'Domains', icon: Globe },
  { id: 'register', label: 'Register Domain', icon: Globe, component: DomainRegisterComponent },
];

// Computed properties
const filteredUsers = computed(() => {
  if (!userSearchQuery.value) return users.value;
  const query = userSearchQuery.value.toLowerCase();
  return users.value.filter(user =>
    user.first_name.toLowerCase().includes(query) ||
    user.last_name.toLowerCase().includes(query) ||
    user.email.toLowerCase().includes(query) ||
    user.username.toLowerCase().includes(query)
  );
});


// Methods
const fetchUsers = async () => {
  try {
    loading.value = true;
    const response = await get('api/users/');
    // Handle multiple API response formats
    if (Array.isArray(response)) {
      users.value = response;
    } else if (response && Array.isArray(response.users)) {
      users.value = response.users;
    } else if (response && Array.isArray(response.results)) {
      users.value = response.results;
    } else {
      users.value = [];
    }
  } catch (error) {
    console.error('Failed to fetch users:', error);
  } finally {
    loading.value = false;
  }
};

const selectUser = (user: User) => {
  selectedUser.value = user;
  userSearchQuery.value = '';
  showUserDropdown.value = false;
};

const clearSelectedUser = () => {
  selectedUser.value = null;
  userSearchQuery.value = '';
};

const hideUserDropdown = () => {
  setTimeout(() => {
    showUserDropdown.value = false;
  }, 200);
};

// Lifecycle
onMounted(() => {
  fetchUsers();
});
</script>

<style scoped>
/* Custom scrollbar for dropdown */
.max-h-60::-webkit-scrollbar {
  width: 4px;
}

.max-h-60::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.max-h-60::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}

.max-h-60::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
.main-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}
</style>