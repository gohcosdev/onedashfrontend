<template>
  <div class="min-h-screen bg-gray-100">
    <!-- Header -->
    <header class="bg-[#224358] text-white shadow-lg">
      <div class="container mx-auto px-4 py-4 flex items-center">
        <div class="flex items-center">
          <div 
            class="w-10 h-10 rounded-full mr-3 flex items-center justify-center"
            :style="{ backgroundColor: '#f68702' }"
          >
            <span class="text-white font-bold">G</span>
          </div>
          <h1 class="poppins-medium">Go HCOS </h1>
        </div>
        <nav class="ml-auto">
  
        </nav>
      </div>
    </header>

    <div class="min-h-screen bg-gray-50 p-6">


<!-- overview -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <DashboardCard
            title="Total Users"
            :value="stats.users_count"
            :subtitle="`${stats.active_users_count} active`"
            :icon="UserGroupIcon"
            color="blue"
            :loading="loading"
          />
          <DashboardCard
            title="Invoices"
            :value="stats.invoices_count"
            :subtitle="`${stats.pending_invoices_count} pending`"
            :icon="DocumentTextIcon"
            color="green"
            :loading="loading"
          />
          <DashboardCard
            title="Support Tickets"
            :value="stats.support_tickets_count"
            :subtitle="`${stats.open_tickets_count} open`"
            :icon="LifebuoyIcon"
            color="yellow"
            :loading="loading"
          />
        </div>

      <!-- tabs -->

           <nav class="bg-white border-b border-gray-200 px-6">
      <div class="flex space-x-8">
        <button
          @click="activeTab = 'overview'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'overview'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Overview
        </button>
        <button
          @click="activeTab = 'users'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'users'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Users
        </button>
        <button
          @click="activeTab = 'invoices'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'invoices'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Invoices
        </button>
        <button
          @click="activeTab = 'services'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'services'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Products & Services
        </button>
        <button
          @click="activeTab = 'create-order'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'create-order'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Create Order
        </button>
         <!-- Chat Interface -->
         <button 
          @click="activeTab = 'chat'"
          :class="[
            'py-4 px-1 border-b-2 font-medium text-sm',
            activeTab === 'chat'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'

          ]"
          >
          Live Chat
        </button>

      </div>
    </nav>
    <br>

      <!-- Search Bar -->
      <div class="max-w-4xl mx-auto mb-8 relative">
        <div class="relative">
          <input
            v-model="searchQuery"
            @input="debouncedSearch"
            type="text"
            placeholder="Search users, domains, or services..."
            class="w-full p-4 pl-12 text-lg border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
          <div class="absolute left-4 top-4 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <!-- Search Results Dropdown -->
        <div 
          v-if="searchResults.length > 0"
          class="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto"
        >
          <div 
            v-for="result in searchResults"
            :key="result.id"
            @click="selectResult(result)"
            class="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
          >
            <div v-if="result.type === 'user'" class="flex items-center">
              <div class="bg-blue-100 text-blue-800 rounded-full p-2 mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
                </svg>
              </div>
              <div>
                <p class="font-medium text-gray-900">{{ result.username }}</p>
                <p class="text-sm text-gray-500">{{ result.email }}</p>
              </div>
            </div>
            <div v-else class="flex items-center">
              <div class="bg-green-100 text-green-800 rounded-full p-2 mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 0v12h8V4H6z" clip-rule="evenodd" />
                </svg>
              </div>
              <div>
                <p class="font-medium text-gray-900">{{ result.name || result.product_domain || `Service #${result.id}` }}</p>
                <div class="flex items-center mt-1">
                  <span 
                    :class="statusBadgeClasses(result.status)"
                    class="text-xs font-medium px-2 py-0.5 rounded-full"
                  >
                    {{ result.status }}
                  </span>
                  <span class="text-xs text-gray-500 ml-2">
                    {{ result.product_domain || 'No domain' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div v-if="selectedItem">
        <!-- Tab Navigation -->
        <div class="max-w-4xl mx-auto mb-6">
          <nav class="flex space-x-4">
            <button
              v-for="tab in availableTabs"
              :key="tab.id"
              @click="activeTab = tab.id"
              :class="[
                activeTab === tab.id 
                  ? 'border-blue-500 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
                'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm'
              ]"
            >
              {{ tab.name }}
            </button>
          </nav>
        </div>

        <!-- Tab Content -->
        <div>
          <!-- User Tab -->
          <div v-if="activeTab === 'user' && selectedItem.type === 'user'">
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-5 border-b border-gray-200 flex justify-between items-center">
                <h2 class="text-lg font-medium text-gray-900">User Details</h2>
                <div class="flex space-x-3">
                  <button 
                    @click="toggleUserEditMode"
                    class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {{ userEditMode ? 'Cancel' : 'Edit' }}
                  </button>
                  <button 
                    v-if="userEditMode"
                    @click="saveUserChanges"
                    class="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

              <div class="px-6 py-5">
                <div v-if="!userEditMode" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <!-- User Info View -->
                  <div class="space-y-4">
                    <div>
                      <h3 class="text-sm font-medium text-gray-500">Basic Information</h3>
                      <dl class="mt-2 space-y-3">
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Username</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{{ selectedItem.details.username }}</dd>
                        </div>
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Email</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{{ selectedItem.details.email }}</dd>
                        </div>
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Name</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                            {{ selectedItem.details.first_name }} {{ selectedItem.details.last_name }}
                          </dd>
                        </div>
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Joined</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{{ formatDate(selectedItem.details.date_joined) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <!-- Additional Info -->
                  <div class="space-y-4">
                    <div>
                      <h3 class="text-sm font-medium text-gray-500">Account Status</h3>
                      <dl class="mt-2 space-y-3">
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Status</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                            <span :class="statusBadgeClasses(selectedItem.details.is_active ? 'Active' : 'Inactive')" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium">
                              {{ selectedItem.details.is_active ? 'Active' : 'Inactive' }}
                            </span>
                          </dd>
                        </div>
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Last Login</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{{ formatDateTime(selectedItem.details.last_login) }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>

                <!-- User Edit Form -->
                <div v-else class="space-y-6">
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 class="text-sm font-medium text-gray-700 mb-3">Basic Information</h3>
                      <div class="space-y-4">
                        <div>
                          <label for="username" class="block text-sm font-medium text-gray-700">Username</label>
                          <input
                            v-model="userEditData.username"
                            type="text"
                            id="username"
                            class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          >
                        </div>
                        <div>
                          <label for="email" class="block text-sm font-medium text-gray-700">Email</label>
                          <input
                            v-model="userEditData.email"
                            type="email"
                            id="email"
                            class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          >
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                          <div>
                            <label for="first_name" class="block text-sm font-medium text-gray-700">First Name</label>
                            <input
                              v-model="userEditData.first_name"
                              type="text"
                              id="first_name"
                              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            >
                          </div>
                          <div>
                            <label for="last_name" class="block text-sm font-medium text-gray-700">Last Name</label>
                            <input
                              v-model="userEditData.last_name"
                              type="text"
                              id="last_name"
                              class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            >
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 class="text-sm font-medium text-gray-700 mb-3">Account Status</h3>
                      <div class="space-y-4">
                        <div>
                          <label class="block text-sm font-medium text-gray-700">Active Status</label>
                          <div class="mt-1">
                            <label class="inline-flex items-center">
                              <input
                                v-model="userEditData.is_active"
                                type="checkbox"
                                class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              >
                              <span class="ml-2 text-sm text-gray-700">Account is active</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- User's Services Section -->
              <div class="px-6 py-5 border-t border-gray-200">
                <h3 class="text-lg font-medium text-gray-900 mb-4">User's Services</h3>
                
                <div v-if="userServicesLoading" class="flex justify-center py-8">
                  <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                </div>
                
                <div v-else-if="userServices.length > 0" class="space-y-4">
                  <div 
                    v-for="service in userServices"
                    :key="service.id"
                    @click="selectService(service)"
                    class="group p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md cursor-pointer transition-all duration-150"
                  >
                    <div class="flex justify-between items-start">
                      <div>
                        <p class="font-medium text-gray-900 group-hover:text-blue-600">
                          {{ service.name || service.product_domain || `Service #${service.id}` }}
                        </p>
                        <div class="flex items-center mt-1">
                          <span 
                            :class="statusBadgeClasses(service.status)"
                            class="text-xs font-medium px-2 py-0.5 rounded-full"
                          >
                            {{ service.status }}
                          </span>
                          <span class="text-xs text-gray-500 ml-2">
                            {{ formatDate(service.created) }}
                          </span>
                        </div>
                      </div>
                      <div class="text-sm text-gray-500">
                        {{ formatCurrency(service.recurring_amount) }}
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="text-center py-8 text-gray-500">
                  <p>No services found for this user.</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Service Details Tab -->
          <div v-if="activeTab === 'details' && selectedItem.type === 'service'" class="bg-white shadow rounded-lg overflow-hidden">
            <div class="px-6 py-5 border-b border-gray-200 flex justify-between items-center">
              <h2 class="text-lg font-medium text-gray-900">
                {{ selectedItem.details.name || 'Service Details' }}
              </h2>
              <div class="flex space-x-3">
                <button 
                  @click="toggleServiceEditMode"
                  class="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {{ serviceEditMode ? 'Cancel' : 'Edit' }}
                </button>
                <button 
                  v-if="serviceEditMode"
                  @click="saveServiceChanges"
                  class="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Save Changes
                </button>
              </div>
            </div>

            <div class="px-6 py-5">
              <div v-if="!serviceEditMode" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <!-- Basic Information -->
                <div class="space-y-4">
                  <h3 class="text-sm font-medium text-gray-500">Basic Information</h3>
                  <dl class="space-y-3">
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Status</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        <span :class="statusBadgeClasses(selectedItem.details.status)" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium">
                          {{ selectedItem.details.status }}
                        </span>
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Domain</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.product_domain || 'N/A' }}
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Created</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ formatDateTime(selectedItem.details.created) }}
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">User</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.user?.username || 'N/A' }}
                      </dd>
                    </div>
                  </dl>
                </div>

                <!-- Billing Information -->
                <div class="space-y-4">
                  <h3 class="text-sm font-medium text-gray-500">Billing Information</h3>
                  <dl class="space-y-3">
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Billing Cycle</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.billingterm }}
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Recurring Amount</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ formatCurrency(selectedItem.details.recurring_amount) }}
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Next Billing Date</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ formatDate(selectedItem.details.next_billing_date) }}
                      </dd>
                    </div>
                  </dl>
                </div>

                <!-- Resource Limits -->
                <div class="space-y-4">
                  <h3 class="text-sm font-medium text-gray-500">Resource Limits</h3>
                  <dl class="space-y-3">
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">CPU Limit</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.lve_speed || 'Default' }}%
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">Memory Limit</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.lve_pmem ? `${selectedItem.details.lve_pmem} MB` : 'Default' }}
                      </dd>
                    </div>
                    <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                      <dt class="text-sm font-medium text-gray-500">I/O Limit</dt>
                      <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                        {{ selectedItem.details.lve_io ? `${selectedItem.details.lve_io} KB/s` : 'Default' }}
                      </dd>
                    </div>
                  </dl>
                </div>

                <!-- Usage Statistics -->
                <div class="space-y-4">
                  <h3 class="text-sm font-medium text-gray-500">Current Usage</h3>
                  <div class="space-y-4">
                    <div>
                      <div class="flex justify-between text-sm mb-1">
                        <span>CPU Usage</span>
                        <span>{{ selectedItem.details.lve_cpu_usage_percent || 0 }}%</span>
                      </div>
                      <div class="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          :class="getUsageClass(selectedItem.details.lve_cpu_usage_percent)" 
                          class="h-2.5 rounded-full" 
                          :style="{ width: `${Math.min(selectedItem.details.lve_cpu_usage_percent || 0, 100)}%` }"
                        ></div>
                      </div>
                    </div>
                    <div>
                      <div class="flex justify-between text-sm mb-1">
                        <span>RAM Usage</span>
                        <span>{{ selectedItem.details.lve_ram_usage_percent || 0 }}%</span>
                      </div>
                      <div class="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          :class="getUsageClass(selectedItem.details.lve_ram_usage_percent)" 
                          class="h-2.5 rounded-full" 
                          :style="{ width: `${Math.min(selectedItem.details.lve_ram_usage_percent || 0, 100)}%` }"
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div class="text-xs text-gray-500 mt-2">
                    Last updated: {{ formatDateTime(selectedItem.details.lve_last_usage_update) }}
                  </div>
                </div>
              </div>

              <!-- Service Edit Form -->
              <div v-else class="space-y-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <!-- Basic Information -->
                  <div>
                    <h3 class="text-sm font-medium text-gray-700 mb-3">Basic Information</h3>
                    <div class="space-y-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Status</label>
                        <select 
                          v-model="serviceEditData.status"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option v-for="status in statusOptions" :key="status" :value="status">
                            {{ status }}
                          </option>
                        </select>
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Domain</label>
                        <input
                          v-model="serviceEditData.product_domain"
                          type="text"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                      </div>
                    </div>
                  </div>

                  <!-- Billing Information -->
                  <div>
                    <h3 class="text-sm font-medium text-gray-700 mb-3">Billing Information</h3>
                    <div class="space-y-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Billing Cycle</label>
                        <select
                          v-model="serviceEditData.billingterm"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="Monthly">Monthly</option>
                          <option value="Quarterly">Quarterly</option>
                          <option value="SemiAnnually">Semi-Annually</option>
                          <option value="Annually">Annually</option>
                        </select>
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Recurring Amount</label>
                        <input
                          v-model="serviceEditData.recurring_amount"
                          type="number"
                          step="0.01"
                          min="0"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Next Billing Date</label>
                        <input
                          v-model="serviceEditData.next_billing_date"
                          type="date"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                      </div>
                    </div>
                  </div>

                  <!-- Resource Limits -->
                  <div>
                    <h3 class="text-sm font-medium text-gray-700 mb-3">Resource Limits</h3>
                    <div class="space-y-4">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">CPU Limit (%)</label>
                        <input
                          v-model="serviceEditData.lve_speed"
                          type="number"
                          min="0"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          placeholder="Default"
                        >
                      </div>
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Memory Limit (MB)</label>
                        <input
                          v-model="serviceEditData.lve_pmem"
                          type="number"
                          min="0"
                          class="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          placeholder="Default"
                        >
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                  <button 
                    @click="toggleServiceEditMode"
                    class="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button 
                    @click="saveServiceChanges"
                    class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- User Tab (for services) -->
          <div v-if="activeTab === 'user' && selectedItem.type === 'service'">
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-5 border-b border-gray-200 flex justify-between items-center">
                <h2 class="text-lg font-medium text-gray-900">Associated User</h2>
                <button @click="toggleUserEditMode" class="edit-button">
                  {{ userEditMode ? 'Cancel' : 'Edit User' }}
                </button>
              </div>

              <div class="px-6 py-5">
                <div v-if="!userEditMode">
                  <!-- User View Mode -->
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-4">
                      <h3 class="text-sm font-medium text-gray-500">Basic Information</h3>
                      <dl class="space-y-3">
                        <div class="sm:grid sm:grid-cols-3 sm:gap-4">
                          <dt class="text-sm font-medium text-gray-500">Username</dt>
                          <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                            {{ selectedItem.details.user?.username || 'N/A' }}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
                <div v-else>
                  <!-- User Edit Form -->
                  <form @submit.prevent="saveUserChanges" class="space-y-6">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label class="block text-sm font-medium text-gray-700">Username</label>
                        <input v-model="userEditData.username" type="text" class="form-input">
                      </div>
                    </div>
                    <div class="flex justify-end space-x-3 pt-4">
                      <button type="submit" class="save-button">Save Changes</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>

          <!-- Domains Tab -->
          <div v-if="activeTab === 'domains'">
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-5 border-b border-gray-200 flex justify-between items-center">
                <h2 class="text-lg font-medium text-gray-900">Domains</h2>
                <button @click="toggleDomainEditMode" class="edit-button">
                  {{ domainEditMode ? 'Cancel' : 'Edit Domains' }}
                </button>
              </div>

              <div class="px-6 py-5">
                <div v-if="!domainEditMode">
                  <!-- Domain View Mode -->
                  <div v-for="domain in selectedItem.details.related_domain" :key="domain.id" class="mb-6">
                    <div class="p-4 border border-gray-200 rounded-lg">
                      <h3 class="font-medium text-gray-900">{{ domain.domain_name }}</h3>
                    </div>
                  </div>
                </div>
                <div v-else>
                  <!-- Domain Edit Form -->
                  <form @submit.prevent="saveDomainChanges" class="space-y-6">
                    <div v-for="(domain, index) in domainEditData" :key="domain.id" class="mb-6">
                      <div class="p-4 border border-gray-200 rounded-lg">
                        <h3 class="font-medium text-gray-900 mb-4">{{ domain.domain_name }}</h3>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label class="block text-sm font-medium text-gray-700">Status</label>
                            <select v-model="domainEditData[index].status" class="form-select">
                              <option v-for="status in domainStatusOptions" :value="status">{{ status }}</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="flex justify-end space-x-3 pt-4">
                      <button type="submit" class="save-button">Save Domain Changes</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>

          <!-- Invoices Tab -->
          <div v-if="activeTab === 'invoices'">
            <div class="bg-white shadow rounded-lg overflow-hidden">
              <div class="px-6 py-5 border-b border-gray-200">
                <h2 class="text-lg font-medium text-gray-900">Invoices</h2>
              </div>
              
              <div class="px-6 py-5">
                <div v-if="selectedItem.details.invoice?.length > 0" class="space-y-4">
                  <div 
                    v-for="invoice in selectedItem.details.invoice"
                    :key="invoice.id"
                    class="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div class="flex justify-between items-center">
                      <div>
                        <p class="font-medium text-gray-900">Invoice #{{ invoice.number }}</p>
                        <div class="flex items-center mt-1">
                          <span :class="statusBadgeClasses(invoice.status)" class="text-xs font-medium px-2 py-0.5 rounded-full">
                            {{ invoice.status }}
                          </span>
                          <span class="text-xs text-gray-500 ml-2">
                            Due: {{ formatDate(invoice.due_date) }}
                          </span>
                        </div>
                      </div>
                      <div class="text-sm font-medium text-gray-900">
                        {{ formatCurrency(invoice.total_amount) }}
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="text-center py-8 text-gray-500">
                  <p>No invoices found for this service.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
