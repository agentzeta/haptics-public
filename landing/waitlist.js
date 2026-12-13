// Waitlist delivery. Tries each route in order and stops at the first that confirms:
//   1. Web3Forms (if WEB3FORMS_ACCESS_KEY is set in Vercel): emails the inbox
//   2. FormSubmit: emails the inbox once its one-time activation link has been clicked
//   3. The site's own /api/subscribe: keeps a copy if the Upstash database is connected
// A sign-up counts as received if any route confirms. Each request gives up after 10 s,
// so the button never sits on "Joining…".

export const ROLE_NAMES = { listener: 'Listener', spa: 'Spa or studio', partner: 'Brand or partner', press: 'Press' };
export const INBOX = 'soulsoothebeta@proton.me';

async function post(fetchImpl, url, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    return { status: response.status, ok: response.ok, json };
  } finally {
    clearTimeout(timer);
  }
}

export function routes({ web3formsKey, inbox = INBOX }) {
  const list = [];
  if (web3formsKey) {
    list.push({
      name: 'web3forms',
      url: 'https://api.web3forms.com/submit',
      body: (e) => ({ access_key: web3formsKey, subject: e.subject, from_name: 'Soulsoothe waitlist', email: e.email, role: e.roleName, venue: e.venue || '', source: e.source, consent: e.consent, botcheck: '' }),
      confirmed: (r) => r.ok && r.json.success === true,
    });
  }
  list.push({
    name: 'formsubmit',
    url: `https://formsubmit.co/ajax/${inbox}`,
    body: (e) => ({ email: e.email, role: e.roleName, venue: e.venue || '', source: e.source, consent: e.consent, _subject: e.subject, _template: 'table', _captcha: 'false' }),
    confirmed: (r) => r.ok && String(r.json.success) === 'true',
  });
  list.push({
    name: 'store',
    url: '/api/subscribe',
    body: (e) => ({ email: e.email, role: e.role, consent: true, source: e.venue ? `${e.source} | ${e.venue}`.slice(0, 120) : e.source }),
    confirmed: (r) => r.ok && r.json.ok === true && r.json.stored !== false,
  });
  return list;
}

/** Sends one sign-up. Returns { ok, via, notes } where notes explain any route that failed. */
export async function deliver(entry, { web3formsKey = null, fetchImpl = fetch, timeoutMs = 10000 } = {}) {
  const e = {
    ...entry,
    roleName: ROLE_NAMES[entry.role] || entry.role,
    consent: 'Yes: email me about the Soulsoothe beta',
    subject: `New Soulsoothe beta sign-up (${ROLE_NAMES[entry.role] || entry.role})`,
  };
  const notes = [];
  let via = null;
  for (const route of routes({ web3formsKey })) {
    try {
      const r = await post(fetchImpl, route.url, route.body(e), timeoutMs);
      if (route.confirmed(r)) {
        via ??= route.name;
        // keep a database copy too when an email route worked; never wait on it twice
        if (route.name !== 'store') {
          const store = routes({ web3formsKey }).at(-1);
          post(fetchImpl, store.url, store.body(e), timeoutMs).catch(() => {});
        }
        break;
      }
      notes.push(`${route.name}: ${r.json.message || `HTTP ${r.status}`}`);
    } catch (err) {
      notes.push(`${route.name}: ${err.name === 'AbortError' ? 'timed out' : 'could not connect'}`);
    }
  }
  return { ok: Boolean(via), via, notes };
}
