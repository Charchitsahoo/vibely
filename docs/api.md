# API

The API is available under `/api` at the same address as the web app. During development, Vite forwards these requests to the API on its own port.

| Method | Path                               | Session required | Purpose                                                  |
| ------ | ---------------------------------- | ---------------- | -------------------------------------------------------- |
| GET    | `/api/health`                      | No               | Shows that the API is running                            |
| GET    | `/api/auth/google`                 | No               | Starts signing in with Google                            |
| GET    | `/api/auth/google/callback`        | No               | Receives the browser when it returns from Google         |
| GET    | `/api/auth/me`                     | Yes              | Returns the signed-in person's account                   |
| POST   | `/api/auth/logout`                 | No               | Ends the current session                                 |
| PATCH  | `/api/users/profile`               | Yes              | Updates the signed-in person's profile                   |
| PATCH  | `/api/users/location-sharing`      | Yes              | Turns location sharing on or off and sets who can see it |
| PUT    | `/api/users/location`              | Yes              | Saves an approximate spot for the signed-in person       |
| DELETE | `/api/users/location`              | Yes              | Deletes the spot and turns location sharing off          |
| GET    | `/api/users/map`                   | Yes              | Lists the people on the map                              |
| GET    | `/api/users/search`                | Yes              | Finds people by username or display name                 |
| GET    | `/api/users/suggestions`           | Yes              | Lists people who joined recently                         |
| GET    | `/api/users/:id`                   | Yes              | Returns someone's public profile                         |
| GET    | `/api/friends`                     | Yes              | Lists friends and open requests                          |
| POST   | `/api/friends/requests`            | Yes              | Sends a friend request                                   |
| POST   | `/api/friends/requests/:id/accept` | Yes              | Accepts a request                                        |
| DELETE | `/api/friends/requests/:id`        | Yes              | Declines a request, or takes one back                    |
| DELETE | `/api/friends/:id`                 | Yes              | Removes a friend                                         |
| GET    | `/api/chats`                       | Yes              | Lists conversations with unread counts                   |
| GET    | `/api/chats/:id/messages`          | Yes              | Returns messages with a friend                           |
| POST   | `/api/chats/:id/messages`          | Yes              | Sends a message to a friend                              |
| POST   | `/api/chats/:id/read`              | Yes              | Marks a conversation as read                             |
| GET    | `/api/notifications`               | Yes              | Lists the latest 50 notifications                        |
| POST   | `/api/notifications/read`          | Yes              | Marks one or all notifications as read                   |
| POST   | `/api/interactions/actions`        | Yes              | Moves the own avatar                                     |
| POST   | `/api/interactions`                | Yes              | Sends a reaction or a gift                               |

## Responses

Except for the two Google addresses, which redirect the browser, every endpoint answers with JSON:

```json
{ "status": "ok", "data": { "user": {} } }
```

```json
{
  "status": "error",
  "message": "Some fields need another look",
  "errors": { "username": "That username is reserved" }
}
```

`message` can be shown to people. `errors` is only included when individual fields were refused.

| Status | Meaning                                                                            |
| ------ | ---------------------------------------------------------------------------------- |
| 400    | The request is malformed or a value is not allowed                                 |
| 401    | There is no valid session                                                          |
| 403    | The request came from another website, or the chat is not with a friend            |
| 404    | The address does not exist, or the person can't be found                           |
| 409    | The username is taken, location sharing is off, or a declined request was repeated |
| 429    | Too many requests                                                                  |
| 500    | An unexpected problem. Details are only written to the log                         |
| 503    | The database is not connected                                                      |

## Signing in and the account

### `GET /api/auth/google`

Open this address in the browser, not with `fetch`. It redirects to Google.

### `GET /api/auth/google/callback`

Google sends the browser here. On success, a session starts and the browser continues to `/dashboard`. The account is created on the first visit. Otherwise it continues to `/sign-in?error=<reason>`:

| Reason              | Meaning                                                                            |
| ------------------- | ---------------------------------------------------------------------------------- |
| `cancelled`         | The person cancelled at Google                                                     |
| `expired`           | The attempt is over ten minutes old, was already used, or began in another browser |
| `failed`            | Google did not confirm the account                                                 |
| `unverified`        | Google has not verified the email address                                          |
| `email-in-use`      | Another account already has this email address                                     |
| `unavailable`       | Google sign-in is not configured, or the database is offline                       |
| `too-many-attempts` | The rate limit was reached                                                         |

### `GET /api/auth/me`

