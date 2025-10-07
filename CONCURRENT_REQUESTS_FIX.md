# Concurrent API Requests Fix

## Problem

Even after implementing route-aware refresh intervals, the backend was still receiving rapid-fire concurrent requests:

```
127.0.0.1 - GET /api/account/balance/ 200
127.0.0.1 - GET /api/cart-lines/ 200
127.0.0.1 - GET /api/account/balance/ 200  ← Multiple per second!
127.0.0.1 - GET /api/cart-lines/ 200
127.0.0.1 - GET /api/account/balance/ 200
127.0.0.1 - GET /api/cart-lines/ 200
```

This indicated that either:
1. Multiple intervals were running simultaneously
2. Intervals weren't being cleared properly
3. Multiple component instances were mounted

## Root Causes Identified

### 1. Duplicate Cart Fetching
**HeaderBarActions.vue** was calling `fetchCart()` in its own `onMounted()`, even though it renders **HeaderButtons.vue** which already handles all fetching.

### 2. Potential Multiple Component Instances
Without instance tracking, it was impossible to tell if multiple `HeaderButtons` components were being mounted.

### 3. Event Listener Cleanup Inside onMounted
The `onBeforeUnmount` handler was registered inside `onMounted`, which could cause cleanup issues.

## Solution Implemented

### 1. Added Component Instance Tracking

Added unique IDs to each `HeaderButtons` instance for debugging:

```typescript
// Component instance ID for debugging
const componentId = Math.random().toString(36).substr(2, 9)
console.log(`🔧 HeaderButtons instance created: ${componentId}`)
```

### 2. Enhanced Logging

Added detailed logging to track:
- When intervals are created
- When intervals fire
- Which component instance is responsible
- When intervals are cleared

```typescript
console.log(`⏰ [${componentId}] Creating balance interval: 5000ms`)
console.log(`💰 [${componentId}] Balance interval fired`)
console.log(`🗑️ [${componentId}] HeaderButtons unmounting, cleaning up...`)
```

### 3. Removed Duplicate Cart Fetching

Updated `HeaderBarActions.vue` to remove redundant `fetchCart()` call:

```typescript
// Before:
onMounted(() => {
  shoppingCartStore.fetchCart(); // ❌ Duplicate!
});

// After:
onMounted(() => {
  // HeaderButtons component handles all cart/balance fetching
  console.log('HeaderBarActions mounted (cart fetching handled by HeaderButtons)')
});
```

### 4. Fixed Cleanup Hook Placement

Moved `onBeforeUnmount` outside of `onMounted` to ensure proper cleanup:

```typescript
// Before (inside onMounted):
onMounted(() => {
  // ... setup code ...
  onBeforeUnmount(() => {
    clearAllIntervals()  // ❌ May not execute properly
  })
})

// After (at component level):
onMounted(() => {
  // ... setup code ...
})

onBeforeUnmount(() => {
  console.log(`🗑️ [${componentId}] Unmounting...`)
  clearAllIntervals()  // ✅ Proper cleanup
})
```

## Files Modified

### 1. `/home/ian/Dev/development/7steps/productionFrontend/src/components/ui/HeaderButtons.vue`

**Changes**:
- Added `componentId` for instance tracking
- Enhanced logging with component ID prefix
- Moved `onBeforeUnmount` to component level
- Added logging for interval creation/firing/cleanup

**Key Additions**:
```typescript
// Instance tracking
const componentId = Math.random().toString(36).substr(2, 9)

// Logging in setupRefreshIntervals
console.log(`⚙️ [${componentId}] setupRefreshIntervals called for path:`, currentPath)
console.log(`⏰ [${componentId}] Creating balance interval: ${balanceInterval}ms`)
console.log(`⏰ [${componentId}] Creating cart interval: ${cartInterval}ms`)

// Logging when intervals fire
console.log(`💰 [${componentId}] Balance interval fired`)
console.log(`🛒 [${componentId}] Cart interval fired`)

// Cleanup logging
console.log(`🗑️ [${componentId}] HeaderButtons unmounting, cleaning up...`)
```

### 2. `/home/ian/Dev/development/7steps/productionFrontend/src/components/ui/HeaderBarActions.vue`

**Changes**:
- Removed duplicate `fetchCart()` call from `onMounted`
- Added explanatory comment
- Added console log for debugging

**Before**:
```typescript
onMounted(() => {
  shoppingCartStore.fetchCart();
});
```

**After**:
```typescript
onMounted(() => {
  // HeaderButtons component handles all cart/balance fetching
  console.log('HeaderBarActions mounted (cart fetching handled by HeaderButtons)')
});
```

## How to Debug

### 1. Check Browser Console

Open DevTools and look for these logs:

```
🔧 HeaderButtons instance created: abc123xyz
🚀 [abc123xyz] HeaderButtons mounted, fetching initial data...
⚙️ [abc123xyz] setupRefreshIntervals called for path: /dashboard
⏰ [abc123xyz] Creating balance interval: 20000ms
⏰ [abc123xyz] Creating cart interval: 20000ms
Dashboard refresh mode (20s)
```

### 2. Watch for Multiple Instances

If you see multiple component IDs, you have multiple HeaderButtons mounted:

```
🔧 HeaderButtons instance created: abc123  ← First instance
🔧 HeaderButtons instance created: def456  ← ❌ Second instance (problem!)
```

This means `HeaderButtons.vue` is being rendered in multiple places.

### 3. Watch for Interval Firing

When intervals fire, you'll see:

```
💰 [abc123] Balance interval fired
🛒 [abc123] Cart interval fired
```

The component ID should be consistent. If you see different IDs, multiple instances are active.

### 4. Check Network Tab

Watch the Network tab for `/api/cart-lines/` and `/api/account/balance/`:

