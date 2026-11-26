// A local page to listen to every recording of a pack and mark the bad ones. It never touches the app or its data.
//
//   npm run review:audio -- en-es          open http://localhost:4321 on this computer
//   npm run review:audio -- en-es --lan    also reachable from a phone on the same Wi-Fi (the address is printed)
//
// Marks are written to content/packs/<pack>/audio-review.json as you go, so a review can stop and continue another day.
// Each mark keeps the SHA-1 of the clip it was made on: when generate-audio.py renders a clip again, the page shows it
// as "changed" until it is heard and marked again.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 4321;
const CLIP_NAME = /^[a-z0-9_]+\.(word|sentence)\.m4a$/;
const MAX_NOTE_LENGTH = 300;

const args = process.argv.slice(2);
const packName = args.find((arg) => !arg.startsWith("--"));
const lan = args.includes("--lan");
const packsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "packs");
const packDir = packName === undefined ? undefined : join(packsDir, packName);
if (
  packDir === undefined ||
  !/^[a-z0-9-]+$/i.test(packName) ||
  !existsSync(join(packDir, "pack.json"))
) {
  console.error(
    "Usage: npm run review:audio -- <pack folder, for example en-es> [--lan]",
  );
  process.exit(1);
}
const audioDir = join(packDir, "audio");
const marksPath = join(packDir, "audio-review.json");

function readMarks() {
  if (!existsSync(marksPath)) return {};
  const parsed = JSON.parse(readFileSync(marksPath, "utf8"));
  return typeof parsed === "object" && parsed !== null ? parsed : {};
}

function writeMarks(marks) {
  const sorted = Object.fromEntries(
    Object.entries(marks).sort(([a], [b]) => a.localeCompare(b)),
  );
  const temporary = `${marksPath}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(sorted, null, 2)}\n`);
  renameSync(temporary, marksPath);
}

function sha1(path) {
  return createHash("sha1").update(readFileSync(path)).digest("hex");
}

// Read again on every request, so clips rendered while the page is open show up as changed after a reload.
function clips() {
  const pack = JSON.parse(readFileSync(join(packDir, "pack.json"), "utf8"));
  const list = [];
  for (const word of pack.words) {
    const base = {
      wordId: word.id,
      term: word.term,
      translations: word.translations,
    };
    for (const [kind, path, text, translation] of [
      ["word", word.audio, word.term, undefined],
      ["sentence", word.exampleAudio, word.example, word.exampleTranslation],
    ]) {
      if (typeof path !== "string") continue;
      const file = path.replace(/^audio\//, "");
      const full = join(audioDir, file);
      if (!existsSync(full)) continue;
      list.push({ ...base, kind, file, text, translation, sha1: sha1(full) });
    }
  }
  // Two clips with the same bytes (homophones such as here / hear) are worth knowing about in a listening game.
  // The whole files differ (the container records when it was written), so compare only the encoded sound.
  const byHash = new Map();
  for (const clip of list) {
    clip.soundHash = soundHash(join(audioDir, clip.file));
    byHash.set(clip.soundHash, [
      ...(byHash.get(clip.soundHash) ?? []),
      clip.term,
    ]);
  }
  return list.map(({ soundHash: hash, ...clip }) => ({
    ...clip,
    sameAudioAs: byHash.get(hash).filter((term) => term !== clip.term),
  }));
}

// The SHA-1 of the `mdat` box of an .m4a file: the encoded audio without the container's metadata.
function soundHash(path) {
  const bytes = readFileSync(path);
  for (let offset = 0; offset + 8 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    if (bytes.toString("latin1", offset + 4, offset + 8) === "mdat") {
      return createHash("sha1")
        .update(bytes.subarray(offset + 8, offset + size))
        .digest("hex");
    }
    if (size < 8) break;
    offset += size;
  }
  return sha1(path);
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

function sendAudio(request, response, file) {
  const full = join(audioDir, file);
  if (!CLIP_NAME.test(file) || !existsSync(full))
    return sendJson(response, 404, { error: "no such clip" });
  const bytes = readFileSync(full);
  const headers = {
    "content-type": "audio/mp4",
    "accept-ranges": "bytes",
    "cache-control": "no-store",
  };
  // Safari only plays media from servers that answer range requests.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
  if (range === null) {
    response.writeHead(200, { ...headers, "content-length": bytes.length });
    return response.end(bytes);
  }
  const start =
    range[1] === ""
      ? Math.max(0, bytes.length - Number(range[2]))
      : Number(range[1]);
  const end =
    range[1] === "" || range[2] === ""
      ? bytes.length - 1
      : Math.min(Number(range[2]), bytes.length - 1);
  if (start > end) {
    response.writeHead(416, { "content-range": `bytes */${bytes.length}` });
    return response.end();
  }
  response.writeHead(206, {
    ...headers,
    "content-length": end - start + 1,
    "content-range": `bytes ${start}-${end}/${bytes.length}`,
  });
  response.end(bytes.subarray(start, end + 1));
}

function saveMark(request, response) {
  let body = "";
  request.on("data", (chunk) => {
    body += chunk;
    if (body.length > 10_000) request.destroy();
  });
  request.on("end", () => {
    let input;
    try {
      input = JSON.parse(body);
    } catch {
      return sendJson(response, 400, { error: "not JSON" });
    }
    const { file, status, note } = input ?? {};
    const full = typeof file === "string" ? join(audioDir, file) : "";
    if (
      typeof file !== "string" ||
      !CLIP_NAME.test(file) ||
      !existsSync(full)
    ) {
      return sendJson(response, 400, { error: "unknown clip" });
    }
    if (!["ok", "bad", null].includes(status))
      return sendJson(response, 400, { error: "status is ok, bad or null" });
    const marks = readMarks();
    if (status === null) {
      delete marks[file];
    } else {
      marks[file] = {
        status,
        note:
          typeof note === "string" ? note.trim().slice(0, MAX_NOTE_LENGTH) : "",
        sha1: sha1(full),
        markedAt: new Date().toISOString(),
      };
    }
    writeMarks(marks);
    sendJson(response, 200, { marks });
  });
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (request.method === "GET" && url.pathname === "/") {
    response.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    });
    return response.end(
      readFileSync(
        join(dirname(fileURLToPath(import.meta.url)), "review-audio.html"),
      ),
    );
  }
  if (request.method === "GET" && url.pathname === "/data") {
    return sendJson(response, 200, {
      pack: packName,
      clips: clips(),
      marks: readMarks(),
    });
  }
  if (request.method === "GET" && url.pathname.startsWith("/audio/")) {
    return sendAudio(
      request,
      response,
      decodeURIComponent(url.pathname.slice("/audio/".length)),
    );
  }
  if (request.method === "POST" && url.pathname === "/marks")
    return saveMark(request, response);
  sendJson(response, 404, { error: "not found" });
});

server.listen(PORT, lan ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`Reviewing ${packName}: http://localhost:${PORT}`);
  if (lan) {
    for (const address of Object.values(networkInterfaces()).flat()) {
      if (address?.family === "IPv4" && !address.internal)
        console.log(
          `On the phone (same Wi-Fi): http://${address.address}:${PORT}`,
        );
    }
  }
  console.log(`Marks are saved to ${marksPath}. Stop with Ctrl+C.`);
});
