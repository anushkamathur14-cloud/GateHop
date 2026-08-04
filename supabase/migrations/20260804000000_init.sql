-- GateHop schema + RLS
-- Apply with Supabase CLI when SUPABASE_URL is configured.
-- Demo mode does not require this migration.

create extension if not exists "pgcrypto";

create type public.user_role as enum (
  'traveler',
  'registered_traveler',
  'retail_partner',
  'moderator'
);

create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  role public.user_role not null default 'registered_traveler',
  display_name text,
  created_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references public.users(id) on delete cascade,
  dietary text[] not null default '{}',
  accessibility_needs boolean not null default false,
  personalized_sponsored_disabled boolean not null default false,
  security_preference text not null default 'standard',
  updated_at timestamptz not null default now()
);

create table public.airports (
  code text primary key,
  name text not null,
  city text not null
);

create table public.terminals (
  id text primary key,
  airport_code text not null references public.airports(code),
  name text not null
);

create table public.concourses (
  id text primary key,
  airport_code text not null references public.airports(code),
  terminal_id text references public.terminals(id),
  name text not null
);

create table public.floors (
  id text primary key,
  airport_code text not null references public.airports(code),
  level integer not null,
  label text not null
);

create table public.map_nodes (
  id text primary key,
  airport_code text not null references public.airports(code),
  type text not null,
  label text not null,
  terminal text,
  concourse text,
  floor integer not null default 1,
  x numeric not null,
  y numeric not null,
  zone_id text not null,
  accessible boolean not null default true,
  metadata jsonb not null default '{}'::jsonb
);

create table public.map_edges (
  id text primary key,
  airport_code text not null references public.airports(code),
  from_node_id text not null references public.map_nodes(id),
  to_node_id text not null references public.map_nodes(id),
  distance_meters numeric not null,
  expected_seconds numeric not null,
  floor_change boolean not null default false,
  security_boundary boolean not null default false,
  accessible boolean not null default true,
  requires_train boolean not null default false,
  train_frequency_seconds numeric,
  temporarily_closed boolean not null default false,
  congestion_multiplier numeric not null default 1,
  source_confidence numeric not null default 1,
  bidirectional boolean not null default true
);

create table public.points_of_interest (
  id text primary key,
  airport_code text not null references public.airports(code),
  node_id text references public.map_nodes(id),
  name text not null,
  category text not null,
  terminal text,
  concourse text,
  floor integer not null default 1,
  x numeric not null,
  y numeric not null,
  before_security boolean not null default false,
  open_now boolean not null default true,
  hours_label text,
  dietary text[] not null default '{}',
  tags text[] not null default '{}',
  average_service_minutes integer not null default 10,
  mobile_ordering boolean not null default false,
  quality_score numeric not null default 0.7,
  is_sample_merchant boolean not null default true,
  temporarily_closed boolean not null default false
);

create table public.poi_hours (
  id uuid primary key default gen_random_uuid(),
  poi_id text not null references public.points_of_interest(id) on delete cascade,
  day_of_week integer not null,
  open_time text not null,
  close_time text not null
);

create table public.airport_facts (
  id text primary key,
  airport_code text not null references public.airports(code),
  headline text not null,
  fact_text text not null,
  category text not null,
  source_name text not null,
  source_reference text not null,
  verification_status text not null default 'draft',
  last_reviewed_date date,
  related_location_id text
);

create table public.flights (
  provider_flight_id text primary key,
  airline_code text not null,
  flight_number text not null,
  origin text not null,
  destination text not null,
  scheduled_departure timestamptz not null,
  estimated_departure timestamptz not null,
  status text not null,
  terminal text,
  concourse text,
  gate text,
  previous_gate text,
  baggage_claim text,
  last_updated timestamptz not null default now(),
  provider_name text not null,
  is_demo boolean not null default true
);

