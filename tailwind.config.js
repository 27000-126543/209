/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        navy: '#0A1628',
        panel: '#111B2E',
        cyan: '#00D4FF',
        orange: '#FF6B35',
        red: '#FF2D55',
        green: '#00E676',
        lightblue: '#8BB8E8',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        noto: ['Noto Sans SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'alarm-pulse': 'alarm-pulse 1.5s ease-in-out infinite',
        'glow-text': 'glow-text 3s ease-in-out infinite',
        'wave': 'wave 3s ease-in-out infinite',
        'fade-in-up': 'fade-in-up 0.4s ease-out',
      },
      boxShadow: {
        'cyan-glow': '0 0 20px rgba(0, 212, 255, 0.3)',
        'red-glow': '0 0 20px rgba(255, 45, 85, 0.3)',
        'orange-glow': '0 0 20px rgba(255, 107, 53, 0.3)',
        'green-glow': '0 0 20px rgba(0, 230, 118, 0.3)',
      },
    },
  },
  plugins: [],
};
