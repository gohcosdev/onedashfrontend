<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router'
import videoSrc from '@/assets/cloudLogo.mp4'
const router = useRouter()
const route = useRoute()
//const backgroundColor = '#f68702'
const navigationItems = [
  { name: 'Dashboard', path: '/', icon: 'i-dashboard' },
  { name: 'Resources', path: '/resources', icon: 'i-resources' },
  { name: 'Hosting Services', path: '/hosting', icon: 'i-hosting' },
  { name: 'Domains', path: '/domains', icon: 'i-domains' },
  { name: 'Support Tickets', path: '/support', icon: 'i-support' },
  { name: 'Invoices', path: '/invoices', icon: 'i-invoices' },
  { name: 'Domain Registration', path: '/domain-register', icon: 'i-test' } // Example additional item
]

const isActive = (path: string) => {
  return route.path === path
}

const navigate = (path: string) => {
  if (path === path){
    router.push(path).catch(err => {
      if (err.name !== 'NavigationDuplicated') {
        console.error(err);
      }
    });
    return;
  }
  router.push(path).catch(err => {
    if (err.name !== 'NavigationDuplicated') {
      console.error(err);
    }
  });
};

const totalFrames = 69; // Updated to 69 frames
const currentFrameIndex = ref(1); // Start from video1.png
const loopCount = ref(0); // Track how many times we've looped
const maxLoops = 1; // Loop from video1 to video69 two times (total 3 runs: initial + 2 loops)
let intervalId = null;
const frameDuration = 80; // milliseconds (e.g., 50ms = 20 frames per second)
const animationFinished = ref(false); // New reactive variable to track animation status

// Optional: Adjust image styling
const imageStyle = {
  maxWidth: '100%',
  height: 'auto',
  display: 'block', // Prevents extra space below the image
};

// Computed property for the current image source
const currentFrameSrc = computed(() => {
  // Use `new URL` for dynamic imports with Vite
  return new URL(`../../assets/videoFrames/video${currentFrameIndex.value}.png`, import.meta.url).href;
});

// Function to advance the frame
const nextFrame = () => {
  if (animationFinished.value) {
    // If animation has finished, just return and do nothing
    return;
  }

  // Increment current frame index
  currentFrameIndex.value++;

  // Check if we've reached the end of the current sequence
  if (currentFrameIndex.value > totalFrames) {
    // We've completed one full pass (1 to 69)
    loopCount.value++; // Increment the loop counter

    // Check if we have completed all desired loops (initial run + maxLoops)
    // For `maxLoops = 2`, it means it runs once, then loops twice more.
    // So `loopCount` will go 1 (after first run), 2 (after second run), 3 (after third run).
    // We want to stop *after* the third run completes (when loopCount becomes 3)
    if (loopCount.value > maxLoops) {
      clearInterval(intervalId); // Stop the interval
      intervalId = null; // Clear the interval ID
      animationFinished.value = true; // Set flag to true
      currentFrameIndex.value = totalFrames; // Ensure it stays on the last frame
      console.log('Animation finished and held on final frame.');
      return; // Exit function, as animation is done
    } else {
      // If not all loops completed, reset to the first frame for the next loop
      currentFrameIndex.value = 1;
    }
  }
};










onMounted(() => {
  // Start the interval. It will run until explicitly cleared.
  intervalId = setInterval(nextFrame, frameDuration);
});

// Clear the interval when the component is unmounted to prevent memory leaks
onUnmounted(() => {
  if (intervalId) { // Only clear if it's active
    clearInterval(intervalId);
  }
});

// Optional: Handle image load (useful if images are large and loading takes time)
const handleImageLoad = () => {
  // You could potentially start the animation here after the first image loads,
  // or pre-load all images for a smoother experience.
};
</script>

