<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <div class="modal-header">
        <h2 class="modal-title">
          {{ isEditing ? 'Edit Article' : 'Create New Article' }}
        </h2>
        <button @click="$emit('close')" class="close-button">
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <form @submit.prevent="handleSubmit" class="article-form">
        <div class="form-group">
          <label for="title" class="form-label">Title *</label>
          <input
            id="title"
            v-model="formData.title"
            type="text"
            class="form-input"
            placeholder="Enter article title..."
            required
          />
        </div>
        
        <div class="form-group">
          <label for="excerpt" class="form-label">Excerpt *</label>
          <textarea
            id="excerpt"
            v-model="formData.excerpt"
            class="form-textarea"
            rows="3"
            placeholder="Brief description of the article..."
            required
          ></textarea>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label for="category" class="form-label">Category *</label>
            <select id="category" v-model="formData.category" class="form-select" required>
              <option value="">Select Category</option>
              <option value="Security">Security</option>
              <option value="Performance">Performance</option>
              <option value="DNS">DNS</option>
              <option value="Email">Email</option>
              <option value="Backup">Backup</option>
              <option value="General">General</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="status" class="form-label">Status *</label>
            <select id="status" v-model="formData.status" class="form-select" required>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
        </div>
        
        <div class="form-group">
          <label for="tags" class="form-label">Tags</label>
          <input
            id="tags"
            v-model="tagsInput"
            type="text"
            class="form-input"
            placeholder="Enter tags separated by commas (e.g., ssl, security, https)"
          />
          <div v-if="formData.tags.length" class="tags-preview">
            <span v-for="tag in formData.tags" :key="tag" class="tag-preview">
              #{{ tag }}
            </span>
          </div>
        </div>
        
        <div class="form-group">
          <label for="author" class="form-label">Author *</label>
          <input
            id="author"
            v-model="formData.author"
            type="text"
            class="form-input"
            placeholder="Article author..."
            required
          />
        </div>
        
        <div class="form-group">
          <label for="content" class="form-label">Content *</label>
          <textarea
            id="content"
            v-model="formData.content"
            class="form-textarea content-textarea"
            rows="12"
            placeholder="Write your article content here... (Markdown supported)"
            required
          ></textarea>
        </div>
        
        <div class="form-actions">
          <button type="button" @click="$emit('close')" class="btn-secondary">
            Cancel
          </button>
          <button type="submit" class="btn-primary" :disabled="!isFormValid">
            {{ isEditing ? 'Update Article' : 'Create Article' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { Article } from '@/types'

interface Props {
  article?: Article
}

interface Emits {
  close: []
  submit: [article: Omit<Article, 'id' | 'publishedAt' | 'updatedAt' | 'views'>]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const isEditing = computed(() => !!props.article)

const formData = ref({
  title: '',
  excerpt: '',
  content: '',
  category: '',
  tags: [] as string[],
  author: '',
  status: 'draft' as 'published' | 'draft'
})

const tagsInput = ref('')

// Initialize form with article data if editing
if (props.article) {
  formData.value = {
    title: props.article.title,
    excerpt: props.article.excerpt,
    content: props.article.content,
    category: props.article.category,
    tags: [...props.article.tags],
    author: props.article.author,
    status: props.article.status
  }
  tagsInput.value = props.article.tags.join(', ')
}

// Watch tags input and update formData.tags
watch(tagsInput, (newValue) => {
  formData.value.tags = newValue
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0)
})

const isFormValid = computed(() => {
  return formData.value.title.trim() &&
         formData.value.excerpt.trim() &&
         formData.value.content.trim() &&
         formData.value.category &&
         formData.value.author.trim()
})

const handleSubmit = () => {
  if (isFormValid.value) {
    emit('submit', { ...formData.value })
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 24px 0;
  margin-bottom: 24px;
  border-bottom: 1px solid #f3f4f6;
  padding-bottom: 16px;
}

.modal-title {
  font-size: 24px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.close-button {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.close-button:hover {
  background: #f3f4f6;
  color: #374151;
}

.article-form {
  padding: 0 24px 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-label {
  display: block;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
  font-size: 14px;
}

.form-input,
.form-textarea,
.form-select {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s ease;
  background: white;
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.content-textarea {
  min-height: 200px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.6;
}

.tags-preview {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-preview {
  background: #f3f4f6;
  color: #374151;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 32px;
  padding-top: 16px;
  border-top: 1px solid #f3f4f6;
}

.btn-primary,
.btn-secondary {
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
}

.btn-primary:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #d1d5db;
}

.btn-secondary:hover {
  background: #f3f4f6;
}

@media (max-width: 640px) {
  .modal-overlay {
    padding: 0;
    align-items: flex-start;
  }
  
  .modal-content {
    border-radius: 0;
    max-height: 100vh;
    height: 100vh;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .form-actions {
    flex-direction: column-reverse;
  }
}
</style>