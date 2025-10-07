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
        backgroundColor: '#224358',
        borderColor: 'rgba(102, 126, 234, 1)',
        borderWidth: 2,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        title: { 
          display: true, 
          text: 'Orders per Day',
          color: '#1f2937',
          font: {
            size: 16,
            weight: 'bold'
          }
        },
        legend: {
          labels: {
            color: '#1f2937',
            font: {
              size: 12,
              weight: '600'
            }
          }
        }
      },
      scales: { 
        y: { 
          beginAtZero: true,
          ticks: {
            color: '#6b7280'
          },
          grid: {
            color: '#e5e7eb'
          }
        },
        x: {
          ticks: {
            color: '#6b7280'
          },
          grid: {
            color: '#e5e7eb'
          }
        }
      }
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
  background: white;
  padding: 1.5rem;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}
.controls {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.controls label {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
}

.controls select {
  padding: 0.5rem 0.75rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  background: rgb(17, 14, 14);
  color: #fafcff;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.3s ease;
}

.controls select:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.15);
}

.controls select:hover {
  border-color: #9ca3af;
}

canvas {
  background: white;
}
</style>
