<template>
  <div class="admin-view">
    <AdminHeader @new-article="showArticleForm = true" />
    
    <div class="admin-content">
      <SearchBar />
      
      <div class="articles-section">
        <div class="section-header">
          <h2 class="section-title">Manage Articles</h2>
          <div class="section-info">
            Showing {{ articles.length }} of {{ allArticles.length }} articles
          </div>
        </div>
        
        <div v-if="articles.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.447-.93-6-2.44" />
            </svg>
          </div>
          <h3 class="empty-title">No articles found</h3>
          <p class="empty-text">Try adjusting your search terms or filters</p>
          <button @click="clearFilters" class="btn-clear">Clear Filters</button>
        </div>
        
        <div v-else class="articles-list">
          <div v-for="article in articles" :key="article.id" class="article-item">
            <div class="article-main">
              <div class="article-info">
                <h3 class="article-title">{{ article.title }}</h3>
                <p class="article-excerpt">{{ article.excerpt }}</p>
                <div class="article-meta">
                  <span class="category-badge" :class="getCategoryClass(article.category)">
                    {{ article.category }}
                  </span>
                  <span class="status-badge" :class="article.status === 'published' ? 'status-published' : 'status-draft'">
                    {{ article.status }}
                  </span>
                  <span class="article-date">{{ formatDate(article.updatedAt) }}</span>
                  <span class="article-views">{{ article.views }} views</span>
                </div>
              </div>
            </div>
            
            <div class="article-actions">
              <button @click="viewArticle(article.id)" class="btn-view">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View
              </button>
              <button @click="editArticle(article)" class="btn-edit">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </button>
              <button @click="confirmDelete(article)" class="btn-delete">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Article Form Modal -->
    <ArticleForm
      v-if="showArticleForm"
      :article="editingArticle"
      @close="closeArticleForm"
      @submit="handleArticleSubmit"
    />
    
    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="delete-modal">
        <div class="delete-header">
          <h3 class="delete-title">Confirm Deletion</h3>
        </div>
        <div class="delete-body">
          <p class="delete-text">
            Are you sure you want to delete "{{ articleToDelete?.title }}"?
            This action cannot be undone.
          </p>
        </div>
        <div class="delete-actions">
          <button @click="showDeleteConfirm = false" class="btn-cancel">Cancel</button>
          <button @click="handleDelete" class="btn-confirm-delete">Delete Article</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AdminHeader from '@/components/admin/components/AdminHeader.vue'
import SearchBar from '@/components/admin/components/SearchBar.vue'
import ArticleForm from '@/components/admin/components/ArticleForm.vue'
import { useArticles } from '@/components/admin/composables/useArticles'
import type { Article } from '@/types'

const router = useRouter()
const { articles, allArticles, filters, addArticle, updateArticle, deleteArticle } = useArticles()

const showArticleForm = ref(false)
const editingArticle = ref<Article | undefined>(undefined)
const showDeleteConfirm = ref(false)
const articleToDelete = ref<Article | undefined>(undefined)

const getCategoryClass = (category: string) => {
  const classMap: Record<string, string> = {
    'Security': 'category-security',
    'Performance': 'category-performance',
    'DNS': 'category-dns', 
    'Email': 'category-email',
    'Backup': 'category-backup'
  }
  return classMap[category] || 'category-default'
}

const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date)
}

const clearFilters = () => {
  filters.search = ''
  filters.category = ''
  filters.status = ''
}

const viewArticle = (id: string) => {
  router.push(`/article/${id}`)
}

const editArticle = (article: Article) => {
  editingArticle.value = article
  showArticleForm.value = true
}

const confirmDelete = (article: Article) => {
  articleToDelete.value = article
  showDeleteConfirm.value = true
}

const handleDelete = () => {
  if (articleToDelete.value) {
    deleteArticle(articleToDelete.value.id)
    showDeleteConfirm.value = false
    articleToDelete.value = undefined
  }
}

const closeArticleForm = () => {
  showArticleForm.value = false
  editingArticle.value = undefined
}

const handleArticleSubmit = (articleData: Omit<Article, 'id' | 'publishedAt' | 'updatedAt' | 'views'>) => {
  if (editingArticle.value) {
    updateArticle(editingArticle.value.id, articleData)
  } else {
    addArticle(articleData)
  }
  closeArticleForm()
}
</script>

<style scoped>
.admin-view {
  min-height: 100vh;
  background: #f8fafc;
}

.admin-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.articles-section {
  margin-top: 32px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.section-title {
  font-size: 24px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.section-info {
  color: #6b7280;
  font-size: 14px;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
}

.empty-icon {
  margin: 0 auto 20px;
  width: 64px;
  height: 64px;
  color: #d1d5db;
}

.empty-title {
  font-size: 20px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 12px 0;
}

.empty-text {
  color: #6b7280;
  margin: 0 0 24px 0;
}

.btn-clear {
  background: #3b82f6;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-clear:hover {
  background: #2563eb;
}

.articles-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.article-item {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  transition: all 0.2s ease;
}

.article-item:hover {
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.article-main {
  flex-grow: 1;
  min-width: 0;
}

.article-title {
  font-size: 18px;
  font-weight: 600;
  color: #111827;
  margin: 0 0 8px 0;
  line-height: 1.4;
}

.article-excerpt {
  color: #6b7280;
  font-size: 14px;
  line-height: 1.5;
  margin: 0 0 12px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.category-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.category-security { background: #fee2e2; color: #991b1b; }
.category-performance { background: #fef3c7; color: #92400e; }
.category-dns { background: #dbeafe; color: #1e40af; }
.category-email { background: #d1fae5; color: #065f46; }
.category-backup { background: #e0e7ff; color: #3730a3; }
.category-default { background: #f3f4f6; color: #374151; }

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}

.status-published {
  background: #d1fae5;
  color: #065f46;
}

.status-draft {
  background: #fef3c7;
  color: #92400e;
}

.article-date,
.article-views {
  color: #6b7280;
  font-size: 12px;
}

.article-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.btn-view,
.btn-edit,
.btn-delete {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #374151;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-view:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  background: #eff6ff;
}

.btn-edit:hover {
  border-color: #10b981;
  color: #10b981;
  background: #f0fdf4;
}

.btn-delete:hover {
  border-color: #ef4444;
  color: #ef4444;
  background: #fef2f2;
}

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

.delete-modal {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
}

.delete-header {
  padding: 24px 24px 0;
}

.delete-title {
  font-size: 20px;
  font-weight: 600;
  color: #111827;
  margin: 0;
}

.delete-body {
  padding: 16px 24px;
}

.delete-text {
  color: #6b7280;
  line-height: 1.6;
  margin: 0;
}

.delete-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 24px;
  border-top: 1px solid #f3f4f6;
}

.btn-cancel,
.btn-confirm-delete {
  padding: 12px 20px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-cancel {
  background: #f9fafb;
  color: #374151;
}

.btn-cancel:hover {
  background: #f3f4f6;
}

.btn-confirm-delete {
  background: #ef4444;
  color: white;
}

.btn-confirm-delete:hover {
  background: #dc2626;
}

@media (max-width: 768px) {
  .admin-content {
    padding: 0 16px;
  }
  
  .article-item {
    flex-direction: column;
    gap: 16px;
  }
  
  .article-actions {
    align-self: stretch;
    justify-content: space-between;
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>