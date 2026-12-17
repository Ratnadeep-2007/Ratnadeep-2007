import { mkdir, readFile } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { loadProfile, saveFile, username } from './profile-data.mjs';

// JetBrains Mono Medium glyphs and Simple Icons marks, rasterized as square masks.
// The LinkedIn mask adapts Font Awesome's icon (CC BY 4.0).
// https://github.com/FortAwesome/Font-Awesome/blob/6.x/svgs/brands/linkedin.svg
// ContextGuard's mask comes from its favicon. The other project marks are original.
const [pixelGlyphs, stackLogos, cardLogos] = await Promise.all(
  ['./pixel-glyphs.json', './stack-logos.json', './card-logos.json'].map(async (file) =>
    JSON.parse(await readFile(new URL(file, import.meta.url), 'utf8'))),
);
const width = 840;
const name = 'Ratnadeep Patil';
const headline = 'B.Tech (AI/ML) @ Universal AI University, Mumbai';
const about = [
  'Building AI agents and RAG systems',
  'Olyder — verification framework for coding agents, live on PyPI',
  'VoiceRAG — low-latency voice RAG (Qdrant + Sarvam)',
  'Freelancing in AI development',
  'Open to AI/agent internships',
];
const stack = [
  ['python', 'Python'], ['fastapi', 'FastAPI'], ['react', 'React'], ['typescript', 'TypeScript'], ['postgresql', 'PostgreSQL'],
  ['langgraph', 'LangGraph'], ['qdrant', 'Qdrant'], ['docker', 'Docker'], ['git', 'Git'], ['microsoft', 'Microsoft 365', '/ Copilot Studio'],
  ['nextdotjs', 'Next.js'], ['tailwindcss', 'Tailwind CSS'], ['vite', 'Vite'],
  ['pydantic', 'Pydantic'], ['githubactions', 'GitHub Actions'],
];
const projects = [
  ['olyder', 'Olyder', 'verification framework for coding agents'],
  ['voicerag', 'VoiceRAG', 'low-latency voice RAG'],
  ['synora', 'Synora', 'agent memory / project knowledge'],
  ['contextguard', 'ContextGuard', 'context safety for agents'],
];
const links = [
  ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['email', 'Email'],
];
const dark = {
  bg: '#0d1117', panel: '#101821', edge: '#293541', text: '#e6edf3', mute: '#9baab9',
  ink: '#ff7778', squares: ['#161f29', '#5a0d12', '#9a1218', '#e1141a', '#ff5a5e'],
  portraitShadow: '#c5cbd2',
};
const light = {
  bg: '#ffffff', panel: '#f5f8fa', edge: '#d0d7de', text: '#1f2328', mute: '#515e6c',
  ink: '#9a0b10', squares: ['#ebedf0', '#f7c6bf', '#f08a80', '#e1141a', '#9a0b10'],
  portraitShadow: '#ffffff',
};

const glyphs = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14],
  D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
  G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17], I: [31,4,4,4,4,4,31],
  J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14],
  P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
  V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  '?': [14,17,1,6,4,0,4], ' ': [],
};
const xml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
})[char]);
const number = (value) => value.toLocaleString('en-US');
const tiles = (columns, rows, x, y, pitch) =>
  Array.from({ length: columns * rows }, (_, index) => [
    x + index % columns * pitch, y + Math.floor(index / columns) * pitch,
  ]);
const squarePath = (points, size, fill) => points.length
  ? '<path fill="' + fill + '" d="' + points.map(([x, y]) => 'M' + x + ' ' + y + 'h' + size + 'v' + size + 'h-' + size + 'z').join('') + '"/>'
  : '';
const coloredTiles = (cells, size, palette) => palette.map((fill, level) =>
  squarePath(cells.filter((cell) => cell[2] === level), size, fill)).join('');

