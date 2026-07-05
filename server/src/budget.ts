import type { ActivityOffer, FlightOffer, StayOffer } from "@wayfinder/shared";

export interface CostBreakdown {
  flightUsd: number;
  stayUsd: number;
  activitiesUsd: number;
  totalUsd: number;
}

// The server owns all cost/budget math — nothing here is ever delegated to the LLM.
export function computeCost(
  flight: FlightOffer,
  stay: StayOffer,
  activities: ActivityOffer[],
  nights: number
): CostBreakdown {
  const flightUsd = round2(flight.priceUsd);
  const stayUsd = round2(stay.pricePerNightUsd * nights);
  const activitiesUsd = round2(activities.reduce((sum, a) => sum + a.priceUsd, 0));
  return {
    flightUsd,
    stayUsd,
    activitiesUsd,
    totalUsd: round2(flightUsd + stayUsd + activitiesUsd),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
