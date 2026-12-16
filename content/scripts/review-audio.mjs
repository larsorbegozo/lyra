// A local page to listen to every recording of a pack and mark the bad ones. It never touches the app or its data.
//
//   npm run review:audio -- en-es          open http://localhost:4321 on this computer
//   npm run review:audio -- en-es --lan    also reachable from a phone on the same Wi-Fi (open the printed address: it
//                                          carries a token that changes every run)
//
// Marks are written to content/packs/<pack>/audio-review.json as you go, so a review can stop and continue another day.
// Each mark keeps a hash of the sound it was made on: when generate-audio.py renders a clip so that it sounds different,
// the page shows it as "changed" until it is heard and marked again.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4321;
const CLIP_NAME = /^[a-z0-9_]+\.(word|sentence|slow)\.m4a$/;
const MAX_NOTE_LENGTH = 300;

const args = process.argv.slice(2);
const packName = args.find((arg) => !arg.startsWith('--'));
const lan = args.includes('--lan');
const token = randomBytes(16).toString('hex');
const packsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'packs');
const packDir = packName === undefined ? undefined : join(packsDir, packName);
if (packDir === undefined || !/^[a-z0-9-]+$/i.test(packName) || !existsSync(join(packDir, 'pack.json'))) {
  console.error('Usage: npm run review:audio -- <pack folder, for example en-es> [--lan]');
  process.exit(1);
}
const audioDir = join(packDir, 'audio');
const marksPath = join(packDir, 'audio-review.json');

function readMarks() {
  if (!existsSync(marksPath)) return {};
  const parsed = JSON.parse(readFileSync(marksPath, 'utf8'));
  return typeof parsed === 'object' && parsed !== null ? parsed : {};
}

function writeMarks(marks) {
  const sorted = Object.fromEntries(Object.entries(marks).sort(([a], [b]) => a.localeCompare(b)));
  const temporary = `${marksPath}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(sorted, null, 2)}\n`);
  renameSync(temporary, marksPath);
}

// The SHA-1 of the encoded audio (the `mdat` box of an .m4a file). The rest of the file records when it was written, so
// the whole file differs between two renders of the very same sound.
function soundHash(path) {
  const bytes = readFileSync(path);
  for (let offset = 0; offset + 8 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    if (bytes.toString('latin1', offset + 4, offset + 8) === 'mdat') {
      return createHash('sha1')
        .update(bytes.subarray(offset + 8, offset + size))
        .digest('hex');
    }
    if (size < 8) break;
    offset += size;
  }
  throw new Error(`${path}: no audio data`);
}

/** The path of a clip of this pack, or undefined for anything else a request may ask for. */
function clipPath(file) {
  if (typeof file !== 'string' || !CLIP_NAME.test(file)) return undefined;
  const path = join(audioDir, file);
  return existsSync(path) ? path : undefined;
}