function bitmap(text, x, y, pitch, fill) {
  const points = [...text].flatMap((letter, index) => (glyphs[letter] ?? glyphs['?']).flatMap((row, r) =>
    Array.from({ length: 5 }, (_, col) => col).filter((col) => row & (16 >> col))
      .map((col) => [x + (index * 6 + col) * pitch, y + r * pitch])));
  return squarePath(points, pitch - 1, fill);
}

function plate(x, y, w, h, fill, stroke = 'none') {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" stroke="' + stroke + '"/>';
}
const maskPoints = (rows, columns, offset = 0) => rows.flatMap((mask, row) =>
  Array.from({ length: columns }, (_, col) => col)
    .filter((col) => mask & (1 << col)).map((col) => [offset + col, row]));

function label(content, x, y, size, fill, { weight = 400, anchor = 'start' } = {}) {
  if (!content) return '';
  const text = content.normalize('NFKD').replace(/\p{Mark}/gu, '');
  const scale = size / 16;
  const span = [...text].length * 10 * scale;
  const left = x - (anchor === 'end' ? span : anchor === 'middle' ? span / 2 : 0);
  const points = [...text].flatMap((letter, index) =>
    maskPoints(pixelGlyphs[letter] ?? pixelGlyphs['?'], 10, index * 10));
  const grid = squarePath(points, weight > 400 ? 0.98 : 0.9, fill);
  return '<g transform="translate(' + left.toFixed(2) + ' ' + (y - 15 * scale).toFixed(2) +
    ') scale(' + scale + ')">' + grid + '</g>';
}
function rule(theme, x, y, count, pitch = 12) {
  return squarePath(tiles(count, 1, x, y, pitch), 2, theme.edge);
}
function section(theme, heading, note = '') {
  return squarePath([[29,25], [37,25], [29,33], [37,33]], 6, theme.squares[3]) +
    bitmap(heading, 54, 21, 3, theme.ink) +
    label(note, 811, 37, 12, theme.mute, { anchor: 'end' }) +
    rule(theme, 29, 52, 66);
}

function scene(height, title, description, theme, duration, draw) {
  const styles = new Map();
  const percent = (time) => (time * 100 / duration).toFixed(3) + '%';
  // Every element shares the same clock, including later parts of the sequence.
  function animate(body, begin, end, { from = '', until = duration - 0.55, ghost = false } = {}) {
    if (!body) return '';
    const key = [begin, end, from, until, ghost].join('|');
    if (!styles.has(key)) {
      const id = 'motion' + styles.size;
      const hidden = 'opacity:0' + (from ? ';transform:' + from : '');
      const shown = 'opacity:1' + (from ? ';transform:none' : '');
      const start = begin === 0 ? '0%' : '0%,' + percent(begin);
      const frames = ghost
        ? '0%,' + percent(begin) + '{opacity:1}' + percent(end) + ',100%{opacity:0}'
        : start + '{' + hidden + '}' + percent(end) + ',' + percent(until) + '{' + shown + '}' +
          percent(Math.min(until + 0.3, duration)) + ',100%{' + hidden + '}';
      styles.set(key, { id, css: '@keyframes ' + id + '{' + frames + '}.' + id +
        '{animation:' + id + ' ' + duration + 's infinite both;transform-box:fill-box;transform-origin:center}' });
    }
    return '<g class="' + styles.get(key).id + (ghost ? ' ghost' : '') + '">' + body + '</g>';
  }
  const body = draw(animate);
  const css = '.ghost{opacity:0}' + [...styles.values()].map(({ css }) => css).join('') +
    '@media (prefers-reduced-motion: reduce){g[class^=motion]{animation:none}}';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="' + height +
    '" viewBox="0 0 840 ' + height + '" role="img" aria-labelledby="title desc">\n' +
    '<title id="title">' + xml(title) + '</title><desc id="desc">' + xml(description) + '</desc>\n' +
    '<style>' + css + '</style>\n' +
    '<g>' +
    plate(0, 0, width, height, theme.bg) + body + '</g>\n</svg>\n';
}

