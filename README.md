# Vibely

> Your world. Your people. Your vibe.

**Live demo:** [vibely-a4bq.onrender.com](https://vibely-a4bq.onrender.com). It runs on free hosting, so the first visit after a break takes about a minute to load.

Vibely is a real-time social map playground. Friends appear as animated avatars on a shared map, where they can wave, react, send virtual gifts and chat with each other. Location sharing is always optional.

Available today, with further plans in the [roadmap](#roadmap):

- A landing page with an interactive preview of the map
- Signing in with Google, with sessions that are kept in secure cookies
- A dashboard built around an interactive map of the people who share their location
- Search, suggestions and profile previews
- Seeing who is online, with markers that move without reloading the page
- Optional live location sharing, with a choice of who can see it
- Avatar actions, emoji reactions and free virtual gifts
- Friend requests, private chat between friends, and notifications
- An editable profile

## Location and privacy

Location sharing is off for new accounts, and the browser is only asked for a position after someone turns it on. The exact position is never stored: the API keeps a spot in the same 1.5 km square instead, at most 2 km away. While Vibely is open, the spot follows the device; after closing it, the last spot stays but is no longer shown as live. Turning sharing off deletes the spot.

Everyone chooses who can see them on the map, in search and as online: everyone, only friends, or nobody. Other people never see email addresses. Private messages can only be opened in the app by the two friends who wrote them. They are not end-to-end encrypted. The API enforces these rules, whatever the web app sends. The [API documentation](docs/api.md#location-privacy) has the details.

## Technology

| Area    | Stack                                                              |
| ------- | ------------------------------------------------------------------ |
| Web     | React, React Router, Vite, TypeScript, Tailwind CSS, Framer Motion |
| Map     | Leaflet, React-Leaflet, OpenStreetMap tiles                        |
| API     | Node.js, Express, TypeScript, Zod                                  |
| Live    | Socket.IO                                                          |
| Data    | MongoDB Atlas, Mongoose                                            |
| Sign-in | Google OAuth 2.0 and OpenID Connect                                |
| Tooling | npm workspaces, ESLint, Prettier, node:test                        |

## Project structure

```text
vibely/
├── apps/
│   ├── web/                  React application
│   │   ├── public/           Static files served as-is
│   │   └── src/
│   │       ├── assets/       Illustrations imported by components
│   │       ├── components/   UI components, grouped by area
│   │       ├── config/       Map settings
│   │       ├── context/      Session, connection and location state shared by all pages
│   │       ├── data/         Content of the landing page preview
│   │       ├── hooks/        Shared React hooks
│   │       ├── pages/        Top-level screens
│   │       ├── services/     API client, real-time connection and browser location
│   │       ├── styles/       Design tokens, base styles and animations
│   │       ├── types/        Shared type definitions
│   │       └── utils/        Helper functions
│   └── server/               Express API
│       └── src/
│           ├── config/       Environment and database connection
│           ├── controllers/  Request handlers
│           ├── middleware/   Express middleware
│           ├── models/       Mongoose schemas
│           ├── realtime/     Socket.IO connections, presence and live locations
│           ├── repositories/ Database access
│           ├── routes/       Route definitions
│           ├── services/     Business logic
│           ├── testing/      Helpers for automated tests
│           ├── types/        Shared type definitions
│           ├── utils/        Helper functions
│           ├── validation/   Rules for request data
│           ├── app.ts        Express application
│           └── server.ts     Entry point
├── docs/                     Project documentation
├── .env.example              Environment variable template
├── render.yaml               Hosting configuration
└── package.json              Workspace scripts
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 22.22 or newer, or any 24.x release
- npm (included with Node.js)
- [Git](https://git-scm.com/)

### Installation

```powershell
git clone https://github.com/Charchitsahoo/vibely.git
cd vibely
npm install
```

### Environment setup

Create a local `.env` file from the template:

```powershell
Copy-Item .env.example .env
```

| Variable                    | Description                                                     | Default                    |
| --------------------------- | --------------------------------------------------------------- | -------------------------- |
| `PORT`                      | Port the API listens on                                         | `5000`                     |
| `APP_URL`                   | Address people open in their browser                            | `http://localhost:5173`    |
| `TRUSTED_PROXIES`           | Number of reverse proxies in front of the API                   | `0`                        |
| `CORS_ORIGIN`               | Other origins allowed to read public responses, comma-separated | Same as `APP_URL`          |
| `MONGODB_URI`               | MongoDB connection string                                       | None                       |
| `GOOGLE_CLIENT_ID`          | ID of the Google OAuth client                                   | None                       |
| `GOOGLE_CLIENT_SECRET`      | Secret of the Google OAuth client                               | None                       |
| `VITE_MAP_TILE_URL`         | Address of the map images, with `{z}`, `{x}` and `{y}`          | OpenStreetMap tiles        |
| `VITE_MAP_TILE_ATTRIBUTION` | Credit shown on the map, as HTML                                | OpenStreetMap contributors |

The app starts without `MONGODB_URI`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, but signing in is turned off until they are set. [Setting up sign-in](docs/account-setup.md) explains how to get them for free.

The two map variables are optional and are read when the web app starts or is built. [Map tiles](docs/hosting.md#map-tiles) lists free alternatives and their conditions.

`.env` is ignored by Git and must never be committed.

### Running the project

Start the web app and the API together:

```powershell
npm run dev
```

Or start them separately, each in its own terminal:

```powershell
npm run dev:web
npm run dev:server
```

Open the web app at <http://localhost:5173>. It forwards requests to the API, which listens on <http://localhost:5000>.

### Checking the API

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

The endpoint responds with:

```json
{
  "status": "ok",
  "message": "Vibely API is running"
}
```

## Scripts

Run these from the repository root.

| Command                                         | Purpose                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `npm run dev`                                   | Start the web app and the API in watch mode                      |
| `npm run build`                                 | Create production builds of both applications                    |
| `npm run typecheck`                             | Check types in both applications                                 |
| `npm test`                                      | Run all unit and API tests, without a database or Google account |
| `npm run test:database --workspace apps/server` | Check the configured MongoDB database, using separate test data  |
| `npm run lint`                                  | Run ESLint                                                       |
| `npm run format`                                | Format the code with Prettier                                    |
| `npm run format:check`                          | Check formatting without changing files                          |

After a build, `npm start --workspace apps/server` runs the compiled API and `npm run preview --workspace apps/web` serves the compiled web app at the same address as during development.

## Roadmap

- [x] Phase 1: Project foundation
- [x] Phase 2: Landing page and design system
- [x] Phase 3: Google authentication and profiles
- [x] Phase 4: Dashboard and social map
- [x] Phase 5: Real-time presence and location
- [x] Phase 6: Avatar interactions, gifts, friends, chat and notifications
- [ ] Phase 7: Event processing with Apache Kafka (postponed, optional)
- [x] Phase 8: Testing, security and optimization
- [x] Phase 9: Deployment

## Documentation

- [Setting up sign-in](docs/account-setup.md): creating the free MongoDB Atlas database and the Google OAuth client
- [API](docs/api.md): endpoints, real-time events, sessions and security
- [Hosting options](docs/hosting.md): free-tier limits and inactivity policies of the services under consideration, and the map tile providers

## Third-party software

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License. The map shows this credit at all times, as the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) requires.

React-Leaflet is published under the Hippocratic License 2.1, which asks for its licence to be included with every copy. A production build of the web app contains `licenses.txt`, which lists every bundled package with its licence, and the terms page links to it.