// Read again on every request, so clips rendered while the page is open show up as changed after a reload.
function clips() {
  const pack = JSON.parse(readFileSync(join(packDir, 'pack.json'), 'utf8'));
  const list = [];
  for (const word of pack.words) {
    const base = {
      wordId: word.id,
      term: word.term,
      translations: word.translations,
    };
    for (const [kind, path, text, translation] of [
      // The word's recording says its citation form ("to eat") when it has one.
      ['word', word.audio, word.citationForm ?? word.term, undefined],
      ['sentence', word.exampleAudio, word.example, word.exampleTranslation],
      ['slow', word.exampleSlowAudio, word.example, word.exampleTranslation],
    ]) {
      if (typeof path !== 'string') continue;
      const file = path.replace(/^audio\//, '');
      const full = join(audioDir, file);
      if (!existsSync(full)) continue;
      list.push({ ...base, kind, file, text, translation, sound: soundHash(full) });
    }
  }
  // Clips that sound exactly alike (homophones such as here / hear) are worth knowing about in a listening game.
  return list.map((clip) => ({
    ...clip,
    sameAudioAs: list.filter((other) => other.sound === clip.sound && other.term !== clip.term).map(({ term }) => term),
  }));
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

function sendAudio(request, response, file) {
  const full = clipPath(file);
  if (full === undefined) return sendJson(response, 404, { error: 'no such clip' });
  const bytes = readFileSync(full);
  const headers = {
    'content-type': 'audio/mp4',
    'accept-ranges': 'bytes',
    'cache-control': 'no-store',
  };
  // Safari only plays media from servers that answer range requests.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  if (range === null) {
    response.writeHead(200, { ...headers, 'content-length': bytes.length });
    return response.end(bytes);
  }
  const start = range[1] === '' ? Math.max(0, bytes.length - Number(range[2])) : Number(range[1]);
  const end = range[1] === '' || range[2] === '' ? bytes.length - 1 : Math.min(Number(range[2]), bytes.length - 1);
  if (start > end) {
    response.writeHead(416, { 'content-range': `bytes */${bytes.length}` });
    return response.end();
  }
  response.writeHead(206, {
    ...headers,
    'content-length': end - start + 1,
    'content-range': `bytes ${start}-${end}/${bytes.length}`,
  });
  response.end(bytes.subarray(start, end + 1));
}

function saveMark(request, response) {
  let body = '';
  request.on('data', (chunk) => {
    body += chunk;
    if (body.length > 10_000) request.destroy();
  });
  request.on('end', () => {
    let input;
    try {
      input = JSON.parse(body);
    } catch {
      return sendJson(response, 400, { error: 'not JSON' });
    }
    const { file, status, note } = input ?? {};
    const full = clipPath(file);
    if (full === undefined) return sendJson(response, 400, { error: 'unknown clip' });
    if (status !== 'ok' && status !== 'bad') return sendJson(response, 400, { error: 'status is ok or bad' });
    const marks = readMarks();
    marks[file] = {
      status,
      note: typeof note === 'string' ? note.trim().slice(0, MAX_NOTE_LENGTH) : '',
      sound: soundHash(full),
      markedAt: new Date().toISOString(),
    };
    writeMarks(marks);
    sendJson(response, 200, { marks });
  });
}

/** Answers a request that may not go on (and the first visit with the token, which trades it for a cookie). */
function turnedAway(request, response, url) {
  const { origin, host, cookie } = request.headers;
  // A browser names the page a POST comes from: another site must not be able to write marks.
  if (request.method === 'POST' && origin !== undefined && origin !== `http://${host}`) {
    sendJson(response, 403, { error: 'wrong origin' });
    return true;
  }
  if (!lan) {
    // A website can point its own domain at 127.0.0.1 (DNS rebinding), and then its Origin and Host agree.
    if (host === `localhost:${PORT}` || host === `127.0.0.1:${PORT}`) return false;
    sendJson(response, 403, { error: 'wrong host' });
    return true;
  }
  if (url.searchParams.get('token') === token) {
    response.writeHead(303, { location: '/', 'set-cookie': `review=${token}; HttpOnly; SameSite=Lax; Path=/` });
    response.end();
    return true;
  }
  if ((cookie ?? '').split(/;\s*/).includes(`review=${token}`)) return false;
  sendJson(response, 401, { error: 'open the address printed in the terminal, with its token' });
  return true;
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  if (turnedAway(request, response, url)) return;
  if (request.method === 'GET' && url.pathname === '/') {
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    return response.end(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'review-audio.html')));
  }
  if (request.method === 'GET' && url.pathname === '/data') {
    return sendJson(response, 200, {
      pack: packName,
      clips: clips(),
      marks: readMarks(),
    });
  }
  if (request.method === 'GET' && url.pathname.startsWith('/audio/')) {
    return sendAudio(request, response, url.pathname.slice('/audio/'.length));
  }
  if (request.method === 'POST' && url.pathname === '/marks') return saveMark(request, response);
  sendJson(response, 404, { error: 'not found' });
});

server.listen(PORT, lan ? '0.0.0.0' : '127.0.0.1', () => {
  const query = lan ? `/?token=${token}` : '';
  console.log(`Reviewing ${packName}: http://localhost:${PORT}${query}`);
  if (lan) {
    for (const address of Object.values(networkInterfaces()).flat()) {
      if (address?.family === 'IPv4' && !address.internal)
        console.log(`On the phone (same Wi-Fi): http://${address.address}:${PORT}${query}`);
    }
  }
  console.log(`Marks are saved to ${marksPath}. Stop with Ctrl+C.`);
});
