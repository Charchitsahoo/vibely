# Hosting options

Vibely has to run at zero cost and remain recoverable after six months without use. This page records what each candidate service documents about its free plan. MongoDB Atlas and Google sign-in are already needed during development; [Setting up sign-in](account-setup.md) describes the steps. The web app and the API run together on Render, as described under [Deploying to Render](#deploying-to-render).

Last checked: 24 December 2026, Render again on 27 December 2026. Free plans change, so check the linked sources again before relying on them.

| Service                                         | Free plan                                                                                                                                               | Card required?                                      | Inactivity policy                                                                                      | Data retention                                                                              | Risks                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Vercel Hobby][vercel-hobby] (web)              | Personal, non-commercial use                                                                                                                            | Not mentioned in the Hobby docs                     | The [terms][vercel-terms] allow terminating accounts inactive for an undefined "extended period"       | The deployment behind the production alias is [kept][vercel-retention]                      | Projects can be shut down without notice                                                                     |
| [Render Free][render-free] (API)                | 750 instance hours per month; WebSocket traffic keeps a service awake                                                                                   | Not stated                                          | Sleeps after 15 minutes and wakes on the next request in about a minute; no long-term policy stated    | Local files are lost on every restart, so nothing may be stored on disk                     | With a card on file, extra bandwidth is billed; without one, services are suspended until the next month     |
| Render Free Postgres                            | 1 GB                                                                                                                                                    | Not stated                                          | Expires 30 days after creation                                                                         | Deleted after a 14-day grace period                                                         | **Unsuitable**                                                                                               |
| [MongoDB Atlas M0][atlas-limits] (database)     | [No time limit][atlas-free]; 0.5 GB, 500 connections, 100 operations per second, 10 GB of traffic in each direction per 7 days, one cluster per project | No, according to the [sign-up page][atlas-register] | [Pauses][atlas-pause] after 30 days without connections, with an email 7 days before; resumed manually | No retention period is stated for paused clusters                                           | Idle clusters may be deactivated; a cluster paused on an outdated MongoDB version cannot be resumed directly |
| [Google OAuth client][google-clients] (sign-in) | No price is mentioned                                                                                                                                   | Not stated                                          | [Deleted][google-clients] after six months without use, with an email 30 days before                   | Restorable for about 30 days after deletion; accounts in Vibely do not depend on the client | The client has to be restored or created again after a long break                                            |
| [Aiven Free Kafka][aiven-kafka]                 | 5 topics, 250 KiB/s                                                                                                                                     | No                                                  | Powers off when idle                                                                                   | Deleted when the plan ends                                                                  | **Unsuitable**: the free plan is retired on 16 January 2027                                                  |
| [Cloudinary Free][cloudinary] (images)          | 25 credits per month                                                                                                                                    | No                                                  | Not stated                                                                                             | Not stated                                                                                  | Policy for idle accounts is undocumented                                                                     |
| [OpenStreetMap tiles][osm-tiles] (map)          | Best effort, no guarantee                                                                                                                               | No account needed                                   | Not applicable                                                                                         | Not applicable                                                                              | Access can be blocked; requires visible attribution, normal caching and no bulk downloads                    |

## What this means for Vibely

**Uptime after six idle months cannot be guaranteed.** None of these services promises it. The realistic goal is that everything can be restored for free:

- Source code and deployment configuration stay in GitHub.
- The database will pause after 30 idle days and has to be resumed by hand. Free clusters have no general backup feature, so regular exports with `mongodump` are needed. Exports contain personal data and must be stored privately, never in this repository.
- A Google OAuth client that was deleted for inactivity can be replaced by a new one. Vibely recognises people by Google's permanent account number, so existing accounts keep working.
- The API must not write anything important to the local disk.
- No payment method should be added to Render, so that exceeding a limit suspends the service instead of creating a charge.

## Deploying to Render

One free web service runs everything: with `NODE_ENV=production`, the API also delivers the built web app. [render.yaml](../render.yaml) contains the settings.

