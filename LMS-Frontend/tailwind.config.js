/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#143D30',
          dark: '#0D2B22',
          light: '#1E5A47'
        },
        emerald: {
          DEFAULT: '#257A63',
          light: '#38997E',
          dark: '#1A5948'
        },
        ivory: '#F7F8F2',
        card: '#FFFFFF',
        forestText: '#13261F',
        mutedText: '#5E6E68',
        amber: {
          accent: '#E5A93B',
          hover: '#CF9327'
        },
        borderMuted: '#E4EAE6'
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        editorial: ['Playfair Display', 'Georgia', 'serif']
      },
      boxShadow: {
        'soft': '0 2px 12px -2px rgba(19, 38, 31, 0.05), 0 1px 4px -1px rgba(19, 38, 31, 0.03)',
        'elevated': '0 16px 36px -12px rgba(19, 38, 31, 0.12), 0 4px 12px -4px rgba(19, 38, 31, 0.06)',
        'cover': '0 14px 28px -10px rgba(19, 38, 31, 0.28)'
      }
    },
  },
  plugins: [],
}