<template>
  <aside class="w-64 sideBarBackground border-r border-neutral-200 flex flex-col custom-scrollbar">
    <div class="p-4 border-b border-neutral-200">
      <div class="flex items-center">
        <div class="h-20 w-20  rounded-md flex items-center justify-center font-bold mr-3">

       <!-- Video Logo-->

       <!-- Video Logo-->

  <div class="video-player">
    <img
      :src="currentFrameSrc"
      alt="Video Frame"
      :style="imageStyle"
      @load="handleImageLoad"
    />
  </div>

        </div>
             <div class="container mx-auto px-4 py-4 flex items-center">
        <div class="flex items-center">
          <div 
            class="w-10 h-10 rounded-full mr-3 flex items-center justify-center"
            :style="{ backgroundColor: '#f68702' }"
          >
            <span class="text-white font-bold">G</span>
          </div>
          <h1 class="poppins-medium">Go HCOS </h1>
        </div>
  
      </div>
      </div>
    </div>
    
    <nav class="flex-1 p-4">
      <ul class="space-y-2">
        <li v-for="item in navigationItems" :key="item.name">
          <a 
            href="#" 
            @click.prevent="navigate(item.path)"
            :class="[
              'flex items-center px-4 py-2 text-sm rounded-md transition-all duration-150',
              isActive(item.path) 
                ? 'bg-primary-50 text-primary-600 font-medium' 
                : 'text-white hover:bg-black'
            ]"
          >
            <span 
              :class="[
                'w-5 h-5 mr-3',
                isActive(item.path) ? 'text-primary-500' : 'text-white'
              ]"
            >
              <!-- Dashboard Icon -->
              <svg v-if="item.icon === 'i-dashboard'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
              
              <!-- Resources Icon -->
              <svg v-if="item.icon === 'i-resources'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path fill-rule="evenodd" d="M1.5 5.625c0-1.036.84-1.875 1.875-1.875h17.25c1.035 0 1.875.84 1.875 1.875v12.75c0 1.035-.84 1.875-1.875 1.875H3.375A1.875 1.875 0 011.5 18.375V5.625zM21 9.375A.375.375 0 0020.625 9h-7.5a.375.375 0 00-.375.375v1.5c0 .207.168.375.375.375h7.5a.375.375 0 00.375-.375v-1.5zm0 3.75a.375.375 0 00-.375-.375h-7.5a.375.375 0 00-.375.375v1.5c0 .207.168.375.375.375h7.5a.375.375 0 00.375-.375v-1.5zm0 3.75a.375.375 0 00-.375-.375h-7.5a.375.375 0 00-.375.375v1.5c0 .207.168.375.375.375h7.5a.375.375 0 00.375-.375v-1.5zM10.875 18.75a.375.375 0 00.375-.375v-1.5a.375.375 0 00-.375-.375h-7.5a.375.375 0 00-.375.375v1.5c0 .207.168.375.375.375h7.5zM3.375 15h7.5a.375.375 0 00.375-.375v-1.5a.375.375 0 00-.375-.375h-7.5a.375.375 0 00-.375.375v1.5c0 .207.168.375.375.375zm0-3.75h7.5a.375.375 0 00.375-.375v-1.5A.375.375 0 0010.875 9h-7.5A.375.375 0 003 9.375v1.5c0 .207.168.375.375.375z" clip-rule="evenodd" />
              </svg>
              
              <!-- Hosting Icon -->
              <svg v-if="item.icon === 'i-hosting'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path d="M5.507 4.048A3 3 0 017.785 3h8.43a3 3 0 012.278 1.048l1.722 2.008A4.533 4.533 0 0019.5 6h-15c-.243 0-.482.02-.715.058l1.722-2.01z" />
                <path fill-rule="evenodd" d="M1.5 10.5a3 3 0 013-3h15a3 3 0 110 6h-15a3 3 0 01-3-3zm15 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm2.25.75a.75.75 0 100-1.5.75.75 0 000 1.5zM4.5 15a3 3 0 100 6h15a3 3 0 100-6h-15zm11.25 3.75a.75.75 0 100-1.5.75.75 0 000 1.5zM19.5 18a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" clip-rule="evenodd" />
              </svg>
              
              <!-- Domains Icon -->
              <svg v-if="item.icon === 'i-domains'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path d="M21.721 12.752a9.711 9.711 0 00-.945-5.003 12.754 12.754 0 01-4.339 2.708 18.991 18.991 0 01-.214 4.772 17.165 17.165 0 005.498-2.477zM14.634 15.55a17.324 17.324 0 00.332-4.647c-.952.227-1.945.347-2.966.347-1.021 0-2.014-.12-2.966-.347a17.515 17.515 0 00.332 4.647 17.385 17.385 0 005.268 0zM9.772 17.119a18.963 18.963 0 004.456 0A17.182 17.182 0 0112 21.724a17.18 17.18 0 01-2.228-4.605zM7.777 15.23a18.87 18.87 0 01-.214-4.774 12.753 12.753 0 01-4.34-2.708 9.711 9.711 0 00-.944 5.004 17.165 17.165 0 005.498 2.477zM21.356 14.752a9.765 9.765 0 01-7.478 6.817 18.64 18.64 0 001.988-4.718 18.627 18.627 0 005.49-2.098zM2.644 14.752c1.682.971 3.53 1.688 5.49 2.099a18.64 18.64 0 001.988 4.718 9.765 9.765 0 01-7.478-6.816zM13.878 2.43a9.755 9.755 0 016.116 3.986 11.267 11.267 0 01-3.746 2.504 18.63 18.63 0 00-2.37-6.49zM12 2.276a17.152 17.152 0 012.805 7.121c-.897.23-1.837.353-2.805.353-.968 0-1.908-.122-2.805-.353A17.151 17.151 0 0112 2.276zM10.122 2.43a18.629 18.629 0 00-2.37 6.49 11.266 11.266 0 01-3.746-2.504 9.754 9.754 0 016.116-3.985z" />
              </svg>
              
              <!-- Support Icon -->
              <svg v-if="item.icon === 'i-support'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path fill-rule="evenodd" d="M4.848 2.771A49.144 49.144 0 0112 2.25c2.43 0 4.817.178 7.152.52 1.978.292 3.348 2.024 3.348 3.97v6.02c0 1.946-1.37 3.678-3.348 3.97a48.901 48.901 0 01-3.476.383.39.39 0 00-.297.17l-2.755 4.133a.75.75 0 01-1.248 0l-2.755-4.133a.39.39 0 00-.297-.17 48.9 48.9 0 01-3.476-.384c-1.978-.29-3.348-2.024-3.348-3.97V6.741c0-1.946 1.37-3.68 3.348-3.97zM6.75 8.25a.75.75 0 01.75-.75h9a.75.75 0 010 1.5h-9a.75.75 0 01-.75-.75zm.75 2.25a.75.75 0 000 1.5H12a.75.75 0 000-1.5H7.5z" clip-rule="evenodd" />
              </svg>
              
              <!-- Invoices Icon -->
              <svg v-if="item.icon === 'i-invoices'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path d="M12 7.5a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5z" />
                <path fill-rule="evenodd" d="M1.5 4.875C1.5 3.839 2.34 3 3.375 3h17.25c1.035 0 1.875.84 1.875 1.875v9.75c0 1.036-.84 1.875-1.875 1.875H3.375A1.875 1.875 0 011.5 14.625v-9.75zM8.25 9.75a3.75 3.75 0 117.5 0 3.75 3.75 0 01-7.5 0zM18.75 9a.75.75 0 00-.75.75v.008c0 .414.336.75.75.75h.008a.75.75 0 00.75-.75V9.75a.75.75 0 00-.75-.75h-.008zM4.5 9.75A.75.75 0 015.25 9h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H5.25a.75.75 0 01-.75-.75V9.75z" clip-rule="evenodd" />
                <path d="M2.25 18a.75.75 0 000 1.5c5.4 0 10.63.722 15.6 2.075 1.19.324 2.4-.558 2.4-1.82V18.75a.75.75 0 00-.75-.75H2.25z" />
              </svg>

              <!-- Test Icon -->
              <svg v-if="item.icon === 'i-test'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                <path d="M12 2.25a9.75 9.75 0 100 19.5 9.75 9.75 0 000-19.5zm0 1.5a8.25 8.25 0 110 16.5A8.25 8.25 0 0112 3.75z" />
                <path fill-rule="evenodd" d="M11.25 7.875a1.125 1.125 0 112.25 0v4.5a1.125 1.125 0 01-2.25 0v-4.5zM12 15a1.125 1.125 0 100-2.25A1.125 1.125 0 0012 15z" clip-rule="evenodd" />
              </svg>

            </span>
            {{ item.name }}
          </a>
        </li>
      </ul>
    </nav>
    
    <div class="p-4 border-t border-neutral-200">
      <div class="bg-neutral-50 rounded-md p-3 flex items-center">
        <div class="w-10 h-10 rounded-full bg-neutral-200 flex items-center justify-center mr-3">
          <span class="text-neutral-600 font-medium">JD</span>
        </div>
        <div>
          <p class="text-sm font-medium text-neutral-900">John Doe</p>
          <p class="text-xs text-neutral-500">john@example.com</p>
        </div>
      </div>
    </div>
  </aside>
</template>


<style scoped>


  .sideBarBackground {
    background-color: #08071f;
    border-top-left-radius: 20px;
    border-bottom-left-radius: 20px;
    margin-top: 3%;
    margin-left: 0.5rem;
    max-height: 90vh;
    max-width: 12%;
    overflow-y: auto;
  }

  /* Custom Scrollbar for Sidebar - Only on small screens */
  @media (max-width: 1024px) {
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
  }

 .brand {
  margin-left: -15px !important;
 } 
</style>