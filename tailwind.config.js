/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      colors: {
        // Light Theme (Admin Panel - Institutional Governance)
        admin: {
          primary: '#1A1A2E',
          surface: '#F5F0E8',
          secondary: '#FF6200',
          tertiary: '#138808',
          border: '#D4C9B0',
          background: '#FEF9F1'
        },
        // Dark Theme (Voting Screen - EVM High Contrast)
        voter: {
          background: '#0F172A',
          surface: '#1E293B',
          primary: '#38BDF8',
          border: '#334155'
        }
      },
      fontFamily: {
        serif: ['Noto Serif', 'serif'],
        sans: ['Noto Sans', 'sans-serif'],
      },
      boxShadow: {
        // "Institutional Brutalism" rejects soft shadows
        // So we override shadows with borders or solid offsets if needed
        'brutal': '2px 2px 0px 0px rgba(26, 26, 46, 1)',
      }
    },
  },
  plugins: [],
}
