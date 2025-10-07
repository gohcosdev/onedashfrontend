<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter } from 'vue-router';
import Header from './components/layout/HeaderBar.vue';
import { ArrowBigRight } from 'lucide-vue-next';
import ResourceManager from '@/views/ResourceManager.vue';
import { useUserContextStore } from "@/store/userContext"
import { auth, stopImpersonation } from '@/services/auth';
import { navigateTo } from '@/services/navigate';
import { get } from '@/services/api'
import md5 from 'crypto-js/md5'
import defaultAvatar from '@/icons/default-avatar.png'
import { LayoutDashboard, HelpCircle, FileText, Package, Cloud, Globe, Settings, PanelLeftOpen, X, History } from 'lucide-vue-next';
const userContextStore = useUserContextStore();
// Sidebar state
const isMobileSidebarOpen = ref(false);
const activeMenuItem = ref('dashboard');
const router = useRouter();
// Responsive detection
const isMobile = computed(() => {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
});

// Animation functions
const handleImageLoad = () => {
  // Image load handler
};

const imageStyle = {
  maxWidth: '100%',
  height: 'auto',
  display: 'block',
};

// Menu items - Reactive to user context changes
const sidebarMenuItems = computed(() => {
  const baseItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tickets', label: 'Support Tickets', icon: HelpCircle, badge: '0' },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'products', label: 'Products & Services', icon: Package },
    { id: 'resource-manager', label: 'Resource Manager', icon: Package },
    { id: 'add-services', label: 'Add Services', icon: Package },
    { id: 'domains', label: 'Domains', icon: Cloud },
    { id: 'activity', label: 'My Activity', icon: History },
    { id: 'knowledge-base', label: 'Help Center', icon: FileText },
    { id: 'domain-register', label: 'Domain Registration', icon: Globe },
    // { id: 'dev-utilities', label: 'Utilities', icon: Globe },
  ];

  // Add staff-only menu items
  // Access the reactive is_staff property directly to ensure reactivity
  console.log('Checking staff status for menu:', userContextStore.is_staff)
  if (userContextStore.is_staff === true) {
    baseItems.push({ id: 'helpdesk-portal', label: 'Admin Helpdesk', icon: Globe });
    console.log('Added helpdesk-portal to menu items')
  }

  return baseItems;
});

// Sidebar functions
const toggleMobileSidebar = () => {
  isMobileSidebarOpen.value = !isMobileSidebarOpen.value;
};

const handleMenuItemClick = (itemId: string) => {
  activeMenuItem.value = itemId;
  router.push(`/${itemId}`);
  if (isMobile.value) {
    isMobileSidebarOpen.value = false;
  }
};

const closeSidebarOnClickOutside = (event: MouseEvent) => {
  const sidebar = document.querySelector('.sidebar');
  const toggleButton = document.querySelector('.mobile-sidebar-toggle');
  
  if (isMobileSidebarOpen.value && 
      !sidebar?.contains(event.target as Node) && 
      !toggleButton?.contains(event.target as Node)) {
    isMobileSidebarOpen.value = false;
  }
};

const handleResize = () => {
  if (!isMobile.value) {
    isMobileSidebarOpen.value = false;
  }
};

// Watch for sidebar changes to update body class
watch(isMobileSidebarOpen, (newVal) => {
  if (typeof document !== 'undefined') {
    if (newVal) {
      document.body.classList.add('sidebar-open');
    } else {
      document.body.classList.remove('sidebar-open');
    }
  }
});

// Profile state
const profile = ref<any>(null)

const fetchProfile = async () => {
  try {
    profile.value = await get('api/edit-profile/')
  } catch (e) {
    console.error('Failed to load profile', e)
  }
}

