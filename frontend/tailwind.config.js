/** @type {import('tailwindcss').Config} */
// Colours point at the Vitrine theme in src/index.css, so Tailwind classes
// like bg-indigo-600 or text-gray-500 match the rest of the app.
const violet = {
  50: "#f3f0ff", 100: "#e8e2ff", 200: "#d3c8ff", 300: "#b5a3ff", 400: "#9479ff",
  500: "#7b5cff", 600: "#6b4eff", 700: "#5236e6", 800: "#4229b8", 900: "#35228f",
};
const ink = {
  50: "#f6f7fb", 100: "#eceef5", 200: "#dcdfea", 300: "#c3c7d8", 400: "#9a9fb8",
  500: "#73789a", 600: "#5d6280", 700: "#474b68", 800: "#2c2f4c", 900: "#171933",
};
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: { indigo: violet, blue: violet, purple: violet, gray: ink, grey: ink, slate: ink },
      borderRadius: { md: "10px", lg: "14px", xl: "20px", "2xl": "28px" },
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
        display: ["Unbounded", "Manrope", "sans-serif"],
      },
    },
  },
  plugins: [],
};
