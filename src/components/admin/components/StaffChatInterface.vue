<template>
  <div :class="[
    'flex h-full font-sans transition-colors duration-200',
    isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'
  ]">
    <!-- Sidebar for Conversation List -->
    <aside :class="[
      'w-1/3 lg:w-1/4 border-r flex flex-col transition-colors duration-200',
      isDarkTheme ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
    ]">
      <header :class="[
        'p-4 border-b transition-colors duration-200',
        isDarkTheme ? 'border-slate-800' : 'border-gray-200'
      ]">
        <div class="flex items-center justify-between mb-3">
          <h1 :class="[
            'text-xl font-bold',
            isDarkTheme ? 'text-slate-100' : 'text-gray-900'
          ]">Conversations</h1>
          <button
            @click="refreshConversations"
            :disabled="isRefreshing"
            :class="[
              'chat-btn p-2 rounded-lg transition-colors disabled:opacity-50',
              isDarkTheme
                ? 'hover:bg-slate-800 text-slate-300'
                : 'hover:bg-gray-100 text-gray-600'
            ]"
            title="Refresh conversations"
          >
            <RefreshCw :size="18" :class="{ 'animate-spin': isRefreshing }" />
          </button>
        </div>

        <!-- Search Input -->
        <div class="mb-3">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search conversations..."
            :class="[
              'w-full px-3 py-2 text-sm rounded-lg border transition-colors',
              isDarkTheme
                ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-gray-300 text-gray-900 placeholder:text-gray-400'
            ]"
          />
        </div>

        <!-- Department Filter -->
        <div class="mb-3">
          <select
            v-model="departmentFilter"
            :class="[
              'w-full px-3 py-2 text-sm rounded-lg border transition-colors',
              isDarkTheme
                ? 'bg-slate-800 border-slate-700 text-slate-100'
                : 'bg-white border-gray-300 text-gray-900'
            ]"
          >
            <option value="all">All Departments</option>
            <option value="sales">Sales</option>
            <option value="support">Support</option>
            <option value="quality">Quality</option>
          </select>
        </div>

        <!-- Filter Tabs -->
        <div class="flex gap-2 text-sm mb-3">
          <button
            @click="statusFilter = 'all'"
            :class="[
              'chat-btn px-3 py-1.5 rounded-lg transition-colors',
              statusFilter === 'all'
                ? 'bg-blue-600 text-white'
                : isDarkTheme
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            ]"
          >
            All ({{ conversations.length }})
          </button>
          <button
            @click="statusFilter = 'open'"
            :class="[
              'chat-btn px-3 py-1.5 rounded-lg transition-colors',
              statusFilter === 'open'
                ? 'bg-emerald-600 text-white'
                : isDarkTheme
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            ]"
          >
            Open ({{ openCount }})
          </button>
          <button
            @click="statusFilter = 'closed'"
            :class="[
              'chat-btn px-3 py-1.5 rounded-lg transition-colors',
              statusFilter === 'closed'
                ? isDarkTheme ? 'bg-slate-600 text-white' : 'bg-gray-600 text-white'
                : isDarkTheme
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            ]"
          >
            Closed ({{ closedCount }})
          </button>
        </div>

        <!-- Monthly Stats -->
        <div v-if="monthlyStats" :class="[
          'p-3 rounded-lg text-sm',
          isDarkTheme ? 'bg-slate-800' : 'bg-gray-100'
        ]">
          <div class="flex items-center justify-between mb-2">
            <span :class="[
              'font-semibold',
              isDarkTheme ? 'text-slate-200' : 'text-gray-900'
            ]">This Month</span>
            <select
              v-model="selectedMonth"
              @change="loadMonthlyStats"
              :class="[
                'px-2 py-1 text-xs rounded border',
                isDarkTheme
                  ? 'bg-slate-700 border-slate-600 text-slate-100'
                  : 'bg-white border-gray-300 text-gray-900'
              ]"
            >
              <option v-for="month in availableMonths" :key="month.value" :value="month.value">
                {{ month.label }}
              </option>
            </select>
          </div>
          <div :class="[
            'text-2xl font-bold',
            isDarkTheme ? 'text-blue-400' : 'text-blue-600'
          ]">
            {{ monthlyStats.total || 0 }} chats
          </div>
        </div>
      </header>
      
      <div class="flex-1 overflow-y-auto">
        <ul v-if="filteredConversations.length > 0">
          <li v-for="conv in filteredConversations" :key="conv.id"
              @click="openConversation(conv.id)"
              :class="[
                'p-4 cursor-pointer border-l-4 transition-colors',
                activeConversationId === conv.id
                  ? isDarkTheme
                    ? 'bg-slate-800/60 border-blue-500'
                    : 'bg-blue-50 border-blue-500'
                  : isDarkTheme
                    ? 'hover:bg-slate-800/60 border-transparent'
                    : 'hover:bg-gray-50 border-transparent'
              ]">
            <div :class="[
              'font-semibold flex items-center gap-2 mb-1',
              isDarkTheme ? 'text-slate-100' : 'text-gray-900'
            ]">
              <template v-if="conv.client">
                {{ conv.client.username }}
              </template>
              <template v-else>
                <span>{{ conv.guest_name || 'Anonymous User' }}</span>
              </template>

              <!-- Department Badge -->
              <span :class="[
                'px-2 py-0.5 text-xs rounded-full',
                getDepartmentColor(conv.department)
              ]">
                {{ conv.department }}
              </span>
            </div>

            <!-- Guest Email -->
            <div v-if="!conv.client && conv.guest_email" :class="[
              'text-xs mb-1',
              isDarkTheme ? 'text-slate-400' : 'text-gray-600'
            ]">
              {{ conv.guest_email }}
            </div>

            <!-- Status and Message Count -->
            <div class="flex items-center gap-2 mb-1">
              <span :class="[
                'px-2 py-0.5 text-xs rounded-full font-medium',
                conv.status === 'open'
                  ? isDarkTheme
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-emerald-100 text-emerald-700'
                  : conv.status === 'resolved'
                    ? isDarkTheme
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'bg-blue-100 text-blue-700'
                    : isDarkTheme
                      ? 'bg-slate-700 text-slate-400'
                      : 'bg-gray-200 text-gray-600'
              ]">
                {{ conv.status }}
              </span>
              <span :class="[
                'text-xs',
                isDarkTheme ? 'text-slate-400' : 'text-gray-600'
              ]">
                {{ conv.message_count || 0 }} msgs
              </span>
            </div>

            <!-- Assigned To -->
            <div v-if="conv.assigned_to" :class="[
              'text-xs mb-1',
              isDarkTheme ? 'text-slate-400' : 'text-gray-600'
            ]">
              👤 {{ conv.assigned_to.username }}
            </div>

            <!-- Date -->
            <div :class="[
              'text-xs',
              isDarkTheme ? 'text-slate-400' : 'text-gray-600'
            ]">
              {{ formatDate(conv.last_message_at || conv.created_at) }}
            </div>
          </li>
        </ul>
        <div v-else :class="[
          'flex flex-col items-center justify-center h-full p-4',
          isDarkTheme ? 'text-slate-500' : 'text-gray-400'
        ]">
          <MessageSquare :size="48" class="mb-3 opacity-50" />
          <p class="text-sm text-center">No {{ statusFilter === 'all' ? '' : statusFilter }} conversations</p>
        </div>
      </div>
    </aside>

    <!-- Main Chat Area -->
    <main class="flex-1 flex flex-col">
      <template v-if="activeConversation">
        <!-- Chat Header -->
        <header :class="[
          'p-4 border-b transition-colors duration-200',
          isDarkTheme ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
        ]">
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <User :class="[
                'mr-3',
                isDarkTheme ? 'text-slate-400' : 'text-gray-500'
              ]" :size="24" />
              <div>
                <h2 :class="[
                  'text-lg font-semibold flex items-center gap-2',
                  isDarkTheme ? 'text-slate-100' : 'text-gray-900'
                ]">
                  <template v-if="activeConversation.client">
                    {{ activeConversation.client.username }}
                    <span :class="[
                      'text-xs px-2 py-1 rounded-full',
                      isDarkTheme
                        ? 'bg-blue-500/20 text-blue-300'
                        : 'bg-blue-100 text-blue-700'
                    ]">
                      Staff
                    </span>
                  </template>
                  <template v-else>
                    <span>{{ activeConversation.guest_name || 'Anonymous User' }}</span>
                    <span v-if="activeConversation.guest_email" :class="[
                      'text-xs px-2 py-1 rounded-full',
                      isDarkTheme
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-emerald-100 text-emerald-700'
                    ]">
                      {{ activeConversation.guest_email }}
                    </span>
                    <span v-else :class="[
                      'text-xs px-2 py-1 rounded-full',
                      isDarkTheme
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-gray-200 text-gray-700'
                    ]">
                      Guest
                    </span>
                  </template>
                </h2>
                <span class="text-xs flex items-center mt-1" :class="{
                  'text-emerald-400': connectionState === 'OPEN',
                  'text-yellow-400': connectionState === 'CONNECTING',
                  'text-red-400': connectionState === 'CLOSED'
                }">
                  <span class="w-2 h-2 rounded-full mr-2" :class="{
                    'bg-emerald-400': connectionState === 'OPEN',
                    'bg-yellow-400': connectionState === 'CONNECTING',
                    'bg-red-400': connectionState === 'CLOSED'
                  }"></span>
                  {{ connectionState }}
                </span>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-2">
              <button
                v-if="activeConversation.status === 'open'"
                @click="closeConversation"
                :class="[
                  'chat-btn px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1',
                  isDarkTheme
                    ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                    : 'bg-gray-600 text-white hover:bg-gray-700'
                ]"
              >
                <CheckCircle :size="16" />
                Close Chat
              </button>
              <button
                v-else-if="activeConversation.status === 'closed'"
                @click="reopenConversation"
                class="chat-btn px-3 py-1.5 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors flex items-center gap-1"
              >
                <RotateCcw :size="16" />
                Reopen
              </button>
            </div>
          </div>

          <!-- Department and Assignment Controls -->
          <div :class="[
            'mt-3 flex flex-wrap gap-3 items-center',
            isDarkTheme ? 'text-slate-300' : 'text-gray-700'
          ]">
            <!-- Department Selector -->
            <div class="flex items-center gap-2">
              <label class="text-xs font-medium">Department:</label>
              <select
                v-model="activeConversation.department"
                @change="updateConversationDepartment"
                :class="[
                  'px-2 py-1 text-xs rounded border',
                  isDarkTheme
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-gray-300 text-gray-900'
                ]"
              >
                <option value="sales">Sales</option>
                <option value="support">Support</option>
                <option value="quality">Quality</option>
              </select>
            </div>

            <!-- Staff Assignment (Superuser only) -->
            <div v-if="currentUser?.is_superuser" class="flex items-center gap-2">
              <label class="text-xs font-medium">Assign to:</label>
              <select
                :value="activeConversation.assigned_to?.id || ''"
                @change="assignConversation($event.target.value)"
                :class="[
                  'px-2 py-1 text-xs rounded border',
                  isDarkTheme
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-white border-gray-300 text-gray-900'
                ]"
              >
                <option value="">Unassigned</option>
                <option v-for="staff in staffUsers" :key="staff.id" :value="staff.id">
                  {{ staff.full_name || staff.username }}
                </option>
              </select>
            </div>

            <!-- Current Assignment Display (non-superuser) -->
            <div v-else-if="activeConversation.assigned_to" class="flex items-center gap-2">
              <span class="text-xs font-medium">Assigned to:</span>
              <span :class="[
                'px-2 py-1 text-xs rounded',
                isDarkTheme ? 'bg-slate-800 text-slate-100' : 'bg-gray-100 text-gray-900'
              ]">
                {{ activeConversation.assigned_to.username }}
              </span>
            </div>
          </div>
        </header>

        <!-- Message Display -->
        <div ref="messageListEl" :class="[
          'flex-1 p-6 overflow-y-auto transition-colors duration-200',
          isDarkTheme ? 'bg-slate-950' : 'bg-gray-50'
        ]">
          <div v-for="message in messages" :key="message.id" class="mb-4">
            <div class="flex items-end" :class="{ 'justify-end': message.user?.is_staff }">
              <div class="flex flex-col space-y-1 text-sm max-w-lg mx-2" :class="{ 'order-2 items-start': !message.user?.is_staff, 'order-1 items-end': message.user?.is_staff }">
                <!-- Message Bubble -->
                <div>
                  <span class="px-4 py-2 rounded-2xl inline-block" :class="
                    message.user?.is_staff
                      ? 'rounded-br-none bg-blue-600 text-white'
                      : isDarkTheme
                        ? 'rounded-bl-none bg-slate-800 text-slate-100 shadow-lg'
                        : 'rounded-bl-none bg-white text-gray-900 shadow-md'
                  ">
                    {{ message.content }}
                  </span>
                </div>
                <!-- Timestamp -->
                <div :class="[
                  'text-xs px-2',
                  isDarkTheme ? 'text-slate-500' : 'text-gray-500',
                  { 'text-right': message.user?.is_staff }
                ]" :title="formatFullDate(message.timestamp)">
                  {{ formatMessageTime(message.timestamp) }}
                </div>
              </div>
              <div :class="[
                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                isDarkTheme ? 'bg-slate-700 text-slate-200' : 'bg-gray-300 text-gray-700',
                { 'order-1': !message.user?.is_staff, 'order-2': message.user?.is_staff }
              ]">
                {{ message.user?.username?.charAt(0).toUpperCase() || 'G' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Message Input -->
        <footer :class="[
          'p-4 border-t transition-colors duration-200',
          isDarkTheme ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
        ]">
          <div class="relative">
            <input
              type="text"
              v-model="newMessage"
              @keyup.enter="handleSendMessage"
              placeholder="Type your message to the client..."
              :class="[
                'w-full py-3 pl-4 pr-12 text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200',
                isDarkTheme
                  ? 'bg-slate-800 text-slate-100 placeholder:text-slate-400'
                  : 'bg-gray-100 text-gray-900 placeholder:text-gray-500'
              ]"
            />
            <button @click="handleSendMessage" class="chat-btn absolute right-2 top-1/2 -translate-y-1/2 bg-blue-600 text-white rounded-full p-2.5 hover:bg-blue-500 focus:outline-none transition-transform transform hover:scale-110">
              <Send :size="18" />
            </button>
          </div>
        </footer>
      </template>

      <!-- Placeholder when no chat is selected -->
      <template v-else>
        <div :class="[
          'flex-1 flex items-center justify-center text-center transition-colors duration-200',
          isDarkTheme ? 'text-slate-400 bg-slate-950' : 'text-gray-500 bg-gray-50'
        ]">
          <div>
            <MessageSquare :size="64" :class="[
              'mx-auto',
              isDarkTheme ? 'text-slate-700' : 'text-gray-300'
            ]" />
            <h2 :class="[
              'mt-4 text-xl font-medium',
              isDarkTheme ? 'text-slate-300' : 'text-gray-700'
            ]">Select a conversation</h2>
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
import { useTheme } from '@/composables/useTheme';
import { Send, MessageSquare, User, RefreshCw, CheckCircle, RotateCcw } from 'lucide-vue-next';
import { get, post, patch } from '@/services/api';
import { formatDistanceToNow, format } from 'date-fns';

