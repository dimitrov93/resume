import { defineConfig, globalIgnores } from 'eslint/config'
import next from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([globalIgnores(['.next', 'next-env.d.ts', 'supabase', 'public/sw.js']), ...next, ...nextTs])
