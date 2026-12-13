# Soulsoothe landing page

Static site plus two small functions for the beta waitlist.

Live: https://haptics-beta-waitlist.vercel.app. Contact: soulsoothebeta@proton.me

- `/` landing page, `/privacy` privacy notice
- `POST /api/subscribe` saves a sign-up
- `GET /api/export?key=...` downloads all sign-ups as CSV

## Deploy on Vercel

1. Add a new project from `agentzeta/haptics-public`.
2. Set **Root Directory** to `landing`, framework preset **Other**, no build command.
3. In the project, open **Storage**, add **Upstash for Redis** (free tier) and connect it.
   This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` for you.
4. Add an environment variable `WAITLIST_ADMIN_KEY` with a long random value (16+ characters).
5. Optional email to you for each new sign-up: `RESEND_API_KEY` and `WAITLIST_NOTIFY_TO`.
6. Redeploy, then turn on **Analytics** in the project.

## How sign-ups reach you

Every sign-up is emailed to soulsoothebeta@proton.me through FormSubmit (no account or key).
The very first submission triggers an activation email from FormSubmit to that inbox: click
**Activate Form** once. Sign-ups made before activation are not delivered, so submit a test
sign-up yourself first. After activation FormSubmit sends a random string; replace the address
in `INBOX` in `site.js` with it to hide the inbox address from the page source.

Connecting the optional database (steps 3 and 4 above) also keeps a copy you can export.
