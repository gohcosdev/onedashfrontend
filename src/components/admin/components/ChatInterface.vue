<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useVuelidate } from '@vuelidate/core'
import { required, helpers } from '@vuelidate/validators'
import simplebar from 'simplebar-vue'
import { SearchIcon, InfoIcon, MoreVerticalIcon } from '@zhuowenli/vue-feather-icons';
import { get } from '@/services/api';
import { Howl } from 'howler'; // Import Howl for sound effects
import { createWebSocket } from '@/services/api';

// Component registration
defineOptions({
  components: {

    SearchIcon,
    InfoIcon,
    MoreVerticalIcon,
    simplebar,
  }
})

// Reactive state
const showOffcanvas = ref(false)
const messages = ref([])
const submitted = ref(false)
const form = ref({
  message: ''
})
const activeRoom = ref(null)
const rooms = ref([])
const searchQuery = ref('')
const socket = ref(null)
const currentUser = ref(null); // Will be fetched from API
const isLoading = ref(false); // New loading state

// Sound effects
const sentMessageSound = new Howl({
  src: ['/sounds/chatSent.mp3'], // Adjust path as needed
  volume: 0.5
});
const receivedMessageSound = new Howl({
  src: ['/sounds/received.mp3'], // Adjust path as needed
  volume: 0.5
});

// Validation
const rules = {
  form: {
    message: {
      required: helpers.withMessage('Message is required', required),
    },
  },
}

const v$ = useVuelidate(rules, { form })

// Computed properties
const chatTitle = computed(() => {
  if (!activeRoom.value) return 'Select a chat'
  if (activeRoom.value.is_group_chat) return activeRoom.value.name
  // For 1-on-1 chat, find the other participant
  const otherParticipant = activeRoom.value.participants.find(p => currentUser.value && p.id !== currentUser.value.id)
  return otherParticipant ? `${otherParticipant.first_name} ${otherParticipant.last_name}` : 'Chat'
})

const chatProfileImage = computed(() => {
    if (!activeRoom.value) return 'https://ui-avatars.com/api/?name=Chat'; // Default placeholder

    if (activeRoom.value.is_group_chat) {
        return 'https://ui-avatars.com/api/?name=Group+Chat&background=random&color=fff';
    } else {
        const otherParticipant = activeRoom.value.participants.find(p => currentUser.value && p.id !== currentUser.value.id);
        if (otherParticipant) {
            const name = `${otherParticipant.first_name}+${otherParticipant.last_name}`;
            return `https://ui-avatars.com/api/?name=${name}&background=random&color=fff`;
        }
    }
    return 'https://ui-avatars.com/api/?name=Chat'; // Fallback
})

const filteredRooms = computed(() => {
  if (!searchQuery.value) return rooms.value
  const search = searchQuery.value.toLowerCase()
  return rooms.value.filter(room => {
    const name = getParticipantName(room);
    return name.toLowerCase().includes(search)
  })
})


// Methods
const scrollToBottom = (id) => {
  setTimeout(() => {
    const container = document.getElementById(id)
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  }, 100)
}

const formatTime = (isoString) => {
  if (!isoString) return ''
  const date = new Date(isoString)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

const fetchCurrentUser = async () => {
  try {
    isLoading.value = true;
    // NOTE: Replace with your actual API domain
    const response = await get('api/helpdesk/api/users/me/');
    currentUser.value = response;
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    // Handle error, maybe show a message to the user
  } finally {
    isLoading.value = false;
  }
};

const fetchRooms = async () => {
  try {
    isLoading.value = true;
    // NOTE: Replace with your actual API domain
    const response = await get('api/helpdesk/api/chat/rooms/')
    rooms.value = response
    if (rooms.value.length > 0 && !activeRoom.value) {
      await selectRoom(rooms.value[0])
    }
  } catch (error) {
    console.error('Failed to fetch chat rooms:', error)
  } finally {
    isLoading.value = false;
  }
}

const selectRoom = async (room) => {
  if (activeRoom.value && activeRoom.value.id === room.id) return
  activeRoom.value = room
  messages.value = []
  try {
    isLoading.value = true;
    // NOTE: Replace with your actual API domain
    const response = await get(`api/helpdesk/api/chat/rooms/${room.id}/messages/`)
    
    messages.value = response.results.reverse() // API paginates newest first, so reverse
    scrollToBottom('chat-messages')
  } catch (error)
  {
    console.error(`Failed to fetch messages for room ${room.id}:`, error)
  } finally {
    isLoading.value = false;
  }
}

const sendMessage = async () => {
  submitted.value = true
  const isFormValid = await v$.value.$validate()
  if (!isFormValid || !socket.value || !activeRoom.value) return

  const messageData = {
    room_id: activeRoom.value.id,
    message: form.value.message,
  }

  socket.value.send(JSON.stringify(messageData))
  sentMessageSound.play(); // Play sound on message sent

  form.value.message = ''
  submitted.value = false
  v$.value.$reset()
}

 // Import the new function

const setupWebSocket = async () => {
  try {
    // Use the new centralized function to create the authenticated WebSocket
    socket.value = await createWebSocket();

    socket.value.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      const roomIndex = rooms.value.findIndex(r => r.id === data.room_id);
      if (roomIndex !== -1) {
        rooms.value[roomIndex].last_message = data;
        const room = rooms.value.splice(roomIndex, 1)[0];
        rooms.value.unshift(room);
      }

      if (activeRoom.value && activeRoom.value.id === data.room_id) {
        messages.value.push(data);
        scrollToBottom('chat-messages');
        receivedMessageSound.play(); // Play sound on message received
      }
    };

    socket.value.onclose = () => {
      console.log('Chat socket closed unexpectedly. Trying to reconnect...');
      setTimeout(setupWebSocket, 5000);
    };

    socket.value.onerror = (error) => {
      console.error('Chat socket error:', error);
      socket.value.close();
    };
  } catch (error) {
    console.error('Failed to establish WebSocket connection:', error);
    // You might want to add UI feedback here, e.g., a toast notification
  }
};


