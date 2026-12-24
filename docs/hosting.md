# Hosting options

Vibely has to run at zero cost and remain recoverable after six months without use. This page records what each candidate service documents about its free plan. Nothing here has been set up yet; the final selection happens in the deployment phase.

Last checked: 24 December 2026. Free plans change, so check the linked sources again before relying on them.

| Service                                     | Free plan                                                             | Card required?                  | Inactivity policy                                                                                      | Data retention                                                          | Risks                                                                                                        |
| ------------------------------------------- | --------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Vercel Hobby][vercel-hobby] (web)          | Personal, non-commercial use                                          | Not mentioned in the Hobby docs | The [terms][vercel-terms] allow terminating accounts inactive for an undefined "extended period"       | The deployment behind the production alias is [kept][vercel-retention]  | Projects can be shut down without notice                                                                     |
| [Render Free][render-free] (API)            | 750 instance hours per month; WebSocket traffic keeps a service awake | Not stated                      | Sleeps after 15 minutes and wakes on the next request in about a minute; no long-term policy stated    | Local files are lost on every restart, so nothing may be stored on disk | With a card on file, extra bandwidth is billed; without one, services are suspended until the next month     |
| Render Free Postgres                        | 1 GB                                                                  | Not stated                      | Expires 30 days after creation                                                                         | Deleted after a 14-day grace period                                     | **Unsuitable**                                                                                               |
| [MongoDB Atlas M0][atlas-limits] (database) | 0.5 GB, 500 connections                                               | Not checked                     | [Pauses][atlas-pause] after 30 days without connections, with an email 7 days before; resumed manually | No retention period is stated for paused clusters                       | Idle clusters may be deactivated; a cluster paused on an outdated MongoDB version cannot be resumed directly |
| [Aiven Free Kafka][aiven-kafka]             | 5 topics, 250 KiB/s                                                   | No                              | Powers off when idle                                                                                   | Deleted when the plan ends                                              | **Unsuitable**: the free plan is retired on 16 January 2027                                                  |
| [Cloudinary Free][cloudinary] (images)      | 25 credits per month                                                  | No                              | Not stated                                                                                             | Not stated                                                              | Policy for idle accounts is undocumented                                                                     |
| [OpenStreetMap tiles][osm-tiles] (map)      | Best effort, no guarantee                                             | No account needed               | Not applicable                                                                                         | Not applicable                                                          | Access can be blocked; requires visible attribution, normal caching and no bulk downloads                    |

## What this means for Vibely

**Uptime after six idle months cannot be guaranteed.** None of these services promises it. The realistic goal is that everything can be restored for free:

- Source code and deployment configuration stay in GitHub.
- The database will pause after 30 idle days and has to be resumed by hand. Free clusters have no general backup feature, so regular exports with `mongodump` are needed. Exports contain personal data and must be stored privately, never in this repository.
- The API must not write anything important to the local disk.
- No payment method should be added to Render, so that exceeding a limit suspends the service instead of creating a charge.

## Kafka

Kafka is introduced in Phase 8 under these constraints:

- **No Docker.** Development happens on a Windows 10 laptop with 8 GB of RAM, so Kafka has to run as a lightweight native installation or on a permanently free managed service that is compatible with Kafka.
- **Always optional.** Sign-in, the map, chat, gifts and notifications must keep working when no broker is available, both locally and in production.
- **Checked before selection.** A managed service needs a permanent free tier, no card requirement and an acceptable inactivity policy. Trials do not qualify.

If no option meets these constraints, the limitation and a proposed alternative are documented here before the architecture changes.

[vercel-hobby]: https://vercel.com/docs/plans/hobby
[vercel-terms]: https://vercel.com/legal/terms
[vercel-retention]: https://vercel.com/docs/deployment-retention
[render-free]: https://render.com/docs/free
[atlas-limits]: https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/
[atlas-pause]: https://www.mongodb.com/docs/atlas/pause-terminate-cluster/
[aiven-kafka]: https://aiven.io/docs/products/kafka/free-tier/kafka-free-tier
[cloudinary]: https://cloudinary.com/documentation/billing_and_plans
[osm-tiles]: https://operations.osmfoundation.org/policies/tiles/
