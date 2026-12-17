
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // NES - Wolves of Wall Street
        heroColor: "#071A17",
        greenColor: "#18A66A",
        eventBgColor: "#0D3027",

        nes: {
          dark: "#071A17",
          emerald: "#0D3027",
          green: "#18A66A",
          gold: "#D6B56D",
          ivory: "#F2EEE5",
          graphite: "#252B29",
          border: "#345047",
          muted: "#A6B6AD",
        },
      },

      fontFamily: {
        helveticaNeue: ["Helvetica Neue", "sans-serif"],
        bodoniseventytwo: ["bodoniseventytwo", "sans-serif"],
        humaneMedium: ["humaneMedium", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
