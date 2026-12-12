/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        paper: "#FAF8F5",
        ink: "#11131A",
        vermilion: {
          50: "#FFF3F0",
          100: "#FFE3DC",
          500: "#E84A27",
          600: "#CF3A19",
          700: "#AD2E12",
        },
      },
      boxShadow: {
        ticket: "0 12px 32px -12px rgba(17, 19, 26, 0.14)",
      },
    },
  },
  plugins: [],
};
