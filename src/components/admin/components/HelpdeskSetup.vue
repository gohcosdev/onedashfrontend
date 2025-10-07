<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { get, post, put, del } from '@/services/api';
import Button from '../components/ui/Button.vue';
import Loader from '@/components/admin/components/Loader.vue';

interface Queue {
	id?: number;
	title: string;
	slug: string;
	email_address: string;
	allow_public_submission: boolean;
	allow_email_submission: boolean;
	escalate_days: number | null;
	new_ticket_cc: string;
	updated_ticket_cc: string;
	enable_notifications_on_email_events: boolean;
	email_box_type?: string | null;
	email_box_host?: string | null;
	email_box_port?: number | null;
	email_box_ssl?: boolean;
	email_box_user?: string | null;
	email_box_pass?: string | null;
	email_box_imap_folder?: string | null;
	email_box_local_dir?: string | null;
	email_box_interval?: number | null;
	email_box_last_check?: string | null;
	socks_proxy_type?: string | null;
	socks_proxy_host?: string | null;
	socks_proxy_port?: number | null;
}

const queues = ref<Queue[]>([]);
const isLoading = ref(false);
const apiError = ref('');
const editingQueue = ref<Queue | null>(null);
const showQueueDialog = ref(false);
const isSaving = ref(false);
const deleteConfirmId = ref<number | null>(null);

const fetchQueues = async () => {
	isLoading.value = true;
	apiError.value = '';
	try {
		const response = await get('helpdesk/api/queues/');
		queues.value = response;
	} catch (e) {
		apiError.value = 'Failed to load queues.';
	} finally {
		isLoading.value = false;
	}
};

const openNewQueueDialog = () => {
	editingQueue.value = {
		title: '',
		slug: '',
		email_address: '',
		allow_public_submission: true,
		allow_email_submission: false,
		escalate_days: null,
		new_ticket_cc: '',
		updated_ticket_cc: '',
		enable_notifications_on_email_events: false,
		email_box_type: null,
		email_box_host: null,
		email_box_port: null,
		email_box_ssl: false,
		email_box_user: null,
		email_box_pass: null,
		email_box_imap_folder: null,
		email_box_local_dir: null,
		email_box_interval: null,
		email_box_last_check: null,
		socks_proxy_type: null,
		socks_proxy_host: null,
		socks_proxy_port: null,
	};
	showQueueDialog.value = true;
};

const openEditQueueDialog = (queue: Queue) => {
	editingQueue.value = { ...queue };
	showQueueDialog.value = true;
};

const saveQueue = async () => {
	if (!editingQueue.value) return;
	isSaving.value = true;
	apiError.value = '';
	
	try {
		// Sanitize the data before sending
		const queueData = sanitizeQueueData(editingQueue.value);
		
		if (editingQueue.value.id) {
			await put(`helpdesk/api/queues/${editingQueue.value.id}/`, queueData);
		} else {
			await post('helpdesk/api/queues/', queueData);
		}
		showQueueDialog.value = false;
		await fetchQueues();
	} catch (e: any) {
		console.error('Failed to save queue:', e);
		
		// Extract more detailed error information
		if (e.response?.data) {
			// Try to get specific field errors
			let errorDetails = '';
			if (typeof e.response.data === 'object') {
				for (const [field, messages] of Object.entries(e.response.data)) {
					if (Array.isArray(messages)) {
						errorDetails += `${field}: ${messages.join(', ')}\n`;
					} else {
						errorDetails += `${field}: ${messages}\n`;
					}
				}
			}
			apiError.value = errorDetails || `Failed to save queue: ${e.response.status} ${e.response.statusText}`;
		} else if (e.message) {
			apiError.value = `Failed to save queue: ${e.message}`;
		} else {
			apiError.value = 'Failed to save queue. Check console for details.';
		}
	} finally {
		isSaving.value = false;
	}
};

