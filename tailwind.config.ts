import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gsu: {
          50: "#eefbf4",
          100: "#d5f5e3",
          200: "#afeacc",
          300: "#7ad8ae",
          400: "#43bf8b",
          500: "#1fa370",
          600: "#128359",
          700: "#0f6949",
          800: "#0f543c",
          900: "#0d4533",
          950: "#06271d",
        },
        savanna: {
          50: "#fdf9ed",
          100: "#f9efcd",
          200: "#f3dd97",
          300: "#ecc55d",
          400: "#e6ae34",
          500: "#df941c",
          600: "#c47215",
          700: "#a35314",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        phone:
          "0 25px 60px -15px rgba(6, 39, 29, 0.28), 0 0 0 1px rgba(15, 84, 60, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