function placeholder() {
  return tiles(40, 40, 0, 0, 1).map(([x, y]) => {
    const face = (x - 20) ** 2 / 112 + (y - 18) ** 2 / 151 < 1;
    const hair = face && (y < 10 || (x < 12 && y < 18) || (x > 28 && y < 16));
    const eyes = y >= 17 && y <= 18 && ((x >= 13 && x <= 16) || (x >= 23 && x <= 26));
    const mouth = y === 24 && x >= 17 && x <= 22;
    const shoulders = y > 29 && Math.abs(x - 20) < (y - 27) * 1.8;
    const level = hair || (face && (eyes || mouth)) ? 4 : face ? (x > 22 ? 2 : 1) : shoulders ? 3 : 0;
    return [x, y, level];
  });
}

function photoOrientation(exif) {
  // jpeg-js leaves the second Exif NUL byte before the TIFF header.
  if (!exif || exif.length < 9) return 1;
  const bytes = new DataView(exif.buffer, exif.byteOffset + 1, exif.byteLength - 1);
  const order = bytes.getUint16(0);
  if (order !== 0x4949 && order !== 0x4d4d) return 1;
  const littleEndian = order === 0x4949;
  if (bytes.getUint16(2, littleEndian) !== 42) return 1;
  const directory = bytes.getUint32(4, littleEndian);
  if (directory + 2 > bytes.byteLength) return 1;
  const count = bytes.getUint16(directory, littleEndian);
  for (let entry = 0; entry < count; entry++) {
    const offset = directory + 2 + entry * 12;
    if (offset + 12 > bytes.byteLength) break;
    if (bytes.getUint16(offset, littleEndian) === 0x0112) {
      if (bytes.getUint16(offset + 2, littleEndian) !== 3) break;
      return bytes.getUint16(offset + 8, littleEndian);
    }
  }
  return 1;
}

// One face-focused crop, tuned for the current photo: a top-anchored square
// covering 65% of the frame, offset 14% from the left. It is applied both to
// photo.jpg overrides and to the checked-in seed below, so the two agree.
const portraitCrop = { left: 0.14, top: 0, size: 0.65 };
const portraitSize = 40;
const portraitTones = [20, 32, 49, 69, 92, 119];
const portraitColors = {
  dark: ['#52191e', '#6e2026', '#90272e', '#b6373d', '#de5156', '#fa7d7c', '#ffd4ca'],
  light: ['#65161e', '#82212a', '#a02d33', '#ba4144', '#d05b5d', '#e08480', '#f1b1a5'],
};

async function loadSeedPortrait() {
  const text = await readFile(new URL('./portrait-seed.txt', import.meta.url), 'utf8');
  const rows = text.split(/\r?\n/).map((row) => row.trim()).filter(Boolean);
  if (rows.length !== portraitSize || rows.some((row) => row.length !== portraitSize || !/^[0-7]+$/.test(row))) {
    throw new Error('portrait-seed.txt must hold ' + portraitSize + ' rows of ' + portraitSize + ' digits (0-7)');
  }
  return rows.flatMap((row, y) => [...row].map((digit, x) => [x, y, Number(digit)]));
}

