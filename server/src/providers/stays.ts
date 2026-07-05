import type { StayOffer, StayProvider, StaySearchParams } from "@wayfinder/shared";

const NAME_PREFIXES = ["Harbor", "Old Town", "Riverside", "Garden", "Central", "Skyline"];
const NAME_SUFFIXES = ["Inn", "Hotel", "Guesthouse", "Suites", "Lodge"];

export class MockStayProvider implements StayProvider {
  async search(params: StaySearchParams): Promise<StayOffer[]> {
    const seed = hashSeed(params.destination);
    return Array.from({ length: 3 }, (_, i) => {
      const prefix = NAME_PREFIXES[(seed + i) % NAME_PREFIXES.length];
      const suffix = NAME_SUFFIXES[(seed + i * 3) % NAME_SUFFIXES.length];
      return {
        id: `mock-stay-${i}-${params.destination}`,
        name: `${prefix} ${suffix}`,
        pricePerNightUsd: 65 + ((seed + i * 47) % 220),
        rating: Number((3.4 + ((seed + i * 13) % 16) / 10).toFixed(1)),
        location: params.destination,
      };
    });
  }
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function createStayProvider(): StayProvider {
  return new MockStayProvider();
}
