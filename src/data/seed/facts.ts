import type { AirportFact } from "@/domain/schemas";

const published = (airportCode: "SEA" | "ORD" | "ATL", id: string, headline: string, factText: string, sourceName: string, sourceReference: string): AirportFact => ({
  id, airportCode, headline, factText, category: "airport_history", sourceName, sourceReference,
  verificationStatus: "published", lastReviewedDate: "2026-08-01",
});

export const facts: AirportFact[] = [
  published("SEA", "SEA-wildlife-biologist", "SEA employs a wildlife biologist", "Seattle-Tacoma International Airport employs a wildlife biologist to help reduce wildlife hazards around airfield operations.", "Port of Seattle", "SEA Wildlife Hazard Management Program"),
  published("SEA", "SEA-link", "Link light rail serves SEA", "Link light rail provides a direct public-transit connection between SEA and downtown Seattle.", "Sound Transit", "Link 1 Line station information"),
  published("SEA", "SEA-concourse-a", "Concourse A is connected post-security", "Concourse A is accessible from the main terminal after security screening.", "Port of Seattle", "SEA terminal map"),
  published("SEA", "SEA-north-satellite", "North Satellite has dining options", "The North Satellite contains dining, retail, and traveler amenities.", "Port of Seattle", "SEA dining and retail directory"),
  published("SEA", "SEA-central-terminal", "The central terminal is a hub", "SEA's central terminal connects its concourses and satellites.", "Port of Seattle", "SEA terminal map"),
  published("SEA", "SEA-parking", "The garage connects to the terminal", "SEA's parking garage has pedestrian access to the terminal.", "Port of Seattle", "SEA parking guide"),
  published("ORD", "ORD-orchard-field", "O'Hare was Orchard Field", "O'Hare's airport code ORD comes from its former name, Orchard Field.", "Chicago Department of Aviation", "O'Hare history"),
  published("ORD", "ORD-butch-ohare", "Butch O'Hare inspired the airport name", "The airport is named for World War II naval aviator Edward 'Butch' O'Hare.", "Chicago Department of Aviation", "O'Hare history"),
  published("ORD", "ORD-cta", "CTA Blue Line reaches O'Hare", "The CTA Blue Line serves O'Hare with a station at the airport.", "Chicago Transit Authority", "Blue Line service information"),
  published("ORD", "ORD-ats", "ATS links terminals", "The Airport Transit System links terminals and airport facilities at O'Hare.", "Chicago Department of Aviation", "ATS guide"),
  published("ORD", "ORD-terminal-five", "Terminal 5 handles international operations", "Terminal 5 is O'Hare's international terminal.", "Chicago Department of Aviation", "Terminal 5 information"),
  published("ORD", "ORD-four-terminals", "O'Hare has four passenger terminals", "O'Hare passenger operations span Terminals 1, 2, 3, and 5.", "Chicago Department of Aviation", "Terminal directory"),
  published("ATL", "ATL-plane-train-loop", "The Plane Train runs a three-mile loop", "ATL's Plane Train operates on a three-mile underground loop connecting concourses.", "Hartsfield-Jackson Atlanta International Airport", "Plane Train information"),
  published("ATL", "ATL-marta", "MARTA is inside the Domestic Terminal", "MARTA rail service arrives inside ATL's Domestic Terminal.", "MARTA", "Airport Station information"),
  published("ATL", "ATL-busiest", "ATL is a major global hub", "ATL serves as a major domestic and international connecting hub.", "Hartsfield-Jackson Atlanta International Airport", "Airport facts"),
  published("ATL", "ATL-concourses", "Plane Train serves seven stations", "The Plane Train serves the T, A, B, C, D, E, and F concourse stations.", "Hartsfield-Jackson Atlanta International Airport", "Plane Train information"),
  published("ATL", "ATL-international", "International Terminal is separate", "ATL's International Terminal has its own curbside check-in area.", "Hartsfield-Jackson Atlanta International Airport", "International Terminal guide"),
  published("ATL", "ATL-domestic", "Domestic terminal has two sides", "The Domestic Terminal includes North and South terminal areas.", "Hartsfield-Jackson Atlanta International Airport", "Domestic Terminal guide"),
];
