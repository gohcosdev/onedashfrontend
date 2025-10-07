# User Management Component Architecture

## Component Hierarchy

```
UserManagement.vue (Main Container)
│
├─── Header Section
│    ├── Title & Description
│    └── "Invite User" Button
│
├─── Stats Cards (4 columns)
│    ├── Total Users
│    ├── Active Users
│    ├── Pending Users
│    └── Suspended Users
│
├─── PendingInvitationsPanel.vue ⭐ NEW
│    │
│    ├─── Header
│    │    ├── Title with Mail Icon
│    │    └── Refresh Button
│    │
│    ├─── Invitation Cards (List)
│    │    ├── Email & Name
│    │    ├── Status Badge (Pending/Expired)
│    │    ├── Resend Count Badge
│    │    ├── Metadata (dates, sender, role)
│    │    ├── Custom Message Display
│    │    └── Action Buttons
│    │         ├── Resend
│    │         ├── Copy Link
│    │         └── Details
│    │
│    ├─── Resend Dialog (Modal)
│    │    ├── Invitation Email Display
│    │    ├── Custom Message Input
│    │    └── Send/Cancel Buttons
│    │
│    └─── Details Dialog (Modal)
│         ├── Full Invitation Info
│         ├── Permissions Grid
│         └── Close Button
│
├─── UserPermissionsPanel.vue (Expanded Users)
│    └── [Shows when user row expanded]
│
├─── UserList.vue
│    ├── User Table/Cards
│    └── Action Buttons per User
│
├─── UserInviteModal.vue ⭐ ENHANCED
│    │
│    ├─── Modal Header
│    │    ├── Title: "Invite New User"
│    │    └── Close Button (X)
│    │
│    ├─── Form Fields
│    │    ├── Email (Required)
│    │    ├── First Name
│    │    ├── Last Name
│    │    ├── Role Dropdown
│    │    ├── Permissions Checkboxes
│    │    ├── Welcome Message
│    │    └── Email Template Customization ⭐ NEW
│    │         ├── Subject Line (Optional)
│    │         └── Custom Greeting (Optional)
│    │
│    ├─── Action Buttons
│    │    ├── Cancel → triggers handleClose()
│    │    └── Send Invitation
│    │
│    └─── Close Confirmation Dialog ⭐ NEW
│         ├── Warning Icon
│         ├── "Discard changes?" Message
│         └── Continue Editing / Discard Buttons
│
└─── UserEditForm.vue (Modal)
     └── [Edit existing user details]
```

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│                   UserManagement.vue                     │
│                                                           │
│  ┌────────────────────────────────────────────────────┐ │
│  │        useUserManagement() Composable              │ │
│  │                                                     │ │
│  │  State:                                            │ │
│  │  • users[]                                         │ │
│  │  • pendingInvitations[] ⭐ NEW                     │ │
│  │  • loading                                         │ │
│  │  • invitationsLoading ⭐ NEW                       │ │
│  │  • error                                           │ │
│  │                                                     │ │
│  │  Methods:                                          │ │
│  │  • loadUsers()                                     │ │
│  │  • inviteUser()                                    │ │
│  │  • updateUser()                                    │ │
│  │  • deleteUser()                                    │ │
│  │  • loadPendingInvitations() ⭐ NEW                 │ │
│  │  • resendInvitation() ⭐ NEW                       │ │
│  └────────────────────────────────────────────────────┘ │
│                          ↕                               │
│  ┌────────────────────────────────────────────────────┐ │
│  │              userApi Service                       │ │
│  │                                                     │ │
│  │  • getUsers()                                      │ │
│  │  • inviteUser()                                    │ │
│  │  • updateUser()                                    │ │
│  │  • deleteUser()                                    │ │
│  │  • getPendingInvitations() ⭐ NEW                  │ │
│  │  • resendInvite() ⭐ UPDATED                       │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────────┐
│                    Backend API                           │
│                                                           │
│  GET  /api/users/                                        │
│  POST /api/users/invite/                                 │
│  GET  /api/invitations/ ⭐ USED                          │
│  POST /api/invitations/{id}/resend/ ⭐ USED              │
│  PATCH /api/users/{id}/                                  │
│  DELETE /api/users/{id}/                                 │
└─────────────────────────────────────────────────────────┘
```

## Event Flow

### 1. Inviting a New User

```
User Action                Component                   API Call
─────────────────────────────────────────────────────────────────
Click "Invite User"    →  UserManagement.vue
                          showInviteModal = true
                       →  UserInviteModal.vue
                          (renders)

Fill form fields       →  UserInviteModal.vue
                          form.email = "..."
                          form.firstName = "..."
                          form.emailSubject = "..." ⭐

Click "Send"           →  handleInvite()
                       →  emit('invite', invite)
                       →  UserManagement.handleInviteUser()
                       →  useUserManagement.inviteUser()
                       →  userApi.inviteUser()
                       →  POST /api/users/invite/

Success                ←  Response received
                       ←  loadUsers() refreshes list
                       ←  Modal closes
                       ←  Success notification
```

### 2. Closing Modal with Data (NEW)

```
User Action                Component                   Flow
─────────────────────────────────────────────────────────────────
Enter data in form     →  UserInviteModal.vue
                          hasFormData = true

Click outside modal    →  handleBackdropClick()
                       →  Check hasFormData
                       →  showConfirmDialog = true ⭐
                          (renders confirmation)

User sees:
"Discard changes?"

