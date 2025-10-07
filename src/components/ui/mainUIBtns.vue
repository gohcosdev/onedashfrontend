<template>
  <button
    :class="buttonClasses"
    :disabled="disabled"
    v-bind="$attrs"
    @click="shouldNavigate(to)"
  >
    <slot></slot>
  </button>
</template>

<script setup>
import { computed } from 'vue';
import { navigateTo } from '@/services/navigate';
// Define component props with defaults
const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'secondary','amazon','main-ui','standard','checkout','danger'].includes(value),
  },
  to: {
    type: String,
    default: undefined,
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  pill: {
    type: Boolean,
    default: false,
  },
  block: {
    type: Boolean,
    default: false,
  }
});

// Compute the dynamic classes for the button
const buttonClasses = computed(() => [
  'hcos-button',
  `variant-${props.variant}`,
  `size-${props.size}`,
  { 
    'is-pill': props.pill,
    'is-block': props.block
  },
]);

const shouldNavigate = (to) => {
  if (to) {
    navigateTo(to);
  }
};

</script>

<style scoped>
/* --- CSS Variables for Easy Theming --- */
.hcos-button {
  /* Primary 'Gold' Button Colors */
  --amz-color-primary-bg-start: #f7dfa5;
  --amz-color-primary-bg-end: #f0c14b;
  --amz-color-primary-border: #a88734 #9c7e31 #846a29;
  --amz-color-primary-text: #111;
  --amz-color-primary-shadow: rgba(0, 0, 0, 0.1);

  /* Primary Hover Colors */
  --amz-color-primary-hover-bg-start: #f5d78e;
  --amz-color-primary-hover-bg-end: #eeb933;

  /* Secondary 'Light' Button Colors */
  --amz-color-secondary-bg-start: #f5f5f5;
  --amz-color-secondary-bg-end: #e7e7e7;
  --amz-color-secondary-border: #adb1b8 #a2a6ac #8d9096;
  --amz-color-secondary-text: #111;

  /* Secondary Hover Colors */
  --amz-color-secondary-hover-bg-start: #f3f3f3;
  --amz-color-secondary-hover-bg-end: #dadada;
  
  /* Shared Styles */
  --amz-border-radius: 8px;
  --amz-font-family: "Amazon Ember", Arial, sans-serif;
}

/* --- Base Button Styles --- */
.hcos-button {
  display: inline-block;
  padding: 0;
  margin: 0;
  border-width: 1px;
  border-style: solid;
  border-radius: var(--amz-border-radius);
  font-family: var(--amz-font-family);
  font-weight: 400;
  text-align: center;
  vertical-align: middle;
  cursor: pointer;
  user-select: none;
  text-decoration: none;
  white-space: nowrap;
  box-shadow: 0 1px 2px var(--amz-color-primary-shadow);
  transition: all 0.1s linear;
}

/* --- Variant Styles --- */
.variant-primary {
  background: linear-gradient(to bottom, var(--amz-color-primary-bg-start), var(--amz-color-primary-bg-end));
  border-color: var(--amz-color-primary-border);
  color: var(--amz-color-primary-text);
}
.variant-primary:hover {
  background: linear-gradient(to bottom, var(--amz-color-primary-hover-bg-start), var(--amz-color-primary-hover-bg-end));
}

.variant-secondary {
  background: linear-gradient(to bottom, var(--amz-color-secondary-bg-start), var(--amz-color-secondary-bg-end));
  border-color: var(--amz-color-secondary-border);
  color: var(--amz-color-secondary-text);
}
.variant-secondary:hover {
  background: linear-gradient(to bottom, var(--amz-color-secondary-hover-bg-start), var(--amz-color-secondary-hover-bg-end));
}

.variant-amazon {
  background: linear-gradient(to bottom, #f7f7f7, #f0c14b);
  border-color: #a88734 #9c7e31 #846a29;
  color: #111;
}
.variant-amazon:hover {
  background: linear-gradient(to bottom, #f5d78e, #eeb933);
}

.variant-main-ui {
  background: transparent;
  border-color: #adb1b8 #a2a6ac #050e21;
  color: rgba(6, 8, 75, 0.664)
}

.variant-danger {
  background: red;
  border-color: #adb1b8 #a2a6ac #050e21;
  color: white;
  border-radius: 8px;
}
.variant-main-ui:hover {
  background: linear-gradient(to bottom, #f3f3f3, #dadada);
}


.variant-checkout {
  background: #4305b4;;
  border-color: #adb1b8 #a2a6ac #050e21;
  color: white;
}
.variant-checkout:hover {
  background: transparent;
  border-radius: 8px;
  color: black;
  border-color: #adb1b8 #a2a6ac #050e21;
}


.variant-standard {
  background: #4305b4;
  border-color: #adb1b8 #a2a6ac #050e21;
  color: rgb(255, 255, 255)
}
.variant-standard:hover {
  background: transparent;
  border-radius: 8px;
  color: black;
  border-color: #adb1b8 #a2a6ac #050e21;

}

/* --- Size Styles --- */
.size-small {
  font-size: 12px;
  padding: 4px 10px;
}
.size-medium {
  font-size: 14px;
  padding: 8px 15px;
  line-height: 1.5;
}
.size-large {
  font-size: 16px;
  padding: 12px 20px;
}

/* --- Modifier Styles --- */
.is-pill {
  border-radius: 9999px;
}

.is-block {
  display: block;
  width: 100%;
}


/* --- State Styles --- */
.hcos-button:active {
  transform: translateY(1px);
  box-shadow: 0 0 0 transparent;
  border-color: #555; /* A darker border on press for feedback */
}

.hcos-button:disabled {
  background: #f7f7f7;
  border-color: #e0e0e0;
  color: #a7a7a7;
  cursor: not-allowed;
  box-shadow: none;
  transform: none;
}
</style>