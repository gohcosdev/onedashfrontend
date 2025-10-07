<script setup lang="ts">
import type { Component } from 'vue'
import { computed } from 'vue'

interface Props {
  title: string
  value: string | number
  subtitle?: string
  icon?: Component
  color?: 'blue' | 'green' | 'red' | 'yellow'
  loading?: boolean
  isDark?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  color: 'blue',
  loading: false,
  isDark: false,
})

type CardColor = 'blue' | 'green' | 'red' | 'yellow'

const cardClassesDark: Record<CardColor, string> = {
  blue: 'border-blue-500/30 bg-blue-500/10',
  green: 'border-emerald-500/30 bg-emerald-500/10',
  red: 'border-rose-500/30 bg-rose-500/10',
  yellow: 'border-amber-500/30 bg-amber-500/10',
}

const cardClassesLight: Record<CardColor, string> = {
  blue: 'border-blue-400/40 bg-blue-50',
  green: 'border-emerald-400/40 bg-emerald-50',
  red: 'border-rose-400/40 bg-rose-50',
  yellow: 'border-amber-400/40 bg-amber-50',
}

const iconClassesDark: Record<CardColor, string> = {
  blue: 'bg-blue-500/20 text-blue-100',
  green: 'bg-emerald-500/20 text-emerald-100',
  red: 'bg-rose-500/20 text-rose-100',
  yellow: 'bg-amber-500/20 text-amber-100',
}

const iconClassesLight: Record<CardColor, string> = {
  blue: 'bg-blue-500/10 text-blue-600',
  green: 'bg-emerald-500/10 text-emerald-600',
  red: 'bg-rose-500/10 text-rose-600',
  yellow: 'bg-amber-500/10 text-amber-600',
}

const cardClasses = computed(() => props.isDark ? cardClassesDark[props.color] : cardClassesLight[props.color])
const iconClasses = computed(() => props.isDark ? iconClassesDark[props.color] : iconClassesLight[props.color])
</script>

<template>
  <div
    :class="[
      'rounded-2xl border p-6 shadow-lg transition-colors duration-200',
      isDark
        ? 'bg-slate-900/70 shadow-slate-950/40 hover:shadow-blue-900/30'
        : 'bg-white shadow-gray-200/60 hover:shadow-blue-200/40',
      cardClasses
    ]"
  >
    <div class="flex items-start justify-between gap-4">
      <div class="space-y-3">
        <p :class="[
          'text-xs font-semibold uppercase tracking-[0.2em]',
          isDark ? 'text-slate-400' : 'text-gray-600'
        ]">
          {{ title }}
        </p>
        <div class="flex items-baseline gap-3">
          <span v-if="!loading" :class="[
            'text-3xl font-semibold',
            isDark ? 'text-white' : 'text-gray-900'
          ]">{{ value }}</span>
          <span v-else :class="[
            'h-8 w-16 animate-pulse rounded',
            isDark ? 'bg-slate-700/60' : 'bg-gray-200'
          ]"></span>
          <span v-if="subtitle" :class="[
            'text-xs font-medium',
            isDark ? 'text-slate-400' : 'text-gray-600'
          ]">{{ subtitle }}</span>
        </div>
      </div>
      <div v-if="icon" :class="['rounded-xl p-3', iconClasses]">
        <component :is="icon" class="h-6 w-6" />
      </div>
    </div>
  </div>
</template>