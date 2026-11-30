import netlify from "@netlify/vite-plugin-react-router";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), netlify()],
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/react-aria-components|@react-aria|@react-stately/.test(id)) return "ui-aria";
          if (/react-phone-number-input|libphonenumber-js/.test(id)) return "forms-vendor";
        },
      },
    },
  },
});
