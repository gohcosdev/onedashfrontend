<template>
  <div class="card p-6 mb-8">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 flex items-center">
          <Mail class="h-5 w-5 mr-2 text-blue-600" />
          Pending Invitations
        </h2>
        <p class="text-sm text-gray-600 mt-1">
          Manage and resend invitations that haven't been accepted yet
        </p>
      </div>
      <button
        @click="loadInvitations"
        :disabled="loading"
        class="btn btn-secondary flex items-center"
      >
        <RefreshCw :class="['h-4 w-4 mr-2', loading ? 'animate-spin' : '']" />
        Refresh
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading && invitations.length === 0" class="flex justify-center py-12">
      <div class="flex items-center">
        <Loader2 class="h-6 w-6 text-blue-600 animate-spin mr-3" />
        <span class="text-gray-600">Loading invitations...</span>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else-if="invitations.length === 0" class="text-center py-12">
      <MailCheck class="h-12 w-12 text-gray-300 mx-auto mb-4" />
      <p class="text-gray-600">No pending invitations</p>
      <p class="text-sm text-gray-500 mt-1">All invitations have been accepted or expired</p>
    </div>

    <!-- Invitations List -->
    <div v-else class="space-y-4">
      <div
        v-for="invitation in invitations"
        :key="invitation.id"
        class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <div class="flex items-center gap-3 mb-2">
              <h3 class="font-medium text-gray-900">
                {{ invitation.full_name || invitation.email }}
              </h3>
              <span
                :class="[
                  'px-2 py-1 text-xs font-medium rounded-full',
                  invitation.is_expired
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                ]"
              >
                {{ invitation.is_expired ? 'Expired' : 'Pending' }}
              </span>
              <span
                v-if="invitation.resend_count > 0"
                class="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700"
                :title="`Resent ${invitation.resend_count} time${invitation.resend_count > 1 ? 's' : ''}`"
              >
                <Send class="h-3 w-3 inline mr-1" />
                {{ invitation.resend_count }}
              </span>
            </div>

            <div class="space-y-1 text-sm text-gray-600">
              <p class="flex items-center">
                <Mail class="h-4 w-4 mr-2 text-gray-400" />
                {{ invitation.email }}
              </p>
              <p class="flex items-center">
                <Shield class="h-4 w-4 mr-2 text-gray-400" />
                Role: <span class="ml-1 font-medium">{{ invitation.role || 'user' }}</span>
              </p>
              <p class="flex items-center">
                <Calendar class="h-4 w-4 mr-2 text-gray-400" />
                Invited: <span class="ml-1">{{ formatDate(invitation.created_at) }}</span>
              </p>
              <p class="flex items-center">
                <Clock class="h-4 w-4 mr-2 text-gray-400" />
                Expires: <span class="ml-1" :class="invitation.is_expired ? 'text-red-600 font-medium' : ''">
                  {{ formatDate(invitation.expires_at) }}
                </span>
              </p>
              <p v-if="invitation.invited_by" class="flex items-center">
                <User class="h-4 w-4 mr-2 text-gray-400" />
                By: <span class="ml-1">{{ invitation.invited_by.full_name || invitation.invited_by.username }}</span>
              </p>
            </div>

            <!-- Custom Message -->
            <div v-if="invitation.message" class="mt-3 p-3 bg-blue-50 border border-blue-200 rounded text-sm">
              <p class="text-gray-700 italic">"{{ invitation.message }}"</p>
            </div>
          </div>

          <!-- Actions -->
          <div class="ml-4 flex flex-col gap-2">
            <button
              @click="openResendDialog(invitation)"
              :disabled="resendingId === invitation.id || invitation.is_expired"
              class="btn btn-primary btn-sm flex items-center whitespace-nowrap"
              :class="invitation.is_expired ? 'opacity-50 cursor-not-allowed' : ''"
            >
              <Send class="h-3 w-3 mr-1" />
              {{ resendingId === invitation.id ? 'Sending...' : 'Resend' }}
            </button>
            <button
              @click="copyInviteLink(invitation)"
              class="btn btn-secondary btn-sm flex items-center whitespace-nowrap"
            >
              <Copy class="h-3 w-3 mr-1" />
              Copy Link
            </button>
            <button
              @click="viewDetails(invitation)"
              class="btn btn-secondary btn-sm flex items-center whitespace-nowrap"
            >
              <Eye class="h-3 w-3 mr-1" />
              Details
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Resend Confirmation Dialog -->
  <div 
    v-if="showResendDialog" 
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    @click.self="showResendDialog = false"
  >
    <div class="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4 w-full">
      <div class="flex items-start mb-4">
        <div class="flex-shrink-0">
          <Send class="h-6 w-6 text-blue-600" />
        </div>
        <div class="ml-3 flex-1">
          <h3 class="text-lg font-medium text-gray-900">Resend Invitation</h3>
          <p class="mt-2 text-sm text-gray-600">
            Send invitation email again to <strong>{{ selectedInvitation?.email }}</strong>
          </p>
        </div>
      </div>

      <div class="mb-4">
        <label for="customMessage" class="block text-sm font-medium text-gray-700 mb-2">
          Custom Message (Optional)
        </label>
        <textarea
          id="customMessage"
          v-model="resendMessage"
          rows="3"
          class="input-field w-full"
          placeholder="Add a custom message to this invitation..."
        ></textarea>
        <p class="text-xs text-gray-500 mt-1">
          This message will be included in the invitation email
        </p>
      </div>

      <div class="flex justify-end space-x-3">
        <button
          @click="showResendDialog = false"
          class="btn btn-secondary"
        >
          Cancel
        </button>
        <button
          @click="confirmResend"
          :disabled="resendingId !== null"
          class="btn btn-primary flex items-center"
        >
          <Loader2 v-if="resendingId" class="h-4 w-4 mr-2 animate-spin" />
          <Send v-else class="h-4 w-4 mr-2" />
          Send Invitation
        </button>
      </div>
    </div>
  </div>

  <!-- Details Dialog -->
  <div 
    v-if="showDetailsDialog && selectedInvitation" 
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    @click.self="showDetailsDialog = false"
  >
    <div class="bg-white rounded-lg shadow-xl p-6 max-w-2xl mx-4 w-full max-h-[80vh] overflow-y-auto">
      <div class="flex items-start justify-between mb-4">
        <h3 class="text-lg font-medium text-gray-900">Invitation Details</h3>
        <button @click="showDetailsDialog = false" class="text-gray-400 hover:text-gray-600">
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Email</label>
            <p class="text-sm text-gray-900">{{ selectedInvitation.email }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Full Name</label>
            <p class="text-sm text-gray-900">{{ selectedInvitation.full_name || 'N/A' }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Role</label>
            <p class="text-sm text-gray-900">{{ selectedInvitation.role || 'user' }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Status</label>
            <p class="text-sm text-gray-900">
              <span
                :class="[
                  'px-2 py-1 text-xs font-medium rounded-full',
                  selectedInvitation.is_expired
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                ]"
              >
                {{ selectedInvitation.is_expired ? 'Expired' : 'Pending' }}
              </span>
            </p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Created</label>
            <p class="text-sm text-gray-900">{{ formatDate(selectedInvitation.created_at) }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Expires</label>
            <p class="text-sm text-gray-900">{{ formatDate(selectedInvitation.expires_at) }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Resend Count</label>
            <p class="text-sm text-gray-900">{{ selectedInvitation.resend_count }}</p>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">Invited By</label>
            <p class="text-sm text-gray-900">
              {{ selectedInvitation.invited_by?.full_name || selectedInvitation.invited_by?.username || 'N/A' }}
            </p>
          </div>
        </div>

        <div v-if="selectedInvitation.message">
          <label class="block text-xs font-medium text-gray-500 mb-1">Custom Message</label>
          <div class="p-3 bg-blue-50 border border-blue-200 rounded text-sm">
            <p class="text-gray-700">{{ selectedInvitation.message }}</p>
          </div>
        </div>

        <div v-if="selectedInvitation.permissions && Object.keys(selectedInvitation.permissions).length > 0">
          <label class="block text-xs font-medium text-gray-500 mb-2">Permissions</label>
          <div class="grid grid-cols-2 gap-2">
            <div
              v-for="(value, key) in selectedInvitation.permissions"
              :key="key"
              class="flex items-center text-sm"
            >
              <CheckCircle v-if="value" class="h-4 w-4 text-green-600 mr-2" />
              <XCircle v-else class="h-4 w-4 text-gray-300 mr-2" />
              <span :class="value ? 'text-gray-900' : 'text-gray-400'">
                {{ formatPermissionName(key) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 flex justify-end">
        <button @click="showDetailsDialog = false" class="btn btn-primary">
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import {
  Mail,
  Send,
  Calendar,
  Clock,
  User,
  Shield,
  RefreshCw,
  Loader2,
  MailCheck,
  Copy,
  Eye,
  X,
  CheckCircle,
  XCircle
} from 'lucide-vue-next';

interface Invitation {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  status: string;
  message?: string;
  created_at: string;
  expires_at: string;
  is_expired: boolean;
  invited_by: {
    id: number;
    username: string;
    full_name: string;
    email: string;
  };
  resend_count: number;
  permissions: Record<string, boolean>;
}

const props = defineProps<{
  invitations: Invitation[];
  loading: boolean;
}>();

const emit = defineEmits<{
  refresh: [];
  resend: [invitationId: string, message?: string];
}>();

const showResendDialog = ref(false);
const showDetailsDialog = ref(false);
const selectedInvitation = ref<Invitation | null>(null);
const resendMessage = ref('');
const resendingId = ref<string | null>(null);

const formatDate = (dateString: string) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatPermissionName = (key: string) => {
  return key
    .replace('can_', '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const loadInvitations = () => {
  emit('refresh');
};

const openResendDialog = (invitation: Invitation) => {
  selectedInvitation.value = invitation;
  resendMessage.value = '';
  showResendDialog.value = true;
};

const confirmResend = async () => {
  if (!selectedInvitation.value) return;
  
  resendingId.value = selectedInvitation.value.id;
  try {
    emit('resend', selectedInvitation.value.id, resendMessage.value || undefined);
    showResendDialog.value = false;
    resendMessage.value = '';
  } finally {
    resendingId.value = null;
  }
};

const copyInviteLink = async (invitation: Invitation) => {
  // This would be the actual invitation link - adjust based on your setup
  const link = `${window.location.origin}/accept-invitation?id=${invitation.id}`;
  try {
    await navigator.clipboard.writeText(link);
    alert('Invitation link copied to clipboard!');
  } catch (err) {
    console.error('Failed to copy link:', err);
    alert('Failed to copy link');
  }
};

const viewDetails = (invitation: Invitation) => {
  selectedInvitation.value = invitation;
  showDetailsDialog.value = true;
};
</script>
