<template>
  <article class="article-card" @click="navigateToArticle">
    <div class="article-header">
      <div class="category-badge" :class="getCategoryClass(article.category)">
        {{ article.category }}
      </div>
      <div class="article-meta">
        <span class="views">{{ article.views }} views</span>
      </div>
    </div>
    
    <h3 class="article-title">{{ article.title }}</h3>
    <p class="article-excerpt">{{ article.excerpt }}</p>
    
    <div class="article-tags">
      <span v-for="tag in article.tags.slice(0, 3)" :key="tag" class="tag">
        #{{ tag }}
      </span>
      <span v-if="article.tags.length > 3" class="tag-more">
        +{{ article.tags.length - 3 }} more
      </span>
    </div>
    
    <div class="article-footer">
      <div class="author-info">
        <div class="author-avatar">
          {{ article.author.charAt(0).toUpperCase() }}
        </div>
        <div class="author-details">
          <div class="author-name">{{ article.author }}</div>
          <div class="publish-date">
            Published {{ formatDate(article.publishedAt) }}
          </div>
        </div>
      </div>
      
      <div v-if="article.updatedAt > article.publishedAt" class="updated-badge">
        Updated {{ formatRelativeDate(article.updatedAt) }}
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Article } from '@/types'

interface Props {
  article: Article
}

const props = defineProps<Props>()
const router = useRouter()

const navigateToArticle = () => {
  router.push(`/article/${props.article.id}`)
}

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

const formatRelativeDate = (date: Date) => {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  
  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  return formatDate(date)
}
</script>

<style scoped>
.article-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  cursor: pointer;
  border: 1px solid #f3f4f6;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.article-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  border-color: #e5e7eb;
}

.article-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.category-badge {
  padding: 6px 12px;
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

.article-meta {
  color: #6b7280;
  font-size: 14px;
}

.views {
  display: flex;
  align-items: center;
  gap: 4px;
}

.article-title {
  font-size: 18px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 12px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-excerpt {
  color: #6b7280;
  font-size: 14px;
  line-height: 1.6;
  margin: 0 0 16px 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex-grow: 1;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
}

.tag {
  background: #f3f4f6;
  color: #374151;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.tag-more {
  color: #6b7280;
  font-size: 12px;
  font-style: italic;
}

.article-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: auto;
  gap: 12px;
}

.author-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.author-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
}

.author-details {
  min-width: 0;
}

.author-name {
  font-weight: 600;
  color: #111827;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.publish-date {
  color: #6b7280;
  font-size: 12px;
  margin-top: 2px;
}

.updated-badge {
  background: #10b981;
  color: white;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .article-card {
    padding: 20px;
  }
  
  .article-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .updated-badge {
    align-self: flex-end;
  }
}
</style>