import Anthropic from "@anthropic-ai/sdk";
import type { Destination, PlanRequest } from "@wayfinder/shared";
import { CANDIDATES, currentSeason, type DestinationCandidate } from "./destinations.js";

const MODEL = "claude-sonnet-5";

export async function chooseDestination(req: PlanRequest): Promise<Destination> {
  const season = currentSeason();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return apiKey ? chooseWithClaude(req, season, apiKey) : chooseDeterministic(req, season);
}

function score(candidate: DestinationCandidate, req: PlanRequest, season: string): number {
  const interestMatches = candidate.interests.filter((i) =>
    req.interests.some((wanted) => wanted.toLowerCase() === i)
  ).length;
  const seasonMatch = candidate.bestSeasons.includes(season as never) ? 1 : 0;
  const budgetFit = candidate.costTier <= budgetTier(req.budgetUsd) ? 1 : 0;
  return interestMatches * 3 + seasonMatch * 2 + budgetFit;
}

function budgetTier(budgetUsd: number): 1 | 2 | 3 {
  if (budgetUsd < 1500) return 1;
  if (budgetUsd < 3500) return 2;
  return 3;
}

function chooseDeterministic(req: PlanRequest, season: string): Destination {
  const ranked = [...CANDIDATES].sort((a, b) => score(b, req, season) - score(a, req, season));
  const pick = ranked[0];
  return {
    city: pick.city,
    country: pick.country,
    iataCode: pick.iataCode,
    season,
    rationale: `Matches your interests in ${req.interests.join(", ") || "general travel"} and is a strong ${season} destination within your budget.`,
  };
}

async function chooseWithClaude(req: PlanRequest, season: string, apiKey: string): Promise<Destination> {
  const client = new Anthropic({ apiKey });
  const candidateList = CANDIDATES.map(
    (c) => `${c.city}, ${c.country} (${c.iataCode}) — interests: ${c.interests.join("/")}, best seasons: ${c.bestSeasons.join("/")}, cost tier: ${c.costTier}`
  ).join("\n");

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 400,
    tools: [
      {
        name: "select_destination",
        description: "Select the single best destination for this trip from the candidate list.",
        input_schema: {
          type: "object",
          properties: {
            iataCode: { type: "string", description: "IATA code of the chosen candidate" },
            rationale: { type: "string", description: "One or two sentence explanation" },
          },
          required: ["iataCode", "rationale"],
        },
      },
    ],
    tool_choice: { type: "tool", name: "select_destination" },
    messages: [
      {
        role: "user",
        content: `Traveler profile:
- Budget: $${req.budgetUsd}
- Interests: ${req.interests.join(", ") || "none specified"}
- Home location: ${req.homeLocation}
- Trip length: ${req.tripLengthDays} days
- Current season: ${season}

Candidate destinations:
${candidateList}

Call select_destination with the single best match.`,
      },
    ],
  });

  const toolUse = message.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    return chooseDeterministic(req, season);
  }

  const input = toolUse.input as { iataCode: string; rationale: string };
  const match = CANDIDATES.find((c) => c.iataCode === input.iataCode);
  if (!match) {
    return chooseDeterministic(req, season);
  }

  return {
    city: match.city,
    country: match.country,
    iataCode: match.iataCode,
    season,
    rationale: input.rationale,
  };
}
