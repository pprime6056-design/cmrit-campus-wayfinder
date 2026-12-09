# CMRIT Campus Wayfinder

Interactive pedestrian navigation, indoor floor directory, and campus issue reporting web app for **CMR Institute of Technology (CMRIT)**.

**Live Site:** https://cmrit-wayfinder.netlify.app

## Features

- **Interactive Campus Map:** Pan, zoom, and 360° rotation with upright collision-free labels and Light/Dark map themes ([CampusMap.jsx](src/components/CampusMap.jsx)).
- **Pedestrian Shortest-Path & Multi-Stop Routing:** Uses Dijkstra's algorithm ([dijkstra.js](src/utils/dijkstra.js)) strictly along mapped campus walkways ([navigationGraph.js](src/data/navigationGraph.js)), with visitor arrival presets (`East Gate`, `Back Gate`, `2W Parking`, `4W Parking`) and searchable **Start**, **Stop**, and **Destination** pickers ([LocationSearchSelect.jsx](src/components/LocationSearchSelect.jsx)).
- **Verified Building & Floor Guides:** Searchable interior venues and block-entry routing ([buildingDirectory.js](src/data/buildingDirectory.js)), including:
  - **A Block:** MBA & MCA Postgraduate departments
  - **B Block & Circular Bridge:** Underground labs (`CAED`, `C Programming`, `Math`), Ground floor (`Principal Office`, `Reception Cell`, `Admin`), 1F–4F Basic Science & Humanities, 2F Library, and 3F–4F Dwani Auditorium
  - **D Block:** Ground (`Incubation Centre`, `Maker Space`) and 1F (`Seminar Hall`, `DSA Lab`, `JAVA Lab`, `EDA Lab`)
  - **E Block:** Student Hostel
- **Live GPS & Active Walk Mode:** WGS84 affine calibration ([geoCalibration.js](src/data/geoCalibration.js)), compass Heading-Up rotation, live next-turn banner, and doorway arrival detection.
- **Meet-Up Pins & Destination QR Codes:** Tap and hold inside campus to drop a shareable meeting pin (native Share Sheet / WhatsApp / Gmail / QR), plus printable Destination QR codes (`?to=<id>&location=<id>`).
- **Campus Issue Reporting & Admin Resolution:** Multi-device issue feed, duplicate `+1 Same` confirmation, public map hazard alerts, and protected Admin resolution powered by **Supabase** (`public.campus_issues` with Row-Level Security in [supabase/schema.sql](supabase/schema.sql)).

## Tech Stack

- **Frontend:** React 19, Vite 8, Lucide Icons, `qrcode`
- **Backend / Database:** Supabase (PostgreSQL, Auth, Realtime)
- **Hosting:** Netlify (`netlify.toml`)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Supabase Project URL and public publishable/anon key (never put `service_role` in `VITE_` vars):
   ```bash
   cp .env.example .env
   ```
3. Apply [supabase/schema.sql](supabase/schema.sql) in your Supabase project's SQL Editor.
4. Start the dev server:
   ```bash
   npm run dev
   ```
5. Lint & build for production:
   ```bash
   npm run lint
   npm run build
   ```
   ##bharatesh
   ##Nikhil
   ##bharatesh
