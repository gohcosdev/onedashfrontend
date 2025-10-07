<script setup>
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js'
import { Bar } from 'vue-chartjs'
import { toRefs } from 'vue'
import  BarChart  from '@/components/admin/components/BarChart.vue'
// Register Chart.js modules
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const props = defineProps({
  chartData: {
    type: Object,
    required: true
  },
  chartOptions: {
    type: Object,
    default: () => ({
      responsive: true,
      maintainAspectRatio: false
    })
  }
})

const { chartData, chartOptions } = toRefs(props)
</script>

<template>
  <Bar :data="chartData" :options="chartOptions" />
</template>