1. Sign in to [Render](https://dashboard.render.com) with GitHub and give it access to this repository. Do not add a payment method.
2. Choose **New → Blueprint**, select the repository, and enter `MONGODB_URI`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` when asked. They are only stored in Render.
3. Open the service and copy its address, for example `https://vibely.onrender.com`. The API uses it as `APP_URL` by itself; set `APP_URL` only for a domain of your own.
4. In the service, open **Connect → Outbound** and add each address range to the IP access list in Atlas.
5. In the Google OAuth client, add the address as an authorised JavaScript origin, and the address followed by `/api/auth/google/callback` as a redirect URI.
6. Restart the service with **Manual Deploy**, and sign in.

Every push to `main` deploys the new version. **Rollback** in the list of deploys returns to an earlier one.

## What sign-in needs from hosting

- **One address for the web app and the API.** The browser has to reach the API under `/api` at the address of the web app, so that the session cookie belongs to the site people are visiting. Some browsers block cookies that belong to other sites. Either the web host forwards `/api`, which Vercel calls [external rewrites][vercel-rewrites] (its documentation does not say whether the Hobby plan limits them), or the API also serves the built web app.
- **HTTPS.** With `NODE_ENV=production`, the API refuses to start unless `APP_URL` starts with `https://`.
- **The correct number of proxies.** `TRUSTED_PROXIES` has to match the number of proxies in front of the API, or all visitors share one rate limit.
- **A matching redirect URI.** `APP_URL` followed by `/api/auth/google/callback` has to be added to the Google OAuth client.
- **Database access from the host.** Atlas only accepts connections from addresses on its IP access list. Hosts without a fixed address need a broader entry, which makes a strong password and a user with limited rights more important.

## What real-time updates need from hosting

- **A server that keeps running.** Presence and live locations need open connections. Hosts that start a function for each request are not suitable for the API.
- **WebSockets, all the way through.** The host of the API and everything in front of it have to pass on WebSockets under `/api/socket`. Render mentions them for its [free plan][render-free]. Whether Vercel's external rewrites do has not been verified. If they do not, Socket.IO falls back to long polling, which needs more requests, or the API can serve the web app itself.
- **One instance.** Who is online is only known to the process that holds the connections. Free plans run a single instance, which fits.
- **Sleep and cold starts.** A free Render service sleeps after 15 minutes without traffic. Everyone then appears offline, and the next visitor waits about a minute while the app shows that it is connecting. Vibely does not send artificial traffic to prevent this. While someone has it open, their connection keeps the service awake, which counts towards the monthly hours.
- **Restarts.** Hosts can restart free services at any time. The web app reconnects by itself, and presence is rebuilt from the new connections.
- **Limits.** Each open tab uses one connection. The database allows 100 operations per second, which is why only new spots are written, and presence never is.

## Map tiles

By default, the map shows the standard tiles of the OpenStreetMap Foundation. They need no account and cost nothing, but the [tile usage policy][osm-tiles] sets conditions, which the web app follows:

- The credit "© OpenStreetMap contributors" stays visible on the map and links to the copyright page.
- Tiles are requested with the site's address as the referrer and are cached by the browser as the tile server allows. Nothing is downloaded in advance or in bulk.
- While the map moves, it loads tiles less often, which halves the requests of a long flight across the map.

Availability is not guaranteed and heavy use can be blocked, so these tiles are not meant for a busy public site. Another provider can be set without code changes, with `VITE_MAP_TILE_URL` and `VITE_MAP_TILE_ATTRIBUTION` in `.env`, followed by a new build of the web app. The credit has to follow that provider's terms.

| Provider                | Free plan                                               | Conditions                                                                                                                                            |
| ----------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [CARTO basemaps][carto] | Light and dark styles, up to 5 million requests a month | Non-commercial use only. Since 25 September 2026, a free API key is required, which is sent by email. Credit: "© OpenStreetMap contributors, © CARTO" |
| [Stadia Maps][stadia]   | 200,000 credits a month                                 | Non-commercial use only                                                                                                                               |

## Kafka

Kafka is introduced in Phase 7, with KafkaJS as the planned client, under these constraints:

- **Managed service only.** The development environment stays free of Java and Docker, so no broker runs locally.
- **Permanently free.** The service needs a free tier without a time limit, no card requirement and no risk of unexpected charges. Trials do not qualify.
- **Checked before selection.** Usage limits, inactivity policy and data retention are verified in the provider's own documentation and added to the table above.
- **Client vetted first.** KafkaJS is adopted only after checking its compatibility with the chosen service, its maintenance status and any known security issues. Its latest release, 2.2.4, dates from February 2023.
- **Always optional.** Sign-in, the map, chat, gifts and notifications must keep working when no broker is configured or reachable, both locally and in production.

No suitable service has been selected yet. If none exists when Phase 7 begins, the Kafka integration stays disabled by default until one becomes available, and the limitation is documented here. Kafka is not replaced with another technology without an explicit decision.

### Testing without a broker

Until a real broker is available, the tests cover event creation and validation, producer and consumer logic against a mocked client, error handling, and the application running with Kafka disabled.

Mocked tests and tests against a real broker are kept apart and labelled as such. The integration is described as working only after it has been tested against a real broker.

[vercel-hobby]: https://vercel.com/docs/plans/hobby
[vercel-terms]: https://vercel.com/legal/terms
[vercel-retention]: https://vercel.com/docs/deployment-retention
[render-free]: https://render.com/docs/free
[vercel-rewrites]: https://vercel.com/docs/routing/rewrites
[atlas-limits]: https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/
[atlas-free]: https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/
[atlas-register]: https://www.mongodb.com/cloud/atlas/register
[google-clients]: https://support.google.com/cloud/answer/15549257?hl=en
[atlas-pause]: https://www.mongodb.com/docs/atlas/pause-terminate-cluster/
[aiven-kafka]: https://aiven.io/docs/products/kafka/free-tier/kafka-free-tier
[cloudinary]: https://cloudinary.com/documentation/billing_and_plans
[osm-tiles]: https://operations.osmfoundation.org/policies/tiles/
[carto]: https://docs.carto.com/faqs/carto-basemaps
[stadia]: https://stadiamaps.com/pricing/
