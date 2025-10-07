<template>
  <div class="orders-chart">
    <div class="controls">
      <label>
        Month:
        <select v-model="selectedMonth" @change="updateChart">
          <option v-for="(month, idx) in months" :key="idx" :value="idx + 1">
            {{ month }}
          </option>
        </select>
      </label>

      <label>
        Year:
        <select v-model="selectedYear" @change="updateChart">
          <option v-for="year in years" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </label>
    </div>

    <canvas ref="chartCanvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  BarController,
} from 'chart.js'
import { startOfMonth, endOfMonth, eachDayOfInterval, format } from 'date-fns'
import api from '@/services/api' // your axios wrapper
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  BarController, 
  CategoryScale,
  LinearScale
)

const chartCanvas = ref(null)
let chartInstance = null

const selectedMonth = ref(new Date().getMonth() + 1)
const selectedYear = ref(new Date().getFullYear())

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]
const years = [2024, 2025, 2026]

const fetchOrderStats = async (year, month) => {
  const startDate = startOfMonth(new Date(year, month - 1))
  const endDate = endOfMonth(new Date(year, month - 1))
  const daysInMonth = eachDayOfInterval({ start: startDate, end: endDate })
  const labels = daysInMonth.map(d => format(d, 'd'))

  try {
    const res = await api.get('/api/orders/stats/', { params: { year, month } })
    const data = res.data 

    const dailyCounts = daysInMonth.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd')
      return data.find(item => item.date === dateStr)?.count || 0
    })

    return { labels, dailyCounts }
  } catch (err) {
    console.error('Error fetching order data:', err)
    return { labels: [], dailyCounts: [] }
  }
}

const renderChart = ({ labels, dailyCounts }) => {
  if (chartInstance) chartInstance.destroy()

  chartInstance = new ChartJS(chartCanvas.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Daily Orders',
        data: dailyCounts,
        backgroundColor: '#ffffff',
        borderColor: '#ffffff',
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: { display: true, text: 'Orders per Day' }
      },
      scales: { y: { beginAtZero: true } }
    }
  })
}

const updateChart = async () => {
  const { labels, dailyCounts } = await fetchOrderStats(selectedYear.value, selectedMonth.value)
  renderChart({ labels, dailyCounts })
}

onMounted(() => updateChart())
</script>

<style scoped>
.orders-chart {
  max-width: 800px;
  margin: 0 auto;
}
.controls {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}
</style>
