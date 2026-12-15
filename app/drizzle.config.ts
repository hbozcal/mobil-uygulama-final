import { defineConfig } from 'drizzle-kit';

/** Şema üretimi / dokümantasyon — runtime hâlâ getDb + migrations.ts */
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './src/db/drizzle',
  dialect: 'sqlite',
});
