# UI Components Guide - Production-Ready Helpdesk

## 📱 Visual Layout Overview

### Ticket List View (with Merge Functionality)

```
┌─────────────────────────────────────────────────────────────┐
│  Support Tickets                                            │
│  View and manage your support requests                      │
├─────────────────────────────────────────────────────────────┤
│  [All] [Open] [Pending] [Resolved]    [Sort ▼]  [Search]   │
│                                                              │
│  [Merge 2 Tickets]  [+ New Ticket]                         │
├─────────────────────────────────────────────────────────────┤
│  ☐  ID: 123  [Open] [High]                                 │
│      Customer Login Issue                                   │
│      Created: 2 hours ago • Assigned: John                  │
├─────────────────────────────────────────────────────────────┤
│  ☑  ID: 124  [Open] [Medium]                               │
│      Password Reset Not Working                             │
│      Created: 3 hours ago • Assigned: Sarah                 │
├─────────────────────────────────────────────────────────────┤
│  ☑  ID: 125  [Pending]                                     │
│      Email Verification Failed                              │
│      Created: 5 hours ago • Unassigned                      │
└─────────────────────────────────────────────────────────────┘
```

**Key Features:**
- ☐ Checkboxes for selecting tickets to merge
- Merge button appears when 2+ tickets selected
- Color-coded status badges
- Priority indicators
- Age indicators (colored dots)

---

### Ticket Detail View (Full Production Features)

```
┌─────────────────────────────────────────────────────────────┐
│  ← Back to tickets                                          │
├─────────────────────────────────────────────────────────────┤
│  ⚠️  John Smith is currently viewing this ticket           │
├─────────────────────────────────────────────────────────────┤
│  🕐 Time Spent: 01:23:45    Current: 00:05:12  [Stop]      │
│                                      [Show Activity Log]    │
├─────────────────────────────────────────────────────────────┤
│  📋 Activity Log                                            │
│  ┌───────────────────────────────────────────────────────┐ │
│  │ 📝 Reply added by Sarah • 5m ago                      │ │
│  │ 👤 Assigned to John • 15m ago                         │ │
│  │ 🕐 Time logged: 30 minutes • 1h ago                   │ │
│  │ 📊 Status changed: Open → Pending • 2h ago            │ │
│  └───────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  Customer Login Issue                                       │
│  [Open] [High]                                              │
│                                                              │
│  [Add Reply]  [Add Note]                                    │
├─────────────────────────────────────────────────────────────┤
│  Description:                                               │
│  User cannot log in to their account...                     │
│                                                              │
│  Follow-ups:                                                │
│  • Sarah: "I've checked the logs..." (2h ago)              │
│  • John: "Password reset sent" (1h ago)                    │
└─────────────────────────────────────────────────────────────┘
```

**Key Components:**

1. **Presence Warning** (Yellow Banner)
   - Shows who else is viewing
   - Real-time updates
   - Prevents editing conflicts

2. **Time Tracking Widget**
   - Total time spent (all staff)
   - Current session time
   - Start/Stop button
   - Real-time counter

3. **Activity Log Panel**
   - Collapsible
   - Icon-based timeline
   - Relative timestamps
   - Scrollable

---

### Merge Tickets Dialog

```
┌─────────────────────────────────────────────────────────────┐
│  Merge Tickets                                          [×] │
├─────────────────────────────────────────────────────────────┤
│  Select which ticket should be the target:                  │
│                                                              │
│  ◉  Ticket #123                                             │
│     Customer Login Issue                                    │
│                                                              │
│  ○  Ticket #124                                             │
│     Password Reset Not Working                              │
│                                                              │
│  ○  Ticket #125                                             │
│     Email Verification Failed                               │
│                                                              │
│  ⚠️  This action will:                                      │
│     • Move all follow-ups and time entries to target       │
│     • Mark source tickets as "Duplicate"                    │
│     • Link source tickets to target ticket                  │
│     This action cannot be undone.                           │
│                                                              │
│                              [Cancel]  [Merge Tickets]      │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- Radio button selection for target
- Clear warning message
- Shows ticket titles
- Confirmation workflow

---

## 🎨 Color Scheme

### Status Colors:
- **Open**: Red/Error (`#ef4444`)
- **Pending**: Yellow/Warning (`#f59e0b`)
- **Resolved**: Green/Success (`#10b981`)
- **Closed**: Gray/Neutral (`#6b7280`)

### Priority Colors:
- **Critical**: Red (`#dc2626`)
- **High**: Orange (`#ea580c`)
- **Medium**: Yellow (`#f59e0b`)
- **Low**: Gray (`#9ca3af`)

