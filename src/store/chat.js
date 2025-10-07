import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
// Assuming your api service is in @/services/api
import { get, post, createWebSocket } from '@/services/api';

// Create separate Audio objects for different notifications.

// Place both 'newChat.mp3' and 'incoming.mp3' in your /public folder.

import newChatSoundFile from '@/assets/audio/newChat.mp3';
import incomingMessageSoundFile from '@/assets/audio/incoming.mp3';

const newChatSound = new Audio(newChatSoundFile);
const incomingMessageSound = new Audio(incomingMessageSoundFile);

export const useChatStore = defineStore('chat', () => {
    // --- STATE ---
    const messages = ref([]);
    const conversations = ref([]);
    const activeConversationId = ref(null);
    const isWidgetOpen = ref(false);
    const isMuted = ref(false);
    const connectionState = ref('CLOSED'); // Values: 'CONNECTING', 'OPEN', 'CLOSED'
    const webSocket = ref(null);

    // --- ACTIONS ---

    /**
     * Toggles the visibility of the client-facing chat widget.
     * Initiates a connection if the widget is opened and not already connected.
     */
    async function toggleWidget() {
        isWidgetOpen.value = !isWidgetOpen.value;
        if (isWidgetOpen.value && !activeConversationId.value) {
            await startOrResumeConversation();
        }
    }

    /**
     * Toggles the sound notification setting.
     */
    function toggleMute() {
        isMuted.value = !isMuted.value;
    }

    /**
     * Closes the existing WebSocket connection if it's open.
     */
    function disconnect() {
        if (webSocket.value) {
            webSocket.value.close();
            webSocket.value = null;
            connectionState.value = 'CLOSED';
            console.log('WebSocket connection closed.');
        }
    }

    /**
     * Clears the current chat session and localStorage.
     * Useful for starting fresh or troubleshooting.
     */
    function clearChatHistory() {
        disconnect();
        localStorage.removeItem('conversationId');
        messages.value = [];
        activeConversationId.value = null;
        console.log('Chat history cleared.');
    }

    /**
     * Connects to the WebSocket for a specific conversation room.
     * @param {string} conversationId - The UUID of the conversation to connect to.
     */
    async function connect(conversationId) {
        if (!conversationId) {
            console.error("Connect action called without a conversationId.");
            return;
        }

        if (webSocket.value && connectionState.value === 'OPEN') {
            disconnect();
        }

        activeConversationId.value = conversationId;
        connectionState.value = 'CONNECTING';

        await fetchMessageHistory(conversationId);

        try {
            // Create WebSocket connection - it returns a promise that resolves when connected
            const ws = await createWebSocket(conversationId);
            
            // Connection is now established, set it to our ref
            webSocket.value = ws;
            connectionState.value = 'OPEN';
            console.log(`WebSocket connection established for ${conversationId}.`);

            // Set up event handlers for ongoing communication
            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                messages.value.push(data);

                // Play the sound for a new incoming message.
                if (!isMuted.value) {
                    incomingMessageSound.play().catch(error => {
                        console.error("Could not play incoming message sound:", error);
                    });
                }
            };

            ws.onclose = () => {
                connectionState.value = 'CLOSED';
                webSocket.value = null;
                console.log('WebSocket connection closed.');
            };

            ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                connectionState.value = 'CLOSED';
            };

        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
            connectionState.value = 'CLOSED';
        }
    }
    
    /**
     * Creates a new conversation or resumes an existing one from localStorage.
     * Validates that stored conversation still exists before attempting to connect.
     * @param {Object} options - Optional information {guest_name, guest_email, department}
     */
    async function startOrResumeConversation(options = null) {
        const existingId = localStorage.getItem('conversationId');
        if (existingId) {
            // Validate conversation exists before connecting
            try {
                await get(`api/conversations/${existingId}/messages/`);
                // If successful, conversation exists - connect to it
                console.log(`Resuming existing conversation: ${existingId}`);
                await connect(existingId);
                return;
            } catch (error) {
                // Conversation doesn't exist, clear localStorage
                console.warn(`Stored conversation ${existingId} no longer exists, creating new one`);
                localStorage.removeItem('conversationId');
            }
        }

        // Create new conversation (either no stored ID or stored ID was invalid)
        try {
            // Prepare request body with all provided options
            const requestBody = {};

            if (options) {
                if (options.guest_name) requestBody.guest_name = options.guest_name;
                if (options.guest_email) requestBody.guest_email = options.guest_email;
                if (options.department) requestBody.department = options.department;
            }

            const newConversation = await post('api/conversations/start/', requestBody);
            const newId = newConversation.id;
            localStorage.setItem('conversationId', newId);
            console.log(`Created new conversation: ${newId}`, requestBody);

            // Store guest info in localStorage for display
            if (options) {
                if (options.guest_name) {
                    localStorage.setItem('guestName', options.guest_name);
                }
                if (options.guest_email) {
                    localStorage.setItem('guestEmail', options.guest_email);
                }
                if (options.department) {
                    localStorage.setItem('chatDepartment', options.department);
                }
            }

            // Play the sound for a new chat being created.
            if (!isMuted.value) {
                newChatSound.play().catch(error => {
                    console.error("Could not play new chat sound:", error);
                });
            }

            await connect(newId);
        } catch (error) {
            console.error('Could not start a new conversation:', error);
        }
    }

    /**
     * Sends a message through the active WebSocket connection.
     * @param {string} content - The text content of the message.
     */
    function sendMessage(content) {
        if (webSocket.value && webSocket.value.readyState === WebSocket.OPEN && content) {
            const messagePayload = { message: content };
            webSocket.value.send(JSON.stringify(messagePayload));
        } else {
            console.error('Cannot send message. WebSocket is not open.');
        }
    }

    /**
     * Fetches the list of all conversations for the staff dashboard.
     */
    async function fetchConversations() {
        try {
            const responseData = await get('api/conversations/');
            // When fetching conversations, check if any are new compared to the last check
            // and play the new chat sound. This is a more advanced implementation.
            // For now, sound is only played when the client starts a chat.
            conversations.value = responseData;
        } catch (error) {
            console.error('Error fetching conversations:', error);
        }
    }

    /**
     * Fetches the message history for a specific conversation.
     * @param {string} conversationId - The UUID of the conversation.
     */
    async function fetchMessageHistory(conversationId) {
        try {
            const responseData = await get(`api/conversations/${conversationId}/messages/`);
            messages.value = responseData;
        } catch (error) {
            console.error(`Error fetching message history for ${conversationId}:`, error);
            messages.value = [];
        }
    }

    /**
     * Updates the status of a conversation (e.g., 'open', 'closed', 'resolved')
     * @param {string} conversationId - The UUID of the conversation.
     * @param {string} status - The new status.
     */
    async function updateConversationStatus(conversationId, status) {
        try {
            await post(`api/conversations/${conversationId}/status/`, { status });
            // Refresh conversations list
            await fetchConversations();
            console.log(`Conversation ${conversationId} status updated to ${status}`);
        } catch (error) {
            console.error(`Error updating conversation status:`, error);
            throw error;
        }
    }

    /**
     * Assigns a conversation to a specific staff member
     * @param {string} conversationId - The UUID of the conversation.
     * @param {number} staffId - The ID of the staff member.
     */
    async function assignConversation(conversationId, staffId) {
        try {
            await post(`api/conversations/${conversationId}/assign/`, { staff_id: staffId });
            await fetchConversations();
            console.log(`Conversation ${conversationId} assigned to staff ${staffId}`);
        } catch (error) {
            console.error(`Error assigning conversation:`, error);
            throw error;
        }
    }

    /**
     * Fetches chat statistics for the dashboard
     */
    async function fetchChatStats() {
        try {
            const responseData = await get('chat/stats/');
            return responseData;
        } catch (error) {
            console.error('Error fetching chat stats:', error);
            return null;
        }
    }

    // --- GETTERS ---
    const activeConversation = computed(() => {
        return conversations.value.find(c => c.id === activeConversationId.value);
    });

    return {
        messages,
        conversations,
        activeConversationId,
        isWidgetOpen,
        isMuted,
        connectionState,
        toggleWidget,
        toggleMute,
        connect,
        disconnect,
        clearChatHistory,
        sendMessage,
        fetchConversations,
        fetchMessageHistory,
        updateConversationStatus,
        assignConversation,
        fetchChatStats,
        startOrResumeConversation,
        activeConversation,
    };
});