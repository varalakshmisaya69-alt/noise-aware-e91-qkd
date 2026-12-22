/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        navy: {
          950: "#050b1a",
          900: "#0a142d",
          850: "#0f1d3d",
          800: "#15264f",
          700: "#1e356b",
        },
      },
    },
  },
  plugins: [],
};
