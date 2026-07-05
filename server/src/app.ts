import cors from "cors";
import express from "express";
import { bookingRouter } from "./routes/booking.js";
import { planRouter } from "./routes/plan.js";

// This module is imported directly by the Vercel serverless function
// (api/[...path].ts), so it must stay free of filesystem/path resolution
// (no import.meta.url, no __dirname, no static file serving). Static serving
// of web/dist only happens in index.ts, which Vercel never runs.
const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/plan", planRouter);
app.use("/api/booking", bookingRouter);

export default app;
