const KNOWN_ORIGINS: Record<string, string> = {
  "new york": "JFK",
  nyc: "JFK",
  boston: "BOS",
  chicago: "ORD",
  "san francisco": "SFO",
  "los angeles": "LAX",
  seattle: "SEA",
  denver: "DEN",
  miami: "MIA",
  atlanta: "ATL",
  london: "LHR",
  paris: "CDG",
  toronto: "YYZ",
  austin: "AUS",
  "washington dc": "IAD",
  "washington, dc": "IAD",
};

export function guessOriginIata(homeLocation: string): string {
  const key = homeLocation.trim().toLowerCase();
  return KNOWN_ORIGINS[key] ?? "JFK";
}
