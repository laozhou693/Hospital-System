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
        primary: {
          DEFAULT: '#0078d4',
          dark: '#005ea6',
          light: '#189eff'
        },
        accent: {
          DEFAULT: '#00a884',
          dark: '#007f67'
        },
        hospital: {
          bg: '#f5f8fb',
          card: '#ffffff',
          border: '#e6eef7',
          text: '#1f2937'
        }
      },
      fontFamily: {
        sans: ["Noto Sans", 'system-ui', '-apple-system', 'Segoe UI', 'Helvetica', 'Arial', 'sans-serif']
      }
    },
  },
  plugins: [],
};