// Helper function to sanitize queue data before API submission
const sanitizeQueueData = (queue: Queue) => {
	const sanitized = { ...queue };
	
	// Convert empty strings to null for optional fields
	const optionalStringFields = [
		'email_box_type', 'email_box_host', 'email_box_user', 'email_box_pass',
		'email_box_imap_folder', 'email_box_local_dir', 'email_box_last_check',
		'socks_proxy_type', 'socks_proxy_host'
	];
	
	optionalStringFields.forEach(field => {
		if (sanitized[field] === '') {
			sanitized[field] = null;
		}
	});
	
	// Ensure required fields are not empty
	if (!sanitized.title?.trim()) {
		throw new Error('Title is required');
	}
	
	if (!sanitized.slug?.trim()) {
		// Auto-generate slug from title if not provided
		sanitized.slug = sanitized.title.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '');
	}
	
	// Ensure slug is unique by adding timestamp if it's a new queue
	if (!queue.id && sanitized.slug) {
		// For new queues, append timestamp to avoid uniqueness conflicts
		const timestamp = Date.now().toString().slice(-6);
		sanitized.slug = `${sanitized.slug}-${timestamp}`;
	}
	
	if (!sanitized.email_address?.trim()) {
		throw new Error('Email address is required');
	}
	
	return sanitized;
};

const confirmDeleteQueue = (id: number) => {
	deleteConfirmId.value = id;
};

const deleteQueue = async () => {
	if (!deleteConfirmId.value) return;
	isSaving.value = true;
	apiError.value = '';
	try {
		await del(`helpdesk/api/queues/${deleteConfirmId.value}/`);
		deleteConfirmId.value = null;
		await fetchQueues();
	} catch (e) {
		apiError.value = 'Failed to delete queue.';
	} finally {
		isSaving.value = false;
	}
};

onMounted(fetchQueues);
</script>



