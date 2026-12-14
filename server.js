/**
 * ReviewPilot — AI Google Review Manager (SaaS backend)
 * Zero-dependency Node.js server. GitHub REST API = database.
 * Env: GITHUB_TOKEN, GITHUB_USER, GITHUB_REPO, PORT
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.GITHUB_TOKEN || '';
const USER = process.env.GITHUB_USER || '';
const REPO = process.env.GITHUB_REPO || '';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(24).toString('hex');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');

/* ---------------- GitHub API helper ---------------- */
function gh(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    if (!TOKEN || !USER || !REPO) return reject(new Error('GitHub env not configured'));
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      method,
      hostname: 'api.github.com',
      path: urlPath,
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'ReviewPilot',
        'Content-Type': 'application/json',
      },
    };
    if (data) opts.headers['Content-Length'] = Buffer.byteLength(data);
    const req = https.request(opts, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        let parsed = null;
        try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = raw; }
        if (res.statusCode >= 400) return reject(new Error(JSON.stringify(parsed) || `HTTP ${res.statusCode}`));
        resolve({ status: res.statusCode, body: parsed, headers: res.headers });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

/* ---------------- Data layer ---------------- */
async function readData() {
  try {
    const r = await gh('GET', `/repos/${USER}/${REPO}/contents/data.json`);
    const json = Buffer.from(r.body.content, 'base64').toString('utf8');
    return { sha: r.body.sha, data: JSON.parse(json) };
  } catch (e) {
    const seed = defaultData();
    await writeData(seed);
    const r = await gh('GET', `/repos/${USER}/${REPO}/contents/data.json`);
    return { sha: r.body.sha, data: seed };
  }
}

async function writeData(data) {
  const content = Buffer.from(JSON.stringify(data, null, 2)).toString('base64');
  try {
    const existing = await gh('GET', `/repos/${USER}/${REPO}/contents/data.json`);
    await gh('PUT', `/repos/${USER}/${REPO}/contents/data.json`, {
      message: 'Update reviews data', content, sha: existing.body.sha,
    });
  } catch (e) {
    await gh('PUT', `/repos/${USER}/${REPO}/contents/data.json`, {
      message: 'Create reviews data', content,
    });
  }
}

/* ---------------- Seed ---------------- */
function defaultData() {
  const now = Date.now();
  const h = 3600 * 1000;
  return {
    settings: { autoApprove: false, language: 'en', onboardingDone: false },
    customers: [
      { id: 'c1', name: 'Dr. Ayesha Dental Care', city: 'Hyderabad, Sindh', type: 'Dental Clinic', plan: 'Pro', rating: 4.7, reviews: 128, joined: '2026-11-02' },
      { id: 'c2', name: 'Gulberg Hair Studio', city: 'Lahore', type: 'Salon', plan: 'Starter', rating: 4.5, reviews: 86, joined: '2026-11-18' },
      { id: 'c3', name: 'CareWell Physiotherapy', city: 'Karachi', type: 'Clinic', plan: 'Pro', rating: 4.9, reviews: 214, joined: '2026-12-01' },
      { id: 'c4', name: 'Bright Smile Orthodontics', city: 'Islamabad', type: 'Dental Clinic', plan: 'Starter', rating: 4.3, reviews: 41, joined: '2026-12-08' },
    ],
    reviews: [
      { id: 'r1', customerId: 'c1', author: 'Ahmed Raza', stars: 5, lang: 'en', text: 'Dr. Ayesha did my filling perfectly. The staff was cooperative and I got my appointment on time. Very happy with the experience.', time: now - 2 * h, status: 'pending', draft: null },
      { id: 'r2', customerId: 'c1', author: 'Sana Khan', stars: 4, lang: 'en', text: 'Doctor is good but the waiting time was 30 minutes longer than expected. Everything else was fine.', time: now - 5 * h, status: 'pending', draft: null },
      { id: 'r3', customerId: 'c3', author: 'Bilal Hussain', stars: 1, lang: 'en', text: 'Worst experience. The receptionist was rude and my appointment was cancelled without any notice. Waste of money.', time: now - 9 * h, status: 'pending', draft: null },
      { id: 'r4', customerId: 'c2', author: 'Fatima Noor', stars: 5, lang: 'en', text: 'Best salon in Lahore! My stylist understood exactly what I wanted. The keratin treatment lasted 3 months.', time: now - 14 * h, status: 'posted', draft: 'Thank you so much Fatima! We are thrilled the keratin treatment worked so well for you. See you at your next visit.' },
      { id: 'r5', customerId: 'c4', author: 'Usman Tariq', stars: 3, lang: 'en', text: 'Treatment was okay, but the billing process was confusing. Had to ask twice for the receipt.', time: now - 26 * h, status: 'posted', draft: 'Thank you for your feedback Usman. We have simplified our billing and a receipt is now sent automatically by SMS.' },
    ],
    posted: [],
    referrals: [],
    usage: { replies: 12, limit: 50 },
  };
}

