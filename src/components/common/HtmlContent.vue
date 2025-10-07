<template>
  <div class="html-content" v-html="sanitizedHtml"></div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DOMPurify from 'dompurify'

const props = defineProps<{
  content: string
}>()

const sanitizedHtml = computed(() => {
  if (!props.content) return ''
  
  // Configure DOMPurify to allow safe HTML
  const config = {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'em', 'u', 's', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'hr', 'span', 'div'
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class'],
    ALLOW_DATA_ATTR: false,
  }
  
  return DOMPurify.sanitize(props.content, config)
})
</script>

<style scoped>
.html-content {
  font-size: 14px;
  line-height: 1.6;
  color: #202124;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

:deep(p) {
  margin: 0 0 12px 0;
}

:deep(p:last-child) {
  margin-bottom: 0;
}

:deep(h2) {
  font-size: 1.5em;
  font-weight: 600;
  margin: 16px 0 12px 0;
  color: #202124;
}

:deep(h3) {
  font-size: 1.3em;
  font-weight: 600;
  margin: 14px 0 10px 0;
  color: #202124;
}

:deep(ul),
:deep(ol) {
  padding-left: 24px;
  margin: 12px 0;
}

:deep(li) {
  margin: 4px 0;
}

:deep(blockquote) {
  border-left: 3px solid #dadce0;
  padding-left: 16px;
  margin: 12px 0;
  color: #5f6368;
  font-style: italic;
}

:deep(code) {
  background: #f1f3f4;
  padding: 2px 6px;
  border-radius: 3px;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}

:deep(pre) {
  background: #f1f3f4;
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 12px 0;
}

:deep(pre code) {
  background: none;
  padding: 0;
}

:deep(a) {
  color: #1967d2;
  text-decoration: underline;
  word-break: break-all;
}

:deep(a:hover) {
  color: #1557b0;
}

:deep(hr) {
  border: none;
  border-top: 2px solid #dadce0;
  margin: 24px 0;
}

:deep(strong) {
  font-weight: 600;
}

:deep(em) {
  font-style: italic;
}

:deep(s) {
  text-decoration: line-through;
}
</style>