Option A: Click "Continue"
                       →  showConfirmDialog = false
                       →  Modal stays open

Option B: Click "Discard"
                       →  confirmClose()
                       →  emit('close')
                       →  Modal closes
                       →  Data lost
```

### 3. Resending an Invitation (NEW)

```
User Action                Component                   API Call
─────────────────────────────────────────────────────────────────
Page loads             →  UserManagement.onMounted()
                       →  loadPendingInvitations()
                       →  userApi.getPendingInvitations()
                       →  GET /api/invitations/

Invitations display    ←  pendingInvitations[] populated
                       ←  PendingInvitationsPanel renders

Click "Resend"         →  openResendDialog(invitation)
                       →  showResendDialog = true
                          (renders dialog)

Enter custom message   →  resendMessage = "..."
(optional)

Click "Send"           →  confirmResend()
                       →  emit('resend', id, message)
                       →  UserManagement.handleResendInvitation()
                       →  useUserManagement.resendInvitation()
                       →  userApi.resendInvite(id, message) ⭐
                       →  POST /api/invitations/{id}/resend/

Success                ←  Response received
                       ←  loadPendingInvitations() refreshes
                       ←  Dialog closes
                       ←  Resend count updated
```

### 4. Viewing Invitation Details (NEW)

```
User Action                Component                   Flow
─────────────────────────────────────────────────────────────────
Click "Details"        →  viewDetails(invitation)
                       →  selectedInvitation = invitation
                       →  showDetailsDialog = true
                          (renders modal)

User sees:
• Full invitation info
• Email, name, role
• Status, dates
• Permissions grid
• Custom message
• Invited by info

Click "Close"          →  showDetailsDialog = false
                       →  Modal closes
```

## State Management

### Component State (UserManagement.vue)

```typescript
// From Composable
users: Ref<User[]>
pendingInvitations: Ref<PendingInvitation[]> ⭐ NEW
loading: Ref<boolean>
invitationsLoading: Ref<boolean> ⭐ NEW
error: Ref<string | null>

// Local State
showInviteModal: Ref<boolean>
editingUser: Ref<User | null>
expandedUsers: Ref<Set<string>>
showPendingInvitations: Ref<boolean> ⭐ NEW
```

### Modal State (UserInviteModal.vue)

```typescript
// Form Data
form: Reactive<UserInvite> {
  email: string
  firstName?: string
  lastName?: string
  role: string
  permissions: UserPermissions
  message?: string
  emailSubject?: string ⭐ NEW
  emailGreeting?: string ⭐ NEW
}

// UI State
loading: Ref<boolean>
showConfirmDialog: Ref<boolean> ⭐ NEW

// Computed
hasFormData: ComputedRef<boolean> ⭐ NEW
```

### Invitations Panel State (PendingInvitationsPanel.vue)

```typescript
// UI State
showResendDialog: Ref<boolean> ⭐ NEW
showDetailsDialog: Ref<boolean> ⭐ NEW
selectedInvitation: Ref<Invitation | null> ⭐ NEW
resendMessage: Ref<string> ⭐ NEW
resendingId: Ref<string | null> ⭐ NEW
```

## Type Definitions

### User Types

```typescript
// Existing
interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  is_active: boolean
  permissions: UserPermissions
  status?: 'active' | 'pending' | 'suspended'
  role: 'admin' | 'editor' | 'viewer'
}

// Enhanced
interface UserInvite {
  email: string
  firstName?: string
  lastName?: string
  role?: string
  permissions?: UserPermissions
  message?: string
  emailSubject?: string ⭐ NEW
  emailGreeting?: string ⭐ NEW
}

// New
interface PendingInvitation {
  id: string
  email: string
  full_name: string
  role: string
  status: 'pending' | 'accepted' | 'expired'
  created_at: string
  expires_at: string
  is_expired: boolean
  invited_by: {
    id: number
    username: string
    full_name: string
    email: string
  }
  resend_count: number
  permissions: Partial<UserPermissions>
}
```

## Styling Classes

### Status Badges

```css
/* Pending */
.bg-yellow-100.text-yellow-700

/* Expired */
.bg-red-100.text-red-700

/* Resend Count */
.bg-gray-100.text-gray-700
```

### Action Buttons

```css
/* Primary (Resend, Send) */
.btn.btn-primary

/* Secondary (Cancel, Copy, Details) */
.btn.btn-secondary

/* Warning (Discard) */
.btn.bg-red-600.hover:bg-red-700
```

## Icons Used

### PendingInvitationsPanel
- Mail - Main icon
- Send - Resend action
- Calendar - Creation date
- Clock - Expiration time
- User - Invited by
- Shield - Role
- RefreshCw - Refresh
- Copy - Copy link
- Eye - View details
- CheckCircle - Permission enabled
- XCircle - Permission disabled

### UserInviteModal
- X - Close button
- Loader2 - Loading spinner
- AlertCircle - Warning icon

## Performance Optimizations

### Lazy Loading
- Invitations loaded separately from users
- Only loaded when UserManagement mounts
- Independent loading states

### Computed Properties
- `hasFormData` - Computed once, reactive
- `expandedUsersList` - Filtered from users array
- Efficient change detection

### Event Handling
- Debounced API calls (where needed)
- Optimistic UI updates
- Error recovery

---

**Legend**:
- ⭐ NEW - New feature/component
- ⭐ ENHANCED - Existing component with new features
- ⭐ UPDATED - Modified behavior
- ⭐ USED - API endpoint being utilized
