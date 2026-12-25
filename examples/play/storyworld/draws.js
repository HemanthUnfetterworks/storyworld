/**
 * Pictures drawn on a canvas, for projects that have none. Every drawer gets (c, w, h, options, theme) and paints the whole
 * canvas. Fill the options with real words from the project: real command names, real field names, real prices.
 */
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const font = (t, size, weight = 500, mono = false) => `${weight} ${size}px ${mono ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' : t.body}`;
const fit = (c, s, max) => {
  s = String(s ?? '');
  if (c.measureText(s).width <= max) return s;
  while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1);
  return s + '…';
};
function wrap(c, s, max) {
  const out = [];
  for (const para of String(s ?? '').split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
const panel = (c, w, h, fill, line, r = 34) => {
  round(c, 3, 3, w - 6, h - 6, r);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = line;
  c.stroke();
};
const bar = (c, w, t, title, dark) => {
  ['#ff5f57', '#febc2e', '#28c840'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(46 + i * 34, 44, 10, 0, 7); c.fill(); });
  if (!title) return;
  c.font = font(t, 24, 500);
  c.fillStyle = dark ? '#ffffff90' : '#00000080';
  c.textAlign = 'center';
  c.fillText(fit(c, title, w - 340), w / 2, 53);
  c.textAlign = 'left';
};
const NEW = { stroke: '#ffffff26', ink: '#eef2f8' };

export const DRAWS = {
  /** { title, lines: ['$ npm test', '> 128 passed', '! one warning', '+ added', '- removed', 'plain'] } */
  terminal(c, w, h, o, t) {
    panel(c, w, h, '#0c1017', NEW.stroke);
    bar(c, w, t, o.title ?? 'terminal', true);
    const lines = o.lines ?? ['$ start'];
    const size = Math.min(36, (h - 130) / (lines.length * 1.5));
    c.font = font(t, size, 500, true);
    lines.forEach((l, i) => {
      const y = 120 + size * 0.6 + i * size * 1.5;
      const k = l[0];
      c.fillStyle = k === '$' ? '#ffffff' : k === '>' || k === '+' ? '#6ee7a8' : k === '!' ? '#ffd166' : k === '-' ? '#ff7b8a' : '#a9b4c4';
      c.fillText(fit(c, l, w - 100), 50, y);
    });
  },
  /** { title, lines: ['const a = 1', …], mark: [2] } `mark` lights up lines. */
  code(c, w, h, o, t) {
    panel(c, w, h, '#0f1320', NEW.stroke);
    bar(c, w, t, o.title, true);
    const lines = o.lines ?? [];
    const size = Math.min(34, (h - 130) / (Math.max(1, lines.length) * 1.55));
    c.font = font(t, size, 500, true);
    lines.forEach((l, i) => {
      const y = 118 + size * 0.6 + i * size * 1.55;
      if (o.mark?.includes(i + 1)) { c.fillStyle = t.accent + '38'; c.fillRect(4, y - size * 1.1, w - 8, size * 1.55); }
      c.fillStyle = '#ffffff40';
      c.fillText(String(i + 1).padStart(2), 34, y);
      let x = 34 + size * 2.2;
      for (const part of l.split(/(\/\/.*|#.*|"[^"]*"|'[^']*'|`[^`]*`|\b(?:const|let|var|function|return|import|from|export|default|await|async|if|else|for|of|in|new|class|def|fn|pub|use|type|interface|struct|package|func|select|insert|where)\b|\b\d[\d.]*\b)/i)) {
        if (!part) continue;
        c.fillStyle = /^(\/\/|#)/.test(part) ? '#ffffff60' : /^["'`]/.test(part) ? '#9be8b8' : /^\d/.test(part) ? '#ffc078' : /^\w+$/.test(part) && /^(const|let|var|function|return|import|from|export|default|await|async|if|else|for|of|in|new|class|def|fn|pub|use|type|interface|struct|package|func|select|insert|where)$/i.test(part) ? '#b69cff' : '#dfe6f2';
        c.fillText(part, x, y);
        x += c.measureText(part).width;
        if (x > w - 40) break;
      }
    });
  },
  /** An app window. { title, rows: [['Name', 'value', '#dot'], …], button } */
  window(c, w, h, o, t) {
    const dark = !!o.dark;
    panel(c, w, h, dark ? '#141924' : '#ffffff', dark ? NEW.stroke : '#0000001c');
    bar(c, w, t, null, dark);
    c.fillStyle = dark ? '#fff' : '#12161f';
    c.font = font(t, 50, 700);
    c.fillText(fit(c, o.title, w - 100), 50, 142);
    const rows = o.rows ?? [];
    const top = 186;
    const rh = Math.min(104, (h - top - (o.button ? 130 : 40)) / Math.max(1, rows.length));
    rows.forEach(([a, b, dot], i) => {
      const y = top + i * rh;
      if (i) { c.fillStyle = dark ? '#ffffff18' : '#00000012'; c.fillRect(50, y, w - 100, 2); }
      let x = 50;
      if (dot) { c.fillStyle = dot; round(c, x, y + rh / 2 - 20, 40, 40, 13); c.fill(); x += 62; }
      c.font = font(t, 32, 550);
      c.fillStyle = dark ? '#e6ebf4' : '#1b212c';
      c.fillText(fit(c, a, w * 0.58 - x), x, y + rh / 2 + 11);
      c.textAlign = 'right';
      c.font = font(t, 32, 650);
      c.fillText(fit(c, b, w * 0.34), w - 50, y + rh / 2 + 11);
      c.textAlign = 'left';
    });
    if (o.button) {
      c.font = font(t, 32, 650);
      const bw = c.measureText(o.button).width + 76;
      round(c, 50, h - 112, bw, 72, 36);
      c.fillStyle = t.accent;
      c.fill();
      c.fillStyle = t.onAccent;
      c.fillText(o.button, 88, h - 65);
    }
    return { title: [0.03, 86 / h, 0.94, 80 / h], ...Object.fromEntries(rows.map((_, i) => [`row ${i + 1}`, [0.03, (top + i * rh) / h, 0.94, rh / h]])), button: [0.04, (h - 122) / h, 0.5, 92 / h] };
  },
  /**
   * One screen of a phone app, big enough to be read in a video. { title, big: '€184.00', note: 'small line under it', rows: [['Name', 'value', '#dot']], button, dark }
   * Its parts have names for mark, focus and tap: 'title', 'big', 'row 1', 'row 2' …, 'button'.
   */
  app(c, w, h, o, t) {
    const dark = !!o.dark;
    const ink = dark ? '#f4f6fa' : '#12161f';
    const soft = dark ? '#ffffff99' : '#00000085';
    const at = {};
    const spot = (n, x, y, bw, bh) => { at[n] = [x / w, y / h, bw / w, bh / h]; };
    const k = w / 600;
    const m = 44 * k;
    c.fillStyle = dark ? '#10141c' : '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    c.font = font(t, 27 * k, 650);
    c.fillText(o.time ?? '9:41', m, 58 * k);
    round(c, w - m - 48 * k, 38 * k, 44 * k, 21 * k, 7 * k); c.globalAlpha = 0.8; c.fill(); c.globalAlpha = 1;
    let y = 168 * k;
    c.font = font(t, 58 * k, 750);
    c.fillText(fit(c, o.title, w - m * 2), m, y);
    spot('title', m - 14 * k, y - 60 * k, w - m * 2 + 28 * k, 84 * k);
    y += 40 * k;
    if (o.big) {
      let size = 136 * k;
      do { size -= 4; c.font = font(t, size, 780); } while (c.measureText(String(o.big)).width > w - m * 2 && size > 40);
      c.fillStyle = ink;
      c.fillText(o.big, m - 4, y + 118 * k);
      if (o.note) { c.font = font(t, 34 * k, 500); c.fillStyle = soft; c.fillText(fit(c, o.note, w - m * 2), m, y + 174 * k); }
      spot('big', m - 20 * k, y + 4 * k, w - m * 2 + 40 * k, (o.note ? 194 : 140) * k);
      y += (o.note ? 214 : 160) * k;
    } else if (o.note) { c.font = font(t, 34 * k, 500); c.fillStyle = soft; wrap(c, o.note, w - m * 2).slice(0, 3).forEach((l) => { c.fillText(l, m, y + 10 * k); y += 44 * k; }); y += 10 * k; }
    const rows = o.rows ?? [];
    const floor = h - (o.button ? 200 : 60) * k;
    const rh = Math.min(134 * k, (floor - y) / Math.max(1, rows.length));
    rows.forEach(([a, b, dot], i) => {
      const top = y + i * rh;
      spot(`row ${i + 1}`, 16 * k, top + 6 * k, w - 32 * k, rh - 12 * k);
      if (i) { c.fillStyle = dark ? '#ffffff1c' : '#00000014'; c.fillRect(m, top, w - m * 2, 2); }
      let x = m;
      if (dot) { c.fillStyle = dot; c.beginPath(); c.arc(m + 29 * k, top + rh / 2, 29 * k, 0, 7); c.fill(); x += 78 * k; }
      c.font = font(t, 38 * k, 700);
      const bw = Math.min(c.measureText(String(b ?? '')).width, w * 0.42);
      c.fillStyle = ink;
      c.textAlign = 'right';
      c.fillText(fit(c, b, w * 0.42), w - m, top + rh / 2 + 13 * k);
      c.textAlign = 'left';
      c.font = font(t, 38 * k, 550);
      c.fillText(fit(c, a, w - m - x - bw - 18 * k), x, top + rh / 2 + 13 * k);
    });
    if (o.button) {
      round(c, m, h - 168 * k, w - m * 2, 108 * k, 54 * k);
      c.fillStyle = t.accent;
      c.fill();
      c.fillStyle = t.onAccent;
      c.font = font(t, 40 * k, 700);
      c.textAlign = 'center';
      c.fillText(fit(c, o.button, w - m * 3), w / 2, h - 100 * k);
      c.textAlign = 'left';
      spot('button', m - 8 * k, h - 176 * k, w - m * 2 + 16 * k, 124 * k);
    }
    return at;
  },
  /** A phone nobody has unlocked yet, with a message on it. { time: '23:52', date, from, text } or messages: [['Maya', 'text'], …]. Parts: 'time', 'row 1', 'row 2' … */
  alert(c, w, h, o, t) {
    const k = w / 600;
    const g = c.createLinearGradient(0, 0, w * 0.4, h);
    g.addColorStop(0, o.color ?? '#1a2136');
    g.addColorStop(1, o.shade ?? '#0a0d16');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    if (o.date) { c.font = font(t, 34 * k, 550); c.fillText(fit(c, o.date, w - 80 * k), w / 2, 190 * k); }
    c.font = font(t, 168 * k, 650);
    c.fillText(o.time ?? '9:41', w / 2, 350 * k);
    c.textAlign = 'left';
    const at = { time: [0.1, (210 * k) / h, 0.8, (170 * k) / h] };
    let y = 440 * k;
    (o.messages ?? [[o.from, o.text]]).slice(0, 5).forEach(([who, text], i) => {
      c.font = font(t, 36 * k, 500);
      const lines = wrap(c, text, w - 116 * k).slice(0, 3);
      const bh = (86 + lines.length * 46) * k;
      round(c, 26 * k, y, w - 52 * k, bh, 34 * k);
      c.fillStyle = '#ffffffec';
      c.fill();
      c.fillStyle = '#12161f';
      c.font = font(t, 34 * k, 750);
      c.fillText(fit(c, who, w - 116 * k), 58 * k, y + 54 * k);
      c.font = font(t, 36 * k, 500);
      lines.forEach((l, j) => c.fillText(l, 58 * k, y + (102 + j * 46) * k));
      at[`row ${i + 1}`] = [(18 * k) / w, (y - 8 * k) / h, 1 - (36 * k) / w, (bh + 16 * k) / h];
      y += bh + 18 * k;
    });
    return at;
  },
  /** { title, messages: [['Maya', 'text'], ['me', 'text']] } or short: ['text', '> my answer']. As tall as what is said. */
  chat(c, w, h, o, t, dry = false) {
    if (!dry) { if (o.on) { c.fillStyle = '#f1f3f6'; c.fillRect(0, 0, w, h); } else panel(c, w, h, '#f1f3f6', '#0000001c', 44); }
    const at = {};
    let y = o.on ? 90 : 40;
    if (o.title) { c.font = font(t, 42, 700); c.fillStyle = '#12161f'; if (!dry) c.fillText(fit(c, o.title, w - 88), 44, y + 40); y += 78; }
    let was = null;
    (o.messages ?? []).forEach((m, i) => {
      const [who, text] = Array.isArray(m) ? m : m.startsWith('> ') ? ['me', m.slice(2)] : ['', m];
      const me = who === 'me';
      if (who && !me && who !== was) { c.font = font(t, 27, 650); c.fillStyle = '#00000080'; if (!dry) c.fillText(fit(c, who, w * 0.6), 58, y + 26); y += 38; }
      was = who;
      c.font = font(t, 40, 520);
      const lines = wrap(c, text, w * 0.68);
      const bw = Math.max(...lines.map((l) => c.measureText(l).width)) + 60;
      const bh = lines.length * 50 + 36;
      const x = me ? w - bw - 40 : 40;
      if (!dry) {
        round(c, x, y, bw, bh, 34);
        c.fillStyle = me ? t.accent : '#ffffff';
        c.fill();
        c.fillStyle = me ? t.onAccent : '#1b212c';
        lines.forEach((l, j) => c.fillText(l, x + 30, y + 56 + j * 50));
      }
      at[`row ${i + 1}`] = [(x - 8) / w, (y - 8) / h, (bw + 16) / w, (bh + 16) / h];
      y += bh + 18;
    });
    return dry ? y + 24 : at;
  },
  /** A paper slip with a zigzag end. { title, rows: [['Coffee', '3.50']], total: ['Total', '12.40'], foot } */
  receipt(c, w, h, o, t) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, h - 26);
    for (let x = w, i = 0; x > 0; x -= 26, i++) c.lineTo(Math.max(0, x - 26), h - (i % 2 ? 26 : 2));
    c.closePath();
    c.fillStyle = '#f7f2e6';
    c.fill();
    c.fillStyle = '#23211d';
    c.textAlign = 'center';
    c.font = font(t, 46, 750);
    c.fillText(fit(c, o.title, w - 60), w / 2, 92);
    c.textAlign = 'left';
    const rows = o.rows ?? [];
    const rh = Math.min(64, (h - 330) / Math.max(1, rows.length));
    const pair = ([a, b], y, weight, size) => {
      c.font = font(t, size, weight, true);
      c.fillText(fit(c, a, w * 0.6), 46, y);
      c.textAlign = 'right';
      c.fillText(String(b ?? ''), w - 46, y);
      c.textAlign = 'left';
    };
    const dash = (y) => { for (let x = 46; x < w - 46; x += 18) c.fillRect(x, y, 9, 2.5); };
    dash(130);
    rows.forEach((r, i) => pair(r, 184 + i * rh, 500, 30));
    if (o.total) { dash(h - 172); pair(o.total, h - 118, 750, 40); }
    if (o.foot) { c.textAlign = 'center'; c.font = font(t, 26, 500); c.fillText(fit(c, o.foot, w - 60), w / 2, h - 62); c.textAlign = 'left'; }
  },
  /** A ticket with a stub. { title, big: 'LIS → OSL', rows: [['Gate', '12']], stub: 'A4' } */
  ticket(c, w, h, o, t) {
    const cut = w * 0.74;
    c.beginPath();
    c.roundRect(0, 0, w, h, 38);
    c.fillStyle = o.color ?? t.accent;
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    for (const y of [0, h]) { c.beginPath(); c.arc(cut, y, 30, 0, 7); c.fill(); }
    for (let y = 54; y < h - 40; y += 28) { c.beginPath(); c.arc(cut, y, 5, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = o.ink ?? t.onAccent;
    c.font = font(t, 34, 600);
    c.fillText(fit(c, o.title, cut - 110), 56, 84);
    let size = 128;
    do { c.font = font(t, size, 800); size -= 4; } while (c.measureText(o.big ?? '').width > cut - 110 && size > 30);
    c.fillText(o.big ?? '', 52, h * 0.56);
    (o.rows ?? []).slice(0, 4).forEach(([a, b], i, all) => {
      const x = 56 + (i * (cut - 90)) / all.length;
      c.globalAlpha = 0.72;
      c.font = font(t, 24, 500);
      c.fillText(fit(c, a, (cut - 120) / all.length), x, h - 98);
      c.globalAlpha = 1;
      c.font = font(t, 38, 700);
      c.fillText(fit(c, b, (cut - 120) / all.length), x, h - 52);
    });
    c.save();
    c.translate(cut + (w - cut) / 2, h / 2);
    c.rotate(-Math.PI / 2);
    c.textAlign = 'center';
    c.font = font(t, 84, 800);
    c.fillText(fit(c, o.stub ?? '', h - 90), 0, 30);
    c.restore();
  },
  /** A sticky note. { text, color } */
  note(c, w, h, o, t) {
    const g = c.createLinearGradient(0, 0, w * 0.3, h);
    g.addColorStop(0, o.color ?? '#ffe27a');
    g.addColorStop(1, o.shade ?? '#f8cf4e');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#00000012';
    c.fillRect(0, 0, w, h * 0.13);
    c.fillStyle = '#2a2417';
    let size = 96;
    let lines;
    do { size -= 4; c.font = font(t, size, 650); lines = wrap(c, o.text, w - 110); } while ((lines.length * size * 1.18 > h * 0.7 || lines.some((l) => c.measureText(l).width > w - 100)) && size > 26);
    lines.forEach((l, i) => c.fillText(l, 55, h * 0.24 + size * 0.7 + i * size * 1.18));
  },
  /** { title, values: [3, 5, 9], labels: ['Mon', …], type: 'bar' | 'line', big: '42 ms' } Use real numbers or leave the numbers off. */
  chart(c, w, h, o, t) {
    const dark = o.dark !== false;
    panel(c, w, h, dark ? '#111623' : '#ffffff', dark ? NEW.stroke : '#0000001c');
    const ink = dark ? '#eef2f8' : '#12161f';
    c.fillStyle = ink;
    c.font = font(t, 34, 600);
    c.fillText(fit(c, o.title, w - 100), 50, 78);
    if (o.big) { c.font = font(t, 92, 750); c.fillText(o.big, 48, 182); }
    const v = o.values ?? [1, 2, 3];
    const max = Math.max(...v);
    const top = o.big ? 226 : 124;
    const bottom = h - (o.labels ? 92 : 50);
    const step = (w - 100) / v.length;
    const at = (i) => [50 + step * (i + 0.5), bottom - ((bottom - top) * v[i]) / max];
    if (o.type === 'line') {
      c.beginPath();
      v.forEach((_, i) => { const [x, y] = at(i); if (!i) return c.moveTo(x, y); const [px, py] = at(i - 1); c.bezierCurveTo((px + x) / 2, py, (px + x) / 2, y, x, y); });
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.strokeStyle = t.accent;
      c.stroke();
    } else v.forEach((q, i) => { const [x, y] = at(i); c.fillStyle = i === (o.mark ?? v.indexOf(max)) ? t.accent : dark ? '#ffffff30' : '#00000022'; round(c, x - step * 0.34, y, step * 0.68, bottom - y, Math.min(16, step * 0.2)); c.fill(); });
    c.fillStyle = ink + 'a0';
    c.font = font(t, 24, 500);
    c.textAlign = 'center';
    (o.labels ?? []).forEach((l, i) => c.fillText(fit(c, l, step), at(i)[0], h - 46));
    c.textAlign = 'left';
  },
  /** Big words on a plain card. { title, text, color, ink } */
  card(c, w, h, o, t) {
    panel(c, w, h, o.color ?? '#f7f4ec', '#0000001a', 40);
    c.fillStyle = o.ink ?? '#14171d';
    let size = 110;
    let lines;
    do { size -= 4; c.font = font(t, size, 750); lines = wrap(c, o.title, w - 120); } while ((lines.length * size > h * (o.text ? 0.5 : 0.72) || lines.some((l) => c.measureText(l).width > w - 110)) && size > 28);
    lines.forEach((l, i) => c.fillText(l, 60, 76 + size * 0.72 + i * size * 1.02));
    if (o.text) { c.font = font(t, 34, 500); c.globalAlpha = 0.75; wrap(c, o.text, w - 120).slice(0, 4).forEach((l, i, a) => c.fillText(l, 60, h - 62 - (a.length - 1 - i) * 46)); c.globalAlpha = 1; }
  },
};
/** Width and height of each drawing, in pixels. */
export const DRAW_SIZE = { terminal: [1120, 700], code: [1120, 760], window: [900, 960], app: [600, 1272], alert: [600, 1272], chat: [860, 860], receipt: [620, 960], ticket: [1200, 520], note: [700, 700], chart: [1040, 720], card: [1040, 720] };
