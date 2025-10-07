<template>
  <div class="min-h-screen bg-gray-50 py-10">
    <div class="max-w-4xl mx-auto">
      <!-- Header -->
      <div class="bg-white rounded-lg shadow-sm border border-gray-200 mb-6 p-6">
        <h1></h1>
        <p class="text-gray-600">Manage your account profile and preferences</p>
      </div>

      <form @submit.prevent="saveProfile" class="space-y-6" enctype="multipart/form-data">
        <!-- Profile Photo -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-4">Profile Photo</h2>
          <div class="flex items-center space-x-6">
            <div class="relative">
            <img
              :src="getAvatarUrl"
              alt="User avatar"
              class="w-24 h-24 rounded-full object-cover"
            />
              <button 
                type="button"
                @click="triggerFileUpload"
                class="absolute bottom-0 right-0 bg-google-blue-600 text-white rounded-full p-2 hover:bg-google-blue-700 transition-colors shadow-lg"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </button>
            </div>
            <div>
              <button 
                type="button"
                @click="triggerFileUpload"
                class="bg-google-blue-50 text-google-blue-600 px-4 py-2 rounded-md text-sm font-medium hover:bg-google-blue-100 transition-colors border border-google-blue-200"
              >
                Change photo
              </button>
              <p class="text-sm text-gray-500 mt-1">JPG, GIF or PNG. Max size of 2MB</p>
            </div>
          </div>
          <input 
            ref="fileInput"
            type="file" 
            @change="handleFileUpload"
            accept="image/*"
            class="hidden"
          >
        </div>

        <!-- Personal Information -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-6">Personal Information</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label for="firstName" class="block text-sm font-medium text-gray-700 mb-2">First name</label>
              <input 
                id="firstName"
                v-model="profileData.first_name"
                type="text"
                class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500"
                :class="{ 'border-red-300': errors.first_name }"
              >
              <p v-if="errors.first_name" class="text-red-500 text-sm mt-1">{{ errors.first_name }}</p>
            </div>
            <div>
              <label for="lastName" class="block text-sm font-medium text-gray-700 mb-2">Last name</label>
              <input 
                id="lastName"
                v-model="profileData.last_name"
                type="text"
                class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500"
                :class="{ 'border-red-300': errors.last_name }"
              >
              <p v-if="errors.last_name" class="text-red-500 text-sm mt-1">{{ errors.last_name }}</p>
            </div>
            <div>
              <label for="email" class="block text-sm font-medium text-gray-700 mb-2">Email address</label>
              <input 
                id="email"
                v-model="profileData.email"
                type="email"
                class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500"
                :class="{ 'border-red-300': errors.email }"
              >
              <p v-if="errors.email" class="text-red-500 text-sm mt-1">{{ errors.email }}</p>
            </div>
            <div>
              <label for="phone" class="block text-sm font-medium text-gray-700 mb-2">Phone number</label>
              <input 
                id="phone"
                v-model="profileData.phone"
                type="tel"
                class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500"
              >
            </div>
          </div>
        </div>

        <!-- Professional Information -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-6">Professional Information</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label for="jobTitle" class="block text-sm font-medium text-gray-700 mb-2">Job title</label>
           <input id="jobTitle" v-model="profileData.job_title" type="text">
            </div>
            <div>
              <label for="company" class="block text-sm font-medium text-gray-700 mb-2">Company</label>
              <input id="company" v-model="profileData.company" type="text" class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500">
            </div>
            <div class="md:col-span-2">
              <label for="department" class="block text-sm font-medium text-gray-700 mb-2">Department</label>
              <select id="department" v-model="profileData.department" class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500">
                <option value="">Select a department</option>
                <option value="engineering">Engineering</option>
                <option value="product">Product</option>
                <option value="design">Design</option>
                <option value="marketing">Marketing</option>
                <option value="sales">Sales</option>
                <option value="hr">Human Resources</option>
                <option value="finance">Finance</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Bio -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-6">About</h2>
          <textarea id="bio" v-model="profileData.bio" rows="4" class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500 resize-none" placeholder="Tell us about yourself..."></textarea>
          <p class="text-sm text-gray-500 mt-1">{{ profileData.bio?.length || 0 }}/500 characters</p>
        </div>

        <!-- Location & Timezone -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-6">Location & Time Zone</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label for="location" class="block text-sm font-medium text-gray-700 mb-2">Location</label>
              <input id="location" v-model="profileData.location" type="text" placeholder="e.g. San Francisco, CA" class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500">
            </div>
            <div>
              <label for="timezone" class="block text-sm font-medium text-gray-700 mb-2">Time zone</label>
              <select id="timezone" v-model="profileData.timezone" class="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-2 focus:ring-google-blue-500">
                <option value="">Select time zone</option>
                <option value="PST">Pacific Standard Time (PST)</option>
                <option value="MST">Mountain Standard Time (MST)</option>
                <option value="CST">Central Standard Time (CST)</option>
                <option value="EST">Eastern Standard Time (EST)</option>
                <option value="GMT">Greenwich Mean Time (GMT)</option>
                <option value="CET">Central European Time (CET)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div class="flex flex-col sm:flex-row gap-3 sm:justify-end">
            <button type="button" @click="cancelChanges" class="px-6 py-2 border rounded-md text-sm font-medium hover:bg-gray-50">Cancel</button>
            <button type="submit" :disabled="isSaving" class="px-6 py-2 bg-google-blue-600 text-white rounded-md text-sm font-medium hover:bg-google-blue-700 disabled:opacity-50">
              <span v-if="isSaving" class="flex items-center">
                <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
              <span v-else>Save Changes</span>
            </button>
          </div>
        </div>
      </form>

      <!-- Success -->
      <div v-if="showSuccess" class="fixed bottom-4 right-4 bg-green-50 border border-green-200 rounded-md p-4 shadow-lg">
        <div class="flex items-center">
          <svg class="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          <p class="ml-3 text-sm font-medium text-green-800">Profile updated successfully!</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { get, put } from '@/services/api'
