# Bon Voyage <img align="center" width="35px" src="./public/icons/icon-192.png"/>

> #### Explore the world, plan trips together, and collect stamps in your travel passport.
>
> 探索世界、和旅伴一起規劃行程、把去過的國家蓋進旅行護照。
> <br/>Fun fact: `"Bon Voyage!"` means "Have a nice trip!" in French.

<p align="center">
  <img src="./readme_assets/v2/hero.gif" alt="A plane flies across the screen and the globe hero appears" width="720"/>
</p>

**Try it: [bon-voyage-virid.vercel.app](https://bon-voyage-virid.vercel.app/)**

- Demo account: `traveler@gmail.com` / `travelergogo123` (or "Use the demo account" in the sign-in dialog). AI features work for any signed-in account.
- Works in 繁體中文, English and 日本語, in light and dark mode, and can be installed as an app.

## Contents

- [Motivation](#motivation)
- [Features](#features)
  - [Explore an interactive globe](#explore-an-interactive-globe)
  - [Curated trip guides](#curated-trip-guides)
  - [Written guides](#written-guides)
  - [Plan a trip](#plan-a-trip)
  - [Travel together](#travel-together)
  - [My travel passport](#my-travel-passport)
  - [Travel stories](#travel-stories)
  - [360° VR](#360-vr)
  - [Sign in, languages, themes and PWA](#sign-in-languages-themes-and-pwa)
  - [On your phone](#on-your-phone)
- [Built with](#built-with)
- [Run locally](#run-locally)
- [Project structure](#project-structure)
- [Contact](#contact)

## Motivation

"Life is a journey, not a destination", so goes the saying. Planning a trip, from finding places to arranging each day, takes time, and so does writing about it afterwards. Bon Voyage puts it all in one place: ideas before the trip, a shared plan during it, and a passport and stories after it.

## Features

### Explore an interactive globe

Drag to spin, scroll or pinch to zoom. Click a country to see its capital, search its cities, or start planning a trip there.

![Country panel on the globe](./readme_assets/v2/country.webp)

### Curated trip guides

Hand-written, day-by-day routes with a photo for every stop, how long to stay, practical notes, where each night is spent and a Google Maps link for every place. Apply a guide to your own trips in one click, or record it as a trip you already took.

![Guide list](./readme_assets/v2/guides.webp)

![A guide day with stops and tonight's stay](./readme_assets/v2/guide-day.webp)

### Written guides

Long-form guides written by the author, shown on the guides page, as static pages that search engines can read: itineraries, car rental, lodging, shopping lists and single attractions for Iceland, Turkey, Chiang Mai and the Nordics. Each post is a markdown file in `content/blog` with hotel and ticket cards that link out to Booking.com, Agoda, Klook and KKday, a table of contents, Open Graph tags, Article structured data and a sitemap.

### Plan a trip

- **New trip**: pick dates on a calendar (departure, then return) with quick picks for weekends and 3/5/7 days, or let **AI plan the whole itinerary** from a destination, interests and pace.
- **Planner**: drag stops between days, see the route, distance and drive time for each day on the map, and ask **AI for the next stop** nearby.
- **Add stops** from Google Places search, attractions near the day's last stop, or your favourites.

![New trip page](./readme_assets/v2/new-trip.webp)

![Planner with route map](./readme_assets/v2/planner.webp)

<p align="center">
  <img src="./readme_assets/v2/add-place.gif" alt="Searching for a place and adding it to day 1" width="420"/>
</p>

### Travel together

Invite travel buddies to a trip by email. Everyone edits the same plan in real time and talks in the trip chat, which shows who said what.

### My travel passport

Finished trips stamp the countries they visited automatically, and you can add places by hand. The globe lights up where you have been, next to a passport you can leaf through.

![Travel passport](./readme_assets/v2/passport.webp)

<p align="center">
  <img src="./readme_assets/v2/passport.gif" alt="Turning the pages of the passport" width="520"/>
</p>

### Travel stories

Write a story from one of your trips, add photos, and publish it. Browse stories from other travellers and save the ones you like.

![Travel stories](./readme_assets/v2/stories.webp)

### 360° VR

Walk around famous places in 360° Street View before you go, and add them to a trip or your favourites.

![360° VR](./readme_assets/v2/vr.webp)

### Sign in, languages, themes and PWA

- Sign in with **Google** or email, from a boarding-pass styled dialog.
- 繁體中文 / English / 日本語, light and dark mode.
- **Installable PWA**: add it to your home screen; pages and trips you have opened still load offline.

![Sign-in dialog](./readme_assets/v2/sign-in.webp)

![Light mode](./readme_assets/v2/light-guides.webp)

### On your phone

<p align="center">
  <img src="./readme_assets/v2/mobile-home.webp" alt="Home on a phone" width="260"/>
  <img src="./readme_assets/v2/mobile-guide.webp" alt="Guide on a phone" width="260"/>
  <img src="./readme_assets/v2/mobile-passport.webp" alt="Passport on a phone" width="260"/>
</p>

## Built with <img align="center" width="24px" src="./readme_assets/heart.png"/> and

- **Front end**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **UI**: Radix UI primitives in the shadcn/ui style, Motion, lucide-react, Sonner, next-themes, react-day-picker, dnd-kit
- **Maps**: Google Maps JavaScript API (Places, Directions, Geocoding), `@react-google-maps/api`, `use-places-autocomplete`; the globe is drawn with d3-geo and TopoJSON (world-atlas)
- **Backend**: Firebase Authentication (Google, email), Cloud Firestore (with offline persistence), Cloud Storage
- **AI**: Claude API (Anthropic SDK) behind server routes for trip planning and next-stop ideas
- **Content**: Wikipedia and Wikimedia Commons for place photos and introductions, cached in Firestore
- **Platform**: PWA (web app manifest and service worker), Vercel hosting, GitHub Actions CI (type check, lint, build)

## Run locally

### Prerequisites

- Node.js 20.9 or later and pnpm 9.15.4 (the version in `package.json`).
- A Firebase project with **Authentication** (Google and email/password), **Cloud Firestore**, and **Cloud Storage** enabled. Add `localhost` to Firebase Authentication's authorized domains.
- A Google Maps Platform API key with billing enabled and the Maps JavaScript, Places, Directions, and Geocoding APIs enabled.
- An Anthropic API key if you want to use the AI itinerary planner and nearby-stop suggestions.

### Setup

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Fill in `.env.local` with the Firebase web app config and Google Maps key. The variable names and optional AI settings are documented in [`.env.example`](./.env.example). Set `ANTHROPIC_API_KEY` to enable the AI routes; any signed-in user can use them, up to `AI_DAILY_LIMIT` calls a day (default 10). Keep the key server-only: do not add the `NEXT_PUBLIC_` prefix. Set a monthly spend limit in the Anthropic Console as the hard cap.

Open [http://localhost:3000](http://localhost:3000). Without the Anthropic settings, the rest of the app can still be explored, but the AI features will be unavailable.

Useful scripts: `pnpm typecheck`, `pnpm eslint`, `pnpm build`, and `pnpm start` (serve a production build). The service worker only registers in production builds.

### Production smoke test

`pnpm test:smoke` opens the live site in Chrome and checks that the main pages show real content. It never writes data. GitHub Actions runs it every day (`.github/workflows/smoke.yml`), and a failed run emails the repo owner.

The signed-in check of "My trips" is skipped unless the repository secrets `SMOKE_TEST_EMAIL` and `SMOKE_TEST_PASSWORD` are set to an email/password account.

## Project structure

```
src/
  app/          App Router routes, API routes (/api/ai/*), manifest, layout
  views/        Page components
  components/   UI by area (Hero, Guides, Schedule, Passport, Auth, ui/…)
  data/         Trip guides and generated photo/capital lookups
  lib/          Firebase data hooks, i18n, passport, AI client, helpers
scripts/        One-off data scripts (photos, capitals, demo content)
public/         Icons, service worker, offline page
```

## Contact

Feel free to contact me if you have any suggestions!
<br/>
Weiwei WANG / wutamy77@gmail.com
