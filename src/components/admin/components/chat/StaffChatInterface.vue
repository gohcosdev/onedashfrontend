<template>
  <div class="flex h-screen bg-gray-100 font-sans text-gray-800">
    <!-- Sidebar for Conversation List -->
    <aside class="w-1/3 lg:w-1/4 bg-white border-r border-gray-200 flex flex-col">
      <header class="p-4 border-b border-gray-200">
        <div class="flex items-center justify-between mb-3">
          <h1 class="text-xl font-bold text-gray-700">Conversations</h1>
          <button 
            @click="refreshConversations" 
            :disabled="isRefreshing"
            class="chat-btn p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
            title="Refresh conversations"
          >
            <RefreshCw :size="18" :class="{ 'animate-spin': isRefreshing }" />
          </button>
        </div>
        
        <!-- Filter Tabs -->
        <div class="flex gap-2 text-sm">
          <button 
            @click="statusFilter = 'all'"
            :class="['chat-btn px-3 py-1.5 rounded-lg transition-colors',
                     statusFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']"
          >
            All ({{ conversations.length }})
          </button>
          <button 
            @click="statusFilter = 'open'"
            :class="['chat-btn px-3 py-1.5 rounded-lg transition-colors',
                     statusFilter === 'open' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']"
          >
            Open ({{ openCount }})
          </button>
          <button 
            @click="statusFilter = 'closed'"
            :class="['chat-btn px-3 py-1.5 rounded-lg transition-colors',
                     statusFilter === 'closed' ? 'bg-gray-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200']"
          >
            Closed ({{ closedCount }})
          </button>
        </div>
      </header>
      
      <div class="flex-1 overflow-y-auto">
        <ul v-if="filteredConversations.length > 0">
          <li v-for="conv in filteredConversations" :key="conv.id"
              @click="openConversation(conv.id)"
              :class="['p-4 cursor-pointer hover:bg-indigo-50 border-l-4 transition-colors',
                       activeConversationId === conv.id ? 'bg-indigo-50 border-indigo-500' : 'border-transparent']">
            <div class="font-semibold flex items-center gap-2 mb-1">
              <template v-if="conv.client">
                {{ conv.client.username }}
                <span v-if="conv.client.is_staff" class="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-700">
                  Staff
                </span>
              </template>
              <template v-else>
                <span>{{ conv.guest_name || 'Anonymous User' }}</span>
                <span class="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-600">
                  Guest
                </span>
              </template>
            </div>
            <div v-if="!conv.client && conv.guest_email" class="text-xs text-gray-500 mb-1">
              {{ conv.guest_email }}
            </div>
            <div class="flex items-center justify-between text-xs text-gray-500">
              <span :class="[
                'px-2 py-0.5 rounded-full font-medium',
                conv.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              ]">
                {{ conv.status }}
              </span>
              <span>{{ formatDate(conv.created_at) }}</span>
            </div>
          </li>
        </ul>
        <div v-else class="flex flex-col items-center justify-center h-full text-gray-400 p-4">
          <MessageSquare :size="48" class="mb-3 opacity-50" />
          <p class="text-sm text-center">No {{ statusFilter === 'all' ? '' : statusFilter }} conversations</p>
        </div>
      </div>
    </aside>

    <!-- Main Chat Area -->
    <main class="flex-1 flex flex-col">
      <template v-if="activeConversation">
        <!-- Chat Header -->
        <header class="bg-white p-4 border-b border-gray-200">
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <User class="mr-3 text-gray-600" :size="24" />
              <div>
                <h2 class="text-lg font-semibold flex items-center gap-2">
                  <template v-if="activeConversation.client">
                    {{ activeConversation.client.username }}
                    <span v-if="activeConversation.client.is_staff" class="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                      Staff
                    </span>
                  </template>
                  <template v-else>
                    <span>{{ activeConversation.guest_name || 'Anonymous User' }}</span>
                    <span v-if="activeConversation.guest_email" class="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                      {{ activeConversation.guest_email }}
                    </span>
                    <span v-else class="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                      Guest
                    </span>
                  </template>
                </h2>
                <span class="text-xs flex items-center mt-1" :class="{ 'text-green-500': connectionState === 'OPEN', 'text-yellow-500': connectionState === 'CONNECTING', 'text-red-500': connectionState === 'CLOSED' }">
                  <span class="w-2 h-2 rounded-full mr-2" :class="{ 'bg-green-500': connectionState === 'OPEN', 'bg-yellow-500': connectionState === 'CONNECTING', 'bg-red-500': connectionState === 'CLOSED' }"></span>
                  {{ connectionState }}
                </span>
              </div>
            </div>
            
            <!-- Action Buttons -->
            <div class="flex gap-2">
              <button 
                v-if="activeConversation.status === 'open'"
                @click="closeConversation"
                class="chat-btn px-3 py-1.5 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-1"
              >
                <CheckCircle :size="16" />
                Close Chat
              </button>
              <button 
                v-else-if="activeConversation.status === 'closed'"
                @click="reopenConversation"
                class="chat-btn px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
              >
                <RotateCcw :size="16" />
                Reopen
              </button>
            </div>
          </div>
        </header>

        <!-- Message Display -->
        <div ref="messageListEl" class="flex-1 p-6 overflow-y-auto bg-gray-50">
          <div v-for="message in messages" :key="message.id" class="mb-4">
            <div class="flex items-end" :class="{ 'justify-end': message.user?.is_staff }">
              <div class="flex flex-col space-y-1 text-sm max-w-lg mx-2" :class="{ 'order-2 items-start': !message.user?.is_staff, 'order-1 items-end': message.user?.is_staff }">
                <div>
                  <span class="px-4 py-2 rounded-2xl inline-block" :class="{ 'rounded-bl-none bg-white text-gray-800 shadow': !message.user?.is_staff, 'rounded-br-none bg-indigo-600 text-white': message.user?.is_staff }">
                    {{ message.content }}
                  </span>
                </div>
              </div>
              <div class="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-gray-600" :class="{ 'order-1': !message.user?.is_staff, 'order-2': message.user?.is_staff }">
                {{ message.user?.username?.charAt(0).toUpperCase() || 'G' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Message Input -->
        <footer class="bg-white p-4 border-t border-gray-200">
          <div class="relative">
            <input
              type="text"
              v-model="newMessage"
              @keyup.enter="handleSendMessage"
              placeholder="Type your message to the client..."
              class="w-full py-3 pl-4 pr-12 text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            />
            <button @click="handleSendMessage" class="chat-btn absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white rounded-full p-2.5 hover:bg-indigo-700 focus:outline-none transition-transform transform hover:scale-110">
              <Send :size="18" />
            </button>
          </div>
        </footer>
      </template>

      <!-- Placeholder when no chat is selected -->
      <template v-else>
        <div class="flex-1 flex items-center justify-center text-center text-gray-500 bg-gray-50">
          <div>
            <MessageSquare :size="64" class="mx-auto text-gray-300" />
            <h2 class="mt-4 text-xl font-medium">Select a conversation</h2>
            <p class="mt-1 text-sm">Choose a conversation from the left panel to start chatting.</p>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useChatStore } from '@/store/chat';
import { Send, MessageSquare, User, RefreshCw, CheckCircle, RotateCcw } from 'lucide-vue-next';

const chatStore = useChatStore();
const newMessage = ref('');
const messageListEl = ref(null);
const statusFilter = ref('all'); // 'all', 'open', 'closed'
const isRefreshing = ref(false);
let refreshInterval = null;

// Computed properties
const conversations = computed(() => chatStore.conversations);
const activeConversation = computed(() => chatStore.activeConversation);
const messages = computed(() => chatStore.messages);
const connectionState = computed(() => chatStore.connectionState);
const activeConversationId = computed(() => chatStore.activeConversationId);

// Filter conversations by status
const filteredConversations = computed(() => {
  if (statusFilter.value === 'all') {
    return conversations.value;
  }
  return conversations.value.filter(conv => conv.status === statusFilter.value);
});

// Count conversations by status
const openCount = computed(() => 
  conversations.value.filter(conv => conv.status === 'open').length
);

const closedCount = computed(() => 
  conversations.value.filter(conv => conv.status === 'closed').length
);

// Handle page visibility changes
const handleVisibilityChange = async () => {
  if (!document.hidden) {
    // User came back to the page, refresh conversations
    await chatStore.fetchConversations();
  }
};

// Lifecycle Hooks
onMounted(async () => {
  await chatStore.fetchConversations();
  
  // Auto-refresh conversations every 10 seconds (for real-time updates)
  refreshInterval = setInterval(async () => {
    await chatStore.fetchConversations();
  }, 10000);
  
  // Listen for page visibility changes
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  // Clean up interval
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
  
  // Remove visibility listener
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  
  // Disconnect WebSocket
  chatStore.disconnect();
});

// Auto-scrolling Logic
const scrollToBottom = async () => {
  await nextTick();
  if (messageListEl.value) {
    messageListEl.value.scrollTop = messageListEl.value.scrollHeight;
  }
};

// Watchers
watch(messages, async (newMessages, oldMessages) => {
  scrollToBottom();
  
  // If new messages arrived and it's not the initial load, refresh conversations
  // to update unread counts, last message, etc.
  if (oldMessages && newMessages.length > oldMessages.length) {
    await chatStore.fetchConversations();
  }
}, { deep: true });

// Methods
const openConversation = (conversationId) => {
  if (activeConversationId.value !== conversationId) {
    chatStore.connect(conversationId);
  }
};

const handleSendMessage = () => {
  const trimmedMessage = newMessage.value.trim();
  if (trimmedMessage) {
    chatStore.sendMessage(trimmedMessage);
    newMessage.value = '';
  }
};

const refreshConversations = async () => {
  isRefreshing.value = true;
  try {
    await chatStore.fetchConversations();
  } finally {
    // Keep spinning for at least 500ms for visual feedback
    setTimeout(() => {
      isRefreshing.value = false;
    }, 500);
  }
};

const closeConversation = async () => {
  if (!activeConversation.value) return;
  
  if (confirm('Are you sure you want to close this conversation?')) {
    try {
      await chatStore.updateConversationStatus(activeConversation.value.id, 'closed');
      // Refresh to show updated status
      await chatStore.fetchConversations();
    } catch (error) {
      alert('Failed to close conversation. Please try again.');
    }
  }
};

const reopenConversation = async () => {
  if (!activeConversation.value) return;
  
  try {
    await chatStore.updateConversationStatus(activeConversation.value.id, 'open');
    // Refresh to show updated status
    await chatStore.fetchConversations();
  } catch (error) {
    alert('Failed to reopen conversation. Please try again.');
  }
};

const getMessageInitial = (message) => {
  // If user is Guest and we have guest_name, use that
  if (message.user?.username === 'Guest' && message.guest_name) {
    return message.guest_name.charAt(0).toUpperCase();
  }
  // Otherwise use the username
  return message.user?.username?.charAt(0).toUpperCase() || 'G';
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString();
};
</script>

<style scoped>
/* Override parent dashboard button styles for chat interface */
.chat-btn {
  all: initial;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s ease;
}

/* Ensure proper styling is maintained */
button.chat-btn {
  background: initial !important;
  color: initial !important;
  border: initial !important;
  border-radius: initial !important;
  padding: initial !important;
  font-weight: initial !important;
  font-size: initial !important;
  box-shadow: initial !important;
}

/* Refresh button animation */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>