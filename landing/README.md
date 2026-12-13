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

Each sign-up is tried on three routes in order and counts once any one confirms:

1. **Web3Forms (recommended).** Go to web3forms.com, enter soulsoothebeta@proton.me under
   "Create your Access Key", and copy the key from the email it sends. In Vercel, open this
   project, then **Settings → Environment Variables**, add `WEB3FORMS_ACCESS_KEY` with that key
   and redeploy. The key is designed to be public; it only lets people send you form emails.
2. **FormSubmit (fallback).** Works once the one-time "Activate Form" email it sends to the inbox
   has been clicked. Check Proton's spam folder for it.
3. **Your own database (optional).** Connect Upstash for Redis under **Storage**; sign-ups are
   then kept and can be downloaded from `/api/export?key=WAITLIST_ADMIN_KEY`.

If all three fail, the visitor sees the inbox address to email instead, and the browser console
lists why each route failed.
