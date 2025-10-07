# Debugging User Management Load Issue

## Problem
`loadUsers()` is called in `onMounted()` hook but users are not loading.

## Root Cause Analysis

### Call Stack
```
UserManagement.vue
  └─ onMounted(() => { loadUsers(); })
      └─ useUserManagement.ts
          └─ loadUsers() { await userApi.getUsers() }
              └─ userApi.ts
                  └─ getUsers() { await get('/api/users/', { requiresAuth: true }) }
                      └─ api.ts
                          └─ authGuard(requiresAuth) ← **THROWS ERROR IF NOT LOGGED IN**
```

### The Issue

The `authGuard` function in `api.ts` throws an error BEFORE the axios request is even made:

```typescript
const authGuard = (requiresAuth) => {
  if (requiresAuth && !isLoggedIn()) {
    // ❌ This throws synchronously, before axios request
    throw new Error('Authentication is required...')
  }
}
```

This means the error is thrown in the `get()` helper function, and while it IS caught by the try-catch in `loadUsers()`, the error handling might not be working as expected.

## Debugging Steps

### 1. Check Browser Console

Open your browser console (F12) and look for:

```javascript
Loading users from API...  // ← Should see this
API response: {...}         // ← Should see this if successful
Error loading users: ...    // ← Should see this if it fails
```

### 2. Check if User is Logged In

Add this to your `UserManagement.vue` to see authentication status:

```vue
<script setup>
import { isLoggedIn } from '@/services/auth'

onMounted(() => {
  console.log('🔐 Is logged in?', isLoggedIn())
  console.log('🔐 Keycloak status:', isLoggedIn ? 'authenticated' : 'not authenticated')
  loadUsers();
  loadPendingInvitations();
});
</script>
```

### 3. Check Network Tab

1. Open DevTools → Network tab
2. Filter for "users"
3. Look for a request to `/api/users/`
4. If you DON'T see it, the request never happened (authGuard threw error)
5. If you DO see it but it's 401/403, it's an auth issue on the backend
6. If you DO see it but it's 500, check the backend logs

### 4. Verify Token

```javascript
import { getToken } from '@/services/auth'
console.log('🎟️ Access Token:', getToken())
```

If this returns `null` or `undefined`, you're not authenticated.

## Solutions

### Solution 1: Add Better Error Handling

Update `useUserManagement.ts` to log more details:

```typescript
const loadUsers = async (page = 1) => {
  loading.value = true;
  error.value = null;
  
  try {
    console.log('🔄 Loading users from API...');
    console.log('🔐 Is logged in?', isLoggedIn());
    console.log('🎟️ Has token?', !!getToken());
    
    const response = await userApi.getUsers(page);
    console.log('✅ API response:', response);
    
    users.value = response.map(user => ({
      ...user,
      status: user.is_active ? 'active' : 'suspended',
      permissions: user.permissions ? {
        ...DEFAULT_PERMISSIONS,
        ...user.permissions
      } : DEFAULT_PERMISSIONS
    }));
    totalUsers.value = response.length;
    currentPage.value = page;
    console.log(`✅ Loaded ${users.value.length} users`);
  } catch (err: any) {
    console.error('❌ Error loading users:', err);
    console.error('❌ Error message:', err.message);
    console.error('❌ Error response:', err.response?.data);
    
    const errorMessage = err.message || err.response?.data?.error || 'Failed to load users';
    error.value = errorMessage;
  } finally {
    loading.value = false;
  }
};
```

### Solution 2: Handle Auth Error Gracefully

If the user is not logged in, show a message instead of silently failing:

```typescript
const loadUsers = async (page = 1) => {
  // Check auth before attempting
  if (!isLoggedIn()) {
    error.value = 'You must be logged in to view users';
    console.warn('⚠️ Not logged in, cannot load users');
    return;
  }
  
  loading.value = true;
  error.value = null;
  
  // ... rest of the code
};
```

### Solution 3: Make requiresAuth Optional for Development

If you want to use mock data during development, modify the API call:

```typescript
async getUsers(page = 1, pageSize = 20): Promise<User[]> {
  const response = await get('/api/users/', {
    requiresAuth: import.meta.env.PROD, // Only require auth in production
    params: { page, page_size: pageSize }
  });
  // ...
}
```

## What to Check

1. ✅ Is `loadUsers()` being called? (Check for "Loading users..." log)
2. ✅ Is the user logged in? (Check `isLoggedIn()`)
3. ✅ Does the user have a valid token? (Check `getToken()`)
4. ✅ Is the API request being made? (Check Network tab)
5. ✅ What's the response status? (200, 401, 403, 500?)
6. ✅ Are there backend errors? (Check Django console)

## Expected Behavior

When working correctly, you should see:

**Browser Console:**
```
Loading users from API...
API response: { users: [...], total_count: 5, can_invite_users: true, ... }
Loaded 5 users
```

**Network Tab:**
```
GET /api/users/
Status: 200 OK
Response: { users: [...], total_count: 5, ... }
```

**UI:**
```
[Stats showing actual user counts]
[User list with actual users]
```

## Most Likely Issues

1. **Not Logged In** - Check if Keycloak authentication is working
2. **Token Expired** - Token refresh might be failing
3. **CORS Issue** - Backend not allowing frontend origin
4. **Backend Not Running** - Django server not running or wrong port
5. **Wrong API URL** - Check `VITE_BACKEND_URI` environment variable

## Quick Test

Run this in your browser console while on the User Management page:

```javascript
// Check authentication
console.log('Logged in?', isLoggedIn())
console.log('Token?', getToken())

// Try manual API call
import('./api/userApi').then(({ userApi }) => {
  userApi.getUsers().then(
    users => console.log('✅ Users:', users),
    err => console.error('❌ Error:', err)
  )
})
```
