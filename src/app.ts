import cors from "cors";
import express from "express";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import routes from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || "http://localhost:5173").split(","),
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" })); // big enough for a large CSV import

// Every API starts with /api/v1
app.use("/api/v1", routes);

// These two must stay last
app.use(notFound);
app.use(errorHandler);

export default app;
