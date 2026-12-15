// BARAKAH STREETS multiplayer server.  Run:  npm install && node server.js   then open http://localhost:3000
// It serves index.html, relays player positions / chat / shots, relays WebRTC voice signalling and keeps the practice-range leaderboard.
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const PORT = +process.env.PORT || 3000, MAX = 16;
const ASSETS = new Map([
  ['/vendor/three.min.js', path.join(__dirname, 'vendor/three.min.js')]
]);
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('ok'); return; }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    fs.readFile(path.join(__dirname, 'index.html'), (e, d) => {
      if (e) { res.writeHead(404); res.end('index.html must be next to server.js'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(d);
    }); return;
  }
  const asset = ASSETS.get(url.pathname);
  if (asset) {
    fs.readFile(asset, (e, d) => {
      if (e) { res.writeHead(404); res.end('Three.js runtime asset not found'); return; }
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=86400' }); res.end(d);
    }); return;
  }
  res.writeHead(404); res.end('Not found');
});
const wss = new WebSocketServer({ server, maxPayload: 8192 });
const P = new Map(); let nextId = 1, board = [];
const MAXV = { g: 1, sk: 5, fc: 2, hs: 2, hc: 4, ey: 3, bd: 2, ht: 2, bl: 2, tp: 4, tc: 5, pn: 4, sh: 3, hat: 3 };
const num = v => Number.isFinite(+v) ? +v : 0;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
const safeAv = a => { const o = {}; for (const k in MAXV) o[k] = Math.max(0, Math.min(MAXV[k], (num(a && a[k]) | 0))); return o; };
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const bcast = (o, except) => { for (const [id, p] of P) if (id !== except) send(p.ws, o); };
const pub = p => ({ id: p.id, name: p.name, av: p.av, vo: p.vo, st: p.st });
wss.on('connection', ws => {
  if (P.size >= MAX) { send(ws, { t: 'full' }); ws.close(); return; }
  const id = nextId++; let joined = false, tokens = 40, last = Date.now(); ws.alive = true; ws.on('pong', () => ws.alive = true);
  ws.on('message', raw => {
    const now = Date.now(); tokens = Math.min(40, tokens + (now - last) / 1000 * 30); last = now; if (--tokens < 0) return;   // rate limit
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join' && !joined) {
      joined = true; const p = { id, ws, name: clean(m.name, 16).trim() || 'Player' + id, av: safeAv(m.av), vo: 0, st: null }; P.set(id, p);
      send(ws, { t: 'hi', id, players: [...P.values()].filter(q => q.id !== id).map(pub), board }); bcast({ t: 'join', p: pub(p) }, id); return;
    }
    if (!joined) return; const p = P.get(id);
    if (m.t === 's') {
      const lim = v => Math.max(-1000, Math.min(1000, num(v)));
      p.st = { x: lim(m.x), z: lim(m.z), h: num(m.h), v: Math.max(-1, Math.min(40, num(m.v) | 0)), c: (num(m.c) | 0) & 0xffffff, sp: Math.max(0, Math.min(80, num(m.sp))), ins: m.ins ? 1 : 0 };
      bcast(Object.assign({ t: 's', id }, p.st), id);
    } else if (m.t === 'chat') { const text = clean(m.m, 200).trim(); if (text) bcast({ t: 'chat', id, name: p.name, m: text }); }
    else if (m.t === 'sig') { const q = P.get(+m.to); if (q && m.d && typeof m.d === 'object') send(q.ws, { t: 'sig', from: id, d: m.d }); }
    else if (m.t === 'voice') { p.vo = m.on ? 1 : 0; bcast({ t: 'vo', id, on: p.vo }, id); }
    else if (m.t === 'shot') { bcast({ t: 'shot', x: num(m.x), z: num(m.z), h: num(m.h), l: Math.max(0, Math.min(60, num(m.l))) }, id); }
    else if (m.t === 'score') {
      const s = Math.round(num(m.s));
      if (s >= 0 && s <= 600) { const b = board.find(x => x.n === p.name); if (b) { if (s > b.s) b.s = s; } else board.push({ n: p.name, s });
        board.sort((a, b) => b.s - a.s); board = board.slice(0, 10); bcast({ t: 'board', b: board }); send(ws, { t: 'board', b: board }); }
    }
  });
  ws.on('close', () => { if (P.delete(id)) bcast({ t: 'leave', id }); });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
server.listen(PORT, () => console.log('BARAKAH STREETS server on http://localhost:' + PORT));