const chatStore = useChatStore();
const { isDarkTheme } = useTheme();
const newMessage = ref('');
const messageListEl = ref(null);
const statusFilter = ref('open'); // Default to 'open' instead of 'all'
const departmentFilter = ref('all'); // 'all', 'sales', 'support', 'quality'
const searchQuery = ref('');
const isRefreshing = ref(false);
const staffUsers = ref([]);
const currentUser = ref(null);
const monthlyStats = ref(null);
const selectedMonth = ref(null);
const availableMonths = ref([]);
let refreshInterval = null;

// Computed properties
const conversations = computed(() => chatStore.conversations);
const activeConversation = computed(() => chatStore.activeConversation);
const messages = computed(() => chatStore.messages);
const connectionState = computed(() => chatStore.connectionState);
const activeConversationId = computed(() => chatStore.activeConversationId);

// Filter conversations by status, department, and search
const filteredConversations = computed(() => {
  let filtered = conversations.value;

  // Filter by status
  if (statusFilter.value !== 'all') {
    filtered = filtered.filter(conv => conv.status === statusFilter.value);
  }

  // Filter by department
  if (departmentFilter.value !== 'all') {
    filtered = filtered.filter(conv => conv.department === departmentFilter.value);
  }

  // Filter by search query
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(conv => {
      const clientName = conv.client?.username?.toLowerCase() || '';
      const guestName = conv.guest_name?.toLowerCase() || '';
      const guestEmail = conv.guest_email?.toLowerCase() || '';
      return clientName.includes(query) || guestName.includes(query) || guestEmail.includes(query);
    });
  }

  return filtered;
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
  // Initialize data
  await Promise.all([
    chatStore.fetchConversations(),
    loadStaffUsers(),
    loadCurrentUser()
  ]);

  // Generate available months and load stats
  generateAvailableMonths();
  await loadMonthlyStats();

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

const formatDate = (dateString) => {
  if (!dateString) return '';
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch (error) {
    return dateString;
  }
};

const formatMessageTime = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return format(date, 'h:mm a');

    return format(date, 'MMM d, h:mm a');
  } catch (error) {
    return dateString;
  }
};

