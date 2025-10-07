<template>
  <div class="users-container">
    <!-- Header -->
    <div class="mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-semibold text-gray-900">Users Management</h2>
          <p class="text-gray-600 mt-1">Manage all system users and their access</p>
        </div>
        <div class="flex space-x-3">
          <button
            @click="newUserDialog = true"
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <Plus class="w-4 h-4 mr-2" />
            New User
          </button>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div class="p-4">
        <div class="flex flex-wrap gap-4 items-center">
          <div class="flex space-x-2">
            <button
              v-for="filter in statusFilters"
              :key="filter.value"
              @click="selectedFilter = filter.value"
              :class="[
                'px-3 py-1 text-sm font-medium rounded-full border transition-colors',
                selectedFilter === filter.value
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              ]"
            >
              {{ filter.label }}
            </button>
          </div>

          <div class="flex-1 max-w-md">
            <div class="relative">
              <Search class="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search users..."
                class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Users Table -->
    <div class="bg-white rounded-lg shadow-sm border border-gray-200">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Join Date
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-if="loading" v-for="n in 5" :key="n" class="animate-pulse">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="w-10 h-10 bg-gray-200 rounded-full mr-3"></div>
                  <div class="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-40 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-6 w-16 bg-gray-200 rounded-full"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-6 w-16 bg-gray-200 rounded-full"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="h-4 w-20 bg-gray-200 rounded"></div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex space-x-2">
                  <div class="h-8 w-16 bg-gray-200 rounded"></div>
                  <div class="h-8 w-16 bg-gray-200 rounded"></div>
                </div>
              </td>
            </tr>
            <tr v-else v-for="user in filteredUsers" :key="user.id" class="hover:bg-gray-50">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <span class="text-blue-600 font-medium text-sm">
                      {{ user.first_name?.charAt(0) || user.username?.charAt(0) }}{{ user.last_name?.charAt(0) || '' }}
                    </span>
                  </div>
                  <div>
                    <div class="text-sm font-medium text-gray-900">
                      {{ user.first_name }} {{ user.last_name }}
                    </div>
                    <div class="text-sm text-gray-500">{{ user.username }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm text-gray-900">{{ user.email }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                ]">
                  {{ user.is_active ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                  user.is_staff ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                ]">
                  {{ user.is_staff ? 'Staff' : 'Customer' }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ formatDate(user.date_joined) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button
                  @click="selectUser(user)"
                  class="text-blue-600 hover:text-blue-900 mr-3"
                >
                  Select
                </button>
                <button
                  @click="editUser(user)"
                  class="text-green-600 hover:text-green-900"
                >
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
        <div class="text-sm text-gray-700">
          Showing {{ ((currentPage - 1) * itemsPerPage) + 1 }} to {{ Math.min(currentPage * itemsPerPage, totalUsers) }} of {{ totalUsers }} users
        </div>
        <div class="flex space-x-2">
          <button
            @click="currentPage--"
            :disabled="currentPage === 1"
            class="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            @click="currentPage++"
            :disabled="currentPage >= totalPages"
            class="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- New User Dialog -->
    <div v-if="newUserDialog" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div class="px-6 py-4 border-b border-gray-200">
          <h3 class="text-lg font-medium text-gray-900">Create New User</h3>
        </div>
        <div class="px-6 py-4 space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">First Name</label>
              <input
                v-model="newUser.first_name"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Last Name</label>
              <input
                v-model="newUser.last_name"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Username</label>
              <input
                v-model="newUser.username"
                type="text"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Email</label>
              <input
                v-model="newUser.email"
                type="email"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Password</label>
              <input
                v-model="newUser.password"
                type="password"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Role</label>
              <select
                v-model="newUser.is_staff"
                class="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option :value="false">Customer</option>
                <option :value="true">Staff</option>
              </select>
            </div>
          </div>
          <div class="flex items-center">
            <input
              v-model="newUser.is_active"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label class="ml-2 block text-sm text-gray-900">
              Active User
            </label>
          </div>
        </div>
        <div class="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            @click="newUserDialog = false"
            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            @click="createUser"
            class="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            Create User
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Plus, Search } from 'lucide-vue-next';
import { get, post } from '../services/api';

interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_active: boolean;
  date_joined: string;
}

const emit = defineEmits<{
  userSelected: [user: User];
}>();

// State
const users = ref<User[]>([]);
const loading = ref(true);
const selectedFilter = ref('all');
const searchQuery = ref('');
const newUserDialog = ref(false);
const currentPage = ref(1);
const itemsPerPage = ref(10);
const totalUsers = ref(0);

const newUser = ref({
  first_name: '',
  last_name: '',
  username: '',
  email: '',
  password: '',
  is_staff: false,
  is_active: true
});

const statusFilters = [
  { value: 'all', label: 'All Users' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'staff', label: 'Staff' },
  { value: 'customers', label: 'Customers' }
];

// Computed
const filteredUsers = computed(() => {
  let filtered = users.value;

  // Apply status filter
  if (selectedFilter.value === 'active') {
    filtered = filtered.filter(u => u.is_active);
  } else if (selectedFilter.value === 'inactive') {
    filtered = filtered.filter(u => !u.is_active);
  } else if (selectedFilter.value === 'staff') {
    filtered = filtered.filter(u => u.is_staff);
  } else if (selectedFilter.value === 'customers') {
    filtered = filtered.filter(u => !u.is_staff);
  }

  // Apply search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(u => 
      u.first_name.toLowerCase().includes(query) ||
      u.last_name.toLowerCase().includes(query) ||
      u.username.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query)
    );
  }

  return filtered;
});

const totalPages = computed(() => Math.ceil(filteredUsers.value.length / itemsPerPage.value));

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
    totalUsers.value = response.total_count || response.count || users.value.length;
  } catch (error) {
    console.error('Failed to fetch users:', error);
    // Mock data for development
    users.value = [
      {
        id: 1,
        username: 'johndoe',
        email: 'john@example.com',
        first_name: 'John',
        last_name: 'Doe',
        is_staff: false,
        is_active: true,
        date_joined: '2024-01-15T10:30:00Z'
      },
      {
        id: 2,
        username: 'janesmith',
        email: 'jane@example.com',
        first_name: 'Jane',
        last_name: 'Smith',
        is_staff: true,
        is_active: true,
        date_joined: '2024-01-10T09:15:00Z'
      }
    ];
  } finally {
    loading.value = false;
  }
};

const createUser = async () => {
  try {
    await post('api/users/', newUser.value);
    await fetchUsers();
    newUserDialog.value = false;
    
    // Reset form
    newUser.value = {
      first_name: '',
      last_name: '',
      username: '',
      email: '',
      password: '',
      is_staff: false,
      is_active: true
    };
  } catch (error) {
    console.error('Failed to create user:', error);
  }
};

const selectUser = (user: User) => {
  emit('userSelected', user);
};

const editUser = (user: User) => {
  console.log('Editing user:', user);
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Lifecycle
onMounted(() => {
  fetchUsers();
});
</script>

<style scoped>
.users-container {
  min-height: 100vh;
}
</style>