/* ---------------- AI reply engine ---------------- */
function generateReply(review, customer) {
  const name = (review.author || 'there').split(' ')[0];
  const star = review.stars;
  const txt = (review.text || '').toLowerCase();
  const tone = star >= 4 ? 'warm' : star === 3 ? 'balanced' : 'careful';
  const detail = pickDetail(txt);

  let opener, body, closer;
  if (tone === 'warm') {
    opener = `Hi ${name}, thank you so much for the ${star}-star review!`;
    body = detail
      ? `We are delighted to hear that ${detail}. Your kind words mean a great deal to our whole team.`
      : `We are delighted to hear you had a great experience with us. Your kind words mean a great deal to our whole team.`;
    closer = `We look forward to welcoming you back to ${customer ? customer.name : 'our business'} soon.`;
  } else if (tone === 'balanced') {
    opener = `Hi ${name}, thank you for taking the time to share your feedback.`;
    body = detail
      ? `We are glad ${detail}, and we are sorry the experience was not perfect overall. We have shared your note with the team so we can improve.`
      : `We are glad you found value in our service, and we are sorry the experience was not perfect overall. We have shared your note with the team so we can improve.`;
    closer = `If there is anything we can do, please reach out to us directly.`;
  } else {
    opener = `Hi ${name}, we are truly sorry to hear about your experience.`;
    body = `This is not the standard we hold ourselves to. We would like to understand what happened and make it right.`;
    closer = `Please contact us directly at your earliest convenience so we can resolve this personally.`;
  }
  return `${opener}\n\n${body}\n\n${closer}`;
}

function pickDetail(txt) {
  const rules = [
    [/filling|cavity|root canal|extraction|treatment/, 'the treatment went smoothly'],
    [/staff|receptionist|team|service/, 'our team took good care of you'],
    [/wait|waiting|late|delay/, 'your time was respected'],
    [/price|bill|billing|cost|charge|receipt/, 'the pricing was clear and fair'],
    [/clean|hygiene|sanitize/, 'the clinic was clean and hygienic'],
    [/stylist|hair|keratin|cut|color|colour|salon/, 'the styling turned out exactly as you wanted'],
    [/appointment|booking|schedule/, 'the booking process was easy'],
  ];
  for (const [re, out] of rules) if (re.test(txt)) return out;
  return null;
}