const formatFullDate = (dateString) => {
  if (!dateString) return '';
  try {
    return format(new Date(dateString), 'PPpp'); // e.g., "Apr 29, 2021, 11:59:00 PM"
  } catch (error) {
    return dateString;
  }
};

const getDepartmentColor = (department) => {
  const colors = {
    sales: 'bg-purple-500/20 text-purple-300',
    support: 'bg-blue-500/20 text-blue-300',
    quality: 'bg-emerald-500/20 text-emerald-300'
  };
  return colors[department] || 'bg-gray-500/20 text-gray-300';
};

// Load staff users for assignment
const loadStaffUsers = async () => {
  try {
    const data = await get('/api/chat/staff/', { requiresAuth: true });
    staffUsers.value = data;
  } catch (error) {
    console.error('Failed to load staff users:', error);
  }
};

// Load current user info
const loadCurrentUser = async () => {
  try {
    const data = await get('/api/user/', { requiresAuth: true });
    currentUser.value = data;
  } catch (error) {
    console.error('Failed to load current user:', error);
  }
};

// Load monthly statistics
const loadMonthlyStats = async () => {
  try {
    const params = { staff_id: 'me' };
    if (selectedMonth.value) {
      const [year, month] = selectedMonth.value.split('-');
      params.year = year;
      params.month = month;
    }

    const data = await get('/api/chat/stats/', { requiresAuth: true, params });
    monthlyStats.value = {
      total: data.totalConversations,
      open: data.openTickets,
      closed: data.closedTickets,
      resolved: data.resolvedTickets
    };
  } catch (error) {
    console.error('Failed to load monthly stats:', error);
  }
};

