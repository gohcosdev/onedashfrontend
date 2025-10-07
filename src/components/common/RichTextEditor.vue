<template>
  <div v-if="editor" class="rich-text-editor">
    <div class="editor-toolbar">
      <button
        @click="editor.chain().focus().toggleBold().run()"
        :class="{ 'is-active': editor.isActive('bold') }"
        type="button"
        title="Bold"
      >
        <span class="material-icons">format_bold</span>
      </button>
      <button
        @click="editor.chain().focus().toggleItalic().run()"
        :class="{ 'is-active': editor.isActive('italic') }"
        type="button"
        title="Italic"
      >
        <span class="material-icons">format_italic</span>
      </button>
      <button
        @click="editor.chain().focus().toggleStrike().run()"
        :class="{ 'is-active': editor.isActive('strike') }"
        type="button"
        title="Strikethrough"
      >
        <span class="material-icons">format_strikethrough</span>
      </button>
      <span class="toolbar-divider"></span>
      <button
        @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
        :class="{ 'is-active': editor.isActive('heading', { level: 2 }) }"
        type="button"
        title="Heading"
      >
        <span class="material-icons">title</span>
      </button>
      <button
        @click="editor.chain().focus().toggleBulletList().run()"
        :class="{ 'is-active': editor.isActive('bulletList') }"
        type="button"
        title="Bullet List"
      >
        <span class="material-icons">format_list_bulleted</span>
      </button>
      <button
        @click="editor.chain().focus().toggleOrderedList().run()"
        :class="{ 'is-active': editor.isActive('orderedList') }"
        type="button"
        title="Numbered List"
      >
        <span class="material-icons">format_list_numbered</span>
      </button>
      <span class="toolbar-divider"></span>
      <button
        @click="editor.chain().focus().toggleBlockquote().run()"
        :class="{ 'is-active': editor.isActive('blockquote') }"
        type="button"
        title="Quote"
      >
        <span class="material-icons">format_quote</span>
      </button>
      <button
        @click="editor.chain().focus().toggleCodeBlock().run()"
        :class="{ 'is-active': editor.isActive('codeBlock') }"
        type="button"
        title="Code Block"
      >
        <span class="material-icons">code</span>
      </button>
      <span class="toolbar-divider"></span>
      <button
        @click="setLink"
        :class="{ 'is-active': editor.isActive('link') }"
        type="button"
        title="Add Link"
      >
        <span class="material-icons">link</span>
      </button>
      <button
        v-if="editor.isActive('link')"
        @click="editor.chain().focus().unsetLink().run()"
        type="button"
        title="Remove Link"
      >
        <span class="material-icons">link_off</span>
      </button>
      <span class="toolbar-divider"></span>
      <button
        @click="editor.chain().focus().setHorizontalRule().run()"
        type="button"
        title="Horizontal Line"
      >
        <span class="material-icons">horizontal_rule</span>
      </button>
      <button
        @click="editor.chain().focus().undo().run()"
        :disabled="!editor.can().undo()"
        type="button"
        title="Undo"
      >
        <span class="material-icons">undo</span>
      </button>
      <button
        @click="editor.chain().focus().redo().run()"
        :disabled="!editor.can().redo()"
        type="button"
        title="Redo"
      >
        <span class="material-icons">redo</span>
      </button>
    </div>
    <editor-content :editor="editor" class="editor-content" @click="focusEditor" />
  </div>
  <div v-else class="editor-loading">
    <p>Loading editor...</p>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'

