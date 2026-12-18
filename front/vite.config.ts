import { tanstackRouter } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { join } from "node:path";
import { defineConfig } from "vite";

// Porta 5173 fixa: é o valor de `URL_KEYS.front` em dev na tabela de
// docs/arquitetura/back/urls.md, que o back usa para CORS e CSRF.
export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": join(import.meta.dirname, "src") },
  },
  server: { port: 5173, strictPort: true },
});
