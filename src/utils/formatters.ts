/**
 * Format a date string to a more readable format
 */
export function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  
  const options: Intl.DateTimeFormatOptions = { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  };
  
  return new Date(dateString).toLocaleDateString(undefined, options);
}

/**
 * Format a currency amount based on the currency code
 */
export function formatCurrency(amount: string, currencyCode: string): string {
  const numAmount = parseFloat(amount);
  
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numAmount);
}

/**
 * Get status badge class based on invoice status
 */
export function getStatusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'paid':
      return 'badge-success';
    case 'pending':
      return 'badge-warning';
    case 'unpaid':
      return 'badge-error';
        case 'overdue':
      return 'badge-error';  
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

/**
 * Calculate the time period between two dates
 */
export function calculatePeriod(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  const startFormatted = start.toLocaleDateString(undefined, { 
    month: 'short', 
    day: 'numeric'
  });
  
  const endFormatted = end.toLocaleDateString(undefined, { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });
  
  return `${startFormatted} - ${endFormatted}`;
}