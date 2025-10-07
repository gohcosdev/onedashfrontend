# Testing Instructions for WYSIWYG Editor

## 🚀 Quick Start

### Step 1: Restart Dev Server

```bash
cd /home/ian/Dev/development/7steps/productionFrontend
# Stop current dev server (Ctrl+C if running)
npm run dev
```

Wait for: `Local: http://localhost:5173/` (or similar)

---

### Step 2: Open Browser

Navigate to the staff dashboard and go to Support Overview.

---

### Step 3: Test Scrolling Issue

1. **Find or create a long ticket** (50+ lines of content)
2. **Click on the ticket** to view details
3. **Look for:**
   - ✅ Scrollbar appears on the right side
   - ✅ You can scroll down to see all content
   - ✅ Content is not cut off

**If scrolling doesn't work:**
- Open browser console (F12)
- Run this command:
  ```javascript
  const container = document.querySelector('.ticket-detail-container');
  console.log('Height:', container?.offsetHeight);
  console.log('Scroll Height:', container?.scrollHeight);
  console.log('Overflow:', getComputedStyle(container).overflowY);
  ```
- Share the output with me

---

### Step 4: Test Rich Text Editor in Reply Dialog

1. **Open a ticket**
2. **Click "Add Reply" button**
3. **Dialog should open**

**What you should see:**
```
┌─────────────────────────────────────────────┐
│ Add Reply                              [X]  │
├─────────────────────────────────────────────┤
│ Your Reply                                  │
│ ┌─────────────────────────────────────────┐ │
│ │ [B] [I] [S] | [H] [•] [1.] | ["] [</>] │ │ ← Toolbar
│ ├─────────────────────────────────────────┤ │
│ │ Type your reply here...                 │ │ ← Editor
│ │                                         │ │
│ │                                         │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ Set Status To: [Dropdown]                   │
│                                             │
│ [Cancel]                    [Submit Reply]  │
└─────────────────────────────────────────────┘
```

**If you see "Loading editor..." that never disappears:**
- Open browser console (F12)
- Look for errors (red text)
- Copy any errors and share with me

**If you see blank space where editor should be:**
- Open browser console (F12)
- Run:
  ```javascript
  document.querySelectorAll('.rich-text-editor').length
  document.querySelectorAll('.editor-loading').length
  ```
- Share the results

---

### Step 5: Test Editor Functionality

**If the editor is visible, test these:**

1. **Type some text** in the editor
   - ✅ Text should appear as you type

2. **Click the Bold button** (B icon)
   - ✅ Button should highlight
   - Type some text
   - ✅ Text should be bold

3. **Click Bold button again** to turn off
   - ✅ Button should unhighlight
   - Type more text
   - ✅ Text should be normal

4. **Try other buttons:**
   - **I** (Italic) - should make text italic
   - **S** (Strikethrough) - should strike through text
   - **H** (Heading) - should make text larger
   - **•** (Bullet list) - should create bullet points
   - **1.** (Numbered list) - should create numbered list

5. **Test Link button** (🔗 icon)
   - Select some text
   - Click link button
   - ✅ Prompt should appear asking for URL
   - Enter: `https://example.com`
   - ✅ Text should become a link

---

### Step 6: Test HTML Content Display

1. **Create a test ticket with formatting:**
   - Use the editor to create a reply with:
     - **Bold text**
     - *Italic text*
     - A link to https://example.com
     - A bullet list

2. **Submit the reply**

3. **View the ticket again**

4. **Check that:**
   - ✅ Bold text appears bold
   - ✅ Italic text appears italic
   - ✅ Link is blue and clickable
   - ✅ Link opens in new tab when clicked
   - ✅ Bullet list has bullets

---

### Step 7: Test Note Dialog

1. **Open a ticket**
2. **Click "Add Note" button**
3. **Verify:**
   - ✅ Editor appears (same as reply dialog)
   - ✅ Toolbar works
   - ✅ Can type and format text

---

### Step 8: Test Client-Facing Component

1. **Log out of staff dashboard**
2. **Go to client support tickets page**
3. **Click "New Ticket" button**
4. **Verify:**
   - ✅ Editor appears in description field
   - ✅ Toolbar works
   - ✅ Can create ticket with formatting

