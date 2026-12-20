// Design tokens: one place for every colour and font the app uses.
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: "#F7F9FA", // page
        surface: "#FFFFFF", // cards
        ink: "#16202A", // text
        muted: "#5F6B76", // secondary text
        primary: "#0F766E", // buttons, brand (medical teal)
        normal: "#2E9E6B", // normal values
        edge: "#D49A2A", // near the edge
        abnormal: "#D1495B", // low or high
        line: "#E3E8EC", // soft borders
      },
      fontFamily: {
        display: ["Archivo", "'IBM Plex Sans Arabic'", "system-ui", "sans-serif"], // headings and numbers
        arabic: ["'IBM Plex Sans Arabic'", "system-ui", "sans-serif"], // Arabic text
        sans: ["Archivo", "'IBM Plex Sans Arabic'", "system-ui", "sans-serif"], // English UI text (Arabic letters fall back to Plex)
      },
    },
  },
  plugins: [],
};