create table public.flight_updates (
  id uuid primary key default gen_random_uuid(),
  provider_flight_id text not null references public.flights(provider_flight_id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table public.security_checkpoints (
  checkpoint_id text primary key,
  airport text not null references public.airports(code),
  checkpoint_name text not null,
  supports_precheck boolean not null default true,
  supports_clear boolean not null default false,
  accessible boolean not null default true
);

create table public.security_wait_updates (
  id uuid primary key default gen_random_uuid(),
  checkpoint_id text not null references public.security_checkpoints(checkpoint_id),
  standard_wait_minutes integer not null,
  precheck_wait_minutes integer not null,
  clear_wait_minutes integer not null,
  open_status text not null,
  source_type text not null,
  confidence numeric not null,
  last_updated timestamptz not null default now()
);

create table public.community_reports (
  id text primary key,
  airport_code text not null references public.airports(code),
  terminal text,
  concourse text,
  node_id text,
  poi_id text,
  category text not null,
  description text not null,
  status text not null,
  confidence_score numeric not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  confirmation_count integer not null default 0,
  rejection_count integer not null default 0,
  moderator_verified boolean not null default false,
  official_verified boolean not null default false,
  anonymous boolean not null default true,
  user_id uuid references public.users(id),
  photo_url text,
  currently_here boolean not null default false
);

create table public.report_confirmations (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references public.community_reports(id) on delete cascade,
  user_id uuid,
  vote text not null,
  created_at timestamptz not null default now()
);

create table public.official_disruptions (
  id text primary key,
  airport_code text not null references public.airports(code),
  title text not null,
  description text not null,
  affected_node_ids text[] not null default '{}',
  affected_edge_ids text[] not null default '{}',
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null
);

create table public.merchants (
  id text primary key,
  name text not null,
  owner_user_id uuid references public.users(id)
);

create table public.merchant_locations (
  id text primary key,
  merchant_id text not null references public.merchants(id) on delete cascade,
  name text not null,
  airport_code text not null references public.airports(code),
  terminal text not null,
  concourse text,
  poi_id text,
  hours text,
  categories text[] not null default '{}',
  dietary text[] not null default '{}',
  mobile_ordering boolean not null default false,
  average_service_minutes integer not null default 10,
  temporarily_closed boolean not null default false,
  logo_url text
);

create table public.campaigns (
  id text primary key,
  merchant_location_id text not null references public.merchant_locations(id) on delete cascade,
  name text not null,
  airport_code text not null,
  terminal text,
  concourse text,
  message text not null,
  offer text not null,
  max_detour_minutes integer not null,
  min_minutes_before_boarding integer not null,
  daily_budget numeric not null,
  bid numeric not null,
  active boolean not null default true,
  start_date date not null,
  end_date date not null
);

create table public.campaign_targeting (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id) on delete cascade,
  zone_ids text[] not null default '{}',
  categories text[] not null default '{}',
  days_of_week integer[] not null default '{}',
  active_hours jsonb not null default '{}'::jsonb,
  flight_type text not null default 'any'
);

create table public.sponsored_impressions (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id) on delete cascade,
  session_id text not null,
  zone_id text,
  created_at timestamptz not null default now()
);

create table public.sponsored_clicks (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id) on delete cascade,
  session_id text not null,
  zone_id text,
  created_at timestamptz not null default now()
);

create table public.navigation_actions (
  id uuid primary key default gen_random_uuid(),
  campaign_id text,
  session_id text not null,
  zone_id text,
  action text not null,
  created_at timestamptz not null default now()
);

create table public.offer_redemptions (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(id) on delete cascade,
  session_id text not null,
  created_at timestamptz not null default now()
);

create table public.saved_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  session_id text,
  consent_type text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);

create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  request_type text not null,
  status text not null default 'received',
  created_at timestamptz not null default now()
);

create index map_nodes_airport_idx on public.map_nodes(airport_code);
create index map_edges_airport_idx on public.map_edges(airport_code);
create index poi_airport_idx on public.points_of_interest(airport_code);
create index reports_airport_status_idx on public.community_reports(airport_code, status);
create index flights_origin_idx on public.flights(origin);
create index campaigns_airport_idx on public.campaigns(airport_code);
create index impressions_campaign_idx on public.sponsored_impressions(campaign_id, created_at);

alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.saved_trips enable row level security;
alter table public.community_reports enable row level security;
alter table public.merchants enable row level security;
alter table public.merchant_locations enable row level security;
alter table public.campaigns enable row level security;
alter table public.sponsored_impressions enable row level security;
alter table public.privacy_requests enable row level security;

alter table public.airports enable row level security;
alter table public.map_nodes enable row level security;
alter table public.map_edges enable row level security;
alter table public.points_of_interest enable row level security;
alter table public.airport_facts enable row level security;

-- Travelers: own personal data only
create policy users_self on public.users
  for select using (auth.uid() = id);

create policy prefs_self on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy trips_self on public.saved_trips
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Public read for operational airport data
create policy airports_read on public.airports for select using (true);
create policy nodes_read on public.map_nodes for select using (true);
create policy edges_read on public.map_edges for select using (true);
create policy pois_read on public.points_of_interest for select using (true);
create policy facts_read on public.airport_facts for select using (verification_status = 'published');

-- Reports: anyone can insert anonymous; owners/moderators manage
create policy reports_read on public.community_reports for select using (true);
create policy reports_insert on public.community_reports for insert with check (true);

create policy privacy_self on public.privacy_requests
  for insert with check (auth.uid() = user_id or user_id is null);

-- Partner scoped access helpers expect merchants.owner_user_id = auth.uid()
create policy merchant_owner on public.merchants
  for all using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

create policy merchant_locations_owner on public.merchant_locations
  for all using (
    exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_user_id = auth.uid()
    )
  );

create policy campaigns_owner on public.campaigns
  for all using (
    exists (
      select 1
      from public.merchant_locations ml
      join public.merchants m on m.id = ml.merchant_id
      where ml.id = merchant_location_id and m.owner_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.merchant_locations ml
      join public.merchants m on m.id = ml.merchant_id
      where ml.id = merchant_location_id and m.owner_user_id = auth.uid()
    )
  );

-- Aggregated impressions readable by campaign owner only (no raw traveler identity beyond session hash)
create policy impressions_owner_read on public.sponsored_impressions
  for select using (
    exists (
      select 1
      from public.campaigns c
      join public.merchant_locations ml on ml.id = c.merchant_location_id
      join public.merchants m on m.id = ml.merchant_id
      where c.id = campaign_id and m.owner_user_id = auth.uid()
    )
  );
