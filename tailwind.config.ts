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
        background: "var(--background)",
        foreground: "var(--foreground)",
        board: {
          bg: "#DEB887",
          line: "#8B4513",
          star: "#8B4513",
        },
        piece: {
          black: "#1a1a1a",
          white: "#f5f5f5",
          shadow: "rgba(0, 0, 0, 0.3)",
        },
      },
      animation: {
        'piece-appear': 'pieceAppear 0.3s ease-out',
      },
      keyframes: {
        pieceAppear: {
          '0%': { transform: 'scale(0)' },
          '50%': { transform: 'scale(1.2)' },
          '100%': { transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography")
  ],
};
export default config;
