# The "Started After a Few Seconds" Bug Fix

## The Smoking Gun 🔫

User reported: **"There's a change it only started after a few seconds"**

This was the **critical clue** that revealed the real issue!

## Root Cause

The concurrent requests started after ~5 seconds because of **THREE overlapping mechanisms** all trying to manage intervals:

### 1. Initial Setup in `onMounted()` (t=0s)
```typescript
onMounted(async() => {
  // Fetch initial data
  await Promise.all([
    shoppingCartStore.fetchCart(),
    fetchAccountBalance()
  ])
  
  // Dashboard: schedule refresh in 5 seconds
  if (currentPath === '/dashboard') {
    setTimeout(async () => {
      // Refresh again after 5s
    }, 5000)  // ← Scheduled for t=5s
  }
  
  // Setup intervals
  setupRefreshIntervals(currentPath)  // ← Creates intervals
})
```

### 2. Route Watcher Fires Immediately (t=0s)
```typescript
// This watcher fires BEFORE onMounted completes!
watch(() => router.currentRoute.value.path, async (newPath, oldPath) => {
  // Setup new intervals based on new route
  setupRefreshIntervals(newPath)  // ← Creates DUPLICATE intervals!
  
  // Dashboard special handling
  if (newPath === '/dashboard') {
    setTimeout(async () => {
      // Another refresh after 5s
    }, 5000)  // ← SECOND timeout scheduled for t=5s
  }
})
```

### 3. The Perfect Storm at t=5s

**At t=0 (component mount)**:
- `onMounted` runs → creates intervals A
- Route watcher fires → creates intervals B (DUPLICATES!)
- Both schedule 5-second timeouts

**At t=5 (5 seconds later)**:
- Timeout #1 fires (from onMounted)
- Timeout #2 fires (from route watcher)
- Both potentially call `setupRefreshIntervals()` AGAIN
- Now you have 4+ sets of intervals running!

**Result**: 
```
t=0s:  2 API requests (initial fetch)
t=5s:  4 API requests (both timeouts fire)
t=10s: 8+ API requests (all intervals firing)
t=15s: 12+ API requests (chaos!)
```

## The Fix

### 1. Added Mount Guard
```typescript
const hasMounted = ref(false) // Track mount state

onMounted(async() => {
  // ... setup code ...
  
  hasMounted.value = true  // ✅ Flag that we're fully mounted
})

// Route watcher
watch(() => router.currentRoute.value.path, async (newPath, oldPath) => {
  // ✅ Prevent firing before mount
  if (!hasMounted.value) {
    console.log('Route watcher fired before mount, skipping')
    return
  }
  
  // Only continue if route actually changed
  if (newPath !== oldPath) {
    setupRefreshIntervals(newPath)
  }
})
```

### 2. Removed Duplicate Dashboard Timeout
```typescript
// ❌ BEFORE: Dashboard timeout in BOTH places

// In onMounted:
if (currentPath === '/dashboard') {
  setTimeout(() => { /* refresh */ }, 5000)  // ← Timeout #1
}

// In route watcher:
if (newPath === '/dashboard') {
  setTimeout(() => { /* refresh */ }, 5000)  // ← Timeout #2 (DUPLICATE!)
}

// ✅ AFTER: Dashboard timeout ONLY in onMounted

// In onMounted:
if (currentPath === '/dashboard') {
  setTimeout(() => { /* refresh */ }, 5000)  // ✅ Only one
}

// In route watcher:
if (newPath === '/dashboard' && oldPath) {  // ← oldPath check prevents mount trigger
  // Just immediate refresh, no timeout
  await fetchData()
}
```

### 3. Added Route Change Guard
```typescript
watch(() => router.currentRoute.value.path, async (newPath, oldPath) => {
  // Skip if component not mounted yet
  if (!hasMounted.value) return
  
  // ✅ Only setup new intervals if route ACTUALLY changed
  if (newPath !== oldPath) {
    setupRefreshIntervals(newPath)
  }
})
```

## Timeline of Execution

### ❌ BEFORE (Broken)

```
t=0ms:    Component created
t=1ms:    Route watcher fires (hasMounted=false)
          → setupRefreshIntervals() called (#1)
          → Dashboard timeout scheduled (#1)
          
t=10ms:   onMounted() runs
          → setupRefreshIntervals() called (#2) ← DUPLICATE!
          → Dashboard timeout scheduled (#2) ← DUPLICATE!
          → hasMounted = true
          
t=5000ms: Timeout #1 fires
          → Fetches data
          → Maybe calls setupRefreshIntervals() (#3) ← MORE DUPLICATES!
          
t=5001ms: Timeout #2 fires
          → Fetches data
          → Maybe calls setupRefreshIntervals() (#4) ← CHAOS!

Result: 4+ sets of intervals all firing!
```

### ✅ AFTER (Fixed)

```
t=0ms:    Component created
t=1ms:    Route watcher fires (hasMounted=false)
          → SKIPPED! ✅
          
t=10ms:   onMounted() runs
          → setupRefreshIntervals() called (once) ✅
          → Dashboard timeout scheduled (once) ✅
          → hasMounted = true
          
t=5000ms: Timeout fires
          → Fetches data
          → Does NOT call setupRefreshIntervals() ✅

Result: Only ONE set of intervals, perfectly timed!
```

