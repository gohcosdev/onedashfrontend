<template>
  <div class="empty-state">
    <div class="empty-icon-container">
      <div class="floating-elements">
        <div class="cloud-bg">
          <CloudIcon class="cloud-icon" />
        </div>
        <div class="floating-icon package">
          <PackageIcon />
        </div>
        <div class="floating-icon plus">
          <PlusIcon />
        </div>
      </div>
      <div class="particles">
        <div class="particle" v-for="i in 6" :key="i"></div>
      </div>
    </div>

    <div class="empty-content">
      <h3 class="empty-title">No products or services yet</h3>
      <p class="empty-description">
        Start building your digital infrastructure. Add web hosting, cloud services, 
        domains, and more to power your business forward.
      </p>

      <div class="empty-actions">
        <button class="primary-action" @click="$emit('add-product')">
          <PlusIcon class="btn-icon" />
          Add your first product
        </button>
        
        <button class="secondary-action">
          Browse catalog
          <ArrowRightIcon class="btn-icon" />
        </button>
      </div>
    </div>

    <div class="feature-cards">
      <div class="feature-card">
        <div class="feature-icon">
          <CloudIcon />
        </div>
        <h4 class="feature-title">Cloud Services</h4>
        <p class="feature-description">Scalable hosting and computing</p>
      </div>
      
      <div class="feature-card">
        <div class="feature-icon">
          <PackageIcon />
        </div>
        <h4 class="feature-title">Domain & SSL</h4>
        <p class="feature-description">Secure your online presence</p>
      </div>
      
      <div class="feature-card">
        <div class="feature-icon">
          <ServerIcon />
        </div>
        <h4 class="feature-title">VPS Hosting</h4>
        <p class="feature-description">Dedicated server resources</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import CloudIcon from '../icons/CloudIcon.vue';
import PackageIcon from '../icons/PackageIcon.vue';
import PlusIcon from '../icons/PlusIcon.vue';
import ArrowRightIcon from '../icons/ArrowRightIcon.vue';
import ServerIcon from '../icons/ServerIcon.vue';

defineEmits<{
  'add-product': [];
}>();
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 24px;
  text-align: center;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 16px;
  border: 2px dashed #e2e8f0;
  min-height: 400px;
}

.empty-icon-container {
  position: relative;
  margin-bottom: 32px;
}

.floating-elements {
  position: relative;
  width: 120px;
  height: 80px;
}

.cloud-bg {
  width: 120px;
  height: 80px;
  background: linear-gradient(135deg, #e0f2fe 0%, #b3e5fc 100%);
  border-radius: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: float 4s ease-in-out infinite;
}

.cloud-icon {
  width: 48px;
  height: 48px;
  color: #4285f4;
}

.floating-icon {
  position: absolute;
  width: 32px;
  height: 32px;
  background: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.floating-icon.package {
  top: -8px;
  right: -8px;
  animation: bounce 2s ease-in-out infinite;
}

.floating-icon.plus {
  bottom: -4px;
  left: -12px;
  animation: pulse 2s ease-in-out infinite;
  animation-delay: -1s;
}

.floating-icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.package :deep(svg) {
  color: #4285f4;
}

.plus :deep(svg) {
  color: #22c55e;
}

.particles {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #4285f4;
  border-radius: 50%;
  opacity: 0;
  animation: particleFloat 6s ease-in-out infinite;
}

.particle:nth-child(1) { top: 10%; left: 20%; animation-delay: 0s; }
.particle:nth-child(2) { top: 20%; right: 10%; animation-delay: -1s; }
.particle:nth-child(3) { bottom: 30%; left: 10%; animation-delay: -2s; }
.particle:nth-child(4) { bottom: 20%; right: 20%; animation-delay: -3s; }
.particle:nth-child(5) { top: 50%; left: 0%; animation-delay: -4s; }
.particle:nth-child(6) { top: 60%; right: 0%; animation-delay: -5s; }

.empty-content {
  max-width: 480px;
  margin-bottom: 48px;
}

.empty-title {
  font-size: 28px;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 16px 0;
  line-height: 1.3;
}

.empty-description {
  font-size: 16px;
  color: #64748b;
  line-height: 1.6;
  margin: 0 0 32px 0;
}

.empty-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

@media (min-width: 640px) {
  .empty-actions {
    flex-direction: row;
    justify-content: center;
  }
}

.primary-action {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  background: linear-gradient(135deg, #4285f4 0%, #3367d6 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

.primary-action:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(66, 133, 244, 0.4);
}

.secondary-action {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  background: white;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.secondary-action:hover {
  background-color: #f8fafc;
  border-color: #cbd5e1;
  transform: translateY(-1px);
}

.btn-icon {
  width: 18px;
  height: 18px;
}

.primary-action .btn-icon {
  margin-right: 8px;
}

.secondary-action .btn-icon {
  margin-left: 8px;
}

.feature-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
  max-width: 600px;
  width: 100%;
}

.feature-card {
  text-align: center;
  padding: 20px 16px;
}

.feature-icon {
  width: 48px;
  height: 48px;
  background: white;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.feature-icon :deep(svg) {
  width: 24px;
  height: 24px;
  color: #4285f4;
}

.feature-title {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 4px 0;
}

.feature-description {
  font-size: 13px;
  color: #64748b;
  margin: 0;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-8px);
  }
}

@keyframes bounce {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-4px);
  }
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.8;
  }
}

@keyframes particleFloat {
  0%, 100% {
    opacity: 0;
    transform: translateY(0px);
  }
  50% {
    opacity: 0.6;
    transform: translateY(-20px);
  }
}
</style>