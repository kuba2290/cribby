import { fileURLToPath } from "url";
import path from "path";
import dotenv from 'dotenv';
dotenv.config();

/** Fix for __dirname in ESM */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Remove invalid options that are causing errors
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [{ hostname: "localhost" }],
  },
  env: {
    DATABASE_URL: process.env.DATABASE_URL,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
    NEXT_PUBLIC_CLERK_SIGN_IN_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL,
    NEXT_PUBLIC_CLERK_SIGN_UP_URL: process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    NEXT_PUBLIC_STRIPE_PAYMENT_LINK_YEARLY: process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK_YEARLY,
    NEXT_PUBLIC_STRIPE_PAYMENT_LINK_MONTHLY: process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK_MONTHLY,
    LIVEKIT_URL: process.env.LIVEKIT_URL,
    LIVEKIT_API_KEY: process.env.LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET: process.env.LIVEKIT_API_SECRET,
    DEEPGRAM_API_KEY: process.env.DEEPGRAM_API_KEY,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@": path.resolve(__dirname), // Supports "@/..." paths
      "@components": path.resolve(__dirname, "components"), // Supports "@components/..."
      "@marketing": path.resolve(__dirname, "app/(marketing)"), 
      "@dashboard": path.resolve(__dirname, "app/(dashboard)")
    };
    return config;
  },
};

export default nextConfig;