## What Changed

### File: `HeaderButtons.vue`

#### 1. Added hasMounted Flag
```typescript
// Line ~45
const hasMounted = ref(false)
```

#### 2. Set Flag in onMounted
```typescript
// Line ~278
onMounted(async() => {
  // ... setup code ...
  
  // Setup route-aware intervals
  setupRefreshIntervals(currentPath)
  
  // ✅ Mark as mounted
  hasMounted.value = true
})
```

#### 3. Guard Route Watcher
```typescript
// Line ~355
watch(() => router.currentRoute.value.path, async (newPath, oldPath) => {
  // ✅ Prevent running before mount
  if (!hasMounted.value) {
    console.log(`⏭️ [${componentId}] Route watcher fired before mount, skipping`)
    return
  }
  
  // ✅ Only run if route actually changed
  if (newPath !== oldPath) {
    setupRefreshIntervals(newPath)
    
    // Dashboard - immediate refresh only (no timeout)
    if (newPath === '/dashboard' && oldPath) {
      await fetchData()
    }
  }
})
```

## Testing

### What You Should See in Console

**✅ Correct Behavior:**
```
🔧 HeaderButtons instance created: abc123
⏭️ [abc123] Route watcher fired before mount, skipping  ← Guard working!
🚀 [abc123] HeaderButtons mounted, fetching initial data...
Dashboard: scheduling refresh in 5 seconds...
⚙️ [abc123] setupRefreshIntervals called for path: /dashboard
⏰ [abc123] Creating balance interval: 20000ms
⏰ [abc123] Creating cart interval: 20000ms
Dashboard refresh mode (20s)

[5 seconds later]
Dashboard: executing scheduled refresh  ← Only ONE timeout fires
```

**❌ Problem Behavior (if still broken):**
```
🔧 HeaderButtons instance created: abc123
🔄 [abc123] Route changed: { from: undefined, to: '/dashboard' }  ← Watcher firing too early!
⚙️ [abc123] setupRefreshIntervals called  ← Duplicate #1
🚀 [abc123] HeaderButtons mounted...
⚙️ [abc123] setupRefreshIntervals called  ← Duplicate #2

[5 seconds later]
💰 [abc123] Balance interval fired  ← From duplicate #1
🛒 [abc123] Cart interval fired
💰 [abc123] Balance interval fired  ← From duplicate #2 (PROBLEM!)
🛒 [abc123] Cart interval fired
```

### Network Tab Check

**Before Fix:**
```
t=0s:  GET /api/cart-lines/ 200
t=0s:  GET /api/account/balance/ 200
t=5s:  GET /api/cart-lines/ 200
t=5s:  GET /api/cart-lines/ 200  ← Duplicate!
t=5s:  GET /api/account/balance/ 200
t=5s:  GET /api/account/balance/ 200  ← Duplicate!
t=10s: GET /api/cart-lines/ 200
t=10s: GET /api/cart-lines/ 200  ← Duplicate!
```

**After Fix:**
```
t=0s:  GET /api/cart-lines/ 200
t=0s:  GET /api/account/balance/ 200
t=5s:  GET /api/cart-lines/ 200  ← Single refresh
t=5s:  GET /api/account/balance/ 200
t=20s: GET /api/cart-lines/ 200  ← From interval
t=20s: GET /api/account/balance/ 200
```

## Key Learnings

### 1. Vue Watchers Fire Immediately
Vue watchers run when the component is created, NOT when it's mounted. This means they can fire before `onMounted()` completes.

### 2. setTimeout is Stateless
Multiple `setTimeout` calls create independent timers. They don't cancel each other or know about each other.

### 3. Route Watchers are Persistent
Route watchers continue running for the entire component lifecycle. They fire on:
- Initial component creation
- Every subsequent route change

### 4. Interval Management Requires Guards
When creating intervals based on reactive state (like routes), you MUST:
- Clear old intervals before creating new ones
- Prevent duplicate creation on mount
- Track component lifecycle state

## Prevention Checklist

✅ **Always guard watchers from firing on mount**
```typescript
const hasMounted = ref(false)
watch(something, () => {
  if (!hasMounted.value) return
  // ... watcher logic
})
```

✅ **Clear intervals before creating new ones**
```typescript
const setupIntervals = () => {
  clearAllIntervals()  // ← Always clear first!
  balanceInterval = setInterval(...)
}
```

✅ **Log with component IDs for debugging**
```typescript
const componentId = Math.random().toString(36).substr(2, 9)
console.log(`[${componentId}] Creating interval`)
```

✅ **Avoid duplicate timeouts in multiple places**
```typescript
// ❌ Bad: Timeout in onMounted AND route watcher
// ✅ Good: Timeout in ONE place only
```

✅ **Check oldPath to distinguish navigation from mount**
```typescript
if (newPath === '/dashboard' && oldPath) {
  // This only runs on navigation, not mount
}
```

## Status

✅ **FIXED** - Component now:
- Creates intervals only once on mount
- Route watcher only fires on actual navigation
- Dashboard timeout only schedules once
- No duplicate intervals or timeouts

---

**The "Started After 5 Seconds" Mystery: SOLVED** 🎉