// Generate available months (last 12 months)
const generateAvailableMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = format(date, 'yyyy-MM');
    const label = format(date, 'MMMM yyyy');
    months.push({ value, label });
  }
  availableMonths.value = months;
  selectedMonth.value = months[0].value; // Current month
};

// Update conversation department
const updateConversationDepartment = async () => {
  if (!activeConversation.value) return;

  try {
    await patch(`/api/conversations/${activeConversation.value.id}/`, {
      department: activeConversation.value.department
    }, { requiresAuth: true });
    await chatStore.fetchConversations();
  } catch (error) {
    console.error('Failed to update department:', error);
    alert('Failed to update department. Please try again.');
  }
};

// Assign conversation to staff
const assignConversation = async (staffId) => {
  if (!activeConversation.value) return;

  try {
    if (staffId) {
      await post(`/api/conversations/${activeConversation.value.id}/assign/`, {
        staff_id: staffId
      }, { requiresAuth: true });
    } else {
      // Unassign
      await patch(`/api/conversations/${activeConversation.value.id}/`, {
        assigned_to: null
      }, { requiresAuth: true });
    }
    await chatStore.fetchConversations();
    // Reload the active conversation to update the UI
    if (activeConversationId.value) {
      await chatStore.connect(activeConversationId.value);
    }
  } catch (error) {
    console.error('Failed to assign conversation:', error);
    alert('Failed to assign conversation. Please try again.');
  }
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