/**
 * Resource Usage Composable
 * 
 * Provides utilities for formatting and displaying resource usage data
 * with user-friendly units and display options.
 */

import { ref, computed, type Ref } from 'vue';

export interface ResourceUsageData {
  cpu_usage?: number;
  ram_usage?: number;
  io_usage?: number;
  iops_usage?: number;
}

export interface FormattedResourceData {
  value: number;
  unit: string;
  display: string;
  mb_value?: number;
  mb_total?: number;
  mb_display?: string;
}

export interface DisplayOptions {
  cpu: { unit: string; label: string };
  ram: { units: string[]; label: string; default_unit: string };
  io: { unit: string; label: string };
  iops: { unit: string; label: string };
}

export type ResourceType = 'cpu' | 'ram' | 'io' | 'iops';
export type DisplayUnit = '%' | 'MB' | 'KB/s' | 'IOPS';

export function useResourceUsage() {
  // State for display preferences
  const selectedUnits: Ref<Record<ResourceType, DisplayUnit>> = ref({
    cpu: '%',
    ram: '%', // Default to percentage, user can switch to MB
    io: 'KB/s',
    iops: 'IOPS'
  });

  // Estimated RAM totals by service type (should be made dynamic)
  const ramTotalEstimates = {
    'Personal': 1024,    // 1GB
    'Business': 2048,    // 2GB
    'Professional': 4096, // 4GB
    'Enterprise': 8192   // 8GB
  };

  /**
   * Format a single resource value with user-friendly display
   */
  const formatResourceValue = (
    type: ResourceType, 
    value: number, 
    serviceName?: string,
    unit?: DisplayUnit
  ): FormattedResourceData => {
    const displayUnit = unit || selectedUnits.value[type];
    
    switch (type) {
      case 'cpu':
        return {
          value: Math.round(value * 10) / 10,
          unit: '%',
          display: `${Math.round(value * 10) / 10}%`
        };
        
      case 'ram':
        // Estimate total RAM based on service name or use default
        const totalRamMB = getRamTotalForService(serviceName);
        const usedRamMB = Math.round((value / 100) * totalRamMB);
        
        if (displayUnit === 'MB') {
          return {
            value: usedRamMB,
            unit: 'MB',
            display: `${usedRamMB} MB`,
            mb_value: usedRamMB,
            mb_total: totalRamMB,
            mb_display: `${usedRamMB} MB / ${totalRamMB} MB`
          };
        } else {
          return {
            value: Math.round(value * 10) / 10,
            unit: '%',
            display: `${Math.round(value * 10) / 10}%`,
            mb_value: usedRamMB,
            mb_total: totalRamMB,
            mb_display: `${usedRamMB} MB / ${totalRamMB} MB`
          };
        }
        
      case 'io':
        return {
          value: Math.round(value * 100) / 100,
          unit: 'KB/s',
          display: `${Math.round(value * 100) / 100} KB/s`
        };
        
      case 'iops':
        return {
          value: Math.round(value),
          unit: 'IOPS',
          display: `${Math.round(value)} IOPS`
        };
        
      default:
        return {
          value: Math.round(value * 10) / 10,
          unit: '',
          display: `${Math.round(value * 10) / 10}`
        };
    }
  };

  /**
   * Get estimated RAM total for a service
   */
  const getRamTotalForService = (serviceName?: string): number => {
    if (!serviceName) return 2048; // Default 2GB
    
    const normalizedName = serviceName.toLowerCase();
    
    if (normalizedName.includes('personal') || normalizedName.includes('starter')) {
      return ramTotalEstimates.Personal;
    } else if (normalizedName.includes('business') || normalizedName.includes('standard')) {
      return ramTotalEstimates.Business;
    } else if (normalizedName.includes('professional') || normalizedName.includes('pro')) {
      return ramTotalEstimates.Professional;
    } else if (normalizedName.includes('enterprise') || normalizedName.includes('premium')) {
      return ramTotalEstimates.Enterprise;
    }
    
    return ramTotalEstimates.Business; // Default fallback
  };

  /**
   * Format complete resource usage data
   */
  const formatResourceUsage = (data: ResourceUsageData, serviceName?: string) => {
    return {
      cpu: formatResourceValue('cpu', data.cpu_usage || 0, serviceName),
      ram: formatResourceValue('ram', data.ram_usage || 0, serviceName),
      io: formatResourceValue('io', data.io_usage || 0, serviceName),
      iops: formatResourceValue('iops', data.iops_usage || 0, serviceName)
    };
  };

  /**
   * Get display options for chart tooltips and labels
   */
  const getDisplayOptions = (): DisplayOptions => {
    return {
      cpu: { unit: '%', label: 'CPU Usage' },
      ram: { 
        units: ['%', 'MB'], 
        label: 'RAM Usage',
        default_unit: '%'
      },
      io: { unit: 'KB/s', label: 'I/O Usage' },
      iops: { unit: 'IOPS', label: 'IOPS' }
    };
  };

  /**
   * Switch display unit for a resource type
   */
  const switchUnit = (type: ResourceType, unit: DisplayUnit) => {
    selectedUnits.value[type] = unit;
  };

  /**
   * Get color class based on usage level
   */
  const getUsageColorClass = (type: ResourceType, value: number): string => {
    // For RAM in MB, convert back to percentage for color calculation
    let percentage = value;
    if (type === 'ram' && selectedUnits.value[type] === 'MB') {
      // This would need the total RAM to calculate percentage
      // For now, assume if MB value > certain threshold
      percentage = value > 1500 ? 80 : value > 1000 ? 60 : value > 500 ? 40 : 20;
    }
    
    if (percentage < 50) return 'text-success-500';
    if (percentage < 70) return 'text-warning-500';
    if (percentage < 90) return 'text-orange-500';
    return 'text-error-500';
  };

  /**
   * Get progress bar color class based on usage level
   */
  const getProgressColorClass = (type: ResourceType, value: number): string => {
    let percentage = value;
    if (type === 'ram' && selectedUnits.value[type] === 'MB') {
      percentage = value > 1500 ? 80 : value > 1000 ? 60 : value > 500 ? 40 : 20;
    }
    
    if (percentage < 50) return 'bg-success-500';
    if (percentage < 70) return 'bg-warning-500';
    if (percentage < 90) return 'bg-orange-500';
    return 'bg-error-500';
  };

  /**
   * Format chart data with proper units and tooltips
   */
  const formatChartData = (
    labels: string[], 
    datasets: Record<string, number[]>,
    serviceName?: string
  ) => {
    const ramUnit = selectedUnits.value.ram;
    const totalRamMB = getRamTotalForService(serviceName);
    
    return {
      labels,
      datasets: [
        {
          label: `CPU (${selectedUnits.value.cpu})`,
          borderColor: '#0062FF',
          backgroundColor: 'rgba(0, 98, 255, 0.1)',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: true,
          tension: 0.4,
          data: datasets.cpu || [],
          yAxisID: 'cpu'
        },
        {
          label: `RAM (${ramUnit})`,
          borderColor: '#00C2A3',
          backgroundColor: 'rgba(0, 194, 163, 0.1)',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: true,
          tension: 0.4,
          data: ramUnit === 'MB' 
            ? (datasets.ram || []).map(percent => Math.round((percent / 100) * totalRamMB))
            : datasets.ram || [],
          yAxisID: 'ram'
        }
      ]
    };
  };

  /**
   * Get chart options with proper scaling for different units
   */
  const getChartOptions = (serviceName?: string) => {
    const ramUnit = selectedUnits.value.ram;
    const totalRamMB = getRamTotalForService(serviceName);
    
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      scales: {
        cpu: {
          type: 'linear' as const,
          display: true,
          position: 'left' as const,
          beginAtZero: true,
          max: 100,
          title: {
            display: true,
            text: 'CPU Usage (%)'
          },
          grid: {
            drawOnChartArea: false,
          },
        },
        ram: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          beginAtZero: true,
          max: ramUnit === 'MB' ? totalRamMB : 100,
          title: {
            display: true,
            text: `RAM Usage (${ramUnit})`
          },
        },
        x: {
          grid: {
            display: false
          }
        }
      },
      plugins: {
        legend: {
          position: 'top' as const
        },
        tooltip: {
          callbacks: {
            label: function(context: any) {
              const datasetLabel = context.dataset.label;
              const value = context.raw;
              
              if (datasetLabel.includes('RAM') && ramUnit === 'MB') {
                const percentValue = (value / totalRamMB) * 100;
                return `${datasetLabel}: ${value} MB (${percentValue.toFixed(1)}%)`;
              }
              
              return `${datasetLabel}: ${value}${datasetLabel.includes('CPU') ? '%' : ramUnit}`;
            }
          }
        }
      }
    };
  };

  return {
    selectedUnits,
    formatResourceValue,
    formatResourceUsage,
    getDisplayOptions,
    switchUnit,
    getUsageColorClass,
    getProgressColorClass,
    formatChartData,
    getChartOptions,
    getRamTotalForService
  };
}
