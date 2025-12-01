/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#7c3aed",
        accent: "#22d3ee",
        muted: "#0f172a",
      },
    },
  },
  plugins: [],
};