const getParticipantName = (room) => {
    if (!room) return '';
    if (room.is_group_chat) return room.name;
    const other = room.participants.find(p => currentUser.value && p.id !== currentUser.value.id);
    return other ? `${other.first_name} ${other.last_name}` : 'Chat';
};

const getParticipantAvatar = (room) => {
    if (!room) return null;
    if (room.is_group_chat) {
        return 'https://ui-avatars.com/api/?name=Group+Chat&background=random&color=fff';
    }
    const other = room.participants.find(p => currentUser.value && p.id !== currentUser.value.id);
    if (other) {
        const name = `${other.first_name}+${other.last_name}`;
        return `https://ui-avatars.com/api/?name=${name}&background=random&color=fff`;
    }
    return null;
}


// Lifecycle hooks
onMounted(async () => {
  await fetchCurrentUser();
  if (currentUser.value) {
    fetchRooms();
    setupWebSocket();
  }
})
</script>

<template>
    <div class="chat-app">
      <!-- Sidebar -->
      <div class="chat-sidebar">
        <div class="sidebar-header">
          <h2>Chats</h2>
          <button class="icon-button">
            <i class="material-icons">add</i>
          </button>
        </div>
        
        <div class="search-box">
          <SearchIcon class="search-icon" />
          <input 
            v-model="searchQuery"
            type="text" 
            placeholder="Search chats..."
            class="search-input"
          >
        </div>
        
        <div class="contacts-section">
          <h3 class="section-title">Direct Messages & Channels</h3>
          <ul class="contact-list">
            <li
              v-for="room in filteredRooms"
              :key="room.id"
              :class="{ active: activeRoom && activeRoom.id === room.id }"
              @click="selectRoom(room)"
            >
              <div class="contact-avatar">
                <img 
                  v-if="getParticipantAvatar(room)" 
                  :src="getParticipantAvatar(room)" 
                  :alt="getParticipantName(room)"
                >
                <div v-else class="avatar-fallback">
                  {{ getParticipantName(room).charAt(0) }}
                </div>
              </div>
              <div class="contact-info">
                <span class="contact-name">{{ getParticipantName(room) }}</span>
                <span class="contact-status" v-if="room.last_message">{{ room.last_message.content.substring(0, 20) }}...</span>
              </div>
            </li>
          </ul>
        </div>
        
        <div class="channels-section">
          <h3 class="section-title">Channels</h3>
          <ul class="channel-list">
            <li>
              <div class="channel-avatar">#</div>
              <span class="channel-name">Landing Design</span>
              <span class="unread-count">7</span>
            </li>
            <li>
              <div class="channel-avatar">#</div>
              <span class="channel-name">General</span>
            </li>
            <li>
              <div class="channel-avatar">#</div>
              <span class="channel-name">Project Tasks</span>
              <span class="unread-count">3</span>
            </li>
          </ul>
        </div>
      </div>
      
      <!-- Chat Area -->
      <div v-if="activeRoom" class="chat-area">
        <div class="chat-header">
          <div class="chat-info">
            <div class="user-avatar">
              <img :src="chatProfileImage" :alt="chatTitle">
            </div>
            <div>
              <h3>{{ chatTitle }}</h3>
              <span class="status online">Online</span>
            </div>
          </div>
          
          <div class="chat-actions">
            <button class="icon-button">
              <SearchIcon />
            </button>
            <button class="icon-button">
              <InfoIcon @click="showOffcanvas = true" />
            </button>
            <button class="icon-button">
              <MoreVerticalIcon />
            </button>
          </div>
        </div>
        
        <div id="chat-messages" class="messages-container">
          <div 
            v-for="(message, index) in messages" 
            :key="message.id || index"
            :class="['message', currentUser && message.author.id === currentUser.value.id ? 'sent' : 'received']"
          >
            <div class="message-content">
              <div v-if="currentUser && message.author.id !== currentUser.value.id" class="message-avatar">
                <img :src="chatProfileImage" :alt="message.author.username">
              </div>
              <div class="message-bubble">
                <p>{{ message.content }}</p>
                <span class="message-time">{{ formatTime(message.timestamp) }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="message-input-area">
          <form @submit.prevent="sendMessage">
            <div class="input-container">
              <button type="button" class="emoji-button">
                <i class="material-icons">emoji_emotions</i>
              </button>
              <input
                v-model="form.message"
                type="text"
                placeholder="Type a message..."
                :class="{ 'error': submitted && v$.form.message.$error }"
              >
              <button type="submit" class="send-button">
                <i class="material-icons">send</i>
              </button>
            </div>
            <div v-if="submitted && v$.form.message.$error" class="error-message">
              {{ v$.form.message.required.$message }}
            </div>
          </form>
        </div>
      </div>
      <div v-else class="chat-area-placeholder flex items-center justify-center h-full">
          <p>Select a conversation to start chatting</p>
      </div>
      
      <!-- Profile Sidebar -->
      <div class="profile-sidebar" :class="{ active: showOffcanvas }">
        <div class="sidebar-header">
          <h3>Profile</h3>
          <button class="close-button" @click="showOffcanvas = false">
            <i class="material-icons">close</i>
          </button>
        </div>
        
        <div class="profile-content">
          <div class="profile-cover">
            <img src="@/assets/images/small/img-9.jpg" alt="Cover">
          </div>
          
          <div class="profile-info">
            <div class="profile-avatar">
              <img :src="chatProfileImage" :alt="chatTitle">
            </div>
            <h3>{{ chatTitle }}</h3>
            <p class="status online">Online</p>
            
            <div class="profile-actions">
              <button class="action-button">
                <i class="material-icons">chat</i>
              </button>
              <button class="action-button">
                <i class="material-icons">star</i>
              </button>
              <button class="action-button">
                <i class="material-icons">call</i>
              </button>
              <button class="action-button">
                <i class="material-icons">more_vert</i>
              </button>
            </div>
          </div>
          
          <div class="profile-details">
            <h4>Personal Details</h4>
            <div class="detail-item">
              <span class="detail-label">Number</span>
              <span class="detail-value">+(256) 2451 8974</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Email</span>
              <span class="detail-value">lisaparker@gmail.com</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Location</span>
              <span class="detail-value">California, USA</span>
            </div>
          </div>
          
          <div class="attached-files">
            <h4>Attached Files</h4>
            <div class="file-list">
              <div class="file-item">
                <div class="file-icon">
                  <i class="material-icons">folder</i>
                </div>
                <div class="file-info">
                  <span class="file-name">App pages.zip</span>
                  <span class="file-size">2.2MB</span>
                </div>
                <div class="file-actions">
                  <button class="file-action">
                    <i class="material-icons">download</i>
                  </button>
                  <button class="file-action">
                    <i class="material-icons">more_vert</i>
                  </button>
                </div>
              </div>
              <!-- More file items would go here -->
            </div>
          </div>
        </div>
      </div>
    </div>

</template>

<style scoped>
/* Base Styles */
.chat-app {
  display: flex;
  height: 100vh;
  font-family: 'Roboto', sans-serif;
  background-color: #f5f5f5;
}

/* Sidebar Styles */
.chat-sidebar {
  width: 320px;
  background-color: white;
  border-right: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e0e0e0;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.search-box {
  position: relative;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
}

.search-input {
  width: 100%;
  padding: 10px 16px 10px 40px;
  border-radius: 20px;
  border: 1px solid #e0e0e0;
  outline: none;
  font-size: 14px;
  transition: all 0.3s;
}

.search-input:focus {
  border-color: #1a73e8;
  box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.2);
}

.search-icon {
  position: absolute;
  left: 32px;
  top: 50%;
  transform: translateY(-50%);
  color: #5f6368;
}

.contacts-section, .channels-section {
  padding: 16px 0;
}

.section-title {
  padding: 0 24px 8px;
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: #5f6368;
  text-transform: uppercase;
}

.contact-list, .channel-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.contact-list li, .channel-list li {
  padding: 12px 24px;
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: background-color 0.2s;
}

.contact-list li:hover, .channel-list li:hover {
  background-color: #f1f3f4;
}

.contact-list li.active {
  background-color: #e8f0fe;
}

.contact-avatar, .channel-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  overflow: hidden;
}