<template>
	<div class="helpdesk-setup-container">
		<div class="header-section">
			<h2>Helpdesk Queue Setup</h2>
			<Button variant="primary" @click="openNewQueueDialog">Add New Queue</Button>
		</div>
		
		<Loader v-if="isLoading" />
		
		<div v-if="apiError" class="error-alert">
			<span class="error-icon material-icons">error</span>
			{{ apiError }}
		</div>
		
		<div v-if="!isLoading && queues.length" class="table-container">
			<table class="queue-table">
				<thead>
					<tr>
						<th>Title</th>
						<th>Email</th>
						<th class="mobile-hidden">Public?</th>
						<th class="mobile-hidden">Email Submission?</th>
						<th class="tablet-hidden">Escalate Days</th>
						<th class="desktop-only">CC (New)</th>
						<th class="desktop-only">CC (Update)</th>
						<th class="desktop-only">Notify on Email?</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="queue in queues" :key="queue.id">
						<td>
							<div class="queue-title">{{ queue.title }}</div>
							<div class="queue-slug mobile-visible">{{ queue.slug }}</div>
						</td>
						<td>{{ queue.email_address }}</td>
						<td class="mobile-hidden">{{ queue.allow_public_submission ? 'Yes' : 'No' }}</td>
						<td class="mobile-hidden">{{ queue.allow_email_submission ? 'Yes' : 'No' }}</td>
						<td class="tablet-hidden">{{ queue.escalate_days ?? '-' }}</td>
						<td class="desktop-only">{{ queue.new_ticket_cc || '-' }}</td>
						<td class="desktop-only">{{ queue.updated_ticket_cc || '-' }}</td>
						<td class="desktop-only">{{ queue.enable_notifications_on_email_events ? 'Yes' : 'No' }}</td>
						<td class="actions-cell">
							<Button size="sm" @click="openEditQueueDialog(queue)">Edit</Button>
							<Button size="sm" variant="danger" @click="confirmDeleteQueue(queue.id!)">Delete</Button>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
		
		<div v-if="!isLoading && !queues.length" class="empty-state">
			<span class="empty-icon material-icons">inbox</span>
			<h3>No queues found</h3>
			<p>Create your first queue to get started</p>
		</div>

		<!-- Queue Dialog -->
		<teleport to="body">
			<div v-if="showQueueDialog" class="dialog-overlay dialog-fullscreen">
				<div class="dialog dialog-fullscreen-content">
					<div class="dialog-header">
						<h3 class="dialog-title">{{ editingQueue?.id ? 'Edit Queue' : 'Add Queue' }}</h3>
						<button class="dialog-close material-icons" @click="showQueueDialog = false">close</button>
					</div>
					
					<div class="dialog-content">
						<form @submit.prevent="saveQueue">
							<div class="form-section">
								<h4>Basic Settings</h4>
								<div class="form-grid">
									<div class="form-group">
										<label class="form-label">Title *</label>
										<input v-model="editingQueue!.title" type="text" class="form-input" required />
									</div>
									<div class="form-group">
										<label class="form-label">Slug *</label>
										<input v-model="editingQueue!.slug" type="text" class="form-input" required />
									</div>
									<div class="form-group">
										<label class="form-label">Email Address *</label>
										<input v-model="editingQueue!.email_address" type="email" class="form-input" required />
									</div>
									<div class="form-group">
										<label class="form-label">Escalate Days</label>
										<input v-model.number="editingQueue!.escalate_days" type="number" min="0" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">New Ticket CC</label>
										<input v-model="editingQueue!.new_ticket_cc" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">Updated Ticket CC</label>
										<input v-model="editingQueue!.updated_ticket_cc" type="text" class="form-input" />
									</div>
									<div class="form-group checkbox-group">
										<label class="checkbox-label">
											<input type="checkbox" v-model="editingQueue!.allow_public_submission" />
											<span>Allow Public Submission</span>
										</label>
									</div>
									<div class="form-group checkbox-group">
										<label class="checkbox-label">
											<input type="checkbox" v-model="editingQueue!.allow_email_submission" />
											<span>Allow Email Submission</span>
										</label>
									</div>
									<div class="form-group checkbox-group">
										<label class="checkbox-label">
											<input type="checkbox" v-model="editingQueue!.enable_notifications_on_email_events" />
											<span>Notify on Email Events</span>
										</label>
									</div>
								</div>
							</div>
							
							<div class="form-section">
								<h4>Mailbox Settings</h4>
								<div class="form-grid">
									<div class="form-group">
										<label class="form-label">Mailbox Type</label>
										<select v-model="editingQueue!.email_box_type" class="form-input">
											<option value="">-- Select --</option>
											<option value="pop3">POP3</option>
											<option value="imap">IMAP</option>
											<option value="oauth">IMAP OAUTH</option>
											<option value="local">Local Directory</option>
										</select>
									</div>
									<div class="form-group">
										<label class="form-label">Mailbox Host</label>
										<input v-model="editingQueue!.email_box_host" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">Mailbox Port</label>
										<input v-model.number="editingQueue!.email_box_port" type="number" min="0" class="form-input" />
									</div>
									<div class="form-group checkbox-group">
										<label class="checkbox-label">
											<input type="checkbox" v-model="editingQueue!.email_box_ssl" />
											<span>Use SSL</span>
										</label>
									</div>
									<div class="form-group">
										<label class="form-label">Mailbox Username</label>
										<input v-model="editingQueue!.email_box_user" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">Mailbox Password</label>
										<input v-model="editingQueue!.email_box_pass" type="password" autocomplete="new-password" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">IMAP Folder</label>
										<input v-model="editingQueue!.email_box_imap_folder" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">Local Directory</label>
										<input v-model="editingQueue!.email_box_local_dir" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">Check Interval (minutes)</label>
										<input v-model.number="editingQueue!.email_box_interval" type="number" min="0" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">SOCKS Proxy Type</label>
										<select v-model="editingQueue!.socks_proxy_type" class="form-input">
											<option value="">-- None --</option>
											<option value="socks4">SOCKS4</option>
											<option value="socks5">SOCKS5</option>
										</select>
									</div>
									<div class="form-group">
										<label class="form-label">SOCKS Proxy Host</label>
										<input v-model="editingQueue!.socks_proxy_host" type="text" class="form-input" />
									</div>
									<div class="form-group">
										<label class="form-label">SOCKS Proxy Port</label>
										<input v-model.number="editingQueue!.socks_proxy_port" type="number" min="0" class="form-input" />
									</div>
								</div>
							</div>
							
							<div class="dialog-actions">
								<Button type="button" variant="text" @click="showQueueDialog = false">Cancel</Button>
								<Button type="submit" variant="primary" :disabled="isSaving">
									{{ isSaving ? 'Saving...' : 'Save' }}
								</Button>
							</div>
						</form>
					</div>
				</div>
			</div>
		</teleport>
	</div>