<div v-else class="mx-auto py-16 max-w-12xl">
  <div class="flex gap-6">
   
<!-- left: Support Tickets (narrower) -->

        <div class="flex-[2] bg-white p-4 rounded-lg shadow">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Recent Tickets</h3>
      <SupportOverview />
    </div>

     <!-- right: Order Chart (wider) -->


        <div class="flex-[1] bg-white p-4 rounded-lg shadow">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Order Statistics</h3>
      <MainOrderChart />
    </div>
  </div>
</div>

      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Left Panel (Search Results) -->
        <div class="lg:w-1/2">
          <div class="bg-white rounded-lg shadow overflow-hidden">
            <div class="p-6">
              <h2 class="text-xl font-semibold text-gray-800 mb-4">Selected Item</h2>
              <div v-if="selectedItem" class="space-y-4">
                <!-- Display selected item details -->
                <div v-if="selectedItem.type === 'user'">
                  <h3 class="text-lg font-medium">{{ selectedItem.details.username }}</h3>
                  <p class="text-gray-600">{{ selectedItem.details.email }}</p>
                </div>
                <div v-else>
                  <h3 class="text-lg font-medium">
                    {{ selectedItem.details.name || selectedItem.details.product_domain }}
                  </h3>
                  <p class="text-gray-600">
                    Status: <span :class="statusBadgeClasses(selectedItem.details.status)">
                      {{ selectedItem.details.status }}
                    </span>
                  </p>
                </div>
              </div>
              <div v-else class="text-center py-12 text-gray-500">
                <p>No item selected. Search for a user or service to view details.</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Panel (Order Stats) -->

      </div>
    </div>
  </div>
