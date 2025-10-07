<template>
  <div class="activity-page">
    <ActivityLogsTimeline />
  </div>
</template>

<script setup lang="ts">
import ActivityLogsTimeline from '@/components/client/ActivityLogsTimeline.vue'
</script>

<style scoped>
.activity-page {
  min-height: 100vh;
  background: #f9fafb;
}
</style>