### Component Colors:
- **Presence Warning**: Yellow background (`#fef3c7`), Orange border (`#fbbf24`)
- **Time Tracking**: Gray background (`#f9fafb`), Green for active (`#059669`)
- **Activity Log**: Light gray background (`#f9fafb`)
- **Merge Warning**: Yellow background (`#fef3c7`)

---

## 🔧 Interactive Elements

### Time Tracking Widget

**States:**
1. **Idle** (Not tracking)
   ```
   🕐 Time Spent: 01:23:45    [Start]
   ```

2. **Active** (Tracking)
   ```
   🕐 Time Spent: 01:23:45    Current: 00:05:12  [Stop]
   ```

**Behavior:**
- Click "Start" → Timer begins, button changes to "Stop"
- Timer updates every second
- Click "Stop" → Saves time entry, resets current timer
- Total time updates after stopping

---

### Activity Log Panel

**States:**
1. **Collapsed** (Default)
   ```
   [Show Activity Log]
   ```

2. **Expanded**
   ```
   [Hide Activity Log]
   ┌─────────────────────────────┐
   │ Activity timeline...        │
   └─────────────────────────────┘
   ```

**Behavior:**
- Click button to toggle
- Auto-loads when ticket opens
- Scrollable if many activities
- Icons change based on action type

---

### Presence Warning

**Visibility:**
- Hidden when no other staff viewing
- Appears when others join
- Updates every 10 seconds
- Disappears when others leave (30s timeout)

**Example Messages:**
- "John Smith is currently viewing this ticket"
- "John Smith and Sarah Jones are currently viewing this ticket"
- "John Smith and 2 others are currently viewing this ticket"

---

### Ticket Selection for Merge

**Behavior:**
1. Click checkbox on any ticket
2. Checkbox becomes checked
3. Ticket count updates in merge button
4. Can select up to 3 tickets
5. Shows warning if trying to select more

**Visual Feedback:**
- Checked tickets have blue checkmark
- Merge button shows count: "Merge 2 Tickets"
- Button only appears when 2+ selected

---

## 📱 Responsive Design

### Desktop (>1024px)
- Full layout with all components visible
- Time tracking widget horizontal
- Activity log panel full width
- Merge dialog centered

### Tablet (768px - 1024px)
- Slightly condensed layout
- Time tracking widget stacked
- Activity log scrollable
- Merge dialog 90% width

### Mobile (<768px)
- Single column layout
- Time tracking widget vertical
- Activity log full screen
- Merge dialog full screen

---

## 🎯 User Interactions

### Opening a Ticket
1. Click on ticket in list
2. Presence tracking starts automatically
3. Activity log loads
4. Time tracking widget appears
5. Presence warning shows if others viewing

### Starting Time Tracking
1. Click "Start" button
2. Timer begins counting
3. Button changes to "Stop"
4. Current time displays
5. Can navigate away (auto-stops)

### Viewing Activity Log
1. Click "Show Activity Log"
2. Panel expands with animation
3. Activities load (if not cached)
4. Scroll to see all activities
5. Click "Hide" to collapse

### Merging Tickets
1. Check 2-3 tickets in list
2. Click "Merge X Tickets" button
3. Dialog opens
4. Select target ticket (radio)
5. Review warning
6. Click "Merge Tickets"
7. Confirmation message
8. List refreshes

---

## 🎨 CSS Classes Reference

### Presence Warning
- `.presence-warning` - Main container
- Yellow background with orange border
- Flex layout with icon and text

### Time Tracking
- `.ticket-actions-bar` - Container
- `.time-tracking-widget` - Widget container
- `.time-info` - Time display
- `.time-info.active` - Active tracking (green)

### Activity Log
- `.activity-log-panel` - Panel container
- `.activity-timeline` - Timeline container
- `.activity-item` - Individual activity
- `.activity-icon` - Icon circle
- `.activity-content` - Text content

### Merge UI
- `.action-buttons` - Button container
- `.merge-button` - Merge button
- `.ticket-checkbox` - Checkbox container
- `.merge-checkbox` - Checkbox input
- `.merge-ticket-list` - Radio list
- `.merge-ticket-option` - Radio option
- `.merge-warning` - Warning box

---

## 🚀 Animation & Transitions

### Smooth Transitions
- Activity log expand/collapse: 300ms ease
- Presence warning fade in: 200ms
- Time tracking button state: 150ms
- Merge dialog open: 200ms

### Hover Effects
- Activity items: Background lightens
- Merge options: Border color changes
- Buttons: Slight scale and shadow

### Loading States
- Activity log: Spinning icon
- Merge process: "Merging..." text
- Time tracking: Smooth counter updates

---

This guide provides a complete visual reference for all new UI components in the production-ready helpdesk system!

