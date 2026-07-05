import type { FlightOffer, FlightProvider, FlightSearchParams } from "@wayfinder/shared";

const DUFFEL_API = "https://api.duffel.com";

// Real Duffel test-mode integration. Requires DUFFEL_TEST_TOKEN (a `duffel_test_...` token).
export class DuffelFlightProvider implements FlightProvider {
  constructor(private readonly token: string) {}

  async search(params: FlightSearchParams): Promise<FlightOffer[]> {
    const requestRes = await fetch(`${DUFFEL_API}/air/offer_requests?return_offers=true`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        data: {
          slices: [
            { origin: params.origin, destination: params.destination, departure_date: params.departDate },
            { origin: params.destination, destination: params.origin, departure_date: params.returnDate },
          ],
          passengers: [{ type: "adult" }],
          cabin_class: "economy",
        },
      }),
    });

    if (!requestRes.ok) {
      throw new Error(`Duffel offer request failed: ${requestRes.status} ${await requestRes.text()}`);
    }

    const body = (await requestRes.json()) as {
      data: { offers: Array<{ id: string; total_amount: string; owner: { name: string } }> };
    };

    return body.data.offers.slice(0, 5).map((offer) => ({
      id: offer.id,
      origin: params.origin,
      destination: params.destination,
      departDate: params.departDate,
      returnDate: params.returnDate,
      priceUsd: Number(offer.total_amount),
      carrier: offer.owner.name,
    }));
  }

  async bookOrder(offerId: string): Promise<string> {
    const res = await fetch(`${DUFFEL_API}/air/orders`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        data: {
          type: "instant",
          selected_offers: [offerId],
          payments: [{ type: "balance", currency: "USD", amount: "0.00" }],
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Duffel order failed: ${res.status} ${await res.text()}`);
    }

    const body = (await res.json()) as { data: { id: string } };
    return body.data.id;
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      "Duffel-Version": "v2",
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }
}

export class MockFlightProvider implements FlightProvider {
  async search(params: FlightSearchParams): Promise<FlightOffer[]> {
    const basePrice = 220 + hashSeed(params.origin + params.destination) % 400;
    return [
      {
        id: `mock-flight-1-${params.destination}`,
        origin: params.origin,
        destination: params.destination,
        departDate: params.departDate,
        returnDate: params.returnDate,
        priceUsd: basePrice,
        carrier: "MockAir",
      },
      {
        id: `mock-flight-2-${params.destination}`,
        origin: params.origin,
        destination: params.destination,
        departDate: params.departDate,
        returnDate: params.returnDate,
        priceUsd: basePrice + 85,
        carrier: "WayfinderJet",
      },
    ];
  }

  async bookOrder(offerId: string): Promise<string> {
    return `mock-order-${offerId}`;
  }
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function createFlightProvider(): DuffelFlightProvider | MockFlightProvider {
  const token = process.env.DUFFEL_TEST_TOKEN;
  return token ? new DuffelFlightProvider(token) : new MockFlightProvider();
}
