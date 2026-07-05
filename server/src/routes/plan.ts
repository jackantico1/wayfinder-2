import { Router } from "express";
import { z } from "zod";
import { chooseDestination } from "../reasoner/chooseDestination.js";
import { buildItinerary } from "../itinerary.js";

const planRequestSchema = z.object({
  budgetUsd: z.number().positive(),
  interests: z.array(z.string()),
  homeLocation: z.string().min(1),
  tripLengthDays: z.number().int().min(1).max(30),
});

export const planRouter = Router();

planRouter.post("/", async (req, res) => {
  const parsed = planRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid plan request", details: parsed.error.flatten() });
    return;
  }

  try {
    const destination = await chooseDestination(parsed.data);
    const itinerary = await buildItinerary(destination, parsed.data);
    res.json({ destination, itinerary });
  } catch (err) {
    res.status(502).json({ error: "Failed to build itinerary", message: (err as Error).message });
  }
});
