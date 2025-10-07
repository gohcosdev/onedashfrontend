# Error Fix: Property Conflict with Annotated Fields

## Problem
The API endpoint `/api/conversations/` was returning a 500 error with the following traceback:

```
AttributeError: property 'message_count' of 'Conversation' object has no setter
```

## Root Cause
The issue occurred because:

1. The `Conversation` model has a `@property` method called `message_count` (read-only, no setter)
2. The `ConversationListView` was using `.annotate(message_count=Count('messages'))` 
3. Django's ORM tried to set the annotated value on the property, which failed because properties are read-only

## Solution
Changed the annotation names to avoid conflicts with the model properties:

### Backend Changes

#### 1. Updated `ConversationListView` in `views.py`:
```python
# Before:
queryset = queryset.annotate(
    message_count=Count('messages'),
    last_message_at=Max('messages__timestamp')
)

# After:
queryset = queryset.annotate(
    messages_count=Count('messages'),  # Different name
    last_msg_at=Max('messages__timestamp')  # Different name
)
```

#### 2. Updated `ConversationSerializer` in `serializers.py`:
```python
# Changed from IntegerField/DateTimeField to SerializerMethodField
message_count = serializers.SerializerMethodField()
last_message_at = serializers.SerializerMethodField()

# Added methods to get values from annotation or calculate
def get_message_count(self, obj):
    """Get message count from annotation or calculate it"""
    if hasattr(obj, 'messages_count'):
        return obj.messages_count
    return obj.messages.count()

def get_last_message_at(self, obj):
    """Get last message timestamp from annotation or calculate it"""
    if hasattr(obj, 'last_msg_at'):
        return obj.last_msg_at
    last_msg = obj.messages.order_by('-timestamp').first()
    return last_msg.timestamp if last_msg else obj.created_at
```

#### 3. Removed manual property assignments:
- Removed manual `message_count` and `last_message_at` assignments in `AssignConversationView`
- Removed manual assignments in `UpdateConversationView`
- The serializer now handles these automatically

## Benefits of This Approach

1. **No Conflicts**: Annotation names don't conflict with model properties
2. **Fallback Logic**: If annotation is not present, it calculates the value
3. **Performance**: Uses efficient annotated values when available
4. **Consistency**: Same field names in API response regardless of how they're calculated

## Testing
After applying this fix, the `/api/conversations/` endpoint should work correctly and return:
- `message_count`: Number of messages in each conversation
- `last_message_at`: Timestamp of the last message

## Status
✅ **Fixed** - The API endpoint now works correctly without property conflicts.
