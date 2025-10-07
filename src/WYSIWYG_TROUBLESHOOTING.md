# WYSIWYG Editor Troubleshooting Guide

## 🔍 Common Issues and Solutions

### Issue 1: Rich Text Editor Not Visible

**Symptoms:**
- Editor doesn't appear in reply/note dialogs
- Only see "Loading editor..." message
- Blank space where editor should be

**Solutions:**

#### Solution A: Check Browser Console
1. Open browser DevTools (F12)
2. Go to Console tab
3. Look for errors related to:
   - `@tiptap/vue-3`
   - `dompurify`
   - Component mounting errors

#### Solution B: Verify Dependencies
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
npm list @tiptap/vue-3 @tiptap/starter-kit dompurify
```

If any are missing:
```bash
npm install @tiptap/vue-3 @tiptap/starter-kit @tiptap/extension-link @tiptap/extension-placeholder dompurify @types/dompurify
```

#### Solution C: Clear Vite Cache
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
rm -rf node_modules/.vite
npm run dev
```

#### Solution D: Check Component Import Path
Verify in `SupportOverview.vue`:
```typescript
import RichTextEditor from '@/components/common/RichTextEditor.vue';
import HtmlContent from '@/components/common/HtmlContent.vue';
```

---

### Issue 2: Long Tickets Still Cut Off

**Symptoms:**
- Can't scroll to see full ticket content
- Content appears truncated
- No scrollbar visible

**Solutions:**

#### Solution A: Check CSS Applied
Open DevTools → Elements → Inspect `.ticket-detail-container`

Should have:
```css
.ticket-detail-container {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}
```

#### Solution B: Check Parent Container
The parent `.tickets-content` should have:
```css
.tickets-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
```

#### Solution C: Force Scrollbar
Add to browser console to test:
```javascript
document.querySelector('.ticket-detail-container').style.overflowY = 'scroll';
document.querySelector('.ticket-detail-container').style.maxHeight = '600px';
```

---

### Issue 3: Editor Toolbar Not Working

**Symptoms:**
- Toolbar buttons don't respond
- Can't format text
- Buttons appear grayed out

**Solutions:**

#### Solution A: Check Editor Initialization
Add debug logging to `RichTextEditor.vue`:
```typescript
watch(() => editor.value, (newEditor) => {
  console.log('Editor initialized:', !!newEditor);
  if (newEditor) {
    console.log('Editor is editable:', newEditor.isEditable);
  }
});
```

#### Solution B: Verify Button Event Handlers
Check browser console for errors when clicking buttons.

#### Solution C: Check z-index
Ensure toolbar isn't behind other elements:
```css
.editor-toolbar {
  z-index: 10;
  position: relative;
}
```

---

### Issue 4: HTML Content Not Rendering

**Symptoms:**
- Ticket content shows as plain text
- Links not clickable
- No formatting visible

**Solutions:**

#### Solution A: Check HtmlContent Component Usage
Verify in template:
```vue
<HtmlContent :content="selectedTicket.description" />
```

NOT:
```vue
{{ selectedTicket.description }}
```

#### Solution B: Check DOMPurify Import
In `HtmlContent.vue`:
```typescript
import DOMPurify from 'dompurify';
```

#### Solution C: Test Sanitization
Add to browser console:
```javascript
import DOMPurify from 'dompurify';
const html = '<p>Test <strong>bold</strong> <a href="https://example.com">link</a></p>';
console.log(DOMPurify.sanitize(html));
```

---

### Issue 5: Material Icons Not Showing

**Symptoms:**
- Toolbar shows boxes or text instead of icons
- Icons appear as "format_bold" text

**Solutions:**

#### Solution A: Check Material Icons Import
In `index.html` or main layout, ensure:
```html
<link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
```

#### Solution B: Check Icon Class
Icons should use:
```html
<span class="material-icons">format_bold</span>
```

NOT:
```html
<span class="material-icons-outlined">format_bold</span>
```

#### Solution C: Fallback Font
The CSS includes a fallback. Check if it's loaded:
```css
@font-face {
  font-family: 'Material Icons';
  src: url(https://fonts.gstatic.com/s/materialicons/v140/flUhRq6tzZclQEJ-Vdg-IuiaDsNc.woff2);
}
```

---

### Issue 6: Editor Loses Content on Dialog Close

**Symptoms:**
- Typed content disappears
- Editor resets when reopening dialog

**Solutions:**

#### Solution A: Check v-model Binding
Ensure proper binding:
```vue
<RichTextEditor v-model="newReplyComment" />
```

And in script:
```typescript
const newReplyComment = ref('');
```

#### Solution B: Don't Reset on Close
Remove or comment out:
```typescript
// Don't do this immediately on close:
// newReplyComment.value = '';
```

#### Solution C: Add Watch for Debugging
```typescript
watch(() => newReplyComment.value, (val) => {
  console.log('Reply comment changed:', val);
});
```

---

## 🧪 Testing Checklist

### Basic Functionality
- [ ] Editor appears in reply dialog
- [ ] Editor appears in note dialog
- [ ] Editor appears in new ticket dialog (client side)
- [ ] Toolbar is visible
- [ ] All toolbar buttons are clickable

