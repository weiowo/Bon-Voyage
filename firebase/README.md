# Firebase security rules

`firestore.rules` and `storage.rules` here are the source of truth; `firebase.json`
points at them. Nothing deploys them automatically.

## Test

```sh
pnpm test:rules   # needs firebase-tools and a JDK it supports (Java 25 for firebase-tools 16); CI runs it on every push
```

## Deploy (by hand, after the PR is merged)

```sh
firebase deploy --only firestore:rules,storage --project bonvoyage-f5e7d
```

Then check in the live site: sign in, open a trip, invite a buddy by email,
send a chat message, edit and publish a story with a photo, change your profile
photo, and open a published story while signed out.

## What the rules allow

| Collection / path | Read | Write |
| --- | --- | --- |
| `users/{uid}` | signed-in users (`get`; `list` only with `limit(1)`, used by invite-by-email) | owner; a trip member may append that trip's ID to an invitee's `owned_schedule_ids` |
| `schedules/{id}` | members | members (creator ID fixed; only the creator removes others; anyone may leave) |
| `chat_rooms/{id}` | members of its trip | members append one message as themselves |
| `articles/{id}` | everyone if `published`, else the author | author |
| `place_info/{id}` | everyone | signed-in users; `website`/`url` must be http(s) |
| `attractions/{id}` | signed-in users | signed-in users; `place_url` must be http(s) |
| Storage `profileImages/{uid}-…` | signed-in users | owner, new images under 5 MB |
| Storage `images/{uid}/…` | signed-in users | owner, new images under 10 MB |
| Storage `images/{file}` (older uploads) | signed-in users | nobody |

Images are shown through download URLs, which carry their own token and do not
go through these rules.

Known trade-offs:

- Any signed-in user can read any profile, including its email, if they know the
  user ID or email. Moving email lookup to a server route (Admin SDK) and keeping
  a separate public profile would close this.
- A removed trip member keeps the trip ID in their own `owned_schedule_ids`;
  the app skips trips it can no longer read.
- Guide pages show trip companions only to members of the source trip.

## API keys (do by hand in Google Cloud Console)

Several Google API keys are in this repo's public git history. Rotate the
Maps keys and restrict every key under
APIs & Services → Credentials (projects `bonvoyage-353604` for Maps,
`bonvoyage-f5e7d` for Firebase):

- **Maps key** (`NEXT_PUBLIC_GOOGLE_API_KEY`): Application restriction
  "Websites" with the production domain, `*.vercel.app` previews you use and
  `localhost:3000`. API restriction: only Maps JavaScript, Places, Directions,
  Distance Matrix and Geocoding. Set a daily quota and a billing budget alert.
- **Firebase web key** (`NEXT_PUBLIC_FIREBASE_API_KEY`): it is public by
  design, so the rules above are what protect data. Still restrict it to the
  same websites and to the Firebase APIs (Identity Toolkit, Token Service,
  Firestore, Firebase Storage, Installations). Enable App Check for Firestore
  and Storage when convenient.
- Delete the old keys that appear in git history once nothing uses them.
- After rotating, update the values in Vercel (Production and Preview) and
  redeploy.