5. **Open an existing ticket**
6. **Click "Add Reply"**
7. **Verify:**
   - ✅ Editor appears
   - ✅ Can reply with formatting

---

## 🐛 Common Issues & Quick Fixes

### Issue: Editor Not Visible

**Try this:**
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
rm -rf node_modules/.vite
npm run dev
```

Then refresh browser (Ctrl+Shift+R)

---

### Issue: Icons Show as Text

**Example:** You see "format_bold" instead of a bold icon

**Fix:** Check if Material Icons are loaded
1. Open browser console (F12)
2. Go to Network tab
3. Filter by "fonts"
4. Look for "Material Icons"
5. If not found, add to `index.html`:
   ```html
   <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
   ```

---

### Issue: Scrolling Still Not Working

**Quick test in browser console:**
```javascript
const container = document.querySelector('.ticket-detail-container');
if (container) {
  container.style.overflowY = 'auto';
  container.style.flex = '1';
  container.style.minHeight = '0';
  console.log('Applied fix - try scrolling now');
} else {
  console.log('Container not found - ticket might not be open');
}
```

If that works, the CSS might not be loading. Try:
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
npm run build
npm run dev
```

---

### Issue: Console Errors

**If you see errors in console:**

1. **Take a screenshot** of the error
2. **Or copy the error text**
3. **Share with me** - I'll help debug

**Common errors and meanings:**

- `Cannot find module '@tiptap/vue-3'`
  → Run: `npm install @tiptap/vue-3 @tiptap/starter-kit`

- `DOMPurify is not defined`
  → Run: `npm install dompurify @types/dompurify`

- `editor.value is null`
  → Editor not initialized yet - should show "Loading editor..."

---

## 📊 Checklist

Use this to track what works and what doesn't:

### Scrolling
- [ ] Long tickets show scrollbar
- [ ] Can scroll to see all content
- [ ] Scrollbar is styled (not default)

### Editor Visibility
- [ ] Editor appears in Reply dialog
- [ ] Editor appears in Note dialog
- [ ] Editor appears in New Ticket dialog (client side)
- [ ] Toolbar is visible
- [ ] Icons show correctly (not as text)

### Editor Functionality
- [ ] Can type in editor
- [ ] Bold button works
- [ ] Italic button works
- [ ] Strikethrough works
- [ ] Heading works
- [ ] Bullet list works
- [ ] Numbered list works
- [ ] Link button works
- [ ] Can add links

### Content Display
- [ ] Bold text renders bold
- [ ] Italic text renders italic
- [ ] Links are clickable
- [ ] Links open in new tab
- [ ] Lists show bullets/numbers
- [ ] Formatting is preserved

### No Errors
- [ ] No errors in browser console
- [ ] No "Loading editor..." stuck
- [ ] No blank spaces where editor should be

---

## 📸 What to Share

If something doesn't work, please share:

1. **Screenshot** of the issue
2. **Browser console** (F12 → Console tab)
3. **Any error messages** (red text in console)
4. **Which step** you're on
5. **What you expected** vs **what you see**

---

## ✅ Success!

You'll know everything works when:

1. ✅ You can scroll long tickets
2. ✅ Editor appears in all dialogs
3. ✅ Toolbar buttons work
4. ✅ Can format text
5. ✅ Formatted content displays correctly
6. ✅ Links are clickable
7. ✅ No console errors

---

## 🎯 What to Test First

**Priority 1 (Most Important):**
1. Scrolling in SupportOverview.vue
2. Editor visibility in Reply dialog

**Priority 2:**
3. Editor functionality (toolbar buttons)
4. HTML content display

**Priority 3:**
5. Note dialog editor
6. Client-facing editor

---

## 💡 Tips

- **Hard refresh** (Ctrl+Shift+R) if changes don't appear
- **Clear cache** if styles look wrong
- **Check console first** if something doesn't work
- **Test in Chrome** first (best compatibility)
- **Take screenshots** of any issues

---

## 🔄 After Testing

Once you've tested, let me know:

1. ✅ What works
2. ❌ What doesn't work
3. 📸 Screenshots of any issues
4. 🐛 Any error messages

I'll help fix any remaining issues!

---

**Ready to test?** Start with Step 1! 🚀

