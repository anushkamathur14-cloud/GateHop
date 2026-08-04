export const brand = {
  name: "GateHop",
  tagline: "Know where to go, what is open, and what is worth the detour.",
  shortDescription:
    "Your airport companion for routes, waits, and worthwhile stops.",
  privacyBlurb:
    "GateHop can use your airport zone to recommend routes and nearby places. Your precise location is not shared with retailers.",
  copy: {
    factHome: "Tiny airport trivia for your very large terminal walk.",
    factTrain: "A fact for the Plane Train.",
    factGate: "Your gate may change. History usually does not.",
    factBoarding: "Learn something while pretending not to watch the boarding clock.",
    demoBadge: "Demo data",
    sponsoredBadge: "Sponsored",
    communityBadge: "Community-reported",
    officialBadge: "Officially verified",
    airlineDisclaimer: "Confirm with your airline",
    whySponsored: "Why am I seeing this?",
    turnOffPersonalized: "Turn off personalized recommendations",
  },
} as const;

export type BrandConfig = typeof brand;