async function loadPortrait() {
  try {
    const jpg = await readFile(new URL('./photo.jpg', import.meta.url));
    const image = jpeg.decode(jpg, { useTArray: true });
    const orientation = photoOrientation(image.exifBuffer);
    const side = Math.max(1, Math.floor(Math.min(image.width, image.height) * portraitCrop.size));
    const left = Math.floor(image.width * portraitCrop.left);
    const top = Math.floor(image.height * portraitCrop.top);
    const brightness = new Float64Array(portraitSize ** 2);
    const samples = new Uint32Array(portraitSize ** 2);
    const foreground = new Uint32Array(portraitSize ** 2);
    const luminance = (pixel) =>
      0.2126 * image.data[pixel] + 0.7152 * image.data[pixel + 1] + 0.0722 * image.data[pixel + 2];
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const pixel = ((y + top) * image.width + x + left) * 4;
        const cell = Math.floor(y * portraitSize / side) * portraitSize + Math.floor(x * portraitSize / side);
        const gray = luminance(pixel);
        // Exclude the light backdrop from the mean so boundary cells keep the subject's tone.
        if (gray < 195) {
          brightness[cell] += gray;
          foreground[cell]++;
        }
        samples[cell]++;
      }
    }
    const edge = portraitSize - 1;
    return tiles(portraitSize, portraitSize, 0, 0, 1).map(([x, y], index) => {
      const pixel = ((top + Math.floor(y * side / portraitSize)) * image.width + left + Math.floor(x * side / portraitSize)) * 4;
      const coverage = samples[index] ? foreground[index] / samples[index] : Number(luminance(pixel) < 195);
      const gray = foreground[index] ? brightness[index] / foreground[index] : luminance(pixel);
      const level = coverage < 0.45 ? 0 : 1 + portraitTones.filter((threshold) => gray >= threshold).length;
      const positions = [
        [x, y], [edge - x, y], [edge - x, edge - y], [x, edge - y],
        [y, x], [edge - y, x], [edge - y, edge - x], [y, edge - x],
      ];
      return [...(positions[orientation - 1] ?? positions[0]), level];
    });
  } catch (error) {
    const reason = error.code === 'ENOENT' ? 'photo.jpg is missing' : 'Could not decode photo.jpg';
    // The seed keeps the real portrait on GitHub Actions, where the local
    // photo files are absent; the synthetic face remains the last resort.
    try {
      const seed = await loadSeedPortrait();
      console.warn(reason + '. Using the checked-in portrait seed.');
      return seed;
    } catch {
      console.warn(reason + '. Using the placeholder square-face.');
      return placeholder();
    }
  }
}

function header(theme, portrait) {
  return scene(272, name, headline + ' · @' + username, theme, 6.1, (animate) => {
    const pitch = 200 / Math.sqrt(portrait.length);
    const colors = [theme.squares[0], ...(theme === dark ? portraitColors.dark : portraitColors.light)];
    const silhouette = new Set(portrait.filter(([, , level]) => level).map(([x, y]) => x + ',' + y));
    const shadow = portrait.filter(([x, y, level]) => !level && silhouette.has((x - 1) + ',' + (y - 1)));
    const face = '<g transform="translate(29 29) scale(' + pitch + ')">' +
      coloredTiles(portrait, 0.8, colors) + squarePath(shadow, 0.8, theme.portraitShadow) + '</g>';
    const grid = tiles(name.length * 10, 16, 0, 0, 1);
    // Seeded noise keeps generated files stable across runs.
    let seed = 2007;
    const noise = grid.map(([x, y]) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const value = seed / 2 ** 32;
      return [x, y, value < 0.55 ? 0 : 1 + Math.floor((value - 0.55) * 8.88)];
    });
    const letters = [...name].map((letter, index) =>
      animate(label(letter, 260 + 36 * index, 146, 57.6, theme.ink), 0.75 + index * 0.145, 1.01 + index * 0.145)).join('');
    return plate(20, 20, 216, 216, theme.panel, theme.edge) +
      face +
      label('@' + username, 260, 71, 15, theme.ink, { weight: 700 }) +
      '<g transform="translate(260 92) scale(3.6)">' + squarePath(grid, 0.84, theme.squares[0]) +
      animate(coloredTiles(noise.filter((cell) => cell[2]), 0.84, theme.squares), 0.65, 1.2, { ghost: true }) + '</g>' +
      letters + label(headline, 260, 178, 16, theme.text) +
      rule(theme, 260, 210, 45) + rule(theme, 29, 251, 66);
  });
}

function aboutCard(theme) {
  return scene(304, 'About · git log', about.join(' · '), theme, 5.7, (animate) =>
    section(theme, 'ABOUT', 'git log --oneline') +
    about.map((line, index) => {
      const y = 82 + 43 * index;
      const time = 0.28 + index * 0.61;
      return animate(
        plate(54, y - 13, 755, 34, theme.panel) +
        (index ? squarePath(tiles(1, 6, 33, y - 37, 6), 3, theme.squares[2]) : '') +
        squarePath([[29, y]], 11, theme.squares[4]) +
        label(line, 68, y + 10, 16, theme.text), time, time + 0.25,
      );
    }).join(''));
}