/* ---------------- Sessions ---------------- */
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function sign(sid) { return crypto.createHmac('sha256', SECRET).update(sid).digest('hex').slice(0, 32); }
function makeSession(res) {
  const sid = crypto.randomBytes(16).toString('hex');
  res.setHeader('Set-Cookie', `rp_sid=${sid}; rp_sig=${sign(sid)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);
  return sid;
}
function getSession(req, res) {
  const c = parseCookies(req);
  if (!c.rp_sid || c.rp_sig !== sign(c.rp_sid)) { makeSession(res); return null; }
  return c.rp_sid;
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); } });
  });
}

/* ---------------- Server ---------------- */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = u.pathname;

  /* ---- API ---- */
  if (pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    try {
      if (pathname === '/api/state' && req.method === 'GET') {
        const { data } = await readData();
        return res.end(JSON.stringify({ ok: true, data }));
      }
      if (pathname === '/api/reply' && req.method === 'POST') {
        const { reviewId } = await readBody(req);
        const { data } = await readData();
        const review = data.reviews.find((r) => r.id === reviewId);
        if (!review) return res.end(JSON.stringify({ ok: false, error: 'Review not found' }));
        const customer = data.customers.find((c) => c.id === review.customerId);
        review.draft = generateReply(review, customer);
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, draft: review.draft }));
      }
      if (pathname === '/api/approve' && req.method === 'POST') {
        const { reviewId } = await readBody(req);
        const { data } = await readData();
        const review = data.reviews.find((r) => r.id === reviewId);
        if (!review) return res.end(JSON.stringify({ ok: false, error: 'Review not found' }));
        review.status = 'posted';
        review.postedAt = Date.now();
        data.posted.unshift({ reviewId: review.id, at: Date.now(), author: review.author, stars: review.stars });
        data.usage.replies += 1;
        await writeData(data);
        return res.end(JSON.stringify({ ok: true }));
      }
      if (pathname === '/api/ignore' && req.method === 'POST') {
        const { reviewId } = await readBody(req);
        const { data } = await readData();
        const review = data.reviews.find((r) => r.id === reviewId);
        if (!review) return res.end(JSON.stringify({ ok: false, error: 'Review not found' }));
        review.status = 'ignored';
        await writeData(data);
        return res.end(JSON.stringify({ ok: true }));
      }
      if (pathname === '/api/bulk' && req.method === 'POST') {
        const { action, ids } = await readBody(req);
        const { data } = await readData();
        const list = data.reviews.filter((r) => ids.includes(r.id));
        if (action === 'approve') {
          list.forEach((r) => { r.status = 'posted'; r.postedAt = Date.now(); data.usage.replies += 1; data.posted.unshift({ reviewId: r.id, at: Date.now(), author: r.author, stars: r.stars }); });
        } else if (action === 'ignore') {
          list.forEach((r) => { r.status = 'ignored'; });
        } else if (action === 'delete') {
          data.reviews = data.reviews.filter((r) => !ids.includes(r.id));
        }
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, affected: list.length }));
      }
      if (pathname === '/api/draft' && req.method === 'POST') {
        const { reviewId, text } = await readBody(req);
        const { data } = await readData();
        const review = data.reviews.find((r) => r.id === reviewId);
        if (!review) return res.end(JSON.stringify({ ok: false, error: 'Review not found' }));
        review.draft = text;
        await writeData(data);
        return res.end(JSON.stringify({ ok: true }));
      }
      if (pathname === '/api/settings' && req.method === 'POST') {
        const body = await readBody(req);
        const { data } = await readData();
        if (typeof body.autoApprove === 'boolean') data.settings.autoApprove = body.autoApprove;
        if (typeof body.language === 'string') data.settings.language = body.language;
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, settings: data.settings }));
      }
      if (pathname === '/api/onboarding' && req.method === 'POST') {
        const { name, city, type, plan } = await readBody(req);
        const { data } = await readData();
        const customer = { id: 'c' + Date.now(), name, city, type, plan: plan || 'Free', rating: 0, reviews: 0, joined: new Date().toISOString().slice(0, 10) };
        data.customers.push(customer);
        data.settings.onboardingDone = true;
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, customer }));
      }
      if (pathname === '/api/referral' && req.method === 'POST') {
        const { email } = await readBody(req);
        const { data } = await readData();
        data.referrals.push({ email, at: Date.now() });
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, link: `https://reviewpilot.app/r/${encodeURIComponent(email)}` }));
      }
      if (pathname === '/api/seed' && req.method === 'POST') {
        const { data } = await readData();
        const now = Date.now(), h = 3600 * 1000;
        const fresh = [
          { id: 'r' + Date.now() + 'a', customerId: 'c1', author: 'Hassan Javed', stars: 5, lang: 'en', text: 'Excellent service, very professional staff. The doctor explained everything clearly.', time: now - 1 * h, status: 'pending', draft: null },
          { id: 'r' + Date.now() + 'b', customerId: 'c2', author: 'Ayesha Malik', stars: 4, lang: 'en', text: 'Great haircut and friendly atmosphere. Parking was a bit difficult though.', time: now - 3 * h, status: 'pending', draft: null },
          { id: 'r' + Date.now() + 'c', customerId: 'c3', author: 'Kamran Ali', stars: 2, lang: 'en', text: 'Had to wait 45 minutes past my appointment time. The treatment itself was fine.', time: now - 7 * h, status: 'pending', draft: null },
          { id: 'r' + Date.now() + 'd', customerId: 'c4', author: 'Nida Sheikh', stars: 5, lang: 'en', text: 'My smile has completely transformed. Best orthodontist in Islamabad!', time: now - 12 * h, status: 'pending', draft: null },
          { id: 'r' + Date.now() + 'e', customerId: 'c1', author: 'Tariq Mehmood', stars: 3, lang: 'en', text: 'Average experience. Clean place but the reception could be more organized.', time: now - 20 * h, status: 'pending', draft: null },
        ];
        data.reviews = fresh.concat(data.reviews);
        await writeData(data);
        return res.end(JSON.stringify({ ok: true, added: fresh.length }));
      }
      return res.end(JSON.stringify({ ok: false, error: 'Unknown endpoint' }));
    } catch (e) {
      return res.end(JSON.stringify({ ok: false, error: String(e.message || e) }));
    }
  }

  /* ---- Static ---- */
  const file = pathname === '/' ? '/index.html' : pathname;
  const full = path.normalize(path.join(PUBLIC, file));
  if (!full.startsWith(PUBLIC)) { res.statusCode = 403; return res.end('Forbidden'); }
  fs.readFile(full, (err, buf) => {
    if (err) {
      // Feature 17: custom 404
      const notFound = path.join(PUBLIC, '404.html');
      fs.readFile(notFound, (e2, b2) => {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(e2 ? 'Not found' : b2);
      });
      return;
    }
    const ext = path.extname(full).toLowerCase();
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
    res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
    res.end(buf);
  });
});

/* Vercel serverless: export the http server as the handler.
   Local dev: run directly and listen on PORT. */
module.exports = server;

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ReviewPilot running on http://0.0.0.0:${PORT}`);
    console.log(`GitHub storage: ${USER}/${REPO} (${TOKEN ? 'token OK' : 'NO TOKEN'})`);
  });
}
