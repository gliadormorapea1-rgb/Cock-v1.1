#!/usr/bin/env node
/**
 * Cock-v1.1 SHA-256 + Perceptual dHash + Quality Auditor + Catalog Builder
 * ------------------------------------------------------------------------
 * Computes real SHA-256 digests, real 64-bit dHash perceptual hashes (via
 * ImageMagick `convert` when installed), dimensions, file sizes, quality scores,
 * and near-duplicate clusters WITHOUT auto-deleting distinct angles of a case.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function getImageDimensions(filePath) {
  try {
    const out = execFileSync('identify', ['-format', '%w %h %m', filePath], { encoding: 'utf8' }).trim();
    const [w, h, fmt] = out.split(/\s+/);
    return { width: Number(w) || 0, height: Number(h) || 0, format: fmt || 'UNKNOWN' };
  } catch {
    return { width: 0, height: 0, format: 'UNKNOWN' };
  }
}

/** Computes 64-bit difference hash (dHash) using 9x8 grayscale resize via ImageMagick. */
export function computeDHash(filePath) {
  try {
    const buf = execFileSync('convert', [filePath, '-colorspace', 'Gray', '-resize', '9x8!', '-depth', '8', 'GRAY:-']);
    if (buf.length < 72) return null;
    let bits = '';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        bits += buf[y * 9 + x] > buf[y * 9 + x + 1] ? '1' : '0';
      }
    }
    let hex = '';
    for (let i = 0; i < 64; i += 4) {
      hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    }
    return hex;
  } catch {
    return null;
  }
}

export function hammingHex(a, b) {
  if (!a || !b || a.length !== b.length) return 64;
  let dist = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

export function scoreQuality(width, height, bytes) {
  const minSide = Math.min(width, height);
  const resScore = minSide >= 1000 ? 55 : minSide >= 640 ? 45 : minSide >= 400 ? 32 : minSide >= 200 ? 20 : 8;
  const sizeScore = bytes >= 100_000 ? 25 : bytes >= 35_000 ? 20 : bytes >= 15_000 ? 12 : 5;
  const ratio = width && height ? Math.max(width / height, height / width) : 99;
  const ratioScore = ratio <= 1.8 ? 20 : ratio <= 2.4 ? 14 : 6;
  return Math.min(100, resScore + sizeScore + ratioScore);
}

/** Deterministic case-level split (train/val/test) preventing case leakage across splits. */
export function assignCaseSplit(caseId, trainRatio = 0.7, valRatio = 0.15) {
  const h = crypto.createHash('sha256').update(caseId).digest();
  const v = h.readUInt32BE(0) / 0xffffffff;
  if (v < trainRatio) return 'train';
  if (v < trainRatio + valRatio) return 'val';
  return 'test';
}

export function detectDuplicates(records, maxHamming = 6) {
  const exactMap = new Map();
  const groups = [];
  for (const r of records) {
    if (!exactMap.has(r.sha256)) exactMap.set(r.sha256, []);
    exactMap.get(r.sha256).push(r);
  }
  for (const [hash, items] of exactMap.entries()) {
    if (items.length > 1) {
      groups.push({ matchType: 'exact_sha256', representativeHash: hash, hammingDistance: 0, imageIds: items.map((i) => i.id), preserveAllAngles: false });
    }
  }
  for (let i = 0; i < records.length; i++) {
    for (let j = i + 1; j < records.length; j++) {
      const a = records[i];
      const b = records[j];
      if (a.sha256 === b.sha256) continue;
      const dist = hammingHex(a.perceptualHash, b.perceptualHash);
      if (dist <= maxHamming) {
        groups.push({
          matchType: a.caseId === b.caseId ? 'same_case_multi_angle' : 'near_duplicate_review',
          representativeHash: a.perceptualHash,
          hammingDistance: dist,
          imageIds: [a.id, b.id],
          preserveAllAngles: a.caseId === b.caseId,
        });
      }
    }
  }
  return groups;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] || 'public/images/atlas';
  const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
  const out = files.map((f) => {
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    const dims = getImageDimensions(full);
    return {
      id: path.parse(f).name,
      file: f,
      caseId: 'case-' + path.parse(f).name,
      sha256: sha256File(full),
      perceptualHash: computeDHash(full),
      width: dims.width,
      height: dims.height,
      bytes: stat.size,
      qualityScore: scoreQuality(dims.width, dims.height, stat.size),
    };
  });
  const dupes = detectDuplicates(out);
  console.log(JSON.stringify({ total: out.length, duplicateGroups: dupes, items: out }, null, 2));
}
