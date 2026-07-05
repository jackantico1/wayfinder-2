import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import type { BookingResult, Itinerary } from "@wayfinder/shared";
import { computeCost } from "../budget.js";
import { createFlightProvider, DuffelFlightProvider } from "../providers/flights.js";

const SECRET = process.env.BOOKING_TOKEN_SECRET ?? "wayfinder-dev-secret-change-me";

const itinerarySchema = z.object({
  destination: z.object({
    city: z.string(),
    country: z.string(),
    iataCode: z.string(),
    rationale: z.string(),
    season: z.string(),
  }),
  flight: z.object({
    id: z.string(),
    origin: z.string(),
    destination: z.string(),
    departDate: z.string(),
    returnDate: z.string(),
    priceUsd: z.number(),
    carrier: z.string(),
  }),
  stay: z.object({
    id: z.string(),
    name: z.string(),
    pricePerNightUsd: z.number(),
    rating: z.number(),
    location: z.string(),
  }),
  activities: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      priceUsd: z.number(),
      category: z.string(),
      durationHours: z.number(),
    })
  ),
  weather: z.array(z.any()),
  nights: z.number().int().positive(),
  totalCostUsd: z.number(),
  budgetUsd: z.number(),
  withinBudget: z.boolean(),
  costBreakdown: z.object({
    flightUsd: z.number(),
    stayUsd: z.number(),
    activitiesUsd: z.number(),
  }),
});

function tokenFor(itinerary: Itinerary): string {
  return crypto.createHmac("sha256", SECRET).update(JSON.stringify(itinerary)).digest("hex");
}

export const bookingRouter = Router();

// Step 1: review — recomputes cost server-side and issues a confirmation token
// bound to the exact itinerary being reviewed. No money moves here.
bookingRouter.post("/review", (req, res) => {
  const parsed = itinerarySchema.safeParse(req.body.itinerary);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid itinerary", details: parsed.error.flatten() });
    return;
  }

  const itinerary = parsed.data as Itinerary;
  const cost = computeCost(itinerary.flight, itinerary.stay, itinerary.activities, itinerary.nights);

  if (Math.abs(cost.totalUsd - itinerary.totalCostUsd) > 0.01) {
    res.status(409).json({ error: "Itinerary cost mismatch, re-plan before booking" });
    return;
  }

  const confirmationToken = tokenFor(itinerary);
  const summary =
    `${itinerary.destination.city}, ${itinerary.destination.country} for ${itinerary.nights} nights — ` +
    `flight $${cost.flightUsd} + stay $${cost.stayUsd} + activities $${cost.activitiesUsd} = ` +
    `$${cost.totalUsd} (budget $${itinerary.budgetUsd}, ${cost.totalUsd <= itinerary.budgetUsd ? "within" : "over"} budget)`;

  res.json({ itinerary, confirmationToken, summary });
});

// Step 2: execute — the hard human checkpoint. Requires confirm === true AND a
// confirmation token matching the exact itinerary from the review step.
bookingRouter.post("/execute", async (req, res) => {
  const bodySchema = z.object({
    itinerary: itinerarySchema,
    confirmationToken: z.string(),
    confirm: z.literal(true, {
      errorMap: () => ({ message: "Booking requires explicit human confirmation (confirm: true)" }),
    }),
  });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Booking not confirmed", details: parsed.error.flatten() });
    return;
  }

  const { itinerary, confirmationToken } = parsed.data;
  const expectedToken = tokenFor(itinerary as Itinerary);
  if (confirmationToken !== expectedToken) {
    res.status(409).json({ error: "Confirmation token does not match this itinerary; re-review before booking" });
    return;
  }

  try {
    const flightProvider = createFlightProvider();
    const flightOrderId =
      flightProvider instanceof DuffelFlightProvider
        ? await flightProvider.bookOrder(itinerary.flight.id)
        : `mock-order-${itinerary.flight.id}`;

    const result: BookingResult = {
      bookingId: crypto.randomUUID(),
      status: "confirmed",
      flightOrderId,
      stayConfirmationId: `mock-stay-conf-${itinerary.stay.id}`,
      totalChargedUsd: itinerary.totalCostUsd,
    };

    res.json(result);
  } catch (err) {
    res.status(502).json({ error: "Booking failed", message: (err as Error).message });
  }
});