function pixelLogo(rows, x, y, ink, scale = 1) {
  const transform = 'translate(' + x + ' ' + y + ')' + (scale === 1 ? '' : ' scale(' + scale + ')');
  return '<g transform="' + transform + '">' +
    squarePath(maskPoints(rows, 27), 0.93, ink) + '</g>';
}

function stackLogo(id, x, y, ink) {
  if (id === 'microsoft') {
    return ['#f25022', '#7fba00', '#00a4ef', '#ffb900'].map((color, index) =>
      squarePath([[x + index % 2 * 14, y + Math.floor(index / 2) * 14]], 13, color)).join('');
  }
  return pixelLogo(stackLogos[id], x, y, ink);
}

function stackCard(theme) {
  const columns = 5;
  const rowHeight = 94;
  const rows = Math.ceil(stack.length / columns);
  const height = 85 + rows * rowHeight;
  const duration = 2.65 + stack.length * 0.35;
  return scene(height, 'Stack', stack.map(([, name, extra]) => [name, extra].filter(Boolean).join(' ')).join(', '),
    theme, duration, (animate) => section(theme, 'STACK') +
    stack.map(([id, name, extra], index) => {
      const x = 29 + index % columns * 158;
      const y = 69 + Math.floor(index / columns) * rowHeight;
      const time = 0.15 + index * 0.35;
      return animate(plate(x, y, 150, 83, theme.panel, theme.edge) +
        squarePath(tiles(13, 1, x + 11, y + 11, 10), 3, theme.squares[1]) +
        stackLogo(id, x + 11, y + 21, theme.ink) +
        label(name, x + 11, y + (extra ? 61 : 67), 13, theme.text, { weight: 700 }) +
        (extra ? label(extra, x + 11, y + 76, 12, theme.mute) : ''),
      time, time + 0.36, { from: 'perspective(140px) rotateX(-85deg)' });
    }).join(''));
}

function statCard(theme, stats) {
  const metrics = [['Commits', 'commits'], ['PRs', 'prs'], ['Issues', 'issues'], ['Stars', 'stars'], ['Repos', 'repos']];
  const scale = Math.max(1, Math.ceil(Math.max(...metrics.map(([, key]) => stats?.[key] ?? 0)) / 24));
  const summary = stats ? metrics.map(([title, key]) => title + ' ' + number(stats[key])).join(' · ') : 'GitHub stats unavailable';
  return scene(293, 'GitHub stats', summary, theme, 5.8, (animate) =>
    section(theme, 'STATS', 'Public GitHub activity') +
    animate(label(stats ? '1 square ≈ ' + number(scale) : summary, 29, 83, 12, theme.mute), 0.12, 0.39) +
    metrics.map(([title, key], index) => {
      const x = 108 + index * 156;
      const blocks = stats?.[key] ? Math.max(1, Math.round(stats[key] / scale)) : 0;
      const coords = Array.from({ length: 24 }, (_, block) =>
        [x - 23 + block % 3 * 17, 221 - Math.floor(block / 3) * 17]);
      const towers = Array.from({ length: Math.ceil(blocks / 3) }, (_, row) => {
        const time = 0.26 + index * 0.22 + row * 0.24;
        const color = theme.squares[Math.min(4, 1 + Math.floor(row / 2))];
        return animate(squarePath(coords.slice(row * 3, Math.min(blocks, row * 3 + 3)), 13, color),
          time, time + 0.31, { from: 'translateY(-29px)' });
      }).join('');
      return squarePath(coords, 13, theme.squares[0]) + towers +
        label(stats ? number(stats[key]) : '—', x, 255, 19, theme.text, { weight: 700, anchor: 'middle' }) +
        label(title, x, 274, 12, theme.mute, { anchor: 'middle' });
    }).join(''));
}

