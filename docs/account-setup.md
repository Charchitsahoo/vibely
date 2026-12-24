# Setting up sign-in

Signing in needs two free services: a MongoDB Atlas database for accounts and sessions, and a Google OAuth client. Until both are configured, Vibely runs normally but the sign-in page says that signing in isn't available.

Neither should cost anything. The free Atlas cluster has no time limit, and its [sign-up page][atlas-register] states that no credit card is needed. Google's guides for OAuth clients don't mention billing at all. If you are ever asked for payment details, stop: Vibely doesn't need anything that costs money.

If you don't have a `.env` file yet, create it from the template first:

```powershell
Copy-Item .env.example .env
```

## 1. MongoDB Atlas

1. [Create an Atlas account][atlas-register].
2. On the project's overview page, select **Create** and choose the **M0** option, which is the free one. Pick a region close to you, enter a name and select **Create**. Each project can have one free cluster.
3. The security quickstart opens. Choose a username and a password, then select **Create Database User**. A long password made of letters and digits is easiest, because [special characters have to be encoded][atlas-troubleshooting] in the next steps.
4. Select **Add My Current IP Address**, then **Finish and Close**. Atlas only accepts connections from addresses on this list.
5. Go to **Clusters**, select **Connect** and then **Drivers**, and choose **Node.js**. Copy the connection string.
6. Paste it into `.env`, fill in the username and password, and add the database name `vibely` after the host. Keep everything after the `?` as it is.

   ```ini
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vibely?...
   ```

The user from the quickstart can administer the whole cluster. Vibely only reads and writes data, so for a deployed version give it a user with the `readWriteAnyDatabase` role instead, as described under [Configure Database Users][atlas-users].

Test the connection:

```powershell
npm run test:database --workspace apps/server
```

This checks reading, writing and the unique indexes in a separate database called `vibely_check`, and cleans up afterwards.

## 2. Google OAuth client

1. Open [Google Auth Platform › Clients][google-clients] and create a project if you are asked for one.
2. If the platform isn't configured yet, select **Get started**. Enter `Vibely` as the app name and your own address as the support email, choose the audience **External**, add a contact address and accept the policy.
3. Select **Create client** and choose the application type for web applications.
4. Under **Authorized redirect URIs**, add this address exactly as written. **Authorized JavaScript origins** can stay empty.

   ```text
   http://localhost:5173/api/auth/google/callback
   ```

5. Create the client and copy the client ID and the client secret into `.env` right away. Google [shows the full secret only once][google-manage-clients].

   ```ini
   GOOGLE_CLIENT_ID=<client ID>
   GOOGLE_CLIENT_SECRET=<client secret>
   ```

Vibely only asks for a name, an email address and a photo. For such apps, Google [requires neither a list of test users nor a review][google-audience] while the app is in testing.

## 3. Try it

Restart the app, because `.env` is only read when the API starts:

```powershell
npm run dev
```

The API reports `Connected to MongoDB`. Open <http://localhost:5173>, select **Get Started** and sign in.

## When something doesn't work

| What you see                                     | What to do                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Sign-in is turned off. Missing in .env: …`      | Fill in the listed values in the `.env` file at the root of the repository, then restart.                                                                                                                                                                                                      |
| `bad auth` or `authentication failed`            | `MONGODB_URI` needs the password of the database user, not the one for your Atlas account. Each project has its own database users. Special characters in the password [have to be encoded][atlas-troubleshooting].                                                                            |
| A message about the IP access list, or a timeout | Compare the server name in `MONGODB_URI` with the one Atlas shows under **Connect**. Each project has its own clusters and its own list. If the names match, your address has probably changed: add the current one to the project's IP access list. Also check that the cluster isn't paused. |
| `querySrv ECONNREFUSED`                          | Your network's DNS server doesn't answer the lookup that `mongodb+srv://` addresses need. Turn off **SRV Connection String** in the Atlas connection dialog and use the longer address that starts with `mongodb://`.                                                                          |
| `redirect_uri_mismatch` on Google's page         | The redirect URI of the Google client must match `APP_URL` followed by `/api/auth/google/callback`, character by character. Google says changes can take from five minutes to a few hours.                                                                                                     |
| Google says that access is blocked               | Add your own address as a test user on the **Audience** page. Google's guides disagree on whether apps like Vibely need this.                                                                                                                                                                  |
| `invalid_client` in the API's output             | The client ID or secret in `.env` is wrong.                                                                                                                                                                                                                                                    |
| “That sign-in took too long or was already used” | Open the app at exactly the address in `APP_URL`. `localhost` and `127.0.0.1` do not share cookies.                                                                                                                                                                                            |

## After a long break

- **Atlas** pauses a free cluster after 30 days without connections and sends an email a week before. Open the Atlas website and resume it.
- **Google** deletes OAuth clients that have not been used for six months, after an email 30 days before. A deleted client can be restored for about 30 days. After that, create a new one and update `.env`. Existing accounts keep working, because they are recognised by Google's account number, which doesn't depend on the client.

See [Hosting options](hosting.md) for sources and for what a deployed version needs.

[atlas-register]: https://www.mongodb.com/cloud/atlas/register
[atlas-troubleshooting]: https://www.mongodb.com/docs/atlas/troubleshoot-connection/
[atlas-users]: https://www.mongodb.com/docs/atlas/security-add-mongodb-users/
[google-clients]: https://console.developers.google.com/auth/clients
[google-manage-clients]: https://support.google.com/cloud/answer/15549257?hl=en
[google-audience]: https://support.google.com/cloud/answer/15549945?hl=en
