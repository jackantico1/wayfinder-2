import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import app from "./app.js";

// This entrypoint is used for local dev (`npm run dev`) and for long-running
// deploys such as Render (`npm start`). Vercel's serverless function
// (api/[...path].ts) imports app.ts directly and never runs this file, so
// import.meta.url / static-file serving here is safe.
if (!process.env.VERCEL) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const webDist = path.resolve(__dirname, "../../web/dist");

  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(webDist, "index.html"));
    });
  }
}

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`Wayfinder server listening on http://localhost:${port}`);
});
