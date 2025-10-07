import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#E3F2FD',
          100: '#BBDEFB', 
          200: '#90CAF9',
          300: '#64B5F6',
          400: '#42A5F5',
          500: '#1976D2',
          600: '#1565C0',
          700: '#0D47A1',
          800: '#0A3D91',
          900: '#063385',
        },
        success: {
          50: '#E8F5E8',
          500: '#4CAF50',
          600: '#43A047',
        },
        warning: {
          50: '#FFF3E0',
          500: '#FF9800',
          600: '#FB8C00',
        },
        error: {
          50: '#FFEBEE',
          500: '#F44336',
          600: '#E53935',
        }
      },
      fontFamily: {
        'google': ['Google Sans', 'Roboto', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [
    forms,
  ],
}