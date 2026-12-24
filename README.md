# Vibely

> Your world. Your people. Your vibe.

Vibely is a real-time social map playground. Friends appear as animated avatars on a shared map, where they can wave, react, send virtual gifts and chat with each other. Location sharing is always optional.

The project is in early development, and features are added one phase at a time, as listed in the [roadmap](#roadmap). Available today:

- A landing page with an interactive preview of the map
- Signing in with Google, with sessions that are kept in secure cookies
- A dashboard and an editable profile, including the location preferences the map will use

The map itself does not exist yet, and no location is collected.

## Technology

| Area    | Stack                                                              |
| ------- | ------------------------------------------------------------------ |
| Web     | React, React Router, Vite, TypeScript, Tailwind CSS, Framer Motion |
| API     | Node.js, Express, TypeScript, Zod                                  |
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
│   │       ├── context/      Session state shared by all pages
│   │       ├── data/         Content of the landing page preview
│   │       ├── hooks/        Shared React hooks
│   │       ├── pages/        Top-level screens
│   │       ├── services/     API client
│   │       ├── styles/       Design tokens, base styles and animations
│   │       ├── types/        Shared type definitions
│   │       └── utils/        Helper functions
│   └── server/               Express API
│       └── src/
│           ├── config/       Environment and database connection
│           ├── controllers/  Request handlers
│           ├── middleware/   Express middleware
│           ├── models/       Mongoose schemas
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

| Variable               | Description                                                     | Default                 |
| ---------------------- | --------------------------------------------------------------- | ----------------------- |
| `PORT`                 | Port the API listens on                                         | `5000`                  |
| `APP_URL`              | Address people open in their browser                            | `http://localhost:5173` |
| `TRUSTED_PROXIES`      | Number of reverse proxies in front of the API                   | `0`                     |
| `CORS_ORIGIN`          | Other origins allowed to read public responses, comma-separated | `http://localhost:5173` |
| `MONGODB_URI`          | MongoDB connection string                                       | None                    |
| `GOOGLE_CLIENT_ID`     | ID of the Google OAuth client                                   | None                    |
| `GOOGLE_CLIENT_SECRET` | Secret of the Google OAuth client                               | None                    |

The app starts without the last three, but signing in is turned off until they are set. [Setting up sign-in](docs/account-setup.md) explains how to get them for free.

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

| Command                                         | Purpose                                                         |
| ----------------------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                                   | Start the web app and the API in watch mode                     |
| `npm run build`                                 | Create production builds of both applications                   |
| `npm run typecheck`                             | Check types in both applications                                |
| `npm test`                                      | Run the API tests, without a database or a Google account       |
| `npm run test:database --workspace apps/server` | Check the configured MongoDB database, using separate test data |
| `npm run lint`                                  | Run ESLint                                                      |
| `npm run format`                                | Format the code with Prettier                                   |
| `npm run format:check`                          | Check formatting without changing files                         |

After a build, `npm start --workspace apps/server` runs the compiled API and `npm run preview --workspace apps/web` serves the compiled web app at the same address as during development.

## Roadmap

- [x] Phase 1: Project foundation
- [x] Phase 2: Landing page and design system
- [x] Phase 3: Google authentication and profiles
- [ ] Phase 4: Dashboard and social map
- [ ] Phase 5: Real-time presence and location
- [ ] Phase 6: Avatar interactions and virtual gifts
- [ ] Phase 7: Chat, friends and notifications
- [ ] Phase 8: Event processing with Apache Kafka
- [ ] Phase 9: Testing, security and optimization
- [ ] Phase 10: Deployment

## Documentation

- [Setting up sign-in](docs/account-setup.md): creating the free MongoDB Atlas database and the Google OAuth client
- [API](docs/api.md): endpoints, sessions and security
- [Hosting options](docs/hosting.md): free-tier limits and inactivity policies of the services under consideration
