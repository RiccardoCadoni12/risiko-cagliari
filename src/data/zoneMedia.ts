export type ZoneEasterEggKind =
  | 'kekkeddu'
  | 'sgribaz'
  | 'sconvolts'
  | 'cool_caddish'
  | 'sonia'
  | 'pdb'
  | 'in_testa'
  | 'uno'
  | 'fashtidio'
  | 'ceh_ceh_ceh'
  | 'vele'
  | 'primo_molo'
  | 'pirri_cascata';

export interface ZoneMediaBundle {
  photos: string[];
  audioClips: string[];
}

// Auto-discover any local images & audio clips placed in src/assets/easter-eggs/
// Zero 404s when files are absent; instant bundling as soon as files are added!
const IMAGE_GLOB = import.meta.glob<string>(
  '../assets/easter-eggs/*.{jpg,jpeg,png,webp,gif,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' },
);

const AUDIO_GLOB = import.meta.glob<string>(
  '../assets/easter-eggs/*.{mp3,m4a,ogg,wav,MP3,M4A,OGG,WAV}',
  { eager: true, import: 'default' },
);

const PREFIX_BY_KIND: Record<ZoneEasterEggKind, string[]> = {
  kekkeddu: ['kekkeddu', 'checcheddu'],
  sgribaz: ['sgribaz'],
  sconvolts: ['sconvolts'],
  cool_caddish: ['cool-caddish', 'cool_caddish', 'coolcaddish', 'torre-delle-stelle'],
  sonia: ['sonia', 'sonia-2-euro', 'sonia2euro'],
  pdb: ['pdb'],
  in_testa: ['in-testa', 'in_testa', 'intesta'],
  uno: ['uno'],
  fashtidio: ['fashtidio'],
  ceh_ceh_ceh: ['ceh-ceh-ceh', 'ceh_ceh_ceh', 'ceh'],
  vele: ['vele'],
  primo_molo: ['primo-molo', 'primo_molo', 'primomolo'],
  pirri_cascata: ['pirri', 'pirri-cascata', 'cascata'],
};

function collectMatchingAssets(globMap: Record<string, string>, prefixes: string[]): string[] {
  const matches: Array<{ name: string; url: string }> = [];
  for (const [path, url] of Object.entries(globMap)) {
    const filename = path.split('/').pop()?.toLowerCase() ?? '';
    const stem = filename.replace(/\.[^.]+$/, '');
    const matched = prefixes.some(
      (p) =>
        stem === p ||
        stem.startsWith(`${p}-`) ||
        stem.startsWith(`${p}_`) ||
        (stem.startsWith(p) && /^\d+$/.test(stem.slice(p.length))),
    );
    if (matched) {
      matches.push({ name: filename, url });
    }
  }
  matches.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return matches.map((m) => m.url);
}

export function getZoneMedia(kind: ZoneEasterEggKind): ZoneMediaBundle {
  const prefixes = PREFIX_BY_KIND[kind];
  return {
    photos: collectMatchingAssets(IMAGE_GLOB, prefixes),
    audioClips: collectMatchingAssets(AUDIO_GLOB, prefixes),
  };
}

/** Returns every bundled MP3/audio asset URL so the game can pre-decode them into RAM */
export function getAllZoneAudioUrls(): string[] {
  return Object.values(AUDIO_GLOB);
}

/** Returns every bundled character photo URL for instant 0ms image preloading */
export function getAllZonePhotoUrls(): string[] {
  return Object.values(IMAGE_GLOB);
}

/**
 * Maps attacked territory IDs to their Cagliari local Easter egg:
 * 1. San Michele -> Kekkeddu ("Lillilalla al burro!")
 * 2. Genneruxi -> Sgribaz (ritornello)
 * 3. Sant'Elia -> Sconvolts (coro Cagliari)
 * 4. Torre delle Stelle -> Cool Caddish (ritornello Torre delle Stelle)
 * 5. San Benedetto -> Sonia 2 Euro ("Me li dai due euro?")
 * 6. Villanova -> PDB
 * 7. Quartu Centro -> Ma te lo vuoi entrare in testa
 * 8. Mulinu Becciu -> UNO
 * 9. Sestu Centro -> Fashtidio
 * 10. Capoterra Centro -> Ceh Ceh Ceh
 * 11. Quartucciu Centro -> Alle Vele a fare male
 * 12. Villasimius -> Logo Primo Molo
 * 13. Pirri (Pirri Centro & Barracca Manna) -> Cascata
 */
export function getZoneEasterEggKind(territoryId: string): ZoneEasterEggKind | null {
  switch (territoryId) {
    case 'san_michele':
      return 'kekkeddu';
    case 'genneruxi':
      return 'sgribaz';
    case 'sant_elia_poetto':
      return 'sconvolts';
    case 'torre_stelle':
      return 'cool_caddish';
    case 'san_benedetto':
      return 'sonia';
    case 'villanova':
      return 'pdb';
    case 'quartu_centro':
      return 'in_testa';
    case 'mulinu_becciu':
      return 'uno';
    case 'sestu_centro':
      return 'fashtidio';
    case 'capoterra_centro':
      return 'ceh_ceh_ceh';
    case 'quartucciu_centro':
      return 'vele';
    case 'villasimius':
      return 'primo_molo';
    case 'pirri_centro':
    case 'barracca_monreale':
      return 'pirri_cascata';
    default:
      return null;
  }
}