### Text Formatting
- [ ] Bold button works (Ctrl+B)
- [ ] Italic button works (Ctrl+I)
- [ ] Strikethrough works
- [ ] Heading works
- [ ] Bullet list works
- [ ] Numbered list works
- [ ] Blockquote works
- [ ] Code block works

### Links
- [ ] Can add link via toolbar
- [ ] Link prompt appears
- [ ] Link is clickable in preview
- [ ] Link opens in new tab
- [ ] Can remove link

### Content Display
- [ ] HTML content renders in ticket view
- [ ] Links are clickable
- [ ] Formatting is preserved
- [ ] Long URLs wrap properly
- [ ] Code blocks are styled

### Scrolling
- [ ] Long tickets show scrollbar
- [ ] Can scroll to bottom of ticket
- [ ] Scrollbar is styled
- [ ] Scroll position is maintained

### Security
- [ ] `<script>` tags are stripped
- [ ] `onclick` handlers are removed
- [ ] Only safe HTML tags render
- [ ] XSS attempts are blocked

---

## 🔧 Debug Commands

### Check if Components Exist
```bash
ls -la /home/ian/Dev/development/7steps/productionFrontend/src/components/common/
```

Should show:
- `RichTextEditor.vue`
- `HtmlContent.vue`

### Check if Packages are Installed
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
npm list | grep -E "(tiptap|dompurify)"
```

### Rebuild Frontend
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
npm run build
```

### Check for TypeScript Errors
```bash
cd /home/ian/Dev/development/7steps/productionFrontend
npx vue-tsc --noEmit
```

### Test in Browser Console
```javascript
// Check if TipTap is loaded
console.log(window.__VUE_DEVTOOLS_GLOBAL_HOOK__);

// Check if DOMPurify is available
import('dompurify').then(m => console.log('DOMPurify loaded:', m));

// Check if editor component is mounted
document.querySelector('.rich-text-editor');
```

---

## 📊 Expected Behavior

### When Opening Reply Dialog:
1. Dialog opens
2. "Loading editor..." appears briefly (< 1 second)
3. Editor toolbar appears with all buttons
4. Editor content area appears with placeholder text
5. Clicking in editor area focuses it
6. Typing works immediately

### When Viewing Ticket:
1. Ticket detail loads
2. HTML content renders with formatting
3. Links are blue and underlined
4. Links are clickable
5. If content is long, scrollbar appears
6. Can scroll to see all content

### When Submitting Reply:
1. Editor content is converted to HTML
2. HTML is sent to API
3. Reply appears in ticket thread
4. Reply shows with formatting
5. Editor is cleared (or dialog closes)

---

## 🚨 Known Issues

### Issue: Vite Warning about `<ul>` in `<p>`
**Status:** FIXED
**Solution:** Changed HTML structure to use `<div>` instead of `<p>` for merge warning.

### Issue: TypeScript Errors for Badge Variant
**Status:** KNOWN - NOT CRITICAL
**Details:** Badge component doesn't support 'neutral' variant
**Workaround:** Use 'default' instead of 'neutral'

### Issue: Editor Flickers on First Load
**Status:** EXPECTED BEHAVIOR
**Details:** TipTap needs time to initialize
**Workaround:** Shows "Loading editor..." message during init

---

## 📞 Getting Help

If issues persist:

1. **Check Browser Console** - Most issues show errors here
2. **Check Network Tab** - Verify API calls are working
3. **Check Vue DevTools** - Inspect component state
4. **Clear Cache** - Try hard refresh (Ctrl+Shift+R)
5. **Restart Dev Server** - Stop and restart `npm run dev`

### Useful Console Commands

```javascript
// Check if editor is mounted
document.querySelectorAll('.rich-text-editor').length

// Check if HtmlContent is rendering
document.querySelectorAll('.html-content').length

// Check ticket detail container
const container = document.querySelector('.ticket-detail-container');
console.log('Height:', container.offsetHeight);
console.log('Scroll Height:', container.scrollHeight);
console.log('Overflow Y:', getComputedStyle(container).overflowY);

// Force show editor (debug)
document.querySelectorAll('.rich-text-editor').forEach(el => {
  el.style.display = 'block';
  el.style.minHeight = '200px';
  el.style.border = '2px solid red';
});
```

---

## ✅ Success Indicators

You'll know everything is working when:

1. ✅ Editor appears immediately when opening dialogs
2. ✅ Toolbar buttons respond to clicks
3. ✅ Text formatting works
4. ✅ Links can be added and are clickable
5. ✅ Long tickets are fully scrollable
6. ✅ HTML content renders with formatting
7. ✅ No console errors
8. ✅ Replies are saved with formatting
9. ✅ Content looks professional
10. ✅ No XSS vulnerabilities

---

## 🎯 Quick Fix Summary

**If editor not visible:**
```bash
npm install @tiptap/vue-3 @tiptap/starter-kit dompurify
rm -rf node_modules/.vite
npm run dev
```

**If scrolling not working:**
- Check `.ticket-detail-container` has `overflow-y: auto`
- Check parent has `display: flex` and `flex-direction: column`
- Check container has `flex: 1` and `min-height: 0`

**If HTML not rendering:**
- Verify using `<HtmlContent :content="..." />` not `{{ ... }}`
- Check DOMPurify is installed
- Check browser console for errors

**If icons not showing:**
- Add Material Icons link to HTML
- Check icon class is `material-icons`
- Verify font is loading in Network tab