const props = withDefaults(defineProps<{
  modelValue: string
  placeholder?: string
  editable?: boolean
}>(), {
  editable: true,
  placeholder: 'Start typing...',
  modelValue: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const editor = useEditor({
  content: props.modelValue || '',
  editable: true,
  extensions: [
    StarterKit.configure({
      heading: {
        levels: [2],
      },
    }),
    Link.configure({
      openOnClick: false,
      HTMLAttributes: {
        class: 'editor-link',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
    }),
    Placeholder.configure({
      placeholder: props.placeholder || 'Start typing...',
    }),
  ],
  onUpdate: ({ editor }) => {
    emit('update:modelValue', editor.getHTML())
  },
  onCreate: ({ editor }) => {
    // Force editor to be editable
    editor.setEditable(true)
    console.log('TipTap Editor created:', {
      isEditable: editor.isEditable,
      canEdit: editor.can().insertContent('test'),
      element: editor.view.dom,
      contentEditable: editor.view.dom.getAttribute('contenteditable'),
    })
  },
  editorProps: {
    attributes: {
      class: 'tiptap-editor-content',
      spellcheck: 'true',
    },
  },
  autofocus: false,
})

watch(() => props.modelValue, (value) => {
  if (editor.value && value !== editor.value.getHTML()) {
    editor.value.commands.setContent(value, false)
  }
})

watch(() => props.editable, (value) => {
  if (editor.value) {
    // Always keep editor editable
    editor.value.setEditable(true)
  }
})

const focusEditor = () => {
  if (editor.value) {
    editor.value.commands.focus()
  }
}

const setLink = () => {
  if (!editor.value) return

  const previousUrl = editor.value.getAttributes('link').href
  const url = window.prompt('Enter URL:', previousUrl)

  if (url === null) return

  if (url === '') {
    editor.value.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  
  editor.value.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
}

onBeforeUnmount(() => {
  if (editor.value) {
    editor.value.destroy()
  }
})
</script>

<style scoped>
.rich-text-editor {
  border: 1px solid #dadce0;
  border-radius: 8px;
  overflow: hidden;
  background: white;
  display: block;
  width: 100%;
  margin-top: 8px;
}

.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px;
  background: #f9fafb;
  border-bottom: 1px solid #dadce0;
}

.editor-toolbar button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: #5f6368;
  transition: all 0.2s;
}

.editor-toolbar button:hover:not(:disabled) {
  background: #e8eaed;
  color: #202124;
}

.editor-toolbar button.is-active {
  background: #e8f0fe;
  color: #1967d2;
}

.editor-toolbar button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.editor-toolbar button .material-icons {
  font-size: 18px;
  font-family: 'Material Icons';
  font-weight: normal;
  font-style: normal;
  line-height: 1;
  letter-spacing: normal;
  text-transform: none;
  display: inline-block;
  white-space: nowrap;
  word-wrap: normal;
  direction: ltr;
  -webkit-font-feature-settings: 'liga';
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: #dadce0;
  margin: 4px 4px;
}

.editor-content {
  min-height: 150px;
  max-height: 400px;
  overflow-y: auto;
  padding: 16px;
  cursor: text;
  background: white;
}

.editor-content:hover {
  background: #fafafa;
}

/* TipTap Editor Styles */
:deep(.ProseMirror) {
  outline: none;
  min-height: 150px;
  cursor: text;
  padding: 0;
  word-wrap: break-word;
  white-space: pre-wrap;
  -webkit-user-select: text;
  user-select: text;
}

:deep(.ProseMirror:focus) {
  outline: none;
  border: none;
}

:deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  color: #adb5bd;
  pointer-events: none;
  height: 0;
}

:deep(.ProseMirror p) {
  margin: 0 0 12px 0;
}

:deep(.ProseMirror h2) {
  font-size: 1.5em;
  font-weight: 600;
  margin: 16px 0 12px 0;
  color: #202124;
}

:deep(.ProseMirror ul),
:deep(.ProseMirror ol) {
  padding-left: 24px;
  margin: 12px 0;
}

:deep(.ProseMirror li) {
  margin: 4px 0;
}

:deep(.ProseMirror blockquote) {
  border-left: 3px solid #dadce0;
  padding-left: 16px;
  margin: 12px 0;
  color: #5f6368;
  font-style: italic;
}

:deep(.ProseMirror code) {
  background: #f1f3f4;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}

:deep(.ProseMirror pre) {
  background: #f1f3f4;
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 12px 0;
}

:deep(.ProseMirror pre code) {
  background: none;
  padding: 0;
}

:deep(.ProseMirror a.editor-link) {
  color: #1967d2;
  text-decoration: underline;
  cursor: pointer;
}

:deep(.ProseMirror a.editor-link:hover) {
  color: #1557b0;
}

:deep(.ProseMirror hr) {
  border: none;
  border-top: 2px solid #dadce0;
  margin: 24px 0;
}

:deep(.ProseMirror strong) {
  font-weight: 600;
}

:deep(.ProseMirror em) {
  font-style: italic;
}

:deep(.ProseMirror s) {
  text-decoration: line-through;
}

.editor-loading {
  border: 1px solid #dadce0;
  border-radius: 8px;
  padding: 16px;
  background: #f9fafb;
  text-align: center;
  color: #5f6368;
  min-height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-top: 8px;
}
</style>