.contact-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-fallback {
  font-weight: 500;
  color: white;
  background-color: #5f6368;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.contact-info {
  flex: 1;
  min-width: 0;
}

.contact-name {
  display: block;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.contact-status {
  font-size: 12px;
  color: #5f6368;
}

.status.online {
  color: #0f9d58;
}

.channel-avatar {
  background-color: #f1f3f4;
  color: #5f6368;
  font-weight: 500;
}

.channel-name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.unread-count {
  background-color: #1a73e8;
  color: white;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 10px;
}

/* Chat Area Styles */
.chat-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: white;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e0e0e0;
}

.chat-info {
  display: flex;
  align-items: center;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 16px;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.chat-info h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
}

.chat-actions {
  display: flex;
  gap: 8px;
}

.icon-button {
  background: none;
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #5f6368;
  transition: background-color 0.2s;
}

.icon-button:hover {
  background-color: #f1f3f4;
}

.messages-container {
  flex: 1;
  padding: 16px 24px;
  overflow-y: auto;
  background-color: #f5f5f5;
}

.message {
  margin-bottom: 16px;
}

.message-content {
  display: flex;
  max-width: 80%;
}

.message.sent .message-content {
  margin-left: auto;
  justify-content: flex-end;
}

.message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 12px;
  flex-shrink: 0;
}

