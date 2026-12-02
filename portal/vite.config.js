import { defineConfig } from "vite";
import { resolve } from "node:path";
// Builds the KBI Portal into dist/portal/. Run after scripts/build.mjs (which creates dist/ and the rest of the site).
// Firebase and SheetJS are split into their own files so the app shell stays small.
export default defineConfig({
  root: import.meta.dirname,
  base: "/portal/",
  publicDir: resolve(import.meta.dirname, "public"),
  build: {
    outDir: resolve(import.meta.dirname, "../dist/portal"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Function form works on Vite 5 (Rollup) and Vite 8 (Rolldown, which rejects the object form).
        manualChunks(id) {
          if (id.includes("/node_modules/firebase/") || id.includes("/node_modules/@firebase/")) return "firebase";
          if (id.includes("/node_modules/xlsx/")) return "sheetjs";
        },
      },
    },
  },
  // The security-rules tests need the Firestore emulator, so they only run when `npm run test:rules` starts it.
  test: { include: ["tests/**/*.test.js"], exclude: process.env.FIRESTORE_EMULATOR_HOST ? [] : ["tests/rules.test.js"] },
});
