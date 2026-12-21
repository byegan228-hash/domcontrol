import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: false,
  aiGateway: true,
  functions: {
    api: {
      name: "DomControl API",
      source: "./functions/api/index.ts",
      env: {
        DC_SECRET: { value: process.env.DC_SECRET, required: true },
        GROQ_API_KEY: { value: process.env.GROQ_API_KEY, required: true },
      },
    },
  },
  branch: (branch) => {
    if (branch.isDefault) return {};
    if (!branch.exists) return { ttl: "7d" };
    return {};
  },
});
