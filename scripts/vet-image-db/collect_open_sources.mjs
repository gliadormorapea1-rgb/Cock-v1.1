#!/usr/bin/env node
/**
 * Cock-v1.1 Open Scientific Source Discovery Collector
 * ---------------------------------------------------
 * Queries ONLY official public APIs respecting rate limits and Terms of Service.
 * NEVER bypasses authentication, paywalls, anti-bot gates, or copyright protection.
 * Every discovered candidate defaults to confidenceLevel = 'Unverified' and
 * allowAiTraining = false for CC BY-NC / CC BY-ND / restricted licenses until
 * human legal + veterinary review completes.
 */
import fs from 'node:fs';
import path from 'node:path';

export const SCIENTIFIC_SOURCES = [
  { id: 'wikimedia-commons', name: 'Wikimedia Commons', category: 'wikimedia', api: 'https://commons.wikimedia.org/w/api.php', automated: true, licensePolicy: 'Verify per-file CC0/CC-BY/CC-BY-SA/PD; reject NC/ND for training without review' },
  { id: 'cdc-phil', name: 'CDC Public Health Image Library (PHIL)', category: 'government', api: null, automated: false, licensePolicy: 'Mostly Public Domain with mandatory CDC attribution; verify each PID' },
  { id: 'zenodo', name: 'Zenodo Research Data', category: 'zenodo', api: 'https://zenodo.org/api/records', automated: true, licensePolicy: 'Dataset-level license check; CC-BY-NC/ND flagged for review' },
  { id: 'huggingface', name: 'Hugging Face Datasets Hub', category: 'huggingface', api: 'https://huggingface.co/api/datasets', automated: true, licensePolicy: 'Check dataset card license & veterinary diagnosis ground truth' },
  { id: 'mendeley-data', name: 'Mendeley Data', category: 'mendeley', api: 'https://api.mendeley.com/datasets', automated: false, licensePolicy: 'Requires institutional/API credentials & per-dataset license review' },
  { id: 'noahs-arkive', name: "Noah's Arkive (Davis-Thompson Foundation)", category: 'veterinary_archive', api: null, automated: false, licensePolicy: 'Academic reference; written permission required before local archiving or AI training' },
  { id: 'vet-path-db', name: 'Veterinary Pathology Image Databases (Cornell / UGA / Iowa State)', category: 'university', api: null, automated: false, licensePolicy: 'University educational terms; verify permission per collection' },
  { id: 'woah', name: 'WOAH Animal Diseases Portal', category: 'government', api: null, automated: false, licensePolicy: 'Scientific reference metadata; verify reuse rights per document/image' },
  { id: 'msd-vet', name: 'MSD Veterinary Manual', category: 'protected_reference', api: null, automated: false, licensePolicy: 'Copyrighted / view-only reference; NO automated scraping or archiving' },
  { id: 'poultrymed', name: 'PoultryMed Pathology Atlas', category: 'protected_reference', api: null, automated: false, licensePolicy: 'Permission required before copying or AI training' },
  { id: 'aaap', name: 'AAAP Gross Pathology Atlas', category: 'protected_reference', api: null, automated: false, licensePolicy: 'Copyrighted reference text/atlas' },
  { id: 'merck-feedlot', name: 'Merck Feedlot Diseases Atlas', category: 'protected_reference', api: null, automated: false, licensePolicy: 'Copyrighted reference; view-only' },
];

function classifyLicense(raw = '') {
  const s = raw.toUpperCase();
  if (s.includes('NC') || s.includes('ND')) {
    return { code: raw, allowStorage: false, allowAiTraining: false, reviewRequired: true, reason: 'restricted_nc_nd_license' };
  }
  if (s.includes('CC0') || s.includes('PUBLIC DOMAIN') || s === 'PD') {
    return { code: raw, allowStorage: true, allowAiTraining: true, reviewRequired: true, reason: 'pending_vet_verification' };
  }
  if (s.includes('CC BY') || s.includes('CC-BY')) {
    return { code: raw, allowStorage: true, allowAiTraining: true, reviewRequired: true, reason: 'attribution_and_vet_verification_required' };
  }
  return { code: raw || 'UNKNOWN', allowStorage: false, allowAiTraining: false, reviewRequired: true, reason: 'license_unknown' };
}

async function discoverZenodo(query = 'poultry pathology OR bovine pathology', size = 10) {
  const url = `https://zenodo.org/api/records?q=${encodeURIComponent(query)}&size=${size}&type=dataset`;
  const res = await fetch(url, { headers: { 'User-Agent': 'CockVetAtlasDiscovery/1.0' } });
  if (!res.ok) throw new Error(`Zenodo HTTP ${res.status}`);
  const data = await res.json();
  return (data.hits?.hits || []).map((rec) => {
    const lic = rec.metadata?.license?.id || '';
    return {
      sourceId: 'zenodo',
      discoveredAt: new Date().toISOString(),
      externalId: String(rec.id),
      title: rec.metadata?.title || '',
      sourceUrl: rec.links?.self_html || `https://zenodo.org/records/${rec.id}`,
      publishedAt: rec.metadata?.publication_date || null,
      creator: (rec.metadata?.creators || []).map((c) => c.name).join('; '),
      license: classifyLicense(lic),
      confidenceLevel: 'Unverified',
      storageTier: 'quarantine_unverified',
      notes: 'Candidate dataset discovered via Zenodo API — requires manual scope (poultry/cattle/buffalo) and veterinary review.',
    };
  });
}

async function discoverHuggingFace(query = 'poultry disease', limit = 10) {
  const url = `https://huggingface.co/api/datasets?search=${encodeURIComponent(query)}&limit=${limit}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'CockVetAtlasDiscovery/1.0' } });
  if (!res.ok) throw new Error(`HuggingFace HTTP ${res.status}`);
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((ds) => ({
    sourceId: 'huggingface',
    discoveredAt: new Date().toISOString(),
    externalId: ds.id,
    title: ds.id,
    sourceUrl: `https://huggingface.co/datasets/${ds.id}`,
    publishedAt: ds.lastModified || null,
    creator: ds.author || ds.id.split('/')[0] || 'unknown',
    license: classifyLicense((ds.tags || []).find((t) => t.startsWith('license:'))?.replace('license:', '') || ''),
    confidenceLevel: 'Unverified',
    storageTier: 'quarantine_unverified',
    notes: 'Candidate dataset discovered via Hugging Face API — verify veterinary ground-truth confirmation before importing.',
  }));
}

async function main() {
  const outPath = process.argv[2] || 'scripts/vet-image-db/discovered_candidates.jsonl';
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const results = [];
  for (const fn of [
    () => discoverZenodo('poultry disease image', 8),
    () => discoverZenodo('cattle mastitis OR bovine pathology', 8),
    () => discoverHuggingFace('poultry disease', 8),
    () => discoverHuggingFace('cattle disease', 8),
  ]) {
    try {
      const items = await fn();
      results.push(...items);
    } catch (err) {
      console.warn('Discovery warning:', err.message);
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  const lines = results.map((r) => JSON.stringify(r)).join('\n');
  fs.writeFileSync(outPath, lines ? lines + '\n' : '', 'utf8');
  console.log(`Saved ${results.length} unverified candidate dataset records to ${outPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
