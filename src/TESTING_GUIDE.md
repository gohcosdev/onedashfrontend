# Testing Guide - Production-Ready Helpdesk System

## 🧪 Complete Testing Checklist

### Prerequisites
- Django server running
- Frontend dev server running
- At least 2 staff user accounts
- Multiple test tickets created

---

## 1️⃣ Dashboard View Switcher

### Test Steps:
1. **Login as staff user**
   - Navigate to `/admin/dashboard`
   - Verify dashboard loads correctly

2. **Test View Toggle**
   - Locate view switcher button (next to theme toggle)
   - Click to switch to "Support View"
   - Verify SupportOverview component loads full-page
   - Click again to switch back to "Dashboard View"
   - Verify standard dashboard appears

3. **Test Persistence**
   - Switch to "Support View"
   - Refresh the page
   - Verify "Support View" is still active
   - Check localStorage for `dashboardViewMode` key

### Expected Results:
- ✅ Button toggles between two icons (Squares2X2 / Lifebuoy)
- ✅ View changes smoothly without page reload
- ✅ Preference persists across sessions
- ✅ No console errors

---

## 2️⃣ Time Tracking System

### Test Steps:

#### A. Start Time Tracking
1. Open a ticket in SupportOverview
2. Verify time tracking widget appears
3. Note the "Time Spent" value
4. Click "Start" button
5. Verify:
   - Button changes to "Stop"
   - "Current" timer appears
   - Timer counts up every second

#### B. Stop Time Tracking
1. Let timer run for 30+ seconds
2. Click "Stop" button
3. Verify:
   - Button changes back to "Start"
   - "Current" timer disappears
   - "Time Spent" increases by tracked amount
   - No console errors

#### C. Auto-Stop on Navigation
1. Start time tracking
2. Navigate back to ticket list
3. Open a different ticket
4. Verify previous timer stopped automatically

#### D. API Verification
1. Open browser DevTools → Network tab
2. Start tracking
3. Verify POST to `/api/staff/tickets/<id>/time-entries/`
4. Stop tracking
5. Verify PATCH to `/api/staff/tickets/<id>/time-entries/<entry_id>/`

### Expected Results:
- ✅ Timer starts/stops correctly
- ✅ Time displays in HH:MM:SS format
- ✅ Total time updates after stopping
- ✅ Auto-stop prevents orphaned timers
- ✅ API calls succeed (200 status)

---

## 3️⃣ Real-Time Presence Tracking

### Test Steps:

#### A. Single User
1. Login as Staff User 1
2. Open a ticket
3. Verify no presence warning appears

#### B. Multiple Users (Requires 2 browsers/incognito)
1. **Browser 1**: Login as Staff User 1
2. **Browser 1**: Open ticket #123
3. **Browser 2**: Login as Staff User 2
4. **Browser 2**: Open ticket #123
5. **Browser 1**: Wait 10 seconds
6. Verify presence warning appears in Browser 1
7. Verify warning shows "Staff User 2 is currently viewing this ticket"

#### C. Presence Cleanup
1. **Browser 2**: Close tab or navigate away
2. **Browser 1**: Wait 40 seconds (30s timeout + 10s heartbeat)
3. Verify presence warning disappears

#### D. API Verification
1. Open DevTools → Network tab
2. Open a ticket
3. Verify POST to `/api/staff/tickets/<id>/presence/` every 10 seconds
4. Verify GET to `/api/staff/tickets/<id>/presence/` returns active staff

### Expected Results:
- ✅ Presence warning appears when others viewing
- ✅ Shows correct staff member names
- ✅ Updates every 10 seconds
- ✅ Auto-cleanup after 30 seconds
- ✅ No duplicate warnings

---

## 4️⃣ Activity Logging System

### Test Steps:

#### A. View Activity Log
1. Open a ticket
2. Click "Show Activity Log" button
3. Verify:
   - Panel expands smoothly
   - Activities load (or show "No activities")
   - Button text changes to "Hide Activity Log"

#### B. Activity Types
1. Perform various actions:
   - Add a reply
   - Add a note
   - Change status
   - Assign to staff
   - Start/stop time tracking
2. Refresh activity log
3. Verify each action appears with:
   - Correct icon
   - Description
   - Staff member name
   - Relative timestamp

#### C. Collapse Activity Log
1. Click "Hide Activity Log"
2. Verify panel collapses smoothly

#### D. API Verification
1. Open DevTools → Network tab
2. Open a ticket
3. Verify GET to `/api/staff/tickets/<id>/activities/`
4. Check response contains activity array

### Expected Results:
- ✅ Activity log loads correctly
- ✅ All actions are logged
- ✅ Icons match action types
- ✅ Timestamps are relative (e.g., "5m ago")
- ✅ Scrollable if many activities

---

## 5️⃣ Ticket Merging

### Test Steps:

#### A. Select Tickets
1. Navigate to ticket list
2. Check checkbox on ticket #123
3. Verify checkbox is checked
4. Check checkbox on ticket #124
5. Verify "Merge 2 Tickets" button appears

#### B. Open Merge Dialog
1. Click "Merge 2 Tickets" button
2. Verify dialog opens
3. Verify:
   - Both tickets listed with titles
   - Radio buttons present
   - Warning message visible

#### C. Select Target and Merge
1. Select ticket #123 as target (radio button)
2. Verify selection highlights
3. Click "Merge Tickets" button
4. Wait for completion
5. Verify:
   - Dialog closes
   - Success message appears
   - Ticket list refreshes
   - Ticket #124 now shows "Duplicate" status

