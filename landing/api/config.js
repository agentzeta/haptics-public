// GET /api/config → public settings for the page. The Web3Forms access key is designed to be
// public (it is an alias for the inbox, not a secret), but keeping it in an environment
// variable lets you change provider without editing code.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).json({
    web3formsKey: process.env.WEB3FORMS_ACCESS_KEY || null,
    contact: process.env.WAITLIST_CONTACT || 'soulsoothebeta@proton.me',
  });
}
