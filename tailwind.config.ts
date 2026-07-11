import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FFF7EC",
        ink: "#2B2140",
        candy: {
          pink: "#FF3E8A",
          orange: "#FF8A00",
          yellow: "#FFC81A",
          cyan: "#00C6D7",
          violet: "#7C4DFF",
          green: "#00D68F",
          red: "#FF3131"
        }
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"]
      },
      boxShadow: {
        pop: "0 6px 0 rgba(43,33,64,0.9)",
        card: "0 10px 30px rgba(43,33,64,0.10)"
      }
    }
  },
  plugins: []
};
export default config;
