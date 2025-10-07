<template>
  <div class="home-view">
    <header class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">Help Center</h1>
        <p class="hero-subtitle">
          Find solutions to common hosting issues, learn best practices, and get expert guidance
        </p>
        <div class="hero-actions">
          <router-link to="/admin" v-if="userContextStore.is_staff" class="btn-admin">
            Admin Dashboard
          </router-link>

        </div>
      </div>
    </header>

    <main class="main-content">
      <SearchBar />
      
      <div class="content-section">
        <div class="section-header">
          <h2 class="section-title">
            {{ filters.search ? `Search Results (${articles.length})` : 'Knowledge Base Articles' }}
          </h2>
          
          <div v-if="!filters.search && !filters.category" class="quick-categories">
            <button
              v-for="category in categories.slice(0, 5)"
              :key="category"
              @click="setCategory(category)"
              class="category-chip"
            >
              {{ category }}
            </button>
          </div>
        </div>
        
        <div v-if="articles.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.447-.93-6-2.44" />
            </svg>
          </div>
          <h3 class="empty-title">No articles found</h3>
          <p class="empty-text">
            {{ filters.search ? 'Try adjusting your search terms or filters' : 'No articles available yet' }}
          </p>
          <button v-if="filters.search || filters.category" @click="clearFilters" class="btn-clear">
            Clear Filters
          </button>
        </div>
        
        <div v-else class="articles-grid">
          <ArticleCard
            v-for="article in articles"
            :key="article.id"
            :article="article"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import SearchBar from '@/components/admin/components/SearchBar.vue'
import ArticleCard from '@/components/admin/components/ArticleCard.vue'
import { useArticles } from '@/components/admin/composables/useArticles'
import { useAuth } from '@/components/admin/composables/useAuth'
import { useUserContextStore } from "@/store/userContext"
const { articles, filters, categories } = useArticles()
const { isLoggedIn } = useAuth()
const userContextStore = useUserContextStore()

const setCategory = (category: string) => {
  filters.category = category
  filters.search = ''
}

const clearFilters = () => {
  filters.search = ''
  filters.category = ''
  filters.status = ''
}
</script>

<style scoped>
.home-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
}

.hero-section {
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  color: white;
  padding: 80px 24px 60px;
  text-align: center;
}

.hero-content {
  max-width: 800px;
  margin: 0 auto;
}

.hero-title {
  font-size: 48px;
  font-weight: 700;
  margin: 0 0 16px 0;
  line-height: 1.2;
}

.hero-subtitle {
  font-size: 20px;
  color: #cbd5e1;
  margin: 0 0 32px 0;
  line-height: 1.6;
}

.hero-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.btn-admin,
.btn-login {
  display: inline-flex;
  align-items: center;
  padding: 14px 28px;
  background: #3b82f6;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: all 0.2s ease;
}

.btn-admin:hover,
.btn-login:hover {
  background: #2563eb;
  transform: translateY(-2px);
}

.main-content {
  padding: 40px 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.content-section {
  margin-top: 32px;
}

.section-header {
  margin-bottom: 32px;
}

.section-title {
  font-size: 32px;
  font-weight: 700;
  color: #111827;
  margin: 0 0 16px 0;
}

.quick-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.category-chip {
  padding: 8px 16px;
  background: white;
  border: 2px solid #e5e7eb;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
}

.category-chip:hover {
  border-color: #3b82f6;
  background: #eff6ff;
  color: #1d4ed8;
}

.articles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #6b7280;
}

.empty-icon {
  margin: 0 auto 20px;
  width: 64px;
  height: 64px;
  color: #d1d5db;
}

.empty-title {
  font-size: 24px;
  font-weight: 600;
  color: #374151;
  margin: 0 0 12px 0;
}

.empty-text {
  font-size: 16px;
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

@media (max-width: 768px) {
  .hero-title {
    font-size: 36px;
  }
  
  .hero-subtitle {
    font-size: 18px;
  }
  
  .articles-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-categories {
    justify-content: center;
  }
}
</style>