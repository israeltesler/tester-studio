export type CueCatalogItem = {
  slug: string;
  nameEn: string;
  nameHe: string;
  price: number;
  /** Multiplier on base aim guide length (105px in renderer). */
  aimLineMultiplier: number;
  /** Multiplier on `gameConfig.physics.maxShotSpeed`. */
  powerMaxMultiplier: number;
  /** Display / future spin; values above 1.0 show a spin badge in lobby. */
  spinMultiplier: number;
  cosmeticOnly: boolean;
  starter?: boolean;
};

export type TableSkinCatalogItem = {
  slug: string;
  nameEn: string;
  nameHe: string;
  price: number;
  feltColor: number;
  railAccent: number;
  starter?: boolean;
};

export const DEFAULT_CUE_SLUG = "starter-gild";
export const DEFAULT_TABLE_SKIN_SLUG = "classic-emerald";

export const cueCatalog: CueCatalogItem[] = [
  {
    slug: "starter-gild",
    nameEn: "Starter Gild",
    nameHe: "זהב התחלתי",
    price: 0,
    aimLineMultiplier: 1,
    powerMaxMultiplier: 1,
    spinMultiplier: 1,
    cosmeticOnly: false,
    starter: true,
  },
  {
    slug: "desert-mirage",
    nameEn: "Desert Mirage",
    nameHe: "מיראז' המדבר",
    price: 400,
    aimLineMultiplier: 1.08,
    powerMaxMultiplier: 1.02,
    spinMultiplier: 1,
    cosmeticOnly: false,
  },
  {
    slug: "midnight-gild",
    nameEn: "Midnight Gild",
    nameHe: "זהב חצות",
    price: 650,
    aimLineMultiplier: 1.12,
    powerMaxMultiplier: 1.04,
    spinMultiplier: 1.05,
    cosmeticOnly: false,
  },
  {
    slug: "cedar-strike",
    nameEn: "Cedar Strike",
    nameHe: "מכת ארז",
    price: 520,
    aimLineMultiplier: 1.06,
    powerMaxMultiplier: 1.08,
    spinMultiplier: 1,
    cosmeticOnly: false,
  },
  {
    slug: "nova-pulse",
    nameEn: "Nova Pulse",
    nameHe: "דופק נובה",
    price: 900,
    aimLineMultiplier: 1.18,
    powerMaxMultiplier: 1.06,
    spinMultiplier: 1.08,
    cosmeticOnly: false,
  },
  {
    slug: "velvet-rail",
    nameEn: "Velvet Rail",
    nameHe: "מסילת קטיפה",
    price: 350,
    aimLineMultiplier: 1.04,
    powerMaxMultiplier: 1,
    spinMultiplier: 1.12,
    cosmeticOnly: false,
  },
  {
    slug: "harbor-slate",
    nameEn: "Harbor Slate",
    nameHe: "צפחת הנמל",
    price: 280,
    aimLineMultiplier: 1,
    powerMaxMultiplier: 1.03,
    spinMultiplier: 1,
    cosmeticOnly: true,
  },
  {
    slug: "sunthread",
    nameEn: "Sunthread",
    nameHe: "חוט שמש",
    price: 750,
    aimLineMultiplier: 1.14,
    powerMaxMultiplier: 1.05,
    spinMultiplier: 1.06,
    cosmeticOnly: false,
  },
  {
    slug: "iron-bloom",
    nameEn: "Iron Bloom",
    nameHe: "פריחת ברזל",
    price: 1100,
    aimLineMultiplier: 1.2,
    powerMaxMultiplier: 1.1,
    spinMultiplier: 1.04,
    cosmeticOnly: false,
  },
  {
    slug: "royal-breaker",
    nameEn: "Royal Breaker",
    nameHe: "שובר מלכותי",
    price: 1500,
    aimLineMultiplier: 1.22,
    powerMaxMultiplier: 1.12,
    spinMultiplier: 1.1,
    cosmeticOnly: false,
  },
];

export const tableSkinCatalog: TableSkinCatalogItem[] = [
  {
    slug: "classic-emerald",
    nameEn: "Classic Emerald",
    nameHe: "אזמרגד קלאסי",
    price: 0,
    feltColor: 0x0b493e,
    railAccent: 0xcaa94e,
    starter: true,
  },
  {
    slug: "obsidian-night",
    nameEn: "Obsidian Night",
    nameHe: "לילה אובסידיאן",
    price: 450,
    feltColor: 0x1a2433,
    railAccent: 0x8b9cb3,
  },
  {
    slug: "copper-lounge",
    nameEn: "Copper Lounge",
    nameHe: "סלון נחושת",
    price: 380,
    feltColor: 0x4a2e24,
    railAccent: 0xd4874a,
  },
  {
    slug: "sapphire-arcade",
    nameEn: "Sapphire Arcade",
    nameHe: "ארקייד ספיר",
    price: 520,
    feltColor: 0x123a6b,
    railAccent: 0x5eb4ff,
  },
  {
    slug: "sandstone-parlor",
    nameEn: "Sandstone Parlor",
    nameHe: "סלון אבן חול",
    price: 300,
    feltColor: 0x5c4a32,
    railAccent: 0xe8c88a,
  },
];

export function getCueBySlug(slug: string): CueCatalogItem {
  return cueCatalog.find((item) => item.slug === slug) ?? cueCatalog[0];
}

export function getTableSkinBySlug(slug: string): TableSkinCatalogItem {
  return tableSkinCatalog.find((item) => item.slug === slug) ?? tableSkinCatalog[0];
}

export function cueStatsFromSlug(slug: string) {
  const cue = getCueBySlug(slug);
  return {
    aimLineLength: Math.round(105 * cue.aimLineMultiplier),
    powerMaxMultiplier: cue.powerMaxMultiplier,
    spinMultiplier: cue.spinMultiplier,
    cosmeticOnly: cue.cosmeticOnly,
    slug: cue.slug,
  };
}

export type CueStats = ReturnType<typeof cueStatsFromSlug>;