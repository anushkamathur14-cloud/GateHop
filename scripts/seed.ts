/**
 * Seed helper for Supabase.
 * In demo mode the app loads data from src/data/seed directly.
 * When Supabase env vars are set, run: npm run seed
 */
import { seed } from "../src/data/seed";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log("GateHop seed");
  console.log(`Airports: ${Object.keys(seed.airports).join(", ")}`);
  console.log(`Flights: ${seed.flights.length}`);
  console.log(`Facts: ${seed.facts.length}`);
  console.log(`Reports: ${seed.reports.length}`);
  console.log(`Disruptions: ${seed.disruptions.length}`);
  console.log(`Campaigns: ${seed.campaigns.length}`);
  console.log(`Merchant locations: ${seed.merchantLocations.length}`);
  console.log("Demo accounts:");
  for (const u of seed.demoUsers) {
    console.log(`  ${u.email} / ${u.password} (${u.role})`);
  }

  if (!url || !key) {
    console.log("\nNo Supabase credentials found — in-repo demo seed is active.");
    console.log("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to push SQL seed.");
    return;
  }

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(url, key);

  for (const code of Object.keys(seed.airports) as Array<keyof typeof seed.airports>) {
    const airport = seed.airports[code];
    await supabase.from("airports").upsert({
      code: airport.rules.code,
      name: airport.rules.name,
      city: airport.rules.city,
    });
    await supabase.from("map_nodes").upsert(airport.nodes.map((n) => ({
      id: n.id,
      airport_code: n.airportCode,
      type: n.type,
      label: n.label,
      terminal: n.terminal,
      concourse: n.concourse,
      floor: n.floor,
      x: n.x,
      y: n.y,
      zone_id: n.zoneId,
      accessible: n.accessible,
      metadata: n.metadata ?? {},
    })));
  }

  console.log("Supabase upsert complete (airports + nodes). Extend this script for full table coverage as needed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
