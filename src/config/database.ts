import { Pool } from "pg";
import type { PoolConfig } from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim();

const getDatabaseConfig = (): PoolConfig => {
  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      enableChannelBinding: true,
    };
  }

  const dbPassword = process.env.DB_PASSWORD;

  if (!dbPassword) {
    throw new Error(
      "DB_PASSWORD environment variable is missing"
    );
  }

  return {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || "devpulse",
    user: process.env.DB_USER || "postgres",
    password: dbPassword,
  };
};

const pool = new Pool(getDatabaseConfig());

pool.on("error", (error: Error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

export default pool;