</template>



<script setup lang="ts">
import { ref } from 'vue'
import _ from 'lodash'
import { get, patch } from '@/services/api'
import MainOrderChart from '@/components/admin/components/MainOrderChart.vue'
import SupportOverview from './SupportOverview.vue';
import DashboardCard from './DashboardCard.vue';
import type { DashboardStats } from '@/types';
// ---------------- State ----------------
const searchQuery = ref('')
const searchResults = ref([])
const selectedItem = ref(null)
const userServices = ref([])
const userServicesLoading = ref(false)
const activeTab = ref('details')
const userEditMode = ref(false)
const userEditData = ref({})
const serviceEditMode = ref(false)
const serviceEditData = ref({})
const editMode = ref(false)
const editData = ref({})

const tabs = ref([
  { id: 'details', label: 'Details' },
  { id: 'user', label: 'User' },
  { id: 'addons', label: 'Addons' },
  { id: 'domains', label: 'Domains' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'lve', label: 'LVE Usage' }
])

const stats = ref<DashboardStats>({
  users_count: 0,
  invoices_count: 0,
  support_tickets_count: 0,
  active_users_count: 0,
  pending_invoices_count: 0,
  open_tickets_count: 0
});

const domainEditMode = ref(false)
const domainEditData = ref([])
const domainStatusOptions = ref(['Active', 'Pending', 'Expired', 'Cancelled'])
const statusOptions = ref([
  'Active', 'Inactive', 'Suspended', 'Terminated',
  'Cancelled', 'Fraud', 'Pending', 'Refunded',
  'Draft', 'Upgrade/Downgrade'
])

