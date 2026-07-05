import type { ActivityOffer, ActivityProvider, ActivitySearchParams } from "@wayfinder/shared";

const TEMPLATES: Record<string, Array<{ name: string; priceUsd: number; durationHours: number }>> = {
  food: [
    { name: "Local Food Market Tour", priceUsd: 45, durationHours: 3 },
    { name: "Chef's Table Tasting Menu", priceUsd: 120, durationHours: 2 },
  ],
  history: [
    { name: "Old City Walking Tour", priceUsd: 25, durationHours: 2.5 },
    { name: "Museum & Heritage Pass", priceUsd: 35, durationHours: 4 },
  ],
  nature: [
    { name: "Coastal Hiking Excursion", priceUsd: 55, durationHours: 5 },
    { name: "National Park Day Trip", priceUsd: 90, durationHours: 8 },
  ],
  nightlife: [
    { name: "Rooftop Bar Crawl", priceUsd: 60, durationHours: 3 },
    { name: "Live Music Venue Night", priceUsd: 40, durationHours: 3 },
  ],
  art: [
    { name: "Contemporary Art Gallery Circuit", priceUsd: 30, durationHours: 3 },
    { name: "Street Art Bike Tour", priceUsd: 50, durationHours: 3 },
  ],
  default: [
    { name: "City Highlights Tour", priceUsd: 40, durationHours: 4 },
    { name: "Sunset Viewpoint Excursion", priceUsd: 30, durationHours: 2 },
  ],
};

export class MockActivityProvider implements ActivityProvider {
  async search(params: ActivitySearchParams): Promise<ActivityOffer[]> {
    const categories = params.interests.length > 0 ? params.interests : ["default"];
    const offers: ActivityOffer[] = [];
    for (const category of categories) {
      const key = category.toLowerCase();
      const templates = TEMPLATES[key] ?? TEMPLATES.default;
      templates.forEach((t, i) => {
        offers.push({
          id: `mock-activity-${key}-${i}-${params.destination}`,
          name: t.name,
          priceUsd: t.priceUsd,
          category: key,
          durationHours: t.durationHours,
        });
      });
    }
    return offers;
  }
}

export function createActivityProvider(): ActivityProvider {
  return new MockActivityProvider();
}
