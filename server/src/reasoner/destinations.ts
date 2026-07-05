export interface DestinationCandidate {
  city: string;
  country: string;
  iataCode: string;
  interests: string[];
  bestSeasons: Array<"winter" | "spring" | "summer" | "fall">;
  costTier: 1 | 2 | 3;
}

export const CANDIDATES: DestinationCandidate[] = [
  { city: "Lisbon", country: "Portugal", iataCode: "LIS", interests: ["food", "history", "art"], bestSeasons: ["spring", "fall"], costTier: 1 },
  { city: "Kyoto", country: "Japan", iataCode: "UKY", interests: ["history", "art", "nature"], bestSeasons: ["spring", "fall"], costTier: 2 },
  { city: "Mexico City", country: "Mexico", iataCode: "MEX", interests: ["food", "art", "nightlife"], bestSeasons: ["winter", "spring"], costTier: 1 },
  { city: "Queenstown", country: "New Zealand", iataCode: "ZQN", interests: ["nature"], bestSeasons: ["summer", "winter"], costTier: 3 },
  { city: "Marrakech", country: "Morocco", iataCode: "RAK", interests: ["history", "food"], bestSeasons: ["winter", "spring", "fall"], costTier: 1 },
  { city: "Berlin", country: "Germany", iataCode: "BER", interests: ["nightlife", "art", "history"], bestSeasons: ["summer"], costTier: 2 },
  { city: "Reykjavik", country: "Iceland", iataCode: "KEF", interests: ["nature"], bestSeasons: ["summer"], costTier: 3 },
  { city: "Bangkok", country: "Thailand", iataCode: "BKK", interests: ["food", "nightlife"], bestSeasons: ["winter"], costTier: 1 },
  { city: "Cape Town", country: "South Africa", iataCode: "CPT", interests: ["nature", "food"], bestSeasons: ["summer", "fall"], costTier: 2 },
  { city: "Buenos Aires", country: "Argentina", iataCode: "EZE", interests: ["nightlife", "food", "art"], bestSeasons: ["summer", "fall"], costTier: 1 },
];

export function currentSeason(date: Date = new Date()): "winter" | "spring" | "summer" | "fall" {
  const month = date.getMonth();
  if (month === 11 || month <= 1) return "winter";
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  return "fall";
}