#### D. Verify Merge Results
1. Open ticket #123 (target)
2. Verify:
   - Follow-ups from #124 are present
   - Time entries from #124 are present
   - Activity log shows merge action
3. Open ticket #124 (source)
4. Verify:
   - Status is "Duplicate"
   - Shows link to ticket #123

#### E. API Verification
1. Open DevTools → Network tab
2. Perform merge
3. Verify POST to `/api/staff/tickets/merge/`
4. Check request body:
   ```json
   {
     "target_ticket_id": 123,
     "source_ticket_ids": [124]
   }
   ```
5. Verify response: `{"success": true, "merged_count": 1}`

### Expected Results:
- ✅ Checkboxes work correctly
- ✅ Merge button appears/disappears
- ✅ Dialog shows correct tickets
- ✅ Merge completes successfully
- ✅ Data moved to target ticket
- ✅ Source tickets marked as duplicate

---

## 6️⃣ Integration Testing

### Test Scenario: Complete Workflow

1. **Staff Member A**:
   - Opens ticket #123
   - Starts time tracking
   - Adds a reply

2. **Staff Member B** (different browser):
   - Opens ticket #123
   - Sees presence warning for Staff A
   - Views activity log
   - Sees Staff A's reply in activities

3. **Staff Member A**:
   - Stops time tracking (after 5 minutes)
   - Checks activity log
   - Sees time entry logged

4. **Staff Member A**:
   - Selects tickets #124 and #125
   - Merges into #123
   - Verifies all data consolidated

### Expected Results:
- ✅ All features work together seamlessly
- ✅ No conflicts between features
- ✅ Real-time updates work correctly
- ✅ Data integrity maintained

---

## 🐛 Common Issues & Solutions

### Issue 1: Presence Warning Not Appearing
**Symptoms**: No warning when multiple users viewing
**Solutions**:
- Check browser console for errors
- Verify API endpoint returns data
- Check 10-second heartbeat is running
- Verify users are logged in as staff

### Issue 2: Time Tracking Not Stopping
**Symptoms**: Timer continues after clicking "Stop"
**Solutions**:
- Check API response for errors
- Verify entry_id is being tracked
- Check browser console for errors
- Verify PATCH endpoint is accessible

### Issue 3: Activity Log Empty
**Symptoms**: "No activities" despite actions taken
**Solutions**:
- Check if activities are being created in database
- Verify API endpoint returns data
- Check for JavaScript errors
- Verify ticket has activities in admin panel

### Issue 4: Merge Button Not Appearing
**Symptoms**: Checkboxes work but no merge button
**Solutions**:
- Verify at least 2 tickets selected
- Check `selectedTicketsForMerge` array in Vue DevTools
- Verify button rendering condition
- Check CSS display properties

### Issue 5: Merge Fails Silently
**Symptoms**: Dialog closes but tickets not merged
**Solutions**:
- Check API response in Network tab
- Verify target_ticket_id is set
- Check Django logs for errors
- Verify user has admin permissions

---

## 📊 Performance Testing

### Load Testing
1. Create 100+ tickets
2. Test pagination performance
3. Verify activity log loads quickly
4. Check presence tracking with 5+ users

### Memory Testing
1. Open ticket with 50+ activities
2. Monitor browser memory usage
3. Start/stop time tracking 20+ times
4. Check for memory leaks

### Network Testing
1. Throttle network to "Slow 3G"
2. Test all features
3. Verify loading states appear
4. Check for timeout errors

---

## ✅ Final Verification

Before deploying to production, verify:

- [ ] All API endpoints return correct data
- [ ] No console errors in browser
- [ ] No Django errors in logs
- [ ] Database migrations applied
- [ ] All features work in Chrome, Firefox, Safari
- [ ] Mobile responsive design works
- [ ] Presence tracking cleans up correctly
- [ ] Time tracking is accurate
- [ ] Activity log shows all actions
- [ ] Merge functionality preserves data
- [ ] Dashboard view switcher persists
- [ ] No memory leaks after extended use
- [ ] Performance acceptable with 100+ tickets
- [ ] All permissions enforced correctly

---

## 🚀 Deployment Checklist

1. **Database**:
   - [ ] Run migrations on production
   - [ ] Verify new tables created
   - [ ] Check indexes are applied

2. **Backend**:
   - [ ] Deploy updated Django code
   - [ ] Restart application server
   - [ ] Verify API endpoints accessible

3. **Frontend**:
   - [ ] Build production bundle
   - [ ] Deploy static files
   - [ ] Clear CDN cache if applicable

4. **Monitoring**:
   - [ ] Set up error tracking
   - [ ] Monitor API response times
   - [ ] Track presence cleanup job
   - [ ] Monitor database performance

5. **Documentation**:
   - [ ] Update user documentation
   - [ ] Train staff on new features
   - [ ] Create video tutorials
   - [ ] Update API documentation

---

## 📞 Support

If you encounter issues during testing:
1. Check browser console for errors
2. Check Django logs for backend errors
3. Verify database migrations are applied
4. Review API responses in Network tab
5. Check Vue DevTools for component state

For additional help, refer to:
- `FINAL_IMPLEMENTATION_SUMMARY.md` - Complete feature list
- `UI_COMPONENTS_GUIDE.md` - Visual reference
- `PRODUCTION_HELPDESK_IMPLEMENTATION.md` - Technical details

---

Happy Testing! 🎉

