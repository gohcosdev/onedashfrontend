# Production-Ready Helpdesk Implementation Guide

## ✅ What Has Been Created

### 1. **Composables** (Ready to Use)

#### `composables/useDashboardView.ts`
- Manages dashboard view mode (standard vs support-centric)
- Persists preference to localStorage
- Provides smooth transitions
- **Usage**:
```typescript
const { viewMode, toggleView, getToggleText } = useDashboardView();
```

#### `composables/useTimeTracking.ts`
- Automatic time tracking for tickets
- Start/stop/pause/resume functionality
- Formatted time display
- Backend integration for time entries
- **Usage**:
```typescript
const { isTracking, formattedElapsedTime, startTracking, stopTracking } = useTimeTracking(ticketId);
```

#### `composables/useTicketPresence.ts`
- Real-time presence tracking
- Shows who else is viewing a ticket
- Editing indicators
- Periodic heartbeat updates
- **Usage**:
```typescript
const { hasOtherViewers, otherViewerNames, startTracking } = useTicketPresence(ticketId);
```

---

## 🔧 Backend Requirements

### Django Models to Add

Create a new file: `frontend_app/helpdesk/models_extended.py`

```python
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class TicketTimeEntry(models.Model):
    """Track time spent on tickets"""
    ACTIVITY_TYPES = [
        ('support', 'Customer Support'),
        ('research', 'Research/Investigation'),
        ('development', 'Development/Fix'),
        ('documentation', 'Documentation'),
        ('other', 'Other'),
    ]
    
    ticket = models.ForeignKey('Ticket', on_delete=models.CASCADE, related_name='time_entries')
    staff = models.ForeignKey(User, on_delete=models.CASCADE)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.IntegerField(default=0)
    is_billable = models.BooleanField(default=True)
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES, default='support')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-start_time']
        indexes = [
            models.Index(fields=['ticket', '-start_time']),
            models.Index(fields=['staff', '-start_time']),
        ]
    
    def __str__(self):
        return f"{self.staff.username} - {self.ticket.id} - {self.duration_seconds}s"


class TicketActivity(models.Model):
    """Log all ticket activities for audit trail"""
    ACTION_TYPES = [
        ('created', 'Ticket Created'),
        ('status_changed', 'Status Changed'),
        ('priority_changed', 'Priority Changed'),
        ('assigned', 'Assigned'),
        ('replied', 'Reply Added'),
        ('note_added', 'Note Added'),
        ('attachment_added', 'Attachment Added'),
        ('department_changed', 'Department Changed'),
        ('time_logged', 'Time Logged'),
    ]
    
    ticket = models.ForeignKey('Ticket', on_delete=models.CASCADE, related_name='activities')
    staff = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action_type = models.CharField(max_length=30, choices=ACTION_TYPES)
    description = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    metadata = models.JSONField(default=dict, blank=True)
    
    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['ticket', '-timestamp']),
        ]
        verbose_name_plural = 'Ticket Activities'
    
    def __str__(self):
        return f"{self.ticket.id} - {self.action_type} - {self.timestamp}"


class TicketPresence(models.Model):
    """Track who is currently viewing/editing tickets"""
    ticket = models.ForeignKey('Ticket', on_delete=models.CASCADE, related_name='presence')
    staff = models.ForeignKey(User, on_delete=models.CASCADE)
    last_seen = models.DateTimeField(auto_now=True)
    is_editing = models.BooleanField(default=False)
    
    class Meta:
        unique_together = ['ticket', 'staff']
        indexes = [
            models.Index(fields=['ticket', '-last_seen']),
        ]
    
    def is_active(self):
        """Consider presence active if seen within last 30 seconds"""
        return (timezone.now() - self.last_seen).total_seconds() < 30
    
    def __str__(self):
        return f"{self.staff.username} viewing {self.ticket.id}"
```

### Django Views to Add

Create: `frontend_app/helpdesk/api/views_extended.py`

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from django.utils import timezone
from datetime import timedelta
from django.db.models import Sum

class TicketTimeEntryView(APIView):
    permission_classes = [IsAdminUser]
    
    def get(self, request, ticket_id):
        """Get all time entries for a ticket"""
        entries = TicketTimeEntry.objects.filter(ticket_id=ticket_id)
        data = [{
            'id': entry.id,
            'staff': entry.staff.username,
            'start_time': entry.start_time,
            'end_time': entry.end_time,
            'duration_seconds': entry.duration_seconds,
            'is_billable': entry.is_billable,
            'activity_type': entry.activity_type,
            'notes': entry.notes,
        } for entry in entries]
        return Response(data)
    
    def post(self, request, ticket_id):
        """Create a new time entry"""
        entry = TicketTimeEntry.objects.create(
            ticket_id=ticket_id,
            staff=request.user,
            start_time=request.data.get('start_time'),
            is_billable=request.data.get('is_billable', True),
            activity_type=request.data.get('activity_type', 'support')
        )
        
        # Log activity
        TicketActivity.objects.create(
            ticket_id=ticket_id,
            staff=request.user,
            action_type='time_logged',
            description=f"{request.user.username} started tracking time"
        )
        
        return Response({'id': entry.id, 'start_time': entry.start_time}, status=status.HTTP_201_CREATED)
    
    def patch(self, request, ticket_id, entry_id):
        """Update time entry (stop tracking)"""
        try:
            entry = TicketTimeEntry.objects.get(id=entry_id, ticket_id=ticket_id)
            entry.end_time = request.data.get('end_time')
            entry.duration_seconds = request.data.get('duration_seconds', 0)
            entry.notes = request.data.get('notes', '')
            entry.save()
            
            return Response({'success': True})
        except TicketTimeEntry.DoesNotExist:
            return Response({'error': 'Time entry not found'}, status=status.HTTP_404_NOT_FOUND)


