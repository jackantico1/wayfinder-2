import type { BookingReview, BookingResult, Itinerary, PlanRequest } from "@wayfinder/shared";

async function request<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? `Request to ${path} failed`);
  }
  return data as T;
}

export function planTrip(req: PlanRequest) {
  return request<{ destination: unknown; itinerary: Itinerary }>("/plan", req);
}

export function reviewBooking(itinerary: Itinerary) {
  return request<BookingReview>("/booking/review", { itinerary });
}

export function executeBooking(itinerary: Itinerary, confirmationToken: string) {
  return request<BookingResult>("/booking/execute", { itinerary, confirmationToken, confirm: true });
}
