```vue
<script setup lang="ts">
import { ref } from 'vue';
import Button from './Button.vue';

const showMenu = ref(false);
const showProfileModal = ref(false);

// Mock user data
const user = ref({
  name: 'John Doe',
  email: 'john@example.com',
  avatar: null,
  role: 'Admin',
  company: 'Acme Inc.',
  phone: '+1 (555) 123-4567'
});

const toggleMenu = () => {
  showMenu.value = !showMenu.value;
};

const closeMenu = () => {
  showMenu.value = false;
};

const openProfileModal = () => {
  showProfileModal.value = true;
  closeMenu();
};

const closeProfileModal = () => {
  showProfileModal.value = false;
};

const updateProfile = () => {
  // In a real app, this would make an API call
  closeProfileModal();
};
</script>

<template>
  <div class="relative">
    <!-- User menu button -->
    <button
      @click="toggleMenu"
      class="flex items-center space-x-3 p-1.5 rounded-full hover:bg-neutral-100 transition-colors"
    >
      <div class="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center">
        <span class="text-sm font-medium text-neutral-600">
          {{ user.name.split(' ').map(n => n[0]).join('') }}
        </span>
      </div>
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-500">
        <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
      </svg>
    </button>

    <!-- Dropdown menu -->
    <div
      v-if="showMenu"
      class="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg overflow-hidden z-50"
    >
      <div class="p-4 border-b border-neutral-200">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center">
            <span class="text-sm font-medium text-neutral-600">
              {{ user.name.split(' ').map(n => n[0]).join('') }}
            </span>
          </div>
          <div>
            <p class="text-sm font-medium text-neutral-900">{{ user.name }}</p>
            <p class="text-xs text-neutral-500">{{ user.email }}</p>
          </div>
        </div>
      </div>

      <div class="py-2">
        <button
          @click="openProfileModal"
          class="w-full px-4 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
        >
          Edit Profile
        </button>
        <button
          class="w-full px-4 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
        >
          Settings
        </button>
        <button
          class="w-full px-4 py-2 text-left text-sm text-error-600 hover:bg-neutral-50 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </div>

    <!-- Profile modal -->
    <div
      v-if="showProfileModal"
      class="fixed inset-0 bg-black bg-opacity-25 flex items-center justify-center z-50"
      @click="closeProfileModal"
    >
      <div
        class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4"
        @click.stop
      >
        <div class="p-6">
          <h3 class="text-lg font-semibold text-neutral-900 mb-4">Edit Profile</h3>
          
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-neutral-700 mb-1">
                Name
              </label>
              <input
                v-model="user.name"
                type="text"
                class="w-full rounded-md border-neutral-300 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-neutral-700 mb-1">
                Email
              </label>
              <input
                v-model="user.email"
                type="email"
                class="w-full rounded-md border-neutral-300 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-neutral-700 mb-1">
                Company
              </label>
              <input
                v-model="user.company"
                type="text"
                class="w-full rounded-md border-neutral-300 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-neutral-700 mb-1">
                Phone
              </label>
              <input
                v-model="user.phone"
                type="tel"
                class="w-full rounded-md border-neutral-300 py-1.5 px-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          <div class="flex justify-end space-x-3 mt-6">
            <Button
              variant="secondary"
              @click="closeProfileModal"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              @click="updateProfile"
            >
              Save Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
input {
  outline: none;
}
</style>
```