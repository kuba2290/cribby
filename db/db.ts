/*
Initializes the database connection and schema for the app.
*/

import { profilesTable } from "@/db/schema"
import { config } from "dotenv"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

// Try to load from .env.local first, then fall back to .env
config({ path: ".env.local" })
config({ path: ".env" })

const schema = { profiles: profilesTable }

const client = postgres(process.env.DATABASE_URL!)

export const db = drizzle(client, { schema })
