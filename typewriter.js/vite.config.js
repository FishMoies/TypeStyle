import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: "src/index.js",
      name: "TypeWriter",
      formats: ["es", "cjs"],
      fileName: (format) => `index.${format === "es" ? "js" : "cjs"}`
    },
    rollupOptions: {
      external: ["vue", "gsap"],
      output: {
        globals: {
          vue: "Vue",
          gsap: "gsap"
        }
      }
    },
    cssCodeSplit: false
  }
})