import { userID } from "@/services/auth"
import md5 from 'crypto-js/md5'
import defaultAvatar from '@/icons/default-avatar.png'
// --- State ---
const fileInput = ref<HTMLInputElement | null>(null)
const profileData = reactive({
  id: null,
  username: "",
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  job_title: "",
  company: "",
  department: "",
  bio: "",
  location: "",
  timezone: "",
  avatar: null,
  avatar_url: null,
})
const originalData = ref<Record<string, any>>({})
const errors = reactive<Record<string, string>>({})
const isSaving = ref(false)
const showSuccess = ref(false)
const avatarFile = ref<File | null>(null) // actual file for upload
const previewAvatar = ref<string | null>(null) // base64 preview

// --- Lifecycle ---
onMounted(async () => {
try {
    const data = await get('api/edit-profile/')
    Object.assign(profileData, data)
    originalData.value = { ...data }
  } catch (error) {
    console.error('Error fetching profile data:', error)
  }
})

// --- Validation ---
const validateForm = (): boolean => {
  const newErrors: Record<string, string> = {}
  if (!profileData.first_name?.trim()) newErrors.first_name = 'First name is required'
  if (!profileData.last_name?.trim()) newErrors.last_name = 'Last name is required'
  if (!profileData.email?.trim()) {
    newErrors.email = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) {
    newErrors.email = 'Please enter a valid email address'
  }
  Object.assign(errors, newErrors)
  Object.keys(errors).forEach(key => { if (!(key in newErrors)) delete errors[key] })
  return Object.keys(newErrors).length === 0
}

// --- Save Profile ---
const saveProfile = async () => {
  if (!validateForm()) return
  isSaving.value = true

  try {
    let updatedData

    if (avatarFile.value) {
      const formData = new FormData()
      for (const [key, value] of Object.entries(profileData)) {
        if (['avatar', 'avatar_url'].includes(key)) continue
        if (value !== undefined && value !== null) {
          formData.append(key, value as string)
        }
      }
      formData.append("avatar", avatarFile.value)
      formData.append("user_id", userID())
      // Pass options as an object!
      updatedData = await put('api/edit-profile/', formData, { requiresAuth: true })
    } else {
      // Remove avatar and avatar_url from payload if not uploading a new file
      const payload = { ...profileData }
      delete payload.avatar
      delete payload.avatar_url
      updatedData = await put('api/edit-profile/', payload, { requiresAuth: true })
    }

    Object.assign(profileData, updatedData)
    originalData.value = { ...updatedData }
    showSuccess.value = true
    avatarFile.value = null
    previewAvatar.value = null
    setTimeout(() => (showSuccess.value = false), 3000)
  } catch (error) {
    console.error('Error saving profile:', error)
  } finally {
    isSaving.value = false
  }
}

// --- Cancel ---
const cancelChanges = () => {
  Object.assign(profileData, originalData.value)
  Object.keys(errors).forEach(key => delete errors[key])
  avatarFile.value = null
  previewAvatar.value = null
}

// --- Avatar Upload ---
const triggerFileUpload = () => fileInput.value?.click()

const handleFileUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    avatarFile.value = file
    const reader = new FileReader()
    reader.onload = e => { previewAvatar.value = e.target?.result as string }
    reader.readAsDataURL(file)
  }
}

// --- Avatar URL Logic ---
const getGravatarUrl = (email?: string) => {
  if (!email) return '/default-gravatar.jpg'
  const hash = md5(email.trim().toLowerCase())
  return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=128`
}

const getAvatarUrl = computed(() => {
  if (previewAvatar.value) return previewAvatar.value // unsaved preview
  if (profileData.avatar_url) return profileData.avatar_url // from backend
  if (profileData.email) return getGravatarUrl(profileData.email)
  return defaultAvatar
})
</script>

<style scoped>
/* Custom scrollbar for textareas */
textarea::-webkit-scrollbar {
  width: 6px;
}

textarea::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

textarea::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

textarea::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
button {
  background-color: black !important;
  color: white !important
}
</style>