/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: "#174D2B",
        leaf: "#238B45",
        mist: "#E8F5E9",
        harvest: "#F4C542",
        canvas: "#F8FAF7",
        ink: "#263238",
        soil: "#6B4F3A"
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Poppins", "system-ui", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 2px rgba(23,77,43,0.05), 0 12px 32px -18px rgba(23,77,43,0.35)",
        lift: "0 18px 45px -20px rgba(23,77,43,0.45)"
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" }
        },
        pulseSoft: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.55" }
        }
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        pulseSoft: "pulseSoft 2s ease-in-out infinite"
      }
    }
  },
  plugins: []
};
