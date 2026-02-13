// In-memory room store (persists within same serverless instance)
// For a real app you'd use a DB, but this works for casual play
const rooms = globalThis.__rr_rooms || (globalThis.__rr_rooms = {});

function cleanRooms() {
  const now = Date.now();
  for (const k of Object.keys(rooms)) {
    if (now - rooms[k].created > 3600000) delete rooms[k];
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch(e) { body = {}; }

  // Also support query params for GET polling
  const action = body.action || req.query.action;
  const room = body.room || req.query.room;
  const player = body.player || req.query.player;
  const data = body.data;

  cleanRooms();

  // CREATE
  if (action === 'create') {
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    rooms[code] = {
      created: Date.now(),
      host: player || 'Host',
      guest: null,
      hostScore: 0,
      guestScore: 0,
      hostStreak: 0,
      guestStreak: 0,
      round: 0,
      totalRounds: data?.rounds || 10,
      songs: data?.songs || [],
      hostAnswer: null,
      guestAnswer: null,
      hostReady: false,
      guestReady: false,
      status: 'waiting',
      updated: Date.now(),
    };
    return res.json({ ok: true, code });
  }

  // JOIN
  if (action === 'join') {
    if (!rooms[room]) return res.json({ ok: false, error: 'Room not found' });
    if (rooms[room].guest && rooms[room].guest !== player) return res.json({ ok: false, error: 'Room full' });
    rooms[room].guest = player || 'Guest';
    rooms[room].status = 'playing';
    rooms[room].updated = Date.now();
    return res.json({ ok: true, room: rooms[room] });
  }

  // POLL
  if (action === 'poll') {
    if (!rooms[room]) return res.json({ ok: false, error: 'Room not found' });
    return res.json({ ok: true, room: rooms[room] });
  }

  // ANSWER
  if (action === 'answer') {
    if (!rooms[room]) return res.json({ ok: false, error: 'Room not found' });
    const r = rooms[room];
    const isHost = player === r.host;

    if (isHost) {
      r.hostAnswer = { correct: data.correct, time: data.time, ts: Date.now() };
    } else {
      r.guestAnswer = { correct: data.correct, time: data.time, ts: Date.now() };
    }

    // Both answered
    if (r.hostAnswer && r.guestAnswer) {
      const hOk = r.hostAnswer.correct;
      const gOk = r.guestAnswer.correct;
      const hFaster = r.hostAnswer.ts <= r.guestAnswer.ts;

      if (hOk) {
        const bonus = hFaster && gOk ? 150 : 0;
        r.hostScore += 300 + Math.floor((r.hostAnswer.time || 0) * 10) + bonus;
        r.hostStreak++;
      } else { r.hostStreak = 0; }

      if (gOk) {
        const bonus = !hFaster && hOk ? 150 : 0;
        r.guestScore += 300 + Math.floor((r.guestAnswer.time || 0) * 10) + bonus;
        r.guestStreak++;
      } else { r.guestStreak = 0; }

      r.status = 'reveal';
    }
    r.updated = Date.now();
    return res.json({ ok: true, room: r });
  }

  // NEXT round
  if (action === 'next') {
    if (!rooms[room]) return res.json({ ok: false, error: 'Room not found' });
    const r = rooms[room];
    const isHost = player === r.host;
    if (isHost) r.hostReady = true; else r.guestReady = true;

    if (r.hostReady && r.guestReady) {
      r.round++;
      r.hostAnswer = null;
      r.guestAnswer = null;
      r.hostReady = false;
      r.guestReady = false;
      r.status = r.round >= r.totalRounds ? 'over' : 'playing';
    }
    r.updated = Date.now();
    return res.json({ ok: true, room: r });
  }

  return res.status(400).json({ error: 'Unknown action' });
}
