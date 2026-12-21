# Sign-in and accounts

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-17 | Every workspace URL shows the sign-in screen when signed out. A valid session unlocks the shared workspace. |
| FR-18 | Every API route requires a valid Supabase access token. Every authenticated team member can use all workspace features and work with the same records. |

## Sign-in and sign-out

Team members sign in through Supabase Auth using **Email**, **Password** and a **Sign in** action. Administrators create accounts in the Supabase dashboard with public sign-ups disabled. After sign-in, open the originally requested workspace page when available or the Dashboard otherwise.

The sign-in screen uses a rounded panel on the workspace page background, with Instrument Sans text and a Sea Green primary action with Midnight text. The form supports keyboard operation, labelled fields and inline feedback for invalid credentials or an unavailable service. Keep workspace content hidden until the session is known.

**Sign out** ends the current browser session, clears cached workspace data and returns to the sign-in screen. When a session can no longer be refreshed, return to sign-in. These rules also apply when refreshing a page or navigating back in the browser.

## API access

The browser uses the Supabase project URL and publishable key for Auth and sends the signed-in user's access token to FastAPI. The publishable key is the only Supabase project key available to the browser. The backend verifies the access token on every API request, including readiness, and uses the verified user ID for attribution. Request payloads cannot set the actor. Missing, invalid and expired tokens receive 401.

## Acceptance

Verify direct URLs and refreshes while signed out, email and password sign-in, sign-out, expired sessions and API rejection for requests without a valid token. Verify that two users can work with the same records and that sign-out clears the first user's workspace data from the browser session. Automated tests and UI checks use isolated test sign-in without real credentials or Supabase access. See [application operation and release](operations.md).
