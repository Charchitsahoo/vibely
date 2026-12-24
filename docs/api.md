# API

The API is available under `/api` at the same address as the web app. During development, Vite forwards these requests to the API on its own port.

| Method | Path                        | Session required | Purpose                                          |
| ------ | --------------------------- | ---------------- | ------------------------------------------------ |
| GET    | `/api/health`               | No               | Shows that the API is running                    |
| GET    | `/api/auth/google`          | No               | Starts signing in with Google                    |
| GET    | `/api/auth/google/callback` | No               | Receives the browser when it returns from Google |
| GET    | `/api/auth/me`              | Yes              | Returns the signed-in person's account           |
| POST   | `/api/auth/logout`          | No               | Ends the current session                         |
| PATCH  | `/api/users/profile`        | Yes              | Updates the signed-in person's profile           |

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

| Status | Meaning                                                    |
| ------ | ---------------------------------------------------------- |
| 400    | The request is malformed or a value is not allowed         |
| 401    | There is no valid session                                  |
| 403    | The request came from another website                      |
| 404    | The address does not exist                                 |
| 409    | The username is taken                                      |
| 429    | Too many requests                                          |
| 500    | An unexpected problem. Details are only written to the log |
| 503    | The database is not connected                              |

## Endpoints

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
      "createdAt": "2026-12-24T10:00:00.000Z"
    }
  }
}
```

This is the only place where an email address appears, and only for the person it belongs to. The Google ID is never sent.

### `POST /api/auth/logout`

Deletes the session on the server and removes the cookies. It also succeeds when there is no session.

### `PATCH /api/users/profile`

Send only the fields that should change. The response is the same as for `/api/auth/me`.

| Field             | Rules                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `username`        | 3 to 20 letters, digits or underscores, starting with a letter. Unique, saved in lower case, and some names are reserved |
| `displayName`     | 1 to 40 characters                                                                                                       |
| `bio`             | Up to 160 characters                                                                                                     |
| `locationSharing` | `true` or `false`                                                                                                        |
| `visibility`      | `public`, `friends` or `hidden`                                                                                          |

All other fields are refused, including `email` and `googleId`.

## Signing in

Vibely uses the OAuth 2.0 authorization code flow with PKCE, and OpenID Connect to identify people:

1. The API creates random values for this attempt (`state`, `nonce` and a PKCE verifier), keeps them in a cookie for ten minutes, and redirects to Google.
2. Google returns a one-time code. The API accepts it only if `state` matches the cookie, and each attempt only once.
3. The API exchanges the code for an ID token. The client secret never leaves the server.
4. The token's signature, issuer, audience, expiry time and `nonce` are checked, and the email address must be verified.
5. The account is looked up by Google's permanent account number. Accounts are never merged because of a matching email address.

Google's access token is not used or stored.

## Sessions

The session token is a random 256-bit value in a cookie. The database only stores its SHA-256 hash, so its contents can't be used to sign in. Sessions end when signing out, or after 30 days.

| Cookie             | Readable by scripts | Purpose                                                                |
| ------------------ | ------------------- | ---------------------------------------------------------------------- |
| `vibely_session`   | No                  | Identifies the session                                                 |
| `vibely_sign_in`   | No                  | Protects a sign-in attempt, for ten minutes                            |
| `vibely_signed_in` | Yes                 | Account ID that saves needless session checks. The API never trusts it |

All cookies are `SameSite=Lax`. When `APP_URL` starts with `https://`, they are also `Secure`, and the first two get the `__Host-` prefix, which ties them to exactly one host.

Requests that change data must carry an `Origin` header equal to `APP_URL`. Together with `SameSite`, this protects against cross-site request forgery. Other origins listed in `CORS_ORIGIN` can read public responses but never act with someone's session.

## Limits

| Requests                              | Limit per IP address |
| ------------------------------------- | -------------------- |
| Signing in (each attempt counts as 2) | 60 in ten minutes    |
| Session and profile                   | 120 per minute       |

Behind a reverse proxy, `TRUSTED_PROXIES` has to match the number of proxies. Otherwise all visitors share one limit.

## Stored data

**`users`**: `googleId`, `email`, `username`, `displayName`, `avatar`, `bio`, `status`, `locationSharing`, `visibility`, `createdAt` and `updatedAt`. `googleId`, `email` and `username` are unique. `locationSharing` is off for new accounts. `status` stays `offline` until real-time presence is added.

**`sessions`**: hash of the token, user, creation and expiry time. MongoDB removes expired sessions automatically.
