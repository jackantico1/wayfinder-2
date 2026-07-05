export interface PlanRequest {
  budgetUsd: number;
  interests: string[];
  homeLocation: string;
  tripLengthDays: number;
}

export interface Destination {
  city: string;
  country: string;
  iataCode: string;
  rationale: string;
  season: string;
}

export interface FlightOffer {
  id: string;
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  priceUsd: number;
  carrier: string;
}

export interface StayOffer {
  id: string;
  name: string;
  pricePerNightUsd: number;
  rating: number;
  location: string;
}

export interface ActivityOffer {
  id: string;
  name: string;
  priceUsd: number;
  category: string;
  durationHours: number;
}

export interface WeatherForecast {
  date: string;
  highF: number;
  lowF: number;
  condition: string;
}

export interface Itinerary {
  destination: Destination;
  flight: FlightOffer;
  stay: StayOffer;
  activities: ActivityOffer[];
  weather: WeatherForecast[];
  nights: number;
  totalCostUsd: number;
  budgetUsd: number;
  withinBudget: boolean;
  costBreakdown: {
    flightUsd: number;
    stayUsd: number;
    activitiesUsd: number;
  };
}

export interface BookingReview {
  itinerary: Itinerary;
  confirmationToken: string;
  summary: string;
}

export interface BookingRequest {
  itinerary: Itinerary;
  confirmationToken: string;
  confirm: boolean;
}

export interface BookingResult {
  bookingId: string;
  status: "confirmed";
  flightOrderId: string;
  stayConfirmationId: string;
  totalChargedUsd: number;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
}

export interface StaySearchParams {
  destination: string;
  checkIn: string;
  checkOut: string;
}

export interface ActivitySearchParams {
  destination: string;
  interests: string[];
}

export interface WeatherSearchParams {
  destination: string;
  startDate: string;
  days: number;
}

export interface FlightProvider {
  search(params: FlightSearchParams): Promise<FlightOffer[]>;
}

export interface StayProvider {
  search(params: StaySearchParams): Promise<StayOffer[]>;
}

export interface ActivityProvider {
  search(params: ActivitySearchParams): Promise<ActivityOffer[]>;
}

export interface WeatherProvider {
  forecast(params: WeatherSearchParams): Promise<WeatherForecast[]>;
}