function languageCard(theme, languages) {
  const summary = languages?.length ? languages.map(([name, percent]) => name + ' ' + percent + '%').join(' · ')
    : languages ? 'No language data' : 'GitHub languages unavailable';
  return scene(269, 'Languages', summary, theme, 5.65, (animate) => {
    const grid = tiles(20, 5, 29, 81, 23);
    const levels = [4, 2, 3, 1, 4, 2, 3];
    const color = languages?.flatMap(([, percent], index) => Array(percent).fill(levels[index])) ?? [];
    const cells = grid.map(([x, y], index) => [x, y, color[index] ?? 0]);
    const fill = Array.from({ length: color.length ? 20 : 0 }, (_, group) => {
      const start = group * 5;
      const time = 0.18 + group * 0.136;
      return animate(coloredTiles(cells.slice(start, start + 5), 19, theme.squares), time, time + 0.22);
    }).join('');
    const legend = languages?.length ? languages.map(([name, percent], index) => {
      const y = 84 + 23 * index;
      return squarePath([[515, y]], 11, theme.squares[levels[index]]) +
        label(name, 538, y + 11, 14, theme.text) +
        label(percent + '%', 810, y + 11, 14, theme.ink, { anchor: 'end', weight: 700 });
    }).join('') : animate(label(summary, 515, 95, 14, theme.mute), 0.25, 0.55);
    return section(theme, 'LANGUAGES', 'Public non-fork repos · by bytes') +
      squarePath(grid, 19, theme.squares[0]) + fill + legend +
      label('Each square = 1%', 29, 224, 13, theme.mute) + rule(theme, 29, 246, 66);
  });
}

function longestStreak(days) {
  let first = 0;
  let best = [0, 0];
  for (const [index, [, count]] of days.entries()) {
    if (!count) first = index + 1;
    else if (index + 1 - first >= best[1] - best[0]) best = [first, index + 1];
  }
  return best;
}

function streakCard(theme, calendar) {
  const days = calendar ?? [];
  const [first, end] = longestStreak(days);
  const best = end - first;
  const total = days.reduce((sum, [, count]) => sum + count, 0);
  const summary = days.length ? number(total) + ' contributions · Longest streak: ' + best + ' days' : 'GitHub calendar unavailable';
  return scene(259, 'Contribution streak', summary, theme, 6.4, (animate) => {
    const offset = days.length ? new Date(days[0][0] + 'T00:00:00Z').getUTCDay() : 0;
    const location = (index) => [72 + Math.floor((index + offset) / 7) * 14, 98 + (index + offset) % 7 * 14];
    const cells = days.map(([, , level], index) => [...location(index), level]);
    const months = days.map(([date], index) => {
      const week = Math.floor((index + offset) / 7);
      if (!date.endsWith('-01') || week < 3 || week > 49) return '';
      const month = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(new Date(date));
      return label(month, location(index)[0], 86, 11, theme.mute);
    }).join('');
    const glow = cells.slice(first, end).map(([x, y], index) => {
      const time = 0.32 + index * (3.25 / Math.max(1, best - 1));
      return animate(plate(x - 1, y - 1, 12, 12, theme.ink) + plate(x + 2, y + 2, 6, 6, theme.bg),
        time, time + 0.27);
    }).join('');
    return section(theme, 'STREAK', 'Last 365 days') + months +
      [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']].map(([row, text]) =>
        label(text, 29, 107 + row * 14, 11, theme.mute)).join('') +
      (days.length ? coloredTiles(cells, 10, theme.squares) : squarePath(tiles(53, 7, 72, 98, 14), 10, theme.squares[0])) +
      glow + animate(label(summary, 29, 230, 14, theme.text), 0.15, 0.48) +
      label('Less', 677, 230, 10, theme.mute) +
      theme.squares.map((color, index) => squarePath([[708 + 15 * index, 221]], 10, color)).join('') +
      label('More', 786, 230, 10, theme.mute);
  });
}

