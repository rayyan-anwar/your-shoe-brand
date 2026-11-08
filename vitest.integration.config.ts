import { defineConfig } from "vitest/config";
// Runs against a REAL PostgreSQL given by TEST_DATABASE_URL. The suite wipes every table first: never point it at real data.
export default defineConfig({
  test: { include: ["tests/integration/**/*.test.ts"], fileParallelism: false, testTimeout: 40000, hookTimeout: 40000,
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? "", FIRST_ADMIN_SETUP_TOKEN: "test-setup-token-0123456789", RAZORPAY_KEY_ID: "rzp_test_abc123", RAZORPAY_KEY_SECRET: "key_secret_xyz", RAZORPAY_WEBHOOK_SECRET: "whsec_test", NEXT_PUBLIC_SITE_URL: "http://localhost:3000", EMAIL_SERVER_HOST: "127.0.0.1", EMAIL_SERVER_PORT: "2525", EMAIL_FROM: "shop@example.com", CONTACT_EMAIL: "sales@example.com", IP_HASH_SALT: "test-salt", STORAGE_DIR: "/tmp/shoe-test-storage" } },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
