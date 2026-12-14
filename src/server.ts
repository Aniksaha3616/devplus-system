
import "dotenv/config";
import app from "./app";
import pool from "./config/database";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  try {
    // Test PostgreSQL connection
    await pool.query("SELECT 1");

    console.log("PostgreSQL connected successfully");

    // Start Express server after database connection
    app.listen(PORT, () => {
      console.log(`DevPulse API running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Database connection failed:", error);

    await pool.end();

    process.exit(1);
  }
};

void startServer();
