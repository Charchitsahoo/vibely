# Vibely

> Your world. Your people. Your vibe.

Vibely is a real-time social map playground. Friends appear as animated avatars on a shared map, where they can wave, react, send virtual gifts and chat with each other. Location sharing is always optional.

The project is in early development. The current version contains the web and API foundation; features are added one phase at a time, as listed in the [roadmap](#roadmap).

## Technology

| Area    | Stack                                       |
| ------- | ------------------------------------------- |
| Web     | React, Vite, TypeScript, Tailwind CSS       |
| API     | Node.js, Express, TypeScript                |
| Tooling | npm workspaces, ESLint, Prettier, node:test |

## Project structure

```text
vibely/
├── apps/
│   ├── web/                 React application
│   │   ├── public/          Static files served as-is
│   │   └── src/
│   │       ├── assets/      Images and fonts imported by components
│   │       ├── components/  Reusable UI components
│   │       ├── hooks/       Shared React hooks
│   │       ├── pages/       Top-level screens
│   │       ├── services/    API clients
│   │       ├── types/       Shared type definitions
│   │       └── utils/       Helper functions
│   └── server/              Express API
│       └── src/
│           ├── config/      Environment configuration
│           ├── controllers/ Request handlers
│           ├── middleware/  Express middleware
│           ├── routes/      Route definitions
│           ├── services/    Business logic
│           ├── utils/       Helper functions
│           ├── app.ts       Express application
│           └── server.ts    Entry point
├── docs/                    Project documentation
├── .env.example             Environment variable template
└── package.json             Workspace scripts
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 22.18 or newer, or any 24.x release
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

| Variable      | Description                                              | Default                 |
| ------------- | -------------------------------------------------------- | ----------------------- |
| `PORT`        | Port the API listens on                                  | `5000`                  |
| `CORS_ORIGIN` | Browser origins allowed to call the API, comma-separated | `http://localhost:5173` |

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

The web app runs at <http://localhost:5173> and the API at <http://localhost:5000>.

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

| Command                | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Start the web app and the API in watch mode   |
| `npm run build`        | Create production builds of both applications |
| `npm run typecheck`    | Check types in both applications              |
| `npm test`             | Run the API tests                             |
| `npm run lint`         | Run ESLint                                    |
| `npm run format`       | Format the code with Prettier                 |
| `npm run format:check` | Check formatting without changing files       |

After a build, `npm start --workspace apps/server` runs the compiled API and `npm run preview --workspace apps/web` serves the compiled web app.

## Roadmap

- [x] Phase 1: Project foundation
- [ ] Phase 2: Landing page and design system
- [ ] Phase 3: Google authentication
- [ ] Phase 4: Dashboard and social map
- [ ] Phase 5: Real-time presence and location
- [ ] Phase 6: Avatar interactions and virtual gifts
- [ ] Phase 7: Chat, friends and notifications
- [ ] Phase 8: Event processing with Apache Kafka
- [ ] Phase 9: Testing, security and optimization
- [ ] Phase 10: Deployment

## Documentation

- [Hosting options](docs/hosting.md): free-tier limits and inactivity policies of the services under consideration
