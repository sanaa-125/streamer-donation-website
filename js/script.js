/* =========================================================
   CONFIGURATION: edit these values. NEVER put API keys,
   secrets or wallet credentials in this file.
   ========================================================= */
const CONFIG = {
  streamerName: 'STREAMER_NAME',
  binanceLink: 'BINANCE_PAYMENT_LINK',   // your Binance Pay link
  qrImage: '',                           // e.g. 'assets/binance-qr.png'
  currency: 'USDT',
  minAmount: 1,
  maxAmount: 1000
};
// A payment is "configured" only when the placeholder was replaced by a real https link.
const isConfigured = /^https:\/\//.test(CONFIG.binanceLink);

// Sample data, clearly labelled as such in the UI.
const SAMPLE_SUPPORTERS = [
  { nick: 'NightOwl', amount: 10, msg: 'Great stream yesterday!', date: '2025-01-12' },
  { nick: 'PixelQueen', amount: 5, msg: 'GG, keep going!', date: '2025-01-10' },
  { nick: 'ShadowFox', amount: 20, msg: '', date: '2025-01-08' }
];

const $ = (id) => document.getElementById(id);
const state = { amount: 5, nick: '', msg: '' };

/* ---------- Helpers ---------- */
// Escape text before inserting into HTML (prevents injection).
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => `${Number.isInteger(n) ? n : n.toFixed(2)} ${CONFIG.currency}`;

/* ---------- Navigation ---------- */
function initNav() {
  const burger = $('burger'), menu = $('menu');
  const toggle = (open) => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => toggle(!menu.classList.contains('open')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => toggle(false)));
  $('year').textContent = new Date().getFullYear();
}

/* ---------- Supporters (sample data) ---------- */
function renderSupporters() {
  $('supporters').innerHTML = SAMPLE_SUPPORTERS.map((s) => `
    <article class="card sup">
      <div class="sup-top"><strong>${esc(s.nick)}</strong><b>${s.amount} ${CONFIG.currency}</b></div>
      <small>${s.date} · sample</small>
      ${s.msg ? `<p>"${esc(s.msg)}"</p>` : ''}
    </article>`).join('');
}

/* ---------- Donation form ---------- */
function updateSummary() {
  $('sumNick').textContent = state.nick || '–';
  $('sumAmt').textContent = Number.isFinite(state.amount) ? fmt(state.amount) : '–';
}

function selectPreset(btn) {
  document.querySelectorAll('.amt').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
  btn.classList.add('active'); btn.setAttribute('aria-pressed', 'true');
  $('custom').value = '';
  state.amount = Number(btn.dataset.amount);
  $('amountErr').textContent = '';
  updateSummary();
}

function validateAmount() {
  const a = state.amount;
  if (!Number.isFinite(a) || a < CONFIG.minAmount || a > CONFIG.maxAmount) {
    $('amountErr').textContent = `Enter an amount between ${CONFIG.minAmount} and ${CONFIG.maxAmount} ${CONFIG.currency}.`;
    return false;
  }
  $('amountErr').textContent = '';
  return true;
}

function validateNick() {
  const ok = /^[\p{L}\p{N}_\- ]{3,24}$/u.test(state.nick.trim());
  $('nickErr').textContent = ok ? '' : 'Use 3–24 letters, numbers, spaces, - or _.';
  return ok;
}

function initForm() {
  document.querySelectorAll('.amt').forEach((b) => b.addEventListener('click', () => selectPreset(b)));
  $('custom').addEventListener('input', (e) => {
    document.querySelectorAll('.amt').forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    state.amount = e.target.value === '' ? NaN : Math.round(parseFloat(e.target.value) * 100) / 100;
    if (e.target.value !== '') validateAmount();
    updateSummary();
  });
  $('nick').addEventListener('input', (e) => { state.nick = e.target.value; updateSummary(); if (state.nick) validateNick(); });
  $('msg').addEventListener('input', (e) => { state.msg = e.target.value; $('msgCount').textContent = e.target.value.length; });
  $('donationForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (validateAmount() & validateNick()) openPayment(); // single & runs both validators
  });
  updateSummary();
}

