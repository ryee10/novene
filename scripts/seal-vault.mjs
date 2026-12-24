import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const ITERATIONS = 250_000;

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return {};
  const result = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

async function importPrivateModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  return import(pathToFileURL(fullPath).href);
}

async function main() {
  const localEnv = loadEnvLocal();
  const rawPassphrase = process.env.NOVENE_PASSPHRASE ?? localEnv.NOVENE_PASSPHRASE ?? '';
  const hint =
    process.env.NOVENE_HINT ??
    localEnv.NOVENE_HINT ??
    'Whisper the quiet phrase only the two of us know';

  const normalizedPassphrase = rawPassphrase.trim().toLowerCase();
  if (normalizedPassphrase.length < 4) {
    console.error(
      '\nError: Please set NOVENE_PASSPHRASE (at least 4 characters) in .env.local or your environment before sealing.\n'
    );
    process.exit(1);
  }

  const { NOVENE_CONFIG } = await importPrivateModule('private/config.mjs');
  const { CHAPTERS } = await importPrivateModule('private/chapters.mjs');

  const reasons = [];
  for (let i = 1; i <= 10; i++) {
    const num = String(i).padStart(2, '0');
    const mod = await importPrivateModule(`private/chapters/chapter${num}.mjs`);
    const list = mod[`CHAPTER_${num}_REASONS`];
    if (!Array.isArray(list)) {
      throw new Error(`Missing CHAPTER_${num}_REASONS in private/chapters/chapter${num}.mjs`);
    }
    const chapter = CHAPTERS[i - 1];
    const offset = (i - 1) * 100;
    list.forEach((text, idx) => {
      reasons.push({
        id: offset + idx + 1,
        chapterId: chapter.id,
        text,
        chapterTitle: chapter.title,
        chapterRoman: chapter.roman,
        chapterWhisper: chapter.whisper,
      });
    });
  }

  const uniqueTexts = new Set(reasons.map((r) => r.text));
  if (reasons.length !== 1000 || uniqueTexts.size !== 1000) {
    throw new Error(
      `Expected 1,000 unique reasons, found ${reasons.length} total (${uniqueTexts.size} unique).`
    );
  }

  const payload = JSON.stringify({
    config: NOVENE_CONFIG,
    chapters: CHAPTERS,
    reasons,
  });

  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync(normalizedPassphrase, salt, ITERATIONS, 32, 'sha256');

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Web Crypto AES-GCM expects ciphertext concatenated with 16-byte authentication tag
  const combined = Buffer.concat([encrypted, authTag]);

  const vaultFile = {
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iterations: ITERATIONS,
    hint,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    data: combined.toString('base64'),
  };

  const outDir = path.join(ROOT, 'public');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'vault.enc.json');
  fs.writeFileSync(outPath, JSON.stringify(vaultFile, null, 2), 'utf8');

  console.log(
    `✓ Sealed ${reasons.length} unique reasons & personal config into public/vault.enc.json (AES-256-GCM, ${ITERATIONS.toLocaleString()} PBKDF2 iterations)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
