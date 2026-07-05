import Anthropic from "@anthropic-ai/sdk";
import type {
  ActivityOffer,
  Destination,
  FlightOffer,
  Itinerary,
  PlanRequest,
  StayOffer,
} from "@wayfinder/shared";
import { computeCost } from "./budget.js";
import { guessOriginIata } from "./reasoner/origin.js";
import { createActivityProvider } from "./providers/activities.js";
import { createFlightProvider } from "./providers/flights.js";
import { createStayProvider } from "./providers/stays.js";
import { createWeatherProvider } from "./providers/weather.js";

const MODEL = "claude-sonnet-5";

export async function buildItinerary(destination: Destination, req: PlanRequest): Promise<Itinerary> {
  const origin = guessOriginIata(req.homeLocation);
  const departDate = nextMonthDate(14);
  const returnDate = nextMonthDate(14 + req.tripLengthDays);

  const [flights, stays, activities, weather] = await Promise.all([
    createFlightProvider().search({ origin, destination: destination.iataCode, departDate, returnDate }),
    createStayProvider().search({ destination: destination.city, checkIn: departDate, checkOut: returnDate }),
    createActivityProvider().search({ destination: destination.city, interests: req.interests }),
    createWeatherProvider().forecast({ destination: destination.city, startDate: departDate, days: req.tripLengthDays }),
  ]);

  const selection = process.env.ANTHROPIC_API_KEY
    ? await selectWithClaude(req, flights, stays, activities)
    : selectDeterministic(req, flights, stays, activities);

  const cost = computeCost(selection.flight, selection.stay, selection.activities, req.tripLengthDays);

  return {
    destination,
    flight: selection.flight,
    stay: selection.stay,
    activities: selection.activities,
    weather,
    nights: req.tripLengthDays,
    totalCostUsd: cost.totalUsd,
    budgetUsd: req.budgetUsd,
    withinBudget: cost.totalUsd <= req.budgetUsd,
    costBreakdown: {
      flightUsd: cost.flightUsd,
      stayUsd: cost.stayUsd,
      activitiesUsd: cost.activitiesUsd,
    },
  };
}

interface Selection {
  flight: FlightOffer;
  stay: StayOffer;
  activities: ActivityOffer[];
}

// Deterministic fallback: pick the cheapest flight and stay, then greedily add
// activities cheapest-first while remaining within budget.
function selectDeterministic(
  req: PlanRequest,
  flights: FlightOffer[],
  stays: StayOffer[],
  activities: ActivityOffer[]
): Selection {
  const flight = [...flights].sort((a, b) => a.priceUsd - b.priceUsd)[0];
  const stay = [...stays].sort((a, b) => a.pricePerNightUsd - b.pricePerNightUsd)[0];

  const spent = flight.priceUsd + stay.pricePerNightUsd * req.tripLengthDays;
  const remaining = req.budgetUsd - spent;

  const chosenActivities: ActivityOffer[] = [];
  let runningTotal = 0;
  for (const activity of [...activities].sort((a, b) => a.priceUsd - b.priceUsd)) {
    if (runningTotal + activity.priceUsd <= Math.max(remaining, 0)) {
      chosenActivities.push(activity);
      runningTotal += activity.priceUsd;
    }
  }

  return { flight, stay, activities: chosenActivities };
}

// The LLM only makes structural selections (which IDs to pick); it never computes cost.
async function selectWithClaude(
  req: PlanRequest,
  flights: FlightOffer[],
  stays: StayOffer[],
  activities: ActivityOffer[]
): Promise<Selection> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 500,
    tools: [
      {
        name: "select_itinerary_items",
        description: "Select one flight, one stay, and zero or more activities for this trip by ID.",
        input_schema: {
          type: "object",
          properties: {
            flightId: { type: "string" },
            stayId: { type: "string" },
            activityIds: { type: "array", items: { type: "string" } },
          },
          required: ["flightId", "stayId", "activityIds"],
        },
      },
    ],
    tool_choice: { type: "tool", name: "select_itinerary_items" },
    messages: [
      {
        role: "user",
        content: `Traveler budget: $${req.budgetUsd} for ${req.tripLengthDays} nights. Interests: ${req.interests.join(", ") || "none"}.

Flights:
${flights.map((f) => `${f.id}: $${f.priceUsd} on ${f.carrier}`).join("\n")}

Stays (price is per night):
${stays.map((s) => `${s.id}: ${s.name}, $${s.pricePerNightUsd}/night, rating ${s.rating}`).join("\n")}

Activities:
${activities.map((a) => `${a.id}: ${a.name} ($${a.priceUsd}, category ${a.category})`).join("\n")}

Pick the flight and stay that best fit the budget and traveler preferences, plus any activities that align with their interests. You do not need to compute totals — just choose IDs.`,
      },
    ],
  });

  const toolUse = message.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    return selectDeterministic(req, flights, stays, activities);
  }

  const input = toolUse.input as { flightId: string; stayId: string; activityIds: string[] };
  const flight = flights.find((f) => f.id === input.flightId);
  const stay = stays.find((s) => s.id === input.stayId);
  if (!flight || !stay) {
    return selectDeterministic(req, flights, stays, activities);
  }

  const chosenActivities = activities.filter((a) => input.activityIds.includes(a.id));
  return { flight, stay, activities: chosenActivities };
}

function nextMonthDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}