/* ---------- Payment modal ---------- */
let lastFocus = null;

function openPayment() {
  lastFocus = document.activeElement;
  const info = `Pay ${fmt(state.amount)} to ${CONFIG.streamerName} via Binance Pay | Reference: ${state.nick.trim()}`;
  $('payInfo').textContent = info;
  $('demoBanner').innerHTML = isConfigured
    ? 'Complete the payment in Binance. Your donation counts only once the streamer verifies it.'
    : '<i class="fa-solid fa-flask"></i> Demonstration: no payment provider is configured, so nothing here can receive money.';
  const link = $('payLink');
  link.hidden = !isConfigured;
  if (isConfigured) link.href = CONFIG.binanceLink;
  $('qrBox').innerHTML = CONFIG.qrImage
    ? `<img src="${esc(CONFIG.qrImage)}" alt="Payment QR code">`
    : '<div><i class="fa-solid fa-qrcode"></i><span>QR code placeholder</span></div>';
  $('demoBtn').hidden = isConfigured; // the demo shortcut is never shown in a real setup
  $('payModal').hidden = false;
  $('closeModal').focus();
}

function closePayment() {
  $('payModal').hidden = true;
  if (lastFocus) lastFocus.focus();
}

async function copyInfo() {
  const btn = $('copyBtn'), text = $('payInfo').textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied!'; }
  catch { btn.textContent = 'Press Ctrl+C'; window.getSelection().selectAllChildren($('payInfo')); }
  setTimeout(() => { btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy'; }, 1800);
}

/* ---------- Thank-you (demo flow only) ---------- */
function showThanks() {
  closePayment();
  $('thanksText').textContent = `Thanks ${state.nick.trim()}, this is how the thank-you screen will look for a ${fmt(state.amount)} donation.`;
  $('thanks').hidden = false;
  $('homeBtn').focus();
  launchConfetti();
}

function hideThanks() {
  $('thanks').hidden = true;
  stopConfetti = true;
  $('donationForm').reset();
  Object.assign(state, { amount: 5, nick: '', msg: '' });
  selectPreset(document.querySelector('[data-amount="5"]'));
  $('msgCount').textContent = '0';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initModals() {
  $('closeModal').addEventListener('click', closePayment);
  $('copyBtn').addEventListener('click', copyInfo);
  $('demoBtn').addEventListener('click', showThanks);
  $('homeBtn').addEventListener('click', hideThanks);
  $('payModal').addEventListener('click', (e) => { if (e.target.id === 'payModal') closePayment(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('payModal').hidden) closePayment(); });
}

/* ---------- Background particles ---------- */
function initParticles() {
  const c = $('particles'), ctx = c.getContext('2d');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let w, h, pts = [];
  const resize = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const count = Math.min(70, Math.floor(innerWidth / 18));
  for (let i = 0; i < count; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2 + .5, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, hue: Math.random() > .5 ? '155,92,255' : '34,211,255' });
  (function tick() {
    ctx.clearRect(0, 0, w, h);
    pts.forEach((p) => {
      p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fillStyle = `rgba(${p.hue},.7)`; ctx.shadowBlur = 8; ctx.shadowColor = `rgb(${p.hue})`; ctx.fill();
    });
    requestAnimationFrame(tick);
  })();
}

/* ---------- Confetti ---------- */
let stopConfetti = false;
function launchConfetti() {
  stopConfetti = false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('confetti'), ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#9b5cff', '#22d3ff', '#ffffff', '#ff5dcb'];
  const bits = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height, s: Math.random() * 7 + 3, vy: Math.random() * 3 + 2, vx: (Math.random() - .5) * 2, col: cols[Math.floor(Math.random() * cols.length)] }));
  (function frame() {
    if (stopConfetti) return;
    ctx.clearRect(0, 0, c.width, c.height);
    bits.forEach((b) => { b.y += b.vy; b.x += b.vx; if (b.y > c.height) b.y = -10; ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, b.s, b.s * .6); });
    requestAnimationFrame(frame);
  })();
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initNav(); renderSupporters(); initForm(); initModals(); initParticles();
});
