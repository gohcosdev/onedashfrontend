// //import { RouteRecordRaw } from 'vue-router'
 import DomainRegisterComponent from '../views/DomainRegisterComponent.vue'
 import Dashboard from '../views/Dashboard.vue'
 import { createRouter, createWebHistory } from 'vue-router'
 import StaffDashBoard from '../components/Dashboard.vue';
 import ProductsAndServicesManager from '@/components/admin/components/ProductsAndServicesManager.vue';
// import ResourceManager from '../views/ResourceManager.vue'
import SupportTickets from '../views/SupportTickets.vue'
import ProductsAndServices from '../views/HostingServices.vue';
import InvoiceList from '../views/InvoiceList.vue';
// import Invoices from '../views/Invoices.vue'
// import HostingServices from '../views/HostingServices.vue'
import Checkout from '../views/Checkout/Checkout.vue'
// import DomainRegisterComponent from '../views/DomainRegisterComponent.vue'
 import Pricing from '../views/Pricing.vue'
// import CheckoutSuccess from '../views/CheckoutSuccess.vue'
// import CheckoutCancel from '../views/CheckoutCancel.vue'
import Domains from '../views/Domains.vue'
// import SimpleTest from '../views/SimpleTest.vue'
// import { createRouter, createWebHistory } from 'vue-router'
// import customCheckout from '../views/customCheckout.vue'
// import SrReturn from '../views/SrReturn.vue'
// import InvoiceList from '@/views/InvoiceList.vue'
import InvoiceDetail from '@/views/InvoiceDetail.vue'
import InvoiceDetailModern from '@/views/InvoiceDetailModern.vue'
// import ChatCustomer from '@/views/ChatCustomer.vue'
import ResourceManager from '@/views/ResourceManager.vue'
import AdminDesk from '@/views/AdminDesk.vue'
import DevView from '@/views/DevView.vue'
import Cart from '@/components/Cart.vue'
import EditCart from '@/views/EditCart.vue'
import EditProfile from '../views/EditProfile.vue';
import UserManagement from '@/components/UserManagement.vue';
import { useShoppingCartStore } from '@/store/shoppingCart';
import kbHome from '@/components/admin/views/HomeView.vue';
import StaffChat from '@/components/chat/Dashboard.vue';
import Activity from '@/views/Activity.vue'
const routes = [

     {
    path: '/',
    name: 'Home',
    component: Dashboard
  },

    {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard
  },

      {
    path: '/edit-profile',
    name: 'EditProfile',
    component: EditProfile
  },

       {
    path: '/user-management',
    name: 'UserManagement',
    component: UserManagement
  },
    {
    path: '/domain-register',
    name: 'DomainRegister',
    component: DomainRegisterComponent
  },
    {
    path: '/users',
    name: 'StaffDashboard',
    component: StaffDashBoard
  },

      {
    path: '/knowledge-base',
    name: 'KnowledgeBase',
    component: kbHome
  },

      {
    path: '/cart',
    name: 'cart',
    component: Cart
  },



        {
    path: '/support/tickets/:id',
    name: 'SupportT',
    component: SupportTickets
  },
        {
    path: '/tickets',
    name: 'SupportTickets',
    component: SupportTickets
  },

        {
    path: '/products',
    name: 'ProductsAndServices',
    component: ProductsAndServices
  },
        {
    path: '/hosting/:id',
    name: 'ServiceDetail',
    component: ProductsAndServicesManager,
    props: true
  },


        {
    path: '/invoices',
    name: 'Invoicing',
    component: InvoiceList
  },

        {
    path: '/add-services',
    name: 'Pricing',
    component: Pricing
  },
  {
    path: '/checkout',
    name: 'Checkout',
    component: Checkout
  },

  {
    path: '/edit-cart',
    name: 'EditCart',
    component: EditCart
  },

    {
      path: '/invoice/:number',
      name: 'invoice-detail',
      component: InvoiceDetailModern,
      props: true,
    },
    {
      path: '/resource-manager',
      name: 'ResourceManager',
      component: ResourceManager

    
    },
    {
    path: '/domains',
    name: 'Domains',
    component: Domains
  },
    {
      path: '/dev-utilities',
    name: 'DevUtilities',
    component: DevView
  },

    {
    path: '/helpdesk-portal',
    name: 'adminhelpdesk',
    component: AdminDesk
  },
    {
      path: '/staff-chat',
      name: 'staffchats',
      component: StaffChat
    },

      {
    path: '/activity',
    name: 'Activity',
    component: Activity,
    meta: { requiresAuth: true }
  }

]
 

const router = createRouter({
  history: createWebHistory(),
  routes
})

// // Add navigation guard to fetch cart on specific routes
// router.beforeEach(async (to, from, next) => {
//   const routesThatNeedCart = [
//     '/domain-register',
//     '/checkout', 
//     '/add-services',
//     '/dashboard'
//   ];
  
  // Check if the current route needs cart data
//   if (routesThatNeedCart.includes(to.path)) {
//     try {
//       // Dynamic import to avoid circular dependencies and module resolution issues
//       const shoppingCartModule = await import('../store/shoppingCart.js');
//       const { useShoppingCartStore } = shoppingCartModule;
//       const cartStore = useShoppingCartStore() as any; // Type assertion to handle TS issues
      
//       // Fetch cart data before proceeding to the route
//       if (cartStore && cartStore._updateCartNextStep) {
//         await cartStore._updateCartNextStep();
//         console.log(`Cart fetched for route: ${to.path}`);
  
//       } else {
//         console.warn('_updateCartNextStep method not available on cart store');
//       }
//     } catch (error) {
//       console.error(`Failed to fetch cart for route ${to.path}:`, error);
//       // Don't block navigation even if cart fetch fails
//     }
//   }
  
//   // Always call next() to proceed with navigation
//   next();
// });

export default router