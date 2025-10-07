<template>
  <div class="fixed inset-0 bg-white bg-opacity-50 flex items-center justify-center z-50" @click.self="$emit('close')">
    <div class="card w-full max-w-md mx-4 animate-slide-up">
      <div class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-gray-900">Edit User</h2>
          <button @click="$emit('close')" class="text-gray-400 hover:text-gray-600">
            <X class="h-5 w-5" />
          </button>
        </div>

        <form @submit.prevent="handleUpdate" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              :value="user.email"
              type="email"
              disabled
              class="input-field bg-gray-50 text-gray-500"
            />
            <p class="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>

          <div v-if="canEdit('firstName')">
            <label for="firstName" class="block text-sm font-medium text-gray-700 mb-1">
              First Name
            </label>
            <input
              id="firstName"
              v-model="form.firstName"
              type="text"
              class="input-field"
            />
          </div>

          <div v-if="canEdit('lastName')">
            <label for="lastName" class="block text-sm font-medium text-gray-700 mb-1">
              Last Name
            </label>
            <input
              id="lastName"
              v-model="form.lastName"
              type="text"
              class="input-field"
            />
          </div>

          <div v-if="canEdit('role')">
            <label for="role" class="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select id="role" v-model="form.role" class="input-field">
              <option value="user">User</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div v-if="canEdit('status')">
            <label for="status" class="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select id="status" v-model="form.status" class="input-field">
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div class="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              @click="$emit('close')"
              class="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="loading"
              class="btn btn-primary"
            >
              <Loader2 v-if="loading" class="h-4 w-4 mr-2 animate-spin" />
              Update User
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { X, Loader2 } from 'lucide-vue-next';
import type { User } from '../types/user';

const props = defineProps<{
  user: User;
  allowedEditFields: string[];
}>();

const emit = defineEmits<{
  close: [];
  update: [id: string, userData: Partial<User>];
}>();

const loading = ref(false);

const form = reactive({
  firstName: props.user.firstName,
  lastName: props.user.lastName,
  role: props.user.role,
  status: props.user.status
});

const canEdit = (field: string) => {
  return props.allowedEditFields.includes(field);
};

const handleUpdate = async () => {
  loading.value = true;
  try {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const updates: Partial<User> = {};
    if (canEdit('firstName')) updates.firstName = form.firstName;
    if (canEdit('lastName')) updates.lastName = form.lastName;
    if (canEdit('role')) updates.role = form.role;
    if (canEdit('status')) updates.status = form.status;
    
    emit('update', props.user.id, updates);
  } finally {
    loading.value = false;
  }
};
</script>