</template>

<style scoped>
.helpdesk-setup-container {
	max-width: 70vw;
	margin: 0 auto;
	padding: 1rem;
	font-family: 'Roboto', 'Helvetica', 'Arial', sans-serif;
	overflow-x: hidden;
}

.header-section {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	margin-bottom: 1.5rem;
	gap: 1rem;
}

.table-container {
	font-size: 1.5rem;
	font-weight: 500;
	color: #202124;
	margin: 0;
}

.error-alert {
	display: flex;
	align-items: center;
	padding: 0.75rem 1rem;
	background-color: #fce8e6;
	border-radius: 0.25rem;
	margin-bottom: 1rem;
	color: #d93025;
}

.error-icon {
	font-size: 1.25rem;
	margin-right: 0.75rem;
}

.table-container {
	overflow-x: auto;
	border-radius: 0.5rem;
	border: 1px solid #e0e0e0;
	margin-top: 1rem;
	max-width: 100%;
}

.queue-table {
	width: 100%;
	border-collapse: collapse;
	min-width: 600px; /* Reduced from 800px */
}

.queue-table th {
	background-color: #f8f9fa;
	font-weight: 500;
	color: #202124;
	text-align: left;
	padding: 0.75rem 1rem;
	border-bottom: 2px solid #e0e0e0;
	white-space: nowrap;
}

.queue-table td {
	padding: 0.75rem 1rem;
	border-bottom: 1px solid #e0e0e0;
	color: #5f6368;
	vertical-align: top;
}

.queue-table tr:hover {
	background-color: #f8f9fa;
}

.actions-cell {
	display: flex;
	gap: 0.5rem;
	white-space: nowrap;
}

.queue-title {
	font-weight: 500;
}

.queue-slug {
	font-size: 0.75rem;
	color: #5f6368;
	margin-top: 0.25rem;
}

.empty-state {
	text-align: center;
	padding: 2.5rem 1.25rem;
	color: #5f6368;
}

.empty-icon {
	font-size: 3rem;
	color: #dadce0;
	margin-bottom: 1rem;
}

.empty-state h3 {
	font-size: 1.125rem;
	font-weight: 500;
	color: #202124;
	margin: 0 0 0.5rem 0;
}

.empty-state p {
	margin: 0;
	font-size: 0.875rem;
}

/* Dialog styles */
.dialog-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	display: flex;
	justify-content: center;
	align-items: center;
	z-index: 1000;
	padding: 1rem;
}

.dialog {
	background-color: white;
	border-radius: 0.5rem;
	width: 100%;
	max-width: 800px; /* Reduced from 1000px */
	box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
	overflow: hidden;
	max-height: 90vh;
	display: flex;
	flex-direction: column;
}

.dialog-fullscreen {
	align-items: flex-start;
}

.dialog-fullscreen-content {
	width: 90vw;
	max-width: 90vw;
	height: 90vh;
	max-height: 90vh;
	border-radius: 0.5rem;
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
	margin: 5vh auto;
}

.dialog-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 1rem 1.5rem;
	border-bottom: 1px solid #e0e0e0;
	flex-shrink: 0;
}

.dialog-title {
	font-size: 1.125rem;
	font-weight: 500;
	margin: 0;
	color: #202124;
}