```json
{
  "status": "ok",
  "data": {
    "user": {
      "id": "694b1f0c8e2a4d5f9c3b7a10",
      "username": "maya4821",
      "displayName": "Maya",
      "email": "maya@example.com",
      "avatar": "https://lh3.googleusercontent.com/a/example",
      "bio": "",
      "locationSharing": false,
      "visibility": "friends",
      "location": null,
      "createdAt": "2026-12-24T10:00:00.000Z"
    }
  }
}
```

While location sharing is on, `location` holds the saved spot, for example `{ "latitude": 48.85912, "longitude": 2.29634, "updatedAt": "2026-12-24T10:05:00.000Z" }`. It is never the exact position.

The account, including the email address, is only sent to the person it belongs to: here and in the answers of the endpoints that change it. The Google ID is never sent.

### `POST /api/auth/logout`

Deletes the session on the server and removes the cookies. It also succeeds when there is no session.

### `PATCH /api/users/profile`

Send only the fields that should change. The response is the same as for `/api/auth/me`.

| Field         | Rules                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `username`    | 3 to 20 letters, digits or underscores, starting with a letter. Unique, saved in lower case, and some names are reserved |
| `displayName` | 1 to 40 characters                                                                                                       |
| `bio`         | Up to 160 characters                                                                                                     |

All other fields are refused, including `email` and `googleId`. Location settings have their own endpoints.

## Location

### `PATCH /api/users/location-sharing`

Send one or both fields. The response is the same as for `/api/auth/me`.

| Field        | Rules                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `enabled`    | `true` or `false`. Turning sharing off also deletes the saved spot                                         |
| `visibility` | `public`, `friends` or `hidden`. `public` people can be found by everyone, `friends` only by their friends |

### `PUT /api/users/location`

```json
{ "latitude": 48.8584, "longitude": 2.2945 }
```