.message-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.message-bubble {
  padding: 12px 16px;
  border-radius: 18px;
  position: relative;
  word-break: break-word;
}

.message.received .message-bubble {
  background-color: white;
  border-top-left-radius: 4px;
}

.message.sent .message-bubble {
  background-color: #e3f2fd;
  border-top-right-radius: 4px;
}

.message-bubble p {
  margin: 0;
  font-size: 14px;
}

.message-time {
  display: block;
  font-size: 11px;
  color: #5f6368;
  text-align: right;
  margin-top: 4px;
}

.message-input-area {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
  background-color: white;
}

.input-container {
  display: flex;
  align-items: center;
  background-color: #f1f3f4;
  border-radius: 24px;
  padding: 8px 16px;
}

.input-container input {
  flex: 1;
  border: none;
  background: none;
  outline: none;
  padding: 8px 12px;
  font-size: 14px;
}

.input-container input.error {
  border: 1px solid #d93025;
}

.emoji-button, .send-button {
  background: none;
  border: none;
  color: #5f6368;
  cursor: pointer;
  padding: 0;
  display: flex;
}

.send-button {
  color: #1a73e8;
}

.error-message {
  color: #d93025;
  font-size: 12px;
  margin-top: 4px;
  padding-left: 16px;
}

/* Profile Sidebar */
.profile-sidebar {
  position: fixed;
  top: 0;
  right: 0;
  width: 360px;
  height: 100%;
  background-color: white;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.1);
  transform: translateX(100%);
  transition: transform 0.3s ease;
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.profile-sidebar.active {
  transform: translateX(0);
}

.sidebar-header {
  padding: 16px 24px;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
}

.close-button {
  background: none;
  border: none;
  color: #5f6368;
  cursor: pointer;
  padding: 8px;
}

.profile-content {
  flex: 1;
  overflow-y: auto;
}

.profile-cover {
  height: 120px;
  overflow: hidden;
}

.profile-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-info {
  text-align: center;
  padding: 16px;
  position: relative;
  margin-top: -40px;
}

.profile-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 3px solid white;
  overflow: hidden;
  margin: 0 auto 16px;
  background-color: #f1f3f4;
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-info h3 {
  margin: 8px 0 4px;
  font-size: 18px;
}

.profile-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin: 16px 0;
}

.action-button {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #f1f3f4;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #5f6368;
}

.profile-details {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
}

.profile-details h4 {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 500;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.detail-label {
  color: #5f6368;
  font-size: 14px;
}

.detail-value {
  font-weight: 500;
}

.attached-files {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
}

.attached-files h4 {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 500;
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 8px;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.file-item:hover {
  background-color: #f1f3f4;
}

.file-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background-color: #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 12px;
  color: #5f6368;
}

.file-info {
  flex: 1;
  min-width: 0;
}

.file-name {
  display: block;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-size {
  font-size: 12px;
  color: #5f6368;
}

.file-actions {
  display: flex;
  gap: 4px;
}

.file-action {
  background: none;
  border: none;
  color: #5f6368;
  cursor: pointer;
  padding: 8px;
}
</style>
