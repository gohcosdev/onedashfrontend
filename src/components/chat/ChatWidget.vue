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
      <!-- Department Selection Screen (shown before chat starts) -->
      <div v-if="!hasStartedChat" class="flex flex-col h-full">
        <!-- Header -->
        <header class="bg-blue-600 text-white p-4 flex justify-between items-center rounded-t-2xl shadow-md">
          <h2 class="text-lg font-semibold">Start a Conversation</h2>
          <button @click="toggleChat" class="text-white hover:text-blue-200">
            <X :size="24" />
          </button>
        </header>

        <!-- Department Selection Form -->
        <div class="flex-1 p-6 bg-gray-50 flex flex-col justify-center">
          <div class="mb-6 text-center">
            <h3 class="text-xl font-semibold text-gray-800 mb-2">How can we help you?</h3>
            <p class="text-sm text-gray-600">Select the department you'd like to chat with</p>
          </div>

          <!-- Department Options -->
          <div class="space-y-3 mb-6">
            <button
              v-for="dept in departments"
              :key="dept.value"
              @click="selectDepartment(dept.value)"
              :class="[
                'w-full p-4 rounded-lg border-2 transition-all duration-200 text-left',
                selectedDepartment === dept.value
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300 bg-white'
              ]"
            >
              <div class="flex items-center">
                <div :class="[
                  'w-10 h-10 rounded-full flex items-center justify-center mr-3',
                  dept.color
                ]">
                  <component :is="dept.icon" :size="20" class="text-white" />
                </div>
                <div>
                  <div class="font-semibold text-gray-800">{{ dept.label }}</div>
                  <div class="text-xs text-gray-600">{{ dept.description }}</div>
                </div>
              </div>
            </button>
          </div>

          <!-- Start Chat Button -->
          <button
            @click="startChatWithDepartment"
            :disabled="!selectedDepartment || isStarting"
            :class="[
              'w-full py-3 rounded-lg font-semibold transition-all duration-200',
              selectedDepartment && !isStarting
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            ]"
          >
            <span v-if="!isStarting">Start Chat</span>
            <span v-else class="flex items-center justify-center">
              <Loader class="animate-spin mr-2" :size="18" />
              Connecting...
            </span>
          </button>
        </div>
      </div>

      <!-- Chat Interface (shown after department is selected) -->
      <div v-else class="flex flex-col h-full">
        <!-- Header -->
        <header class="bg-blue-600 text-white p-4 flex justify-between items-center rounded-t-2xl shadow-md">
          <div>
            <h2 class="text-lg font-semibold">Customer Support</h2>
            <div class="flex items-center gap-2 mt-1">
              <!-- Department Badge -->
              <span class="text-xs px-2 py-0.5 rounded-full bg-white/20">
                {{ getDepartmentLabel(selectedDepartment) }}
              </span>
              <!-- Connection Status -->
              <span
                class="text-xs flex items-center"
                :class="{
                  'text-green-300': connectionState === 'OPEN',
                  'text-yellow-300': connectionState === 'CONNECTING',
                  'text-red-300': connectionState === 'CLOSED'
                }"
              >
                <span
                  class="w-2 h-2 rounded-full mr-1"
                  :class="{
                    'bg-green-400': connectionState === 'OPEN',
                    'bg-yellow-400': connectionState === 'CONNECTING',
                    'bg-red-400': connectionState === 'CLOSED'
                  }"
                ></span>
                {{ connectionState === 'OPEN' ? 'Online' : (connectionState === 'CONNECTING' ? 'Connecting...' : 'Offline') }}
              </span>
            </div>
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
              :class="{ 'justify-end': message.user.id === currentUserId }"
            >
              <div
                class="flex flex-col space-y-1 text-sm max-w-xs mx-2"
                :class="{
                  'order-2 items-start': message.user.id !== currentUserId,
                  'order-1 items-end': message.user.id === currentUserId
                }"
              >
                <div>
                  <span
                    class="px-4 py-2 rounded-2xl inline-block"
                    :class="{
                      'rounded-bl-none bg-gray-200 text-gray-800': message.user.id !== currentUserId,
                      'rounded-br-none bg-blue-600 text-white': message.user.id === currentUserId
                    }"
                  >
                    {{ message.content }}
                  </span>
                </div>
              </div>
              <div
                class="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-gray-600"
                :class="{
                  'order-1': message.user.id !== currentUserId,
                  'order-2': message.user.id === currentUserId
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useChatStore } from '@/store/chat';
import { useAuthStore } from '@/store/auth';
import { Send, MessageSquare, X, Loader, ShoppingCart, Headphones, Award } from 'lucide-vue-next';

