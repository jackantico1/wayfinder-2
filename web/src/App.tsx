import { useState } from "react";
import type { BookingResult, Itinerary, PlanRequest } from "@wayfinder/shared";
import { executeBooking, planTrip, reviewBooking } from "./api.js";

type Step = "form" | "itinerary" | "review" | "booked";

const INTEREST_OPTIONS = ["food", "history", "nature", "nightlife", "art"];

export default function App() {
  const [step, setStep] = useState<Step>("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<PlanRequest>({
    budgetUsd: 2000,
    interests: ["food", "history"],
    homeLocation: "New York",
    tripLengthDays: 5,
  });

  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [reviewSummary, setReviewSummary] = useState<string | null>(null);
  const [confirmationToken, setConfirmationToken] = useState<string | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [booking, setBooking] = useState<BookingResult | null>(null);

  function toggleInterest(interest: string) {
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(interest)
        ? f.interests.filter((i) => i !== interest)
        : [...f.interests, interest],
    }));
  }

  async function handlePlan() {
    setLoading(true);
    setError(null);
    try {
      const { itinerary } = await planTrip(form);
      setItinerary(itinerary);
      setStep("itinerary");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleReview() {
    if (!itinerary) return;
    setLoading(true);
    setError(null);
    try {
      const { summary, confirmationToken } = await reviewBooking(itinerary);
      setReviewSummary(summary);
      setConfirmationToken(confirmationToken);
      setConfirmChecked(false);
      setStep("review");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleBook() {
    if (!itinerary || !confirmationToken || !confirmChecked) return;
    setLoading(true);
    setError(null);
    try {
      const result = await executeBooking(itinerary, confirmationToken);
      setBooking(result);
      setStep("booked");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Wayfinder</h1>
        <p className="mt-1 text-slate-600">Your agentic trip planner.</p>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {step === "form" && (
          <div className="mt-8 space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <Field label="Budget (USD)">
              <input
                type="number"
                className="input"
                value={form.budgetUsd}
                onChange={(e) => setForm({ ...form, budgetUsd: Number(e.target.value) })}
              />
            </Field>
            <Field label="Home location">
              <input
                type="text"
                className="input"
                value={form.homeLocation}
                onChange={(e) => setForm({ ...form, homeLocation: e.target.value })}
              />
            </Field>
            <Field label="Trip length (days)">
              <input
                type="number"
                className="input"
                value={form.tripLengthDays}
                onChange={(e) => setForm({ ...form, tripLengthDays: Number(e.target.value) })}
              />
            </Field>
            <Field label="Interests">
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full px-3 py-1 text-sm ${
                      form.interests.includes(interest)
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </Field>
            <button className="btn-primary" onClick={handlePlan} disabled={loading}>
              {loading ? "Planning..." : "Plan my trip"}
            </button>
          </div>
        )}

        {step === "itinerary" && itinerary && (
          <ItineraryView itinerary={itinerary} onReview={handleReview} onBack={() => setStep("form")} loading={loading} />
        )}

        {step === "review" && itinerary && reviewSummary && (
          <div className="mt-8 space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Confirm your booking</h2>
            <p className="text-sm text-slate-700">{reviewSummary}</p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
              />
              I confirm I want to book this trip and authorize payment.
            </label>
            <div className="flex gap-3">
              <button className="btn-secondary" onClick={() => setStep("itinerary")}>
                Back
              </button>
              <button className="btn-primary" onClick={handleBook} disabled={!confirmChecked || loading}>
                {loading ? "Booking..." : "Book now"}
              </button>
            </div>
          </div>
        )}

        {step === "booked" && booking && (
          <div className="mt-8 space-y-3 rounded-lg border border-green-200 bg-green-50 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-green-800">Booking confirmed</h2>
            <p className="text-sm text-green-900">Booking ID: {booking.bookingId}</p>
            <p className="text-sm text-green-900">Flight order: {booking.flightOrderId}</p>
            <p className="text-sm text-green-900">Stay confirmation: {booking.stayConfirmationId}</p>
            <p className="text-sm text-green-900">Total charged: ${booking.totalChargedUsd}</p>
            <button
              className="btn-secondary mt-2"
              onClick={() => {
                setStep("form");
                setItinerary(null);
                setBooking(null);
              }}
            >
              Plan another trip
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function ItineraryView({
  itinerary,
  onReview,
  onBack,
  loading,
}: {
  itinerary: Itinerary;
  onReview: () => void;
  onBack: () => void;
  loading: boolean;
}) {
  return (
    <div className="mt-8 space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold">
          {itinerary.destination.city}, {itinerary.destination.country}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{itinerary.destination.rationale}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="font-medium">Flight</div>
          <div>{itinerary.flight.carrier} — ${itinerary.flight.priceUsd}</div>
        </div>
        <div>
          <div className="font-medium">Stay</div>
          <div>
            {itinerary.stay.name} — ${itinerary.stay.pricePerNightUsd}/night
          </div>
        </div>
      </div>

      <div>
        <div className="text-sm font-medium">Activities</div>
        <ul className="mt-1 list-inside list-disc text-sm text-slate-700">
          {itinerary.activities.map((a) => (
            <li key={a.id}>
              {a.name} — ${a.priceUsd}
            </li>
          ))}
          {itinerary.activities.length === 0 && <li className="list-none text-slate-500">None selected</li>}
        </ul>
      </div>

      <div className={`rounded-md px-4 py-3 text-sm ${itinerary.withinBudget ? "bg-slate-100" : "bg-amber-50"}`}>
        Total: ${itinerary.totalCostUsd} of ${itinerary.budgetUsd} budget —{" "}
        {itinerary.withinBudget ? "within budget" : "over budget"}
      </div>

      <div className="flex gap-3">
        <button className="btn-secondary" onClick={onBack}>
          Start over
        </button>
        <button className="btn-primary" onClick={onReview} disabled={loading}>
          {loading ? "Loading..." : "Review booking"}
        </button>
      </div>
    </div>
  );
}
