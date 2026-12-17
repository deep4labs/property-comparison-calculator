/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#14284B',
          50: '#f0f3f8',
          100: '#dce4f0',
          200: '#b9c9e1',
          300: '#8da8cd',
          400: '#6185b4',
          500: '#3f6698',
          600: '#2d4d78',
          700: '#233d61',
          800: '#14284B',
          900: '#0e1d38',
          950: '#081324',
        },
        gold: {
          DEFAULT: '#B88635',
          50: '#fbf7ee',
          100: '#f6ecd4',
          200: '#ecd7a6',
          300: '#dfbc72',
          400: '#d4a44f',
          500: '#B88635',
          600: '#9c6d27',
          700: '#7d5420',
          800: '#66441f',
          900: '#55381d',
          950: '#301d0f',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 40, 75, 0.06), 0 8px 24px rgba(20, 40, 75, 0.08)',
        soft: '0 2px 10px rgba(20, 40, 75, 0.06)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};
