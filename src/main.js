import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { initKeycloak } from '../src/services/auth'
import { createPinia } from 'pinia'
import { fetchSessionInfo } from '../src/services/auth'
import router from './router'
import { library } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import VueSweetalert2 from 'vue-sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
import TreeSelect from '@/components/TreeSelect.vue'
import Drawer from '@/components/Drawer.vue'

const app = createApp(App)
const pinia = createPinia()
import { faArrowRight, faArrowLeft, faArrowUp, faArrowDown } from '@fortawesome/free-solid-svg-icons';

// Initialize Pinia FIRST, before any store usage
app.use(pinia)
app.use(router)

// Configure other plugins
app.use(VueSweetalert2, {
  confirmButtonColor: '#41b882',
  cancelButtonColor: '#ff7674',
});

app.component('font-awesome-icon', FontAwesomeIcon)
library.add(faArrowRight, faArrowLeft, faArrowUp, faArrowDown)

app.component('TreeSelect', TreeSelect)  
app.component('Drawer', Drawer)

// Initialize Keycloak AFTER Pinia is set up
initKeycloak(async() => {
  // Now it's safe to fetch session info since Pinia is initialized
  try {
    await fetchSessionInfo()
  } catch (error) {
    console.error('Failed to fetch session info:', error)
  }
  
  // Mount the app
  app.mount('#app')
}, true)
