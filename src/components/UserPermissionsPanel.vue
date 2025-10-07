<template>
  <div class="card">
    <div class="p-4 border-b border-gray-200">
      <div class="flex items-center justify-between">
        <h3 class="text-lg font-medium text-gray-900">
          Permissions for {{ user.firstName }} {{ user.lastName }}
        </h3>
        <button
          @click="toggleExpanded"
          class="text-gray-400 hover:text-gray-600"
        >
          <ChevronDown 
            class="h-5 w-5 transition-transform" 
            :class="{ 'rotate-180': expanded }" 
          />
        </button>
      </div>
    </div>

    <div v-if="expanded" class="animate-fade-in">
      <div class="p-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="(label, key) in PERMISSION_LABELS"
            :key="key"
            class="permission-item"
          >
            <div class="flex-1">
              <label :for="`${user.id}-${key}`" class="text-sm font-medium text-gray-900">
                {{ label }}
              </label>
            </div>
            <div class="flex items-center">
              <input
                :id="`${user.id}-${key}`"
                v-model="localPermissions[key]"
                type="checkbox"
                @change="updatePermission(key, $event.target.checked)"
                class="h-4 w-4 text-green-600 rounded border-gray-300 focus:ring-green-500"
              />
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-gray-200">
          <div class="flex justify-between">
            <div class="text-sm text-gray-500">
              {{ activePermissionsCount }} of {{ totalPermissions }} permissions enabled
            </div>
            <div class="space-x-2">
              <button
                @click="enableAll"
                class="text-sm text-green-600 hover:text-green-700"
              >
                Enable All
              </button>
              <button
                @click="disableAll"
                class="text-sm text-red-600 hover:text-red-700"
              >
                Disable All
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="loading" class="p-4 bg-yellow-50 border-t border-yellow-200">
        <div class="flex items-center">
          <Loader2 class="h-4 w-4 text-yellow-600 animate-spin mr-2" />
          <span class="text-sm text-yellow-800">Updating permissions...</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import { ChevronDown, Loader2 } from 'lucide-vue-next';
import type { User, UserPermissions } from '../types/user';
import { PERMISSION_LABELS } from '../types/user';
import { userApi } from '@/api/userApi';

const props = defineProps<{
  user: User;
  loading?: boolean;
}>();

const emit = defineEmits<{
  updatePermissions: [id: string, permissions: Partial<UserPermissions>];
}>();

const expanded = ref(false);
const localPermissions = reactive({ ...props.user.permissions });

// Watch for external permission changes
watch(() => props.user.permissions, (newPermissions) => {
  Object.assign(localPermissions, newPermissions);
}, { deep: true });

const totalPermissions = computed(() => Object.keys(PERMISSION_LABELS).length);

const activePermissionsCount = computed(() => {
  return Object.values(localPermissions).filter(Boolean).length;
});

const toggleExpanded = () => {
  expanded.value = !expanded.value;
};

const updatePermission = async (key: keyof UserPermissions, value: boolean) => {
  try {
    localPermissions[key] = value;
    await userApi.updateUserPermissions(props.user.id, { [key]: value });
    emit('updatePermissions', props.user.id, { [key]: value });
  } catch (error) {
    console.error('Failed to update permission:', error);
    // Revert the local change if the API call fails
    localPermissions[key] = !value;
  }
};

const enableAll = () => {
  const allEnabled: Partial<UserPermissions> = {};
  Object.keys(PERMISSION_LABELS).forEach(key => {
    localPermissions[key as keyof UserPermissions] = true;
    allEnabled[key as keyof UserPermissions] = true;
  });
  emit('updatePermissions', props.user.id, allEnabled);
};

const disableAll = () => {
  const allDisabled: Partial<UserPermissions> = {};
  Object.keys(PERMISSION_LABELS).forEach(key => {
    localPermissions[key as keyof UserPermissions] = false;
    allDisabled[key as keyof UserPermissions] = false;
  });
  emit('updatePermissions', props.user.id, allDisabled);
};
</script>