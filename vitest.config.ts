import { configDefaults, defineConfig, mergeConfig } from "vitest/config"

import viteConfig from "./vite.config.ts"

// Unit tests only: the Playwright suites in `e2e/` also end in `.spec.ts`.
export default mergeConfig(viteConfig, defineConfig({ test: { exclude: [...configDefaults.exclude, "e2e/**"] } }))
