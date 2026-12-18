import "dotenv/config"; // loads .env first, before anything else
import app from "./app.js";
import { pool } from "./config/database.js";

// Stop at once if a required setting is missing from .env
const required = ["DATABASE_URL", "JWT_SECRET"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing in .env: ${missing.join(", ")}`);
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}/api/v1`);
});

// Close database connections when the server stops (Ctrl + C)
process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});
