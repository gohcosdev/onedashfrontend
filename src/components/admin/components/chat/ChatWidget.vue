<template>
  <div class="fixed bottom-5 right-5 z-50">
    <!-- Chat Bubble -->
    <button 
      v-if="!isOpen" 
      @click="toggleChat"
      class="bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-opacity-50 transition-transform transform hover:scale-110"
    >
      <MessageSquare :size="32" />
    </button>

    <!-- Chat Window -->
    <div 
      v-if="isOpen"
      class="w-[90vw] h-[70vh] md:w-[400px] md:h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col transition-all duration-300 ease-in-out"
    >
      <!-- Header -->
      <header class="bg-blue-600 text-white p-4 flex justify-between items-center rounded-t-2xl shadow-md">
        <div>
          <h2 class="text-lg font-semibold">Customer Support</h2>
          <span 
            class="text-xs flex items-center mt-1" 
            :class="{ 
              'text-green-300': connectionState === 'OPEN', 
              'text-yellow-300': connectionState === 'CONNECTING', 
              'text-red-300': connectionState === 'CLOSED' 
            }"
          >
            <span 
              class="w-2 h-2 rounded-full mr-2" 
              :class="{ 
                'bg-green-400': connectionState === 'OPEN', 
                'bg-yellow-400': connectionState === 'CONNECTING', 
                'bg-red-400': connectionState === 'CLOSED' 
              }"
            ></span>
            {{ connectionState === 'OPEN' ? 'Online' : (connectionState === 'CONNECTING' ? 'Connecting...' : 'Offline') }}
          </span>
        </div>
        <button @click="toggleChat" class="text-white hover:text-blue-200">
          <X :size="24" />
        </button>
      </header>

      <!-- Message List -->
      <div 
        ref="messageListEl" 
        class="flex-1 p-4 overflow-y-auto bg-gray-50"
      >
        <div 
          v-for="message in messages" 
          :key="message.id" 
          class="mb-4"
        >
          <div 
            class="flex items-end" 
            :class="{ 'justify-end': message.user?.id === currentUserId }"
          >
            <div 
              class="flex flex-col space-y-1 text-sm max-w-xs mx-2" 
              :class="{ 
                'order-2 items-start': message.user?.id !== currentUserId, 
                'order-1 items-end': message.user?.id === currentUserId 
              }"
            >
              <div>
                <span 
                  class="px-4 py-2 rounded-2xl inline-block" 
                  :class="{ 
                    'rounded-bl-none bg-gray-200 text-gray-800': message.user?.id !== currentUserId, 
                    'rounded-br-none bg-blue-600 text-white': message.user?.id === currentUserId 
                  }"
                >
                  {{ message.content }}
                </span>
              </div>
            </div>
            <div 
              class="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-gray-600" 
              :class="{ 
                'order-1': message.user?.id !== currentUserId, 
                'order-2': message.user?.id === currentUserId 
              }"
            >
              {{ getDisplayInitial(message) }}
            </div>
          </div>
        </div>
      </div>

      <!-- Message Input -->
      <footer class="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
        <div class="relative">
          <input
            type="text"
            v-model="newMessage"
            @keyup.enter="handleSendMessage"
            placeholder="Type your message..."
            class="w-full py-3 pl-4 pr-12 text-sm bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            :disabled="connectionState !== 'OPEN'"
          />
          <button 
            @click="handleSendMessage" 
            class="absolute right-2 top-1/2 -translate-y-1/2 bg-blue-600 text-white rounded-full p-2.5 hover:bg-blue-700 focus:outline-none transition-transform transform hover:scale-110" 
            :disabled="connectionState !== 'OPEN'"
          >
            <Send :size="18" />
          </button>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useChatStore } from '@/store/chat';
import { useAuthStore } from '@/store/auth';
import { Send, MessageSquare, X } from 'lucide-vue-next';

const chatStore = useChatStore();
const authStore = useAuthStore();
const newMessage = ref('');
const messageListEl = ref(null);

// Computed properties
const isOpen = computed(() => chatStore.isWidgetOpen);
const messages = computed(() => chatStore.messages);
const connectionState = computed(() => chatStore.connectionState);
const currentUserId = computed(() => authStore.user?.id);

// Auto-scrolling function
const scrollToBottom = async () => {
  await nextTick();
  if (messageListEl.value) {
    messageListEl.value.scrollTop = messageListEl.value.scrollHeight;
  }
};

// Watchers
watch(messages, scrollToBottom, { deep: true });

// Lifecycle hooks
onMounted(() => {
  if (isOpen.value) {
    scrollToBottom();
  }
});

// Methods
const getDisplayInitial = (message) => {
  // If user is Guest and we have guest_name, use that
  if (message.user?.username === 'Guest' && message.guest_name) {
    return message.guest_name.charAt(0).toUpperCase();
  }
  // Otherwise use the username
  return message.user?.username?.charAt(0).toUpperCase() || 'G';
};

const handleSendMessage = () => {
  const trimmedMessage = newMessage.value.trim();
  if (trimmedMessage) {
    chatStore.sendMessage(trimmedMessage);
    newMessage.value = '';
  }
};

const toggleChat = chatStore.toggleWidget;
</script>