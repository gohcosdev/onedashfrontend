<template>
  <div class="article-view">
    <div v-if="article" class="article-container">
      <nav class="breadcrumb">
        <router-link to="/" class="breadcrumb-link">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Knowledge Base
        </router-link>
      </nav>
      
      <article class="article-content">
        <header class="article-header">
          <div class="article-meta-top">
            <span class="category-badge" :class="getCategoryClass(article.category)">
              {{ article.category }}
            </span>
            <div class="article-stats">
              <span class="views">{{ article.views }} views</span>
              <span class="separator">•</span>
              <span class="read-time">{{ estimateReadTime(article.content) }} min read</span>
            </div>
          </div>
          
          <h1 class="article-title">{{ article.title }}</h1>
          
          <div class="article-meta">
            <div class="author-info">
              <div class="author-avatar">
                {{ article.author.charAt(0).toUpperCase() }}
              </div>
              <div class="author-details">
                <div class="author-name">{{ article.author }}</div>
                <div class="publish-info">
                  Published {{ formatDate(article.publishedAt) }}
                  <span v-if="article.updatedAt > article.publishedAt">
                    • Updated {{ formatDate(article.updatedAt) }}
                  </span>
                </div>
              </div>
            </div>
            
            <div class="article-tags">
              <span v-for="tag in article.tags" :key="tag" class="tag">
                #{{ tag }}
              </span>
            </div>
          </div>
        </header>
        
        <div class="article-body">
          <div class="article-excerpt">
            {{ article.excerpt }}
          </div>
          
          <div class="article-text" v-html="formatContent(article.content)"></div>
        </div>
        
        <footer class="article-footer">
          <div class="article-actions">
            <button class="btn-helpful">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
              </svg>
              Helpful
            </button>
            <button class="btn-share">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
              </svg>
              Share
            </button>
          </div>
        </footer>
      </article>
    </div>
    
    <div v-else class="not-found">
      <div class="not-found-icon">
        <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.447-.93-6-2.44" />
        </svg>
      </div>
      <h2 class="not-found-title">Article Not Found</h2>
      <p class="not-found-text">The article you're looking for doesn't exist or may have been removed.</p>
      <router-link to="/" class="btn-back">Back to Knowledge Base</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useArticles } from '@/components/admin/composables/useArticles'

const route = useRoute()
const { getArticleById, incrementViews } = useArticles()

const article = computed(() => {
  const id = route.params.id as string
  return getArticleById(id)
})

onMounted(() => {
  if (article.value) {
    incrementViews(article.value.id)
  }
})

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
    month: 'long',
    day: 'numeric'
  }).format(date)
}

const estimateReadTime = (content: string) => {
  const wordsPerMinute = 200
  const wordCount = content.split(/\s+/).length
  return Math.ceil(wordCount / wordsPerMinute)
}

const formatContent = (content: string) => {
  // Simple markdown-like formatting
  return content
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/```[\s\S]*?```/g, (match) => {
      const code = match.slice(3, -3)
      return `<pre><code>${code}</code></pre>`
    })
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(.*)$/gm, '<p>$1</p>')
    .replace(/<p><\/p>/g, '')
    .replace(/<p>(<h[2-3]>)/g, '$1')
    .replace(/(<\/h[2-3]>)<\/p>/g, '$1')
    .replace(/<p>(<ul>)/g, '$1')
    .replace(/(<\/ul>)<\/p>/g, '$1')
    .replace(/<p>(<pre>)/g, '$1')
    .replace(/(<\/pre>)<\/p>/g, '$1')
}
</script>

<style scoped>
.article-view {
  min-height: 100vh;
  background: #fafafa;
  padding: 24px;
}

.article-container {
  max-width: 800px;
  margin: 0 auto;
}

.breadcrumb {
  margin-bottom: 24px;
}

.breadcrumb-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.breadcrumb-link:hover {
  color: #3b82f6;
}

.article-content {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.article-header {
  padding: 40px 40px 32px;
  border-bottom: 1px solid #f3f4f6;
}

.article-meta-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.category-badge {
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 12px;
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

.article-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  font-size: 14px;
}

.separator {
  color: #d1d5db;
}

.article-title {
  font-size: 36px;
  font-weight: 700;
  color: #111827;
  line-height: 1.3;
  margin: 0 0 24px 0;
}

.article-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.author-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 18px;
}

.author-name {
  font-weight: 600;
  color: #111827;
  margin-bottom: 4px;
}

.publish-info {
  color: #6b7280;
  font-size: 14px;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
}

.tag {
  background: #f3f4f6;
  color: #374151;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
}

.article-body {
  padding: 40px;
}

.article-excerpt {
  font-size: 18px;
  color: #6b7280;
  line-height: 1.6;
  margin-bottom: 32px;
  padding: 24px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 4px solid #3b82f6;
}

.article-text {
  color: #374151;
  line-height: 1.7;
  font-size: 16px;
}

.article-text :deep(h2) {
  font-size: 24px;
  font-weight: 700;
  color: #111827;
  margin: 32px 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #f3f4f6;
}

.article-text :deep(h3) {
  font-size: 20px;
  font-weight: 600;
  color: #111827;
  margin: 24px 0 12px 0;
}

.article-text :deep(p) {
  margin: 0 0 16px 0;
}

.article-text :deep(ul) {
  margin: 16px 0;
  padding-left: 0;
}

.article-text :deep(li) {
  list-style: none;
  position: relative;
  padding-left: 24px;
  margin-bottom: 8px;
}

.article-text :deep(li::before) {
  content: '•';
  color: #3b82f6;
  position: absolute;
  left: 0;
  font-weight: bold;
}

.article-text :deep(code) {
  background: #f1f5f9;
  color: #e11d48;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
}

.article-text :deep(pre) {
  background: #1e293b;
  color: #e2e8f0;
  padding: 20px;
  border-radius: 8px;
  overflow-x: auto;
  margin: 20px 0;
}

.article-text :deep(pre code) {
  background: none;
  color: inherit;
  padding: 0;
  font-size: 14px;
}

.article-footer {
  padding: 32px 40px;
  border-top: 1px solid #f3f4f6;
  background: #fafafa;
}

.article-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.btn-helpful,
.btn-share {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  background: white;
  color: #374151;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-helpful:hover {
  border-color: #10b981;
  color: #10b981;
  background: #f0fdf4;
}

.btn-share:hover {
  border-color: #3b82f6;
  color: #3b82f6;
  background: #eff6ff;
}

.not-found {
  text-align: center;
  padding: 80px 20px;
  max-width: 500px;
  margin: 0 auto;
}

.not-found-icon {
  margin: 0 auto 20px;
  width: 64px;
  height: 64px;
  color: #d1d5db;
}

.not-found-title {
  font-size: 24px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 12px 0;
}

.not-found-text {
  color: #6b7280;
  margin: 0 0 24px 0;
  line-height: 1.6;
}

.btn-back {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  background: #3b82f6;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.2s ease;
}

.btn-back:hover {
  background: #2563eb;
}

@media (max-width: 768px) {
  .article-view {
    padding: 16px;
  }
  
  .article-header {
    padding: 24px 24px 20px;
  }
  
  .article-meta {
    flex-direction: column;
    gap: 16px;
  }
  
  .article-title {
    font-size: 28px;
  }
  
  .article-body {
    padding: 24px;
  }
  
  .article-footer {
    padding: 24px;
  }
  
  .article-actions {
    flex-direction: column;
  }
}
</style>