The latitude must be between -90 and 90, the longitude between -180 and 180. The position itself is not stored: the API saves a spot near it instead, as described under [Location privacy](#location-privacy). While location sharing is off, the request is refused with 409. The response is the same as for `/api/auth/me`.

### `DELETE /api/users/location`

Deletes the saved spot and turns location sharing off, so that an update still on its way is refused. The response is the same as for `/api/auth/me`.

## People

These endpoints never include the signed-in person, or anyone they may not see.

### `GET /api/users/map`

Lists people who share their location, those updated most recently first. All query parameters are optional:

| Parameter                         | Rules                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------- |
| `latitude`, `longitude`, `radius` | Only people within `radius` km (1 to 20000) of this point. Send all three or none |
| `updatedWithin`                   | Only spots updated in the last 1 to 365 days                                      |

```json
{
  "status": "ok",
  "data": {
    "people": [
      {
        "id": "694b1f0c8e2a4d5f9c3b7a11",
        "username": "leo",
        "displayName": "Leo Park",
        "avatar": "https://lh3.googleusercontent.com/a/example",
        "location": { "latitude": 48.85912, "longitude": 2.34731, "updatedDaysAgo": 0 }
      }
    ],
    "hasMore": false
  }
}
```

The list holds up to 200 people. When `hasMore` is `true`, there are more, and the web app asks for the visible area only. The age of a spot is given in whole days, because exact times would show when someone was using Vibely.

### `GET /api/users/search?q=<name>`

`q` has 1 to 40 characters, and a leading `@` is ignored. Matches the start of usernames and the start of each word in display names. The answer has the same format as the map, with up to 20 people. `location` is `null` for people who don't share it.

### `GET /api/users/suggestions`

The six people who joined most recently and are visible to everyone, without friends, in the same format, without `hasMore`.

### `GET /api/users/:id`

```json
{
  "status": "ok",
  "data": {
    "user": {
      "id": "694b1f0c8e2a4d5f9c3b7a11",
      "username": "leo",
      "displayName": "Leo Park",
      "avatar": "https://lh3.googleusercontent.com/a/example",
      "bio": "Coffee, cameras and long walks.",
      "onMap": true
    }
  }
}
```

`onMap` tells whether someone shares a spot, but not where. People who can't be seen, IDs that don't exist and malformed IDs all get the same 404, so the answer does not reveal whether an account exists. The signed-in person's own account is available from `/api/auth/me`.

## Friends, chat and interactions

`:id` is always the ID of the other person.

- **Friends.** `POST /api/friends/requests` takes `{ "userId" }`. Only people the sender can see can be asked. Asking someone who has already asked accepts their request. After a request was declined, the same person can't repeat it for seven days. Every change answers with `{ friends, incoming, outgoing }`.
- **Messages.** `{ "text" }` with up to 1000 characters. Everything under `/api/chats/:id` answers with 403 unless both people are friends at that moment. Messages come in pages of 40; `?before=<message id>` returns older ones. Removing a friend closes the chat but keeps its messages, in case they become friends again.
- **Notifications.** The kinds are `friend-request`, `friend-accepted`, `message`, `reaction` and `gift`. Repeated ones are counted in `count` until they are read. `{ "id" }` marks one as read, `{}` marks all.
- **Interactions.** An action is `{ "action" }` with `wave`, `dance`, `jump` or `celebrate`, shown to everyone who can see the person on the map. Reactions and gifts are `{ "userId", "kind", "item" }`: `heart`, `laugh`, `fire` and `wave` for `reaction`, `rose`, `cake`, `rocket` and `teddy` for `gift`. The recipient has to be a friend or visible to the sender. Gifts are free.

## Real-time updates

Socket.IO runs on the same server and port as the API, at the path `/api/socket`. It uses WebSockets, and falls back to long polling where those are blocked.

A connection needs the session cookie and an `Origin` header equal to `APP_URL`, because browsers do not apply CORS to WebSockets. The account always comes from the session. Anything a client says about its identity is ignored. When a connection is refused, `error.data.code` is `unauthorized`, `unavailable` or `too-many`. Connections are closed as soon as their session ends, and within 30 seconds of its expiry.

### From the client

| Event             | Content                                                                 | Reply                                                                                                                                   |
| ----------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `location:update` | `{ latitude, longitude }`, with the same rules as `/api/users/location` | `{ ok: true, location }` or `{ ok: false, reason, retryAfterMs? }`. The reason is `invalid`, `too-soon`, `sharing-off` or `unavailable` |
| `location:pause`  | Nothing. This device no longer follows its position                     | None                                                                                                                                    |

`chat:typing` with `{ to }` tells a friend that someone is writing, at most once per second. All other events are ignored. Messages, gifts and requests are sent through the REST API.

### From the server

| Event                | Content               | Meaning                                                                                  |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------- |
| `connection:status`  | `{ status }`          | `ready` after connecting, `session-ended` or `restarting` before closing                 |
| `presence:update`    | `{ people, hasMore }` | Everyone who is online, after connecting. Up to 200 people                               |
| `presence:online`    | `{ person }`          | Someone came online, became visible or changed their name or photo                       |
| `presence:offline`   | `{ id }`              | Someone went offline or can no longer be seen                                            |
| `location:changed`   | `{ person }`          | Someone has a new spot, or started or stopped being live. Also sent to their own devices |
| `location:removed`   | `{ id }`              | Someone's spot is gone                                                                   |
| `location:disabled`  | Nothing               | Sharing was turned off. Only sent to someone's own devices                               |
| `visibility:changed` | `{ visibility }`      | The audience was changed. Only sent to someone's own devices                             |

A `person` has the same fields as on the map, plus `location.live`, which tells whether the spot follows them at the moment.

Social events only go to the people involved, and avatar actions also to those who can see the person: `avatar:action` `{ id, action }`, `interaction:new` `{ from, to, kind, item }`, `friends:changed` `{ id, friends }`, `message:new` `{ message }`, `messages:read` `{ id }`, `chat:typing` `{ id }`, `notification:new` `{ notification, unread }` and `notifications:read`. When a friendship starts or ends, both also receive a new `presence:update`.

### Presence

People are online while the server holds at least one connection of theirs, from any tab or device. After the last one is lost, they have five seconds to come back, so a reload goes unnoticed. Signing out takes effect at once. A device that disappears without closing the connection is noticed after about 30 seconds.

Presence is kept in memory and never written to the database. **It is not shared between server instances.** Running more than one would need a shared store and a Socket.IO adapter.

### Live locations

While someone shares their location, the web app follows the device and sends a position after a move of at least 100 metres, or more when the position is inaccurate, and at most every ten seconds. The API accepts one update every three seconds per person. It only writes to the database and informs others when the approximate spot changes, which happens when someone enters another 1.5 km square, or once an hour.

Every message about a person is checked against the visibility rules for each recipient. When a change makes someone invisible, those who could see them receive `presence:offline` and `location:removed`.

## Location privacy

The API applies these rules itself and does not rely on the web app:

- **Off by default.** New accounts don't share their location, and their visibility is `friends`. The web app asks the browser for a position only after someone turns sharing on.
- **No exact positions.** The web app asks for a low-accuracy position and rounds it to about 100 m. The API does not store even that: it divides the world into squares of 1.5 by 1.5 km and saves a spot inside the same square, at most 2 km from the position it received. Each person has a fixed spot in each square, so repeated updates can't be averaged to find the real position.
- **Deleted when sharing stops.** Turning sharing off deletes the spot at once, and an update that arrives later is refused.
- **Visible to the chosen audience.** `public` people can be found by everyone, `friends` only by accepted friends, `hidden` by nobody. This applies to the map, search, profiles and real-time updates. Hidden friends stay in the list of friends, without a spot. People who send a request, message, reaction or gift reveal their name and photo to the recipient.
- **Nothing private for others.** Other people never receive email addresses, Google IDs, sharing settings or exact times.
- **No positions in the log.** The API does not log request bodies.

## Security headers

Every response of the API carries `X-Content-Type-Options`, `Referrer-Policy` and a `Content-Security-Policy` that allows nothing, plus `Strict-Transport-Security` when `APP_URL` starts with `https://`. Request bodies are limited to 20 kB.

A production build of the web app contains its own policy: scripts and connections only from its own address, images from any `https://` address. A page can't forbid being framed by itself, so the host has to send `frame-ancestors 'none'` as a header.

## Failures

- While MongoDB can't be reached, the API keeps running and answers with 503. The driver reconnects by itself.
- A message, request or gift counts as sent once it is saved or delivered. If only the notification about it fails, this is logged and not reported as an error, so nobody sends it twice.
- The web app gives up on a request after 25 seconds, reconnects by itself, and then loads what it missed.

## Sessions

The session token is a random 256-bit value in a cookie. The database only stores its SHA-256 hash, so its contents can't be used to sign in. Sessions end when signing out, or after 30 days.

| Cookie             | Readable by scripts | Purpose                                                                |
| ------------------ | ------------------- | ---------------------------------------------------------------------- |
| `vibely_session`   | No                  | Identifies the session                                                 |
| `vibely_sign_in`   | No                  | Protects a sign-in attempt, for ten minutes                            |
| `vibely_signed_in` | Yes                 | Account ID that saves needless session checks. The API never trusts it |

All cookies are `SameSite=Lax`. When `APP_URL` starts with `https://`, they are also `Secure`, and the first two get the `__Host-` prefix, which ties them to exactly one host.

Requests that change data must carry an `Origin` header equal to `APP_URL`. Together with `SameSite`, this protects against cross-site request forgery. Other origins listed in `CORS_ORIGIN` can read public responses but never act with someone's session.

## Signing in with Google

Vibely uses the OAuth 2.0 authorization code flow with PKCE, and OpenID Connect to identify people:

1. The API creates random values for this attempt (`state`, `nonce` and a PKCE verifier), keeps them in a cookie for ten minutes, and redirects to Google.
2. Google returns a one-time code. The API accepts it only if `state` matches the cookie, and each attempt only once.
3. The API exchanges the code for an ID token. The client secret never leaves the server.
4. The token's signature, issuer, audience, expiry time and `nonce` are checked, and the email address must be verified.
5. The account is looked up by Google's permanent account number. Accounts are never merged because of a matching email address.

Google's access token is not used or stored.

## Limits

| Requests                              | Limit                            |
| ------------------------------------- | -------------------------------- |
| Signing in (each attempt counts as 2) | 60 in ten minutes per IP address |
| Account and people                    | 300 per minute per IP address    |
| Saving a spot                         | 10 per minute per person         |
| Friend requests, avatar actions       | 20 per minute each per person    |
| Reactions and gifts                   | 30 per minute per person         |
| Messages                              | 40 per minute per person         |
| Real-time location updates            | One every 3 seconds per person   |
| Opening real-time connections         | 120 per minute per IP address    |
| Open real-time connections            | 20 per person                    |

Behind a reverse proxy, `TRUSTED_PROXIES` has to match the number of proxies. Otherwise all visitors share one limit.

## Stored data

**`users`**: `googleId`, `email`, `username`, `displayName`, `avatar`, `bio`, `status`, `locationSharing`, `visibility`, `location`, `locationUpdatedAt`, `createdAt` and `updatedAt`. `googleId`, `email` and `username` are unique. `location` is the approximate spot as a GeoJSON point, and only exists while sharing is on. `status` is not used, because presence is only kept in memory.

Indexes on `visibility` combined with `location`, `locationUpdatedAt` and `createdAt` serve the map, its date filter and the suggestions. The API creates missing indexes when it connects to the database.

**`sessions`**: hash of the token, user, creation and expiry time. MongoDB removes expired sessions automatically.

**`friendships`**: one document per pair with requester, recipient and status. **`messages`**: sender, recipient, text, time and whether it was read. **`notifications`**: recipient, sender, kind, item, count and whether it was read. MongoDB removes notifications after 90 days.