**Good** (one request per interval):
```
10:00:00 - GET /api/cart-lines/ 200
10:00:20 - GET /api/cart-lines/ 200  (20 seconds later)
10:00:40 - GET /api/cart-lines/ 200  (20 seconds later)
```

**Bad** (multiple concurrent requests):
```
10:00:00 - GET /api/cart-lines/ 200
10:00:00 - GET /api/cart-lines/ 200  ← Duplicate!
10:00:01 - GET /api/cart-lines/ 200  ← Rapid fire!
```

### 5. Monitor Route Changes

When navigating between routes:

```
⚙️ [abc123] setupRefreshIntervals called for path: /dashboard
🧹 Clearing all intervals
⏰ [abc123] Creating balance interval: 20000ms
⏰ [abc123] Creating cart interval: 20000ms
```

You should see intervals being cleared before new ones are created.

## Expected Behavior

### Single Component Instance

```
🔧 HeaderButtons instance created: abc123xyz  ← Only one instance
🚀 [abc123xyz] HeaderButtons mounted...
HeaderBarActions mounted (cart fetching handled by HeaderButtons)
```

### Route Change

```
Route changed: { from: '/dashboard', to: '/checkout' }
⚙️ [abc123xyz] setupRefreshIntervals called for path: /checkout
🧹 Clearing all intervals
⏰ [abc123xyz] Creating balance interval: 5000ms
High-frequency refresh mode (5s)
```

### Interval Execution

```
💰 [abc123xyz] Balance interval fired
🛒 [abc123xyz] Cart interval fired
💰 [abc123xyz] Balance interval fired (5 seconds later)
🛒 [abc123xyz] Cart interval fired (5 seconds later)
```

### Component Unmount

```
🗑️ [abc123xyz] HeaderButtons unmounting, cleaning up...
🧹 Clearing all intervals { balance: 123, cart: 456, notification: 789 }
```

## Testing Checklist

### ✅ Step 1: Check for Single Instance

1. Load any page with the header
2. Open browser console
3. Look for `🔧 HeaderButtons instance created` log
4. **Verify**: Should only see ONE instance ID

### ✅ Step 2: Monitor Interval Creation

1. Navigate to `/dashboard`
2. Check console for:
   ```
   ⚙️ [xxx] setupRefreshIntervals called for path: /dashboard
   ⏰ [xxx] Creating balance interval: 20000ms
   ```
3. **Verify**: Intervals created with correct timing (5s, 15s, or 20s based on route)

### ✅ Step 3: Watch Interval Firing

1. Stay on a page for 30+ seconds
2. Watch for interval logs:
   ```
   💰 [xxx] Balance interval fired
   🛒 [xxx] Cart interval fired
   ```
3. **Verify**: 
   - Fires at expected intervals (5s, 15s, or 20s)
   - Same component ID each time
   - No duplicate concurrent fires

### ✅ Step 4: Test Route Changes

1. Navigate from `/dashboard` to `/checkout`
2. Check console for:
   ```
   Route changed: { from: '/dashboard', to: '/checkout' }
   ⚙️ [xxx] setupRefreshIntervals called for path: /checkout
   🧹 Clearing all intervals
   ⏰ [xxx] Creating balance interval: 5000ms
   High-frequency refresh mode (5s)
   ```
3. **Verify**: Old intervals cleared before new ones created

### ✅ Step 5: Monitor Backend Requests

1. Watch Django backend logs or Network tab
2. Count requests per minute
3. **Expected**:
   - Dashboard: ~6 requests/min (3 balance + 3 cart @ 20s intervals)
   - Checkout: ~24 requests/min (12 balance + 12 cart @ 5s intervals)
   - Other pages: ~8 requests/min (4 balance + 4 cart @ 15s intervals)

### ✅ Step 6: Test Component Cleanup

1. Navigate away from page with header
2. Check for unmount log:
   ```
   🗑️ [xxx] HeaderButtons unmounting, cleaning up...
   ```
3. **Verify**: No more interval fires after unmount

## Troubleshooting

### Still Seeing Concurrent Requests?

**Check for:**

1. **Multiple Component Instances**
   - Search console for `🔧 HeaderButtons instance created`
   - Count how many different IDs appear
   - If > 1, find where HeaderButtons is being rendered multiple times

2. **Intervals Not Being Cleared**
   - Check for `🧹 Clearing all intervals` logs
   - Should appear on route change and unmount
   - If missing, intervals are piling up

3. **Other Components Polling**
   - Search codebase for other `setInterval` calls
   - Look for other components calling `fetchCart()` or `fetchAccountBalance()`
   - Check if any pages have their own polling logic

### Different Component ID on Each Interval Fire?

This means intervals are being created but not stored in the right variables.

**Fix**: Check that `balanceRefreshInterval` and `cartRefreshInterval` are being properly assigned.

### No Logs Appearing?

**Check**:
1. Console filters - make sure nothing is filtered
2. Vue is in development mode (not production build)
3. No console.log polyfill or override

## Next Steps

1. **Test with actual user navigation** - Navigate through different routes and monitor logs
2. **Stress test** - Open multiple tabs and see if instances multiply
3. **Production build** - Consider removing or reducing logs for production
4. **Monitoring** - Add proper application monitoring (Sentry, LogRocket, etc.)

## Success Criteria

✅ Only ONE HeaderButtons instance created per page load
✅ Intervals fire at correct intervals (5s/15s/20s based on route)
✅ Intervals cleared on route change
✅ Intervals cleared on component unmount
✅ No concurrent duplicate requests
✅ Backend sees expected request frequency

---

**Status**: ✅ Debugging tools implemented, ready for testing
**Next**: Monitor browser console to verify fix effectiveness
