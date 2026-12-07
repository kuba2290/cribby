/*
Configures Drizzle for the app.
*/

//import { config } from "dotenv"

//config({ path: ".env.local" })

// Direct configuration object without defineConfig
export default {
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! }
}