// ---------------- Utilities ----------------
const statusBadgeClasses = (status) => {
  const statusLower = status.toLowerCase()
  if (statusLower === 'active') return 'bg-green-100 text-green-800'
  if (statusLower === 'suspended') return 'bg-yellow-100 text-yellow-800'
  if (statusLower === 'terminated' || statusLower === 'cancelled') return 'bg-red-100 text-red-800'
  if (statusLower === 'pending') return 'bg-blue-100 text-blue-800'
  return 'bg-gray-100 text-gray-800'
}

const getUsageClass = (usage) => {
  if (!usage) return 'bg-blue-500'
  if (usage > 90) return 'bg-red-500'
  if (usage > 70) return 'bg-yellow-500'
  return 'bg-green-500'
}

const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleDateString()
}

const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A'
  return new Date(dateString).toLocaleString()
}

const formatCurrency = (amount) => {
  if (!amount) return '$0.00'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

// ---------------- Search ----------------
const debouncedSearch = _.debounce(async () => {
  if (searchQuery.value.length > 2) {
    try {
      const results = await get('/api/search/', { params: { q: searchQuery.value } })
      searchResults.value = [
        ...results.users.map(user => ({ ...user, type: 'user' })),
        ...results.services.map(service => ({ ...service, type: 'service' }))
      ]
    } catch (error) {
      console.error('Search error:', error)
      searchResults.value = []
    }
  } else {
    searchResults.value = []
  }
}, 300)

// ---------------- Selection ----------------
const selectResult = async (result) => {
  searchResults.value = []
  searchQuery.value = ''

  if (result.type === 'user') {
    try {
      const user = await get(`/api/users/${result.id}/`)
      selectedItem.value = { type: 'user', details: user }
      await fetchUserServices(result.id)
      activeTab.value = 'user'
    } catch (error) {
      console.error('Error fetching user details:', error)
    }
  } else {
    try {
      const service = await get(`/api/services/${result.id}/?expand=user,related_domain,invoice`)
      selectedItem.value = { type: 'service', details: service }
      activeTab.value = 'details'
    } catch (error) {
      console.error('Error fetching service details:', error)
    }
  }
}

const fetchUserServices = async (userId) => {
  userServicesLoading.value = true
  try {
    const services = await get('/api/services/', { params: { user_id: userId } })
    userServices.value = Array.isArray(services) ? services : (services.results || [])
  } catch (error) {
    console.error('Error fetching user services:', error)
    userServices.value = []
  } finally {
    userServicesLoading.value = false
  }
}

const selectService = async (service) => {
  try {
    const serviceDetails = await get(`/api/services/${service.id}/?expand=user,related_domain,invoice`)
    selectedItem.value = { type: 'service', details: serviceDetails }
    activeTab.value = 'details'
  } catch (error) {
    console.error('Error fetching service details:', error)
  }
}

// ---------------- Edit Handlers ----------------
const toggleUserEditMode = () => {
  userEditMode.value = !userEditMode.value
  if (userEditMode.value && selectedItem.value?.type === 'user') {
    userEditData.value = _.cloneDeep(selectedItem.value.details)
  }
}

const saveUserChanges = async () => {
  if (!selectedItem.value || selectedItem.value.type !== 'user') return
  try {
    const updateData = {
      username: userEditData.value.username,
      email: userEditData.value.email,
      first_name: userEditData.value.first_name,
      last_name: userEditData.value.last_name,
      is_active: userEditData.value.is_active
    }
    const updatedUser = await patch(`/api/users/${selectedItem.value.details.id}/`, updateData)
    selectedItem.value.details = updatedUser
    userEditMode.value = false
  } catch (error) {
    console.error('Error saving user changes:', error)
  }
}

const toggleServiceEditMode = () => {
  serviceEditMode.value = !serviceEditMode.value
  if (serviceEditMode.value && selectedItem.value?.type === 'service') {
    serviceEditData.value = _.cloneDeep(selectedItem.value.details)
  }
}

const saveServiceChanges = async () => {
  if (!selectedItem.value || selectedItem.value.type !== 'service') return
  try {
    const updateData = {
      status: serviceEditData.value.status,
      product_domain: serviceEditData.value.product_domain,
      billingterm: serviceEditData.value.billingterm,
      recurring_amount: serviceEditData.value.recurring_amount,
      next_billing_date: serviceEditData.value.next_billing_date,
      lve_speed: serviceEditData.value.lve_speed,
      lve_pmem: serviceEditData.value.lve_pmem,
      lve_io: serviceEditData.value.lve_io,
      user: userEditMode.value ? userEditData.value : null
    }

    const payload = Object.fromEntries(
      Object.entries(updateData).filter(([_, v]) => v !== null && v !== undefined)
    )

    const updatedService = await patch(
      `/api/services/${selectedItem.value.details.id}/`,
      payload
    )

    selectedItem.value.details = updatedService
    serviceEditMode.value = false
    userEditMode.value = false
  } catch (error) {
    console.error('Error saving service changes:', error)
  }
}

const toggleDomainEditMode = () => {
  domainEditMode.value = !domainEditMode.value
  if (domainEditMode.value) {
    domainEditData.value = _.cloneDeep(selectedItem.value.details.related_domain)
  }
}

const saveDomainChanges = async () => {
  try {
    const updatePromises = domainEditData.value.map(domain =>
      patch(`/api/domains/${domain.id}/`, domain)
    )
    await Promise.all(updatePromises)
    const updatedService = await get(
      `/api/services/${selectedItem.value.details.id}/?expand=related_domain`
    )
    selectedItem.value.details.related_domain = updatedService.related_domain
    domainEditMode.value = false
  } catch (error) {
    console.error('Error saving domain changes:', error)
  }
}
</script>


<style scoped>
.products-and-services-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.search-container {
  position: relative;
  margin-bottom: 30px;
}

.search-input {
  width: 100%;
  padding: 12px 20px;
  font-size: 16px;
  border: 1px solid #ddd;
  border-radius: 4px;
  box-sizing: border-box;
}

.search-results {
  position: absolute;
  width: 100%;
  max-height: 400px;
  overflow-y: auto;
  background: white;
  border: 1px solid #ddd;
  border-top: none;
  border-radius: 0 0 4px 4px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  z-index: 1000;
}

.search-result-item {
  padding: 10px 15px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
}

.search-result-item:hover {
  background-color: #f5f5f5;
}

.result-type {
  display: inline-block;
  padding: 2px 6px;
  background: #eee;
  border-radius: 3px;
  font-size: 12px;
  margin-right: 10px;
}

.main-content {
  background: white;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  overflow: hidden;
}

.tabs {
  display: flex;
  border-bottom: 1px solid #ddd;
}

.tabs button {
  padding: 12px 20px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #666;
}

.tabs button.active {
  color: #2c3e50;
  border-bottom: 2px solid #2c3e50;
  font-weight: bold;
}

.tab-content {
  padding: 20px;
}

.user-details, .service-details, .addons-tab, .domains-tab, .invoices-tab, .lve-tab {
  margin-bottom: 20px;
}

.user-info > div, .service-info > div {
  margin-bottom: 10px;
}

.services-list, .addons-list, .domains-list, .invoices-list, .lve-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
  margin-top: 15px;
}