const gravatarUrl = (email?: string) => {
  if (!email) return defaultAvatar
  const hash = md5(email.trim().toLowerCase())
  return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=128`
}

const avatarUrl = computed(() => {
  if (profile.value?.avatar_url) return profile.value.avatar_url
  if (profile.value?.email) return gravatarUrl(profile.value.email)
  return defaultAvatar
})

const displayName = computed(() => {
  if (!profile.value) return 'User'
  const f = profile.value.first_name?.trim()
  const l = profile.value.last_name?.trim()
  if (f || l) return [f, l].filter(Boolean).join(' ')
  return profile.value.username || 'User'
})

// Lifecycle hooks
onMounted(async () => {
  // Fetch user context FIRST to get staff status and permissions
  await userContextStore.fetchUserContext()
  console.log('User context loaded:', {
    is_staff: userContextStore.is_staff,
    is_superuser: userContextStore.is_superuser
  })
  
  // Then fetch profile
  await fetchProfile()
  
  window.addEventListener('resize', handleResize);
  document.addEventListener('click', closeSidebarOnClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('click', closeSidebarOnClickOutside);
  document.body.classList.remove('sidebar-open');
});
</script>

<template>
     <div
      v-if="auth.userProfile && auth.userProfile.is_impersonating"
      class="impersonation-banner"
    >
      <p>
        You are currently acting as <strong>{{ auth.userProfile.user?.username }}</strong>.
        All actions will be performed on their behalf.
      </p>
      <button @click="stopImpersonation">
        Return to your account ({{ auth?.realUser || 'yourself' }})
      </button>
    </div>
  <Header />
  <div class="app-container">
    <!-- ✨ Global Impersonation Banner -->
 

    <!-- Mobile Sidebar Toggle Button -->
    <button
      class="mobile-sidebar-toggle"
      @click="toggleMobileSidebar"
      @keydown.enter="toggleMobileSidebar"
      :aria-label="isMobileSidebarOpen ? 'Close sidebar' : 'Open sidebar'"
    >
      <span class="toggle-icon-container">
        <PanelLeftOpen :class="{ 'hidden': isMobileSidebarOpen }" class="menu-icon" />
        <X v-if="isMobileSidebarOpen" class="close-icon" />
      </span>
    </button>

    <!-- Sidebar -->
    <aside 
      class="sidebar w-64 sideBarBackground border-r border-neutral-200 flex flex-col custom-scrollbar"
      :class="{ 'sidebar-open': isMobileSidebarOpen }"
    >
      <div class="sidebar-header">
        <div class="container mx-auto px-4 py-4 flex items-center">
          <div class="flex items-center">
            <div 
              class="logo-avatar"
              :style="{ backgroundColor: '#f68702' }"
            >
              <span class="logo-text">go</span>
            </div>
            <h1 class="poppins-medium">HCOS</h1>
          </div>
        </div>
      </div>

      <div class="sidebar-content">
        <nav class="sidebar-menu">
          <ul>
            <li 
              v-for="item in sidebarMenuItems" 
              :key="item.id"
              :class="{ 'active': activeMenuItem === item.id }"
              @click="handleMenuItemClick(item.id)"
            >
              <component :is="item.icon" class="menu-icon" />
              <span class="menu-label">{{ item.label }}</span>
              <span v-if="item.badge" class="menu-badge">
                {{ item.badge }}
              </span>
            </li>
          </ul>
        </nav>

        <div class="sidebar-footer">
          <div class="user-profile">
            <div class="avatar-container">
              <img
                :src="avatarUrl"
                alt="User avatar"
                class="avatar-img"
              />
            </div>
            <div class="user-info">
              <span class="username">{{ displayName }}</span>
              <!-- <span class="user-role">Administrator</span> -->
            </div>
          </div>
          <button @click="navigateTo('/edit-profile')" class="settings-button" aria-label="Edit profile">
            <Settings class="settings-icon" />
          </button>
        </div>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="content-area" :class="{ 'sidebar-open': isMobileSidebarOpen }">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
/* Base Layout Styles */
.app-container {
  display: flex;
  min-height: 100vh;
  position: relative;
}

.sidebar {
  width: 280px;
  background-color: #224358;
  display: flex;
  flex-direction: column;
  transition: transform 0.3s ease;
  z-index: 1000;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  border-top-right-radius: 20px;
  border-bottom-right-radius: 20px;
  margin-top: 3%;
  margin-left: 0.5rem;
  max-height: 90vh;
  color: white;
}

.content-area {
  flex: 1;
  margin-left: 280px;
  transition: margin-left 0.3s ease;
  min-height: 100vh;
}

/* Mobile Sidebar Toggle */
.mobile-sidebar-toggle {
    display: none;
    position: fixed;
    top: 1rem;
    left: 1rem;
    z-index: 1001;
    background-color: #00000091;
    border: 1px solid #e2e8f0;
    border-radius: 0.375rem;
    padding: 0.5rem;
    cursor: pointer;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.toggle-icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 28px;

}

.close-icon {
  width: 1.5rem;
  height: 1.5rem;
  color: white;
   background-color: rgba(0, 0, 0, 0.224);
  border-radius: 0.375rem;
  padding: 0.25rem;
}

.menu-icon {
  width: 1.5rem;
  height: 1.5rem;
}

/* Sidebar Styles */
.sidebar-header {
  padding: 1rem 0;
}

.logo-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 0.75rem;
}

.logo-text {
  color: white;
  font-weight: bold;
  font-size: 1.125rem;
  padding: 0%;
  margin: 0%;
}

.poppins-medium {
  font-family: 'Poppins', sans-serif;
  font-weight: 550;
  color: white;
  font-size: 1.25rem;
  margin-left: -7%;
}

.sidebar-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 0 1rem;
}

.sidebar-menu {
  padding: 1rem 0;
  flex: 1;
}

.sidebar-menu ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar-menu li {
  padding: 0.75rem 1rem;
  margin: 0.25rem 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  border-radius: 0.375rem;
  transition: all 0.2s ease;
  position: relative;
  color: rgba(255, 255, 255, 0.8);
}

.sidebar-menu li:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
}

.sidebar-menu li.active {
  background-color: rgba(66, 153, 225, 0.2);
  color: white;
  font-weight: 500;
}

.sidebar-menu li.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background-color: #4299e1;
  border-radius: 0 4px 4px 0;
}

.menu-icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
}

.menu-label {
  flex: 1;
  font-size: 0.9375rem;
}

.menu-badge {
  background-color: #4299e1;
  color: white;
  border-radius: 9999px;
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
}

.sidebar-footer {
  padding: 1rem 0;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}

.avatar-container {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background-color: rgba(66, 153, 225, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.user-info {
  display: flex;
  flex-direction: column;
}

.username {
  font-size: 0.875rem;
  font-weight: 500;
  color: white;
}

.user-role {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
}

.settings-button {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 0.375rem;
  transition: background-color 0.2s ease;
}

.settings-button:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.settings-icon {
  width: 1.25rem;
  height: 1.25rem;
  color: rgba(255, 255, 255, 0.8);
  transition: color 0.2s ease;
}

.settings-button:hover .settings-icon {
  color: white;
}

/* Video Player Styles */
.video-player {
  position: absolute;
  top: 23%;
  left: 70%;
  transform: translate(-50%, -50%);
  width: 30%;
  height: 40%;
}

.site-header {
  text-align: center;
  margin-top: 12px;
  margin-bottom: 12px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

/* Responsive Styles */
@media (max-width: 767px) {
  .mobile-sidebar-toggle {
    display: flex !important;
  }

  .sidebar {
    transform: translateX(-100%);
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    z-index: 1000;
    margin: 0;
    border-radius: 0;
    width: 280px;
  }

  .sidebar.sidebar-open {
    transform: translateX(0);
    box-shadow: 4px 0 15px rgba(0, 0, 0, 0.5);
  }

  .content-area {
    margin-left: 0;
    width: 100%;
  }

  .content-area.sidebar-open {
    margin-left: 0;
  }

  /* Prevent body scrolling when sidebar is open */
  body.sidebar-open {
    overflow: hidden;
  }
}

@media (min-width: 768px) {
  .mobile-sidebar-toggle {
    display: none !important;
  }
}

.custom-scrollbar {
      scrollbar-width: thin;
      scrollbar-color: #f68702 #18162e;
    }
    .custom-scrollbar::-webkit-scrollbar {
      width: 8px;
      background: #18162e;
      border-radius: 8px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: linear-gradient(135deg, #f68702 40%, #ffb347 100%);
      border-radius: 8px;
      min-height: 40px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(135deg, #ffb347 0%, #f68702 100%);
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: #18162e;
      border-radius: 8px;
    }
  
.impersonation-banner {
  background-color: #e22908; /* Same purple as your button */
  color: white;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  text-align: center;
  font-size: 0.9rem;
  position: sticky;
  top: 0;
  z-index: 1000;
}
.impersonation-banner p {
  margin: 0;
}
.impersonation-banner button {
  background-color: white;
  color: #681da8;
  border: 1px solid #681da8;
  border-radius: 4px;
  padding: 6px 12px;
  cursor: pointer;
  font-weight: 600;
  white-space: nowrap;
}
</style>