/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17150f",
        paper: {
          DEFAULT: "#f5f2ec",
          "2": "#efebe2",
          "3": "#e8e3d8",
        },
        brass: "#a8844e",
        forest: "#243a33",
        success: "#3f6b55",
        error: "#a34e48",
        primary: {
          50: "#f5f2ec",
          100: "#e8e3d8",
          200: "#d6cfc0",
          300: "#b9ae97",
          400: "#a8844e",
          500: "#82623a",
          600: "#6a4d2d",
          700: "#513a23",
          800: "#3b2b1c",
          900: "#17150f",
        },
        accent: {
          50: "#faf7f0",
          100: "#f1e8d6",
          200: "#e3cfa8",
          300: "#d2b379",
          400: "#c19b58",
          500: "#a8844e",
          600: "#82623a",
          700: "#624828",
          800: "#49351f",
          900: "#332416",
        },
      },
    },
  },
  plugins: [],
};