function projectCard(theme) {
  const tileWidth = 414;
  const tileHeight = 106;
  return scene(224, 'Projects', projects.map(([, name, summary]) => name + ' — ' + summary).join(' · '),
    theme, 4.75, (animate) => projects.map(([id, name, summary], index) => {
      const x = index % 2 * 426;
      const y = Math.floor(index / 2) * 118;
      const time = 0.18 + 0.36 * index;
      return '<view id="' + id + '" viewBox="' + [x, y, tileWidth, tileHeight].join(' ') + '"/>' +
        plate(x + 1, y + 1, tileWidth - 2, tileHeight - 2, theme.bg, theme.edge) +
        plate(x + 17, y + 25, 54, 54, theme.panel, theme.edge) +
        label(name, x + 86, y + 48, 20, theme.text, { weight: 700 }) +
        label(summary, x + 86, y + 72, 12, theme.mute) +
        animate(pixelLogo(cardLogos[id], x + 27, y + 35, theme.ink, 1.25) +
          squarePath([[377 + x, y + 27], [383 + x, y + 21], [389 + x, y + 15], [383 + x, y + 15], [389 + x, y + 21]], 4, theme.squares[3]),
        time, time + 0.32, { from: 'translateY(7px)' });
    }).join(''));
}

function linksCard(theme) {
  const tileWidth = 272;
  const tileHeight = 65;
  return scene(tileHeight, 'Links', links.map(([, name]) => name).join(' · '), theme, 4.5, (animate) =>
    links.map(([id, name], index) => {
      const x = index * 284;
      const time = 0.22 + index * 0.48;
      return '<view id="' + id + '" viewBox="' + [x, 0, tileWidth, tileHeight].join(' ') + '"/>' +
        plate(x + 1, 1, tileWidth - 2, tileHeight - 2, theme.bg, theme.edge) +
        label(name, x + 69, 39, 18, theme.text, { weight: 700 }) +
        animate(pixelLogo(cardLogos[id], x + 19, 19, theme.ink) +
          squarePath([[228 + x, 30], [234 + x, 30], [240 + x, 24], [240 + x, 36], [246 + x, 30]], 4, theme.squares[3]),
        time, time + 0.32, { from: 'translateX(-7px)' });
    }).join(''));
}

function footer(theme) {
  return scene(117, 'git push origin main', 'Everything up-to-date', theme, 5.2, (animate) => {
    const grid = tiles(44, 1, 29, 54, 18);
    return label('$ git push origin main', 29, 31, 17, theme.text, { weight: 700 }) +
      squarePath(grid, 13, theme.squares[0]) +
      Array.from({ length: 11 }, (_, index) => {
        const time = 0.26 + index * 0.212;
        return animate(squarePath(grid.slice(index * 4, index * 4 + 4), 13, theme.squares[1 + Math.floor(index / 3)]),
          time, time + 0.24);
      }).join('') +
      animate(squarePath([[29, 87]], 9, theme.squares[4]) + label('Everything up-to-date', 49, 96, 15, theme.ink),
        2.65, 2.85);
  });
}

const [data, portrait] = await Promise.all([loadProfile(), loadPortrait()]);
for (const [directory, theme] of [['assets/', dark], ['assets/light/', light]]) {
  const target = new URL(directory, import.meta.url);
  await mkdir(target, { recursive: true });
  const cards = {
    header: header(theme, portrait),
    about: aboutCard(theme),
    stack: stackCard(theme),
    stats: statCard(theme, data.stats),
    languages: languageCard(theme, data.languages),
    streak: streakCard(theme, data.calendar),
    projects: projectCard(theme),
    links: linksCard(theme),
    footer: footer(theme),
  };
  await Promise.all(Object.entries(cards).map(([card, svg]) => saveFile(new URL(card + '.svg', target), svg)));
  console.log('Wrote ' + Object.keys(cards).length + ' cards to ' + directory);
}