// Props to allow setting default department from parent component
const props = defineProps({
  defaultDepartment: {
    type: String,
    default: null,
    validator: (value) => !value || ['sales', 'support', 'quality'].includes(value)
  }
});

const chatStore = useChatStore();
const authStore = useAuthStore();
const newMessage = ref('');
const messageListEl = ref(null);
const selectedDepartment = ref(props.defaultDepartment);
const hasStartedChat = ref(false);
const isStarting = ref(false);

// Department configuration
const departments = [
  {
    value: 'sales',
    label: 'Sales',
    description: 'Product inquiries and purchases',
    icon: ShoppingCart,
    color: 'bg-purple-600'
  },
  {
    value: 'support',
    label: 'Support',
    description: 'Technical help and assistance',
    icon: Headphones,
    color: 'bg-blue-600'
  },
  {
    value: 'quality',
    label: 'Quality',
    description: 'Feedback and quality concerns',
    icon: Award,
    color: 'bg-emerald-600'
  }
];

// Computed properties
const isOpen = computed(() => chatStore.isWidgetOpen);
const messages = computed(() => chatStore.messages);
const connectionState = computed(() => chatStore.connectionState);
const currentUserId = computed(() => authStore.user?.id);

// Check if there's an existing conversation
onMounted(() => {
  const existingConversationId = localStorage.getItem('conversationId');
  const storedDepartment = localStorage.getItem('chatDepartment');

  if (existingConversationId && storedDepartment) {
    hasStartedChat.value = true;
    selectedDepartment.value = storedDepartment;
  } else if (props.defaultDepartment) {
    // If default department is provided, auto-select it
    selectedDepartment.value = props.defaultDepartment;
  }
});

// Auto-scrolling function
const scrollToBottom = async () => {
  await nextTick();
  if (messageListEl.value) {
    messageListEl.value.scrollTop = messageListEl.value.scrollHeight;
  }
};

// Watchers
watch(messages, scrollToBottom, { deep: true });
watch(isOpen, (newVal) => {
  if (newVal) {
    scrollToBottom();
  }
});

// Methods
const selectDepartment = (dept) => {
  selectedDepartment.value = dept;
};

const getDepartmentLabel = (dept) => {
  const department = departments.find(d => d.value === dept);
  return department ? department.label : dept;
};

const startChatWithDepartment = async () => {
  if (!selectedDepartment.value || isStarting.value) return;

  isStarting.value = true;

  try {
    // Store the department selection
    localStorage.setItem('chatDepartment', selectedDepartment.value);

    // Start conversation with department info
    await chatStore.startOrResumeConversation({
      department: selectedDepartment.value
    });

    hasStartedChat.value = true;
  } catch (error) {
    console.error('Failed to start chat:', error);
    alert('Failed to start chat. Please try again.');
  } finally {
    isStarting.value = false;
  }
};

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

const toggleChat = () => {
  chatStore.toggleWidget();
  // Reset department selection when closing if no conversation exists
  if (!isOpen.value && !localStorage.getItem('conversationId')) {
    hasStartedChat.value = false;
    if (!props.defaultDepartment) {
      selectedDepartment.value = null;
    }
  }
};
</script>