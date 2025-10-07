import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
// Assuming your api service is in @/services/api
import { get, post, createWebSocket } from '@/services/api';

// Create separate Audio objects for different notifications.
// Place both 'newChat.mp3' and 'incoming.mp3' in your /public folder.
const newChatSound = new Audio('/newChat.mp3');
const incomingMessageSound = new Audio('/incoming.mp3');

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
     */
    async function startOrResumeConversation() {
        const existingId = localStorage.getItem('conversationId');
        if (existingId) {
            await connect(existingId);
            return;
        }

        try {
            const newConversation = await post('api/conversations/start/');
            const newId = newConversation.id;
            localStorage.setItem('conversationId', newId);
            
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
            const responseData = await get(`frontend-app/conversations/${conversationId}/messages/`);
            messages.value = responseData;
        } catch (error) {
            console.error(`Error fetching message history for ${conversationId}:`, error);
            messages.value = [];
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
        sendMessage,
        fetchConversations,
        fetchMessageHistory,
        startOrResumeConversation,
        activeConversation,
    };
});