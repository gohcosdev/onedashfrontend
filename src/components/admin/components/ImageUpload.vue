<template>
  <div>
    <div class="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
      <div v-if="images.length === 0">
        <svg class="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="mt-4">
          <label for="file-upload" class="cursor-pointer">
            <span class="mt-2 block text-sm font-medium text-gray-900">Upload product images</span>
            <span class="mt-1 block text-sm text-gray-500">PNG, JPG, GIF up to 10MB each</span>
            <input
              id="file-upload"
              name="file-upload"
              type="file"
              class="sr-only"
              multiple
              accept="image/*"
              @change="handleFileUpload"
            />
          </label>
        </div>
      </div>
    </div>

    <!-- Image Previews -->
    <div v-if="images.length > 0" class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <div v-for="(image, index) in images" :key="index" class="relative">
        <div class="aspect-square rounded-lg overflow-hidden bg-gray-100">
          <img
            :src="image.preview"
            :alt="`Product image ${index + 1}`"
            class="w-full h-full object-cover"
          />
        </div>
        <button
          type="button"
          @click="removeImage(index)"
          class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
        >
          ×
        </button>
        <div v-if="index === 0" class="absolute bottom-2 left-2 bg-primary-600 text-white px-2 py-1 rounded text-xs">
          Primary
        </div>
      </div>
      
      <!-- Add more images button -->
      <div class="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center hover:border-gray-400 transition-colors">
        <label for="additional-files" class="cursor-pointer text-center">
          <svg class="mx-auto h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span class="mt-1 block text-xs text-gray-500">Add more</span>
          <input
            id="additional-files"
            type="file"
            class="sr-only"
            multiple
            accept="image/*"
            @change="handleFileUpload"
          />
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface ImageWithPreview {
  file: File
  preview: string
}

const images = ref<ImageWithPreview[]>([])

const emit = defineEmits<{
  imagesUpdated: [images: File[]]
}>()

function handleFileUpload(event: Event) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])
  
  files.forEach(file => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        images.value.push({
          file,
          preview: e.target?.result as string
        })
        emitImages()
      }
      reader.readAsDataURL(file)
    }
  })
  
  // Reset input
  target.value = ''
}

function removeImage(index: number) {
  images.value.splice(index, 1)
  emitImages()
}

function emitImages() {
  emit('imagesUpdated', images.value.map(img => img.file))
}
</script>