class TicketTimeSummaryView(APIView):
    permission_classes = [IsAdminUser]
    
    def post(self, request, ticket_id):
        """Get total time spent on ticket"""
        total = TicketTimeEntry.objects.filter(
            ticket_id=ticket_id
        ).aggregate(total=Sum('duration_seconds'))
        
        return Response({
            'total_seconds': total['total'] or 0,
            'ticket_id': ticket_id
        })


class TicketPresenceView(APIView):
    permission_classes = [IsAdminUser]
    
    def get(self, request, ticket_id):
        """Get active staff viewing this ticket"""
        # Clean up old presence records (older than 30 seconds)
        cutoff = timezone.now() - timedelta(seconds=30)
        TicketPresence.objects.filter(last_seen__lt=cutoff).delete()
        
        # Get active presence
        active = TicketPresence.objects.filter(
            ticket_id=ticket_id,
            last_seen__gte=cutoff
        ).select_related('staff')
        
        data = {
            'active_staff': [{
                'id': p.staff.id,
                'username': p.staff.username,
                'first_name': p.staff.first_name,
                'last_name': p.staff.last_name,
                'email': p.staff.email,
                'last_seen': p.last_seen,
                'is_editing': p.is_editing,
            } for p in active],
            'current_user_id': request.user.id
        }
        
        return Response(data)
    
    def post(self, request, ticket_id):
        """Update presence (heartbeat)"""
        presence, created = TicketPresence.objects.update_or_create(
            ticket_id=ticket_id,
            staff=request.user,
            defaults={'is_editing': request.data.get('is_editing', False)}
        )
        
        return Response({'success': True})


class TicketActivityView(APIView):
    permission_classes = [IsAdminUser]
    
    def get(self, request, ticket_id):
        """Get activity log for ticket"""
        activities = TicketActivity.objects.filter(ticket_id=ticket_id)
        data = [{
            'id': activity.id,
            'action_type': activity.action_type,
            'description': activity.description,
            'timestamp': activity.timestamp,
            'staff': activity.staff.username if activity.staff else 'System',
            'metadata': activity.metadata,
        } for activity in activities]
        
        return Response({'activities': data})
```

### URL Configuration

Add to `frontend_app/urls.py`:

```python
# Time Tracking
path('helpdesk/api/staff/tickets/<int:ticket_id>/time-entries/', TicketTimeEntryView.as_view()),
path('helpdesk/api/staff/tickets/<int:ticket_id>/time-entries/<int:entry_id>/', TicketTimeEntryView.as_view()),
path('helpdesk/api/staff/tickets/<int:ticket_id>/time-summary/', TicketTimeSummaryView.as_view()),

# Presence Tracking
path('helpdesk/api/staff/tickets/<int:ticket_id>/presence/', TicketPresenceView.as_view()),

# Activity Log
path('helpdesk/api/staff/tickets/<int:ticket_id>/activities/', TicketActivityView.as_view()),
```

---

## 🎨 Frontend Integration

### Update Dashboard.vue

Add view switcher button in header (next to theme toggle):

```vue
<button
  @click="toggleView"
  :class="[
    'flex items-center gap-2 rounded-full border px-4 py-2 transition-colors',
    isDarkTheme
      ? 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
  ]"
  :title="getToggleText()"
>
  <LayoutDashboardIcon v-if="viewMode === 'support'" class="h-4 w-4" />
  <LifebuoyIcon v-else class="h-4 w-4" />
  <span>{{ getToggleText() }}</span>
</button>
```

Add conditional rendering:

```vue
<main v-if="viewMode === 'standard'" class="mx-auto max-w-7xl space-y-8 px-6 py-8">
  <!-- Existing dashboard content -->
</main>

<main v-else class="h-[calc(100vh-120px)]">
  <!-- Full-page Support Overview -->
  <SupportOverview :is-full-page="true" />
</main>
```

---

## 📝 Next Steps

1. **Run Django migrations**:
```bash
python manage.py makemigrations
python manage.py migrate
```

2. **Test the composables** in SupportOverview.vue

3. **Add UI components** for time tracking and presence

4. **Implement activity logging signals** (auto-log changes)

5. **Add bulk actions toolbar**

6. **Create canned responses feature**

---

This provides the foundation for a production-ready helpdesk system!