.dialog-close {
	font-size: 1.25rem;
	background: none;
	border: none;
	cursor: pointer;
	color: #5f6368;
	padding: 0.25rem;
	border-radius: 0.25rem;
}

.dialog-close:hover {
	background-color: #f1f3f4;
}

.dialog-content {
	padding: 1.5rem;
	overflow-y: auto;
	flex-grow: 1;
}

.form-section {
	margin-bottom: 2rem;
}

.form-section h4 {
	font-size: 1rem;
	font-weight: 500;
	color: #202124;
	margin: 0 0 1rem 0;
	padding-bottom: 0.5rem;
	border-bottom: 1px solid #e0e0e0;
}

.form-grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
	gap: 1rem;
}

.form-group {
	margin-bottom: 1rem;
}

.form-label {
	display: block;
	font-size: 0.875rem;
	font-weight: 500;
	color: #202124;
	margin-bottom: 0.5rem;
}

.form-input {
	width: 100%;
	padding: 0.5rem 0.75rem;
	border-radius: 0.25rem;
	border: 1px solid #dadce0;
	font-size: 0.875rem;
	transition: border-color 0.2s;
	box-sizing: border-box;
}

.form-input:focus {
	outline: none;
	border-color: #4285f4;
	box-shadow: 0 0 0 2px #e8f0fe;
}

.checkbox-group {
	display: flex;
	align-items: center;
}

.checkbox-label {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	cursor: pointer;
	font-size: 0.875rem;
	color: #202124;
}

.checkbox-label input[type="checkbox"] {
	width: auto;
	margin: 0;
	display: flex;
	justify-content: flex-end;
.queue-table {
	gap: 0.5rem;
	flex-shrink: 0;
}

/* Responsive visibility classes */
.mobile-visible {
	display: none;
}

.mobile-hidden {
	display: table-cell;
}

.tablet-hidden {
	display: table-cell;
}

.desktop-only {
	display: table-cell;
}

/* Scrollbar styling */
.dialog-content::-webkit-scrollbar {
	width: 8px;
}

.dialog-content::-webkit-scrollbar-track {
	background: #f1f1f1;
	border-radius: 4px;
}

.dialog-content::-webkit-scrollbar-thumb {
	background: #c1c1c1;
	border-radius: 4px;
}

.dialog-content::-webkit-scrollbar-thumb:hover {
	background: #a8a8a8;
}

.dialog-content {
	scrollbar-width: thin;
	scrollbar-color: #c1c1c1 #f1f1f1;
}

/* Responsive design */
@media (max-width: 1024px) {
	.dialog-fullscreen-content {
		width: 95vw;
		max-width: 95vw;
		height: 95vh;
		margin: 2.5vh auto;
	}
	
	.form-grid {
		grid-template-columns: 1fr;
	}
	
	.tablet-hidden {
		display: none;
	}
}

@media (max-width: 768px) {
	.helpdesk-setup-container {
		padding: 1rem;
	}
	
	.header-section {
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
	}
	
	.table-container {
		border-radius: 0.25rem;
	}
	
	.queue-table {
		min-width: 500px;
	}
	
	.queue-table th,
	.queue-table td {
		padding: 0.5rem 0.75rem;
		font-size: 0.8125rem;
	}
	
	.actions-cell {
		flex-direction: column;
		gap: 0.25rem;
	}
	
	.dialog-content {
		padding: 1rem;
	}
	
	.dialog-header {
		padding: 0.75rem 1rem;
	}
	
	.dialog-actions {
		padding: 0.75rem 1rem;
	}
	
	.mobile-visible {
		display: block;
	}
	
	.mobile-hidden {
		display: none;
	}
	
	.desktop-only {
		display: none;
	}
}

@media (max-width: 480px) {
	.dialog-fullscreen-content {
		width: 100vw;
		max-width: 100vw;
		height: 100vh;
		margin: 0;
		border-radius: 0;
	}
	
	.queue-table {
		min-width: 400px;
	}
	
	.actions-cell {
		flex-direction: row;
		flex-wrap: wrap;
	}
}
}
</style>