.service-item, .addon-item, .domain-item, .invoice-item, .lve-item {
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 4px;
  cursor: pointer;
}

.service-item:hover, .addon-item:hover, .domain-item:hover, .invoice-item:hover, .lve-item:hover {
  background-color: #f9f9f9;
}

.status-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 12px;
  color: white;
}

.status-badge.active {
  background-color: #28a745;
}

.status-badge.pending {
  background-color: #ffc107;
  color: #212529;
}

.status-badge.suspended {
  background-color: #dc3545;
}

.status-badge.terminated, .status-badge.cancelled, .status-badge.expired {
  background-color: #6c757d;
}

.empty-state {
  text-align: center;
  padding: 50px 20px;
  color: #666;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 20px;
  color: #ddd;
}

.no-results {
  padding: 20px;
  text-align: center;
  color: #666;
  background-color: #f9f9f9;
  border-radius: 4px;
}

/* Custom scrollbar for search results */
.search-results::-webkit-scrollbar {
  width: 8px;
}
.search-results::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 0 0 8px 8px;
}
.search-results::-webkit-scrollbar-thumb {
  background: #cbd5e0;
  border-radius: 4px;
}
.search-results::-webkit-scrollbar-thumb:hover {
  background: #a0aec0;
}



.poppins-medium {
  font-family: "Poppins", sans-serif;
  font-weight: 500;
  font-style: normal;
}





</style>