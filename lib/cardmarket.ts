// Länkar till Cardmarket för ett kort, med engelska kort i minst Near Mint
// förvalt. Ren logik utan importer, så den fungerar både i webbläsaren och
// på servern.
//
// Cardmarkets adress till ett kort ser ut så här (verifierat mot riktiga
// adresser):
//   /en/Pokemon/Products/Singles/<Set>/<Namn>[-V<n>]-<KOD><nummer med 3 siffror>
//   ?language=1&minCondition=2
// - <Set> och <KOD> är Cardmarkets eget setnamn/kod (se CARDMARKET_SETS).
// - Namnet skrivs med bindestreck: accenter tas bort (Poké -> Poke) och
//   apostrofer försvinner utan bindestreck (Lillie's -> Lillies).
// - OBS: i de flesta set sätter Cardmarket V<n> bara på kort som har extra versioner med SAMMA nummer (stämplade m.m.; verifierat: Tarountula SVI016/018 utan V, SVI017 = V1). Rank-baserad V används därför bara där den är verifierad (rankV).
// - V<n> sätts bara när samma kortnamn finns i flera versioner i setet:
//   V1 = lägsta kortnumret, V2 = nästa, osv. (verifierat på Mega Darkrai ex
//   i Pitch Black: 048=V1, 101=V2, 116=V3, 120=V4). Kort som bara finns i en
//   version har ingen V-siffra.
// - Undantag: 30th Celebration: V bara när raritet skiljer (Moltres-V2-30C130; alla Pikachu heter bara
//   Pikachu-30C0xx).

import { CARDMARKET_LEVELS } from "./cardmarketLevels";

export interface CardmarketSet {
  slug: string; // setets del av adressen
  code: string; // t.ex. PBL
  versioned: boolean; // sätter Cardmarket V-siffra i det här setet?
  // 30th Celebration: V sätts bara om kort med samma namn har OLIKA raritet
  // (Moltres 11 = V1, 130 = V2), medan 30 st Pikachu Rare saknar V.
  vIfRarityDiffers?: boolean;
  sameRarity?: boolean; // Black & White-eran: V bara bland kort med samma raritet
  rankIfRarityDiffers?: boolean; // Sun & Moon-eran: V efter nummer när samma namn finns i olika raritet (GX, trainers, energier med full art/secret)
  rankV?: boolean; // V efter kortnummer bland kort med samma namn (bara verifierat i Mega-eran)
  // V efter kortnummer bland kort med samma namn, men bara när ett av dem är en
  // full art-version (ultra_rare) av samma kort. Secret-versioner (Rocky Helmet
  // 133 = Rocky-Helmet-BCR133, ingen V) räknas inte.
  // Två OLIKA kort med samma namn (Psyduck 32/33) har ingen V. Verifierat i
  // Boundaries Crossed: Skyla 134/149, Keldeo-EX 49 = V1 / 142 = V2.
  rankIfFullArt?: boolean;
  withList?: boolean; // visa även "Alla utgåvor"-länk (äldre set)
  pad?: number; // antal siffror i kortnumret (standard 3; 0 = ingen nollfyllnad)
}

// Nyckel: setets namn hos oss, med gemener.
export const CARDMARKET_SETS: Record<string, CardmarketSet> = {
  "mega evolution": { slug: "Mega-Evolution", code: "MEG", versioned: true, rankV: true },
  "phantasmal flames": { slug: "Phantasmal-Flames", code: "PFL", versioned: true, rankV: true },
  "ascended heroes": { slug: "Ascended-Heroes", code: "ASC", versioned: true, rankV: true },
  "perfect order": { slug: "Perfect-Order", code: "POR", versioned: true, rankV: true },
  "chaos rising": { slug: "Chaos-Rising", code: "CRI", versioned: true, rankV: true },
  "pitch black": { slug: "Pitch-Black", code: "PBL", versioned: true, rankV: true },
  "astral radiance": { slug: "Astral-Radiance", code: "ASR", versioned: true },
  "151": { slug: "151", code: "MEW", versioned: true },
  "paldea evolved": { slug: "Paldea-Evolved", code: "PAL", versioned: true, rankIfRarityDiffers: true },
  "obsidian flames": { slug: "Obsidian-Flames", code: "OBF", versioned: true },
  "paradox rift": { slug: "Paradox-Rift", code: "PAR", versioned: true, rankIfRarityDiffers: true },
  "paldean fates": { slug: "Paldean-Fates", code: "PAF", versioned: true },
  "temporal forces": { slug: "Temporal-Forces", code: "TEF", versioned: true },
  "twilight masquerade": { slug: "Twilight-Masquerade", code: "TWM", versioned: true, rankIfRarityDiffers: true },
  "shrouded fable": { slug: "Shrouded-Fable", code: "SFA", versioned: true },
  "stellar crown": { slug: "Stellar-Crown", code: "SCR", versioned: true },
  "surging sparks": { slug: "Surging-Sparks", code: "SSP", versioned: true },
  "prismatic evolutions": { slug: "Prismatic-Evolutions", code: "PRE", versioned: true },
  "journey together": { slug: "Journey-Together", code: "JTG", versioned: true, rankIfRarityDiffers: true },
  "destined rivals": { slug: "Destined-Rivals", code: "DRI", versioned: true },
  "black bolt": { slug: "Black-Bolt", code: "BLK", versioned: true, rankIfRarityDiffers: true },
  "white flare": { slug: "White-Flare", code: "WHT", versioned: true, rankIfRarityDiffers: true },
  "scarlet & violet": { slug: "Scarlet-Violet", code: "SVI", versioned: true },
  "brilliant stars": { slug: "Brilliant-Stars", code: "BRS", versioned: true },
  "lost origin": { slug: "Lost-Origin", code: "LOR", versioned: true },
  "silver tempest": { slug: "Silver-Tempest", code: "SIT", versioned: true },
  "crown zenith": { slug: "Crown-Zenith", code: "CRZ", versioned: true },
  "evolving skies": { slug: "Evolving-Skies", code: "EVS", versioned: true, pad: 0 },
  "chilling reign": { slug: "Chilling-Reign", code: "CRE", versioned: true, pad: 0 },
  "battle styles": { slug: "Battle-Styles", code: "BST", versioned: true, rankV: true, pad: 0 },
  "vivid voltage": { slug: "Vivid-Voltage", code: "VIV", versioned: true, pad: 0 },
  "darkness ablaze": { slug: "Darkness-Ablaze", code: "DAA", versioned: true, pad: 0 },
  "rebel clash": { slug: "Rebel-Clash", code: "RCL", versioned: true, pad: 0 },
  "sword & shield": { slug: "Sword-Shield", code: "SSH", versioned: true, pad: 0 },
  "fusion strike": { slug: "Fusion-Strike", code: "FST", versioned: true, pad: 0 },
  "celebrations": { slug: "Celebrations", code: "CEL", versioned: true, pad: 0 },
  // Diamond & Pearl -> Sun & Moon: första fyra verifierade, resten antagna (officiella koder)
  "diamond & pearl": { slug: "Diamond-Pearl", code: "DP", versioned: true, pad: 0, withList: true },
  "mysterious treasures": { slug: "Mysterious-Treasures", code: "MT", versioned: true, pad: 0, withList: true },
  "secret wonders": { slug: "Secret-Wonders", code: "SW", versioned: true, pad: 0, withList: true },
  "great encounters": { slug: "Great-Encounters", code: "GE", versioned: true, pad: 0, withList: true },
  "majestic dawn": { slug: "Majestic-Dawn", code: "MD", versioned: true, pad: 0, withList: true }, // ej verifierad
  "legends awakened": { slug: "Legends-Awakened", code: "LA", versioned: true, pad: 0, withList: true }, // ej verifierad
  "stormfront": { slug: "Stormfront", code: "SF", versioned: true, pad: 0, withList: true }, // ej verifierad
  "platinum": { slug: "Platinum", code: "PL", versioned: true, pad: 0, withList: true }, // ej verifierad
  "rising rivals": { slug: "Rising-Rivals", code: "RR", versioned: true, pad: 0, withList: true }, // ej verifierad
  "supreme victors": { slug: "Supreme-Victors", code: "SV", versioned: true, pad: 0, withList: true }, // ej verifierad
  "arceus": { slug: "Arceus", code: "AR", versioned: true, pad: 0, withList: true }, // ej verifierad
  "heartgold & soulsilver": { slug: "HeartGold-SoulSilver", code: "HS", versioned: true, pad: 0, withList: true }, // ej verifierad
  "hs—unleashed": { slug: "Unleashed", code: "UL", versioned: true, pad: 0, withList: true },
  "hs—undaunted": { slug: "Undaunted", code: "UD", versioned: true, pad: 0, withList: true }, // ej verifierad
  "hs—triumphant": { slug: "Triumphant", code: "TM", versioned: true, pad: 0, withList: true }, // ej verifierad
  "call of legends": { slug: "Call-of-Legends", code: "CL", versioned: true, pad: 0, withList: true }, // ej verifierad
  "emerging powers": { slug: "Emerging-Powers", code: "EPO", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "noble victories": { slug: "Noble-Victories", code: "NVI", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "next destinies": { slug: "Next-Destinies", code: "NXD", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "dark explorers": { slug: "Dark-Explorers", code: "DEX", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "dragons exalted": { slug: "Dragons-Exalted", code: "DRX", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "boundaries crossed": { slug: "Boundaries-Crossed", code: "BCR", versioned: true, pad: 0, rankIfFullArt: true, withList: true },
  "plasma storm": { slug: "Plasma-Storm", code: "PLS", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "plasma freeze": { slug: "Plasma-Freeze", code: "PLF", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "plasma blast": { slug: "Plasma-Blast", code: "PLB", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "legendary treasures": { slug: "Legendary-Treasures", code: "LTR", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "xy": { slug: "XY", code: "XY", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "flashfire": { slug: "Flashfire", code: "FLF", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "furious fists": { slug: "Furious-Fists", code: "FFI", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "phantom forces": { slug: "Phantom-Forces", code: "PHF", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "primal clash": { slug: "Primal-Clash", code: "PRC", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "roaring skies": { slug: "Roaring-Skies", code: "ROS", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "ancient origins": { slug: "Ancient-Origins", code: "AOR", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "generations": { slug: "Generations", code: "GEN", versioned: true, pad: 0, withList: true }, // verifierat: Jolteon-EX-V1-GEN28
  "breakthrough": { slug: "BREAKthrough", code: "BKT", versioned: true, pad: 0, vIfRarityDiffers: true, withList: true }, // V per raritetsgrupp (verifierat: Mewtwo-EX/M Mewtwo-EX)
  "breakpoint": { slug: "BREAKpoint", code: "BKP", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "fates collide": { slug: "Fates-Collide", code: "FCO", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "steam siege": { slug: "Steam-Siege", code: "STS", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "evolutions": { slug: "Evolutions", code: "EVO", versioned: true, pad: 0, sameRarity: true, withList: true }, // ej verifierad
  "sun & moon": { slug: "Sun-Moon", code: "SUM", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "guardians rising": { slug: "Guardians-Rising", code: "GRI", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "burning shadows": { slug: "Burning-Shadows", code: "BUS", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "crimson invasion": { slug: "Crimson-Invasion", code: "CIN", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "ultra prism": { slug: "Ultra-Prism", code: "UPR", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "forbidden light": { slug: "Forbidden-Light", code: "FLI", versioned: true, rankIfRarityDiffers: true, withList: true }, // ej verifierad
  "celestial storm": { slug: "Celestial-Storm", code: "CES", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "lost thunder": { slug: "Lost-Thunder", code: "LOT", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "team up": { slug: "Team-Up", code: "TEU", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "unbroken bonds": { slug: "Unbroken-Bonds", code: "UNB", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "unified minds": { slug: "Unified-Minds", code: "UNM", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "hidden fates": { slug: "Hidden-Fates", code: "HIF", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  "cosmic eclipse": { slug: "Cosmic-Eclipse", code: "CEC", versioned: true, rankIfRarityDiffers: true, pad: 0, withList: true }, // ej verifierad
  // Black & White: V bara bland kort med samma namn OCH raritet (Snivy 1/2, Zebstrika 42/43 -> V1;
  // Musharna 49 och Zekrom 47/114 (holo vs hemlig) -> ingen V)
  "black & white": { slug: "Black-White", code: "BLW", versioned: true, pad: 0, sameRarity: true, withList: true },
  // Expedition: V räknas efter kortnummer (Alakazam 1 = V1, 33 = V2)
  "expedition base set": { slug: "Expedition-Base-Set", code: "EX", versioned: true, pad: 0, withList: true },
  "30th celebration": { slug: "30th-Celebration", code: "30C", versioned: true, vIfRarityDiffers: true },
  // Promo-set med vanliga kortnummer. V-siffran räknas som i Mega-eran (verifierat
  // på enstaka kort: Mew-V1-MEP105, Mega-Venusaur-ex-V1-MEP013, Pikachu-V3-SVP190).
  // Verifierat mot riktiga Cardmarket-adresser (2027-01): Nidoqueen-DLR057,
  // Charizard-V-CPA79, Reshiram-GX-V1-DRM11 / V2-DRM65 / V3-DRM71, Zinnia-V1-DRM64,
  // Mewtwo-V-V1-PGO030 / V2-PGO072, Mewtwo-VSTAR-V1-PGO031 / V2-PGO079 / V3-PGO086,
  // Shining-Rayquaza-SLG56, Eldegoss-SHF15.
  "delta reign": { slug: "Delta-Reign", code: "DLR", versioned: false },
  "champion's path": { slug: "Champions-Path", code: "CPA", versioned: false, pad: 0 },
  "dragon majesty": { slug: "Dragon-Majesty", code: "DRM", versioned: true, rankV: true, pad: 0, withList: true },
  "pokémon go": { slug: "Pokemon-GO", code: "PGO", versioned: true, rankV: true },
  "shining legends": { slug: "Shining-Legends", code: "SLG", versioned: false, pad: 0, withList: true },
  "shining fates": { slug: "Shining-Fates", code: "SHF", versioned: false, pad: 0, withList: true },
  "detective pikachu": { slug: "Detective-Pikachu", code: "DET", versioned: false, pad: 0 }, // ej verifierad (kod DET enligt setsidan)
  "mep black star promos": { slug: "MEP-Black-Star-Promos", code: "MEP", versioned: true, rankV: true },
  "scarlet & violet black star promos": { slug: "SV-Black-Star-Promos", code: "SVP", versioned: true, rankV: true },
};

// Promo-serier där våra kort har internt nummer (>= 500000) och originalnumret
// (BW01, SM03, SWSH001 ...) läses ur bildens filnamn. Cardmarkets kod är
// <code><nummer med pad siffror> (verifierat mot riktiga adresser, t.ex.
// Oshawott-V1-BWBW03, Popplio-SMSM24, Grookey-V1-SWSH1, Lugia-HGSSHGSS02).
// Cardmarket är inte helt konsekvent: kort med flera versioner (starters m.fl.)
// har undantag nedan. Hittar du ett som ger felsida, lägg det i PROMO_EXCEPTIONS.
const PROMO_SERIES: Record<string, { slug: string; code: string; pad: number }> = {
  "bw black star promos": { slug: "BW-Black-Star-Promos", code: "BWBW", pad: 2 },
  "sm black star promos": { slug: "SM-Black-Star-Promos", code: "SMSM", pad: 2 },
  "xy black star promos": { slug: "XY-Black-Star-Promos", code: "XYPRXY", pad: 2 },
  "swsh black star promos": { slug: "SWSH-Black-Star-Promos", code: "SWSH", pad: 0 },
  "hgss black star promos": { slug: "HGSS-Black-Star-Promos", code: "HGSSHGSS", pad: 2 },
  // Galarian Gallery ligger i Crown Zenith: Mewtwo-VSTAR-CRZGG44, Mew-CRZGG10,
  // Miltank-CRZGG24, Grant-CRZGG62.
  "crown zenith galarian gallery": { slug: "Crown-Zenith", code: "CRZGG", pad: 2 },
};
// "set:originalnummer" -> v = versionstext, code = hela koden (ersätter code+nummer),
// search = ingen säker direktlänk (Cardmarket saknar kod på V2), sök i stället.
const PROMO_EXCEPTIONS: Record<string, { v?: string; code?: string; search?: true }> = {
  "bw black star promos:1": { v: "V1" }, // Snivy
  "bw black star promos:2": { v: "V1" }, // Tepig
  "bw black star promos:3": { v: "V1" }, // Oshawott
  "sm black star promos:1": { search: true }, // Rowlet-V2 (ingen kod)
  "sm black star promos:2": { search: true }, // Litten-V2 (ingen kod)
  "sm black star promos:3": { v: "V1" }, // Popplio
  "sm black star promos:153": { code: "SM153" }, // Rowlet
  "xy black star promos:1": { v: "V1" }, // Chespin
  "xy black star promos:2": { v: "V1", code: "XYPR02" }, // Fennekin
  "xy black star promos:3": { search: true }, // Froakie-V2 (ingen kod)
  "swsh black star promos:1": { v: "V1" }, // Grookey
  "swsh black star promos:2": { v: "V1" }, // Scorbunny
  "swsh black star promos:3": { search: true }, // Sobble-V2 (ingen kod)
  "swsh black star promos:39": { v: "V1", code: "SWSH039" }, // Pikachu
  "hgss black star promos:3": { code: "HGSS03" }, // Pikachu
  "crown zenith galarian gallery:22": { v: "V2" }, // Ditto-V2-CRZGG22
};

// Set vars Cardmarket-slug inte är samma som vårt setnamn.
const SET_SLUG_OVERRIDES: Record<string, string> = {
  base: "Base-Set",
  // Promo-setet heter SV Black Star Promos på Cardmarket (verifierat: SV-Black-Star-Promos/Pikachu-V3-SVP190).
  "scarlet & violet black star promos": "SV-Black-Star-Promos",
  // Classic Collection ligger under huvudsetet på Cardmarket, med kod efter
  // ursprungssetet (t.ex. Charizard-30CBS-4 = Base Set) -- därför sökning.
  // Shiny Vault och Galleries ligger under huvudsetet på Cardmarket.
  "shining fates shiny vault": "Shining-Fates",
  "hidden fates shiny vault": "Hidden-Fates",
  "crown zenith galarian gallery": "Crown-Zenith",
  "astral radiance trainer gallery": "Astral-Radiance",
  "brilliant stars trainer gallery": "Brilliant-Stars",
  "lost origin trainer gallery": "Lost-Origin",
  "silver tempest trainer gallery": "Silver-Tempest",
  "30th celebration: classic collection": "30th-Celebration",
  "celebrations: classic collection": "Celebrations",
};

// Äldre set: kortnummer utan nollfyllnad, och vi länkar till V1 (den vanliga
// utgåvan). Verifierat: Base-Set/Alakazam-V1-BS1, Charizard-V1-BS4,
// Jungle/Clefable-V1-JU1, Fossil/Aerodactyl-V1-FO1, Black-White/Snivy-V1-BLW1.
const LEGACY_SETS: Record<string, { slug: string; code: string; noV?: boolean; eCard?: boolean }> = {
  base: { slug: "Base-Set", code: "BS" },
  jungle: { slug: "Jungle", code: "JU" },
  fossil: { slug: "Fossil", code: "FO" },
  // Team Rocket har ingen V-siffra (en utgåva per kort): Dark-Charizard-TR4
  // Base Set 2: en utgåva per kort, kod B2 utan nollfyllnad (verifierat:
  // Alakazam-B21, Mr-Mime-B227, Farfetchd-B240, Water-Energy-B2130).
  "base set 2": { slug: "Base-Set-2", code: "B2", noV: true },
  // Wizards Black Star Promos: kod WP, inget nollfyllt nummer (verifierat:
  // Pikachu-WP1, Pikachu-WP27, Surfing-Pikachu-WP28, s-Pikachu-WP24).
  "wizards black star promos": { slug: "Wizards-Black-Star-Promos", code: "WP", noV: true },
  "team rocket": { slug: "Team-Rocket", code: "TR", noV: true },
  // Nintendo Black Star Promos: kod NP, ingen nollfyllnad (verifierat: Mew-NP40).
  "nintendo black star promos": { slug: "Nintendo-Black-Star-Promos", code: "NP", noV: true },
  // Verifierat: Brock-GH15, Brocks-Rhyhorn-GH22, Blaines-Charizard-GC2, Blaine-GC17,
  // Mew-SI1, Primeape-SI18, Nidoqueen-LC32 (LC3 = V1), Salamence-V1-DRV8,
  // Umbreon-POP517 (Gold Star ingår inte i adressen), Pikachu-POP216 / POP413 / POP512.
  "gym heroes": { slug: "Gym-Heroes", code: "GH", noV: true },
  "gym challenge": { slug: "Gym-Challenge", code: "GC", noV: true },
  "legendary collection": { slug: "Legendary-Collection", code: "LC", noV: true },
  "southern islands": { slug: "Southern-Islands", code: "SI", noV: true },
  "dragon vault": { slug: "Dragon-Vault", code: "DRV" },
  "pop series 1": { slug: "POP-Series-1", code: "POP1", noV: true },
  "pop series 2": { slug: "POP-Series-2", code: "POP2", noV: true },
  "pop series 3": { slug: "POP-Series-3", code: "POP3", noV: true },
  "pop series 4": { slug: "POP-Series-4", code: "POP4", noV: true },
  "pop series 5": { slug: "POP-Series-5", code: "POP5", noV: true },
  "neo genesis": { slug: "Neo-Genesis", code: "NG", noV: true },
  "neo destiny": { slug: "Neo-Destiny", code: "NDE", noV: true },
  "neo discovery": { slug: "Neo-Discovery", code: "NDI", noV: true },
  "neo revelation": { slug: "Neo-Revelation", code: "NR", noV: true },
  "ruby & sapphire": { slug: "EX-Ruby-Sapphire", code: "RS", noV: true },
  "team rocket returns": { slug: "EX-Team-Rocket-Returns", code: "TRR", noV: true },
  emerald: { slug: "EX-Emerald", code: "EM", noV: true },
  "dragon frontiers": { slug: "EX-Dragon-Frontiers", code: "DF", noV: true },
  "unseen forces": { slug: "EX-Unseen-Forces", code: "UF", noV: true },
  "dragon": { slug: "EX-Dragon", code: "DR", noV: true },
  "team magma vs team aqua": { slug: "EX-Team-Magma-vs-Team-Aqua", code: "MA", noV: true },
  "hidden legends": { slug: "EX-Hidden-Legends", code: "HL", noV: true },
  "firered & leafgreen": { slug: "EX-FireRed-LeafGreen", code: "FL", noV: true },
  "deoxys": { slug: "EX-Deoxys", code: "DX", noV: true }, // ej verifierad
  "delta species": { slug: "EX-Delta-Species", code: "DS", noV: true }, // ej verifierad
  "legend maker": { slug: "EX-Legend-Maker", code: "LM", noV: true }, // ej verifierad
  "holon phantoms": { slug: "EX-Holon-Phantoms", code: "HP", noV: true }, // ej verifierad
  "crystal guardians": { slug: "EX-Crystal-Guardians", code: "CG", noV: true }, // ej verifierad
  "power keepers": { slug: "EX-Power-Keepers", code: "PK", noV: true }, // ej verifierad
  sandstorm: { slug: "EX-Sandstorm", code: "SS", noV: true },
  // E-Card-seten har vanliga kort (AQ2) och holo-kort med H-nummer (AQH2). Finns
  // båda med samma namn är holo-kortet V1 och det vanliga V2 (verifierat: Arcanine).
  aquapolis: { slug: "Aquapolis", code: "AQ", eCard: true },
  skyridge: { slug: "Skyridge", code: "SK", eCard: true }, // samma mönster antaget
};

// EX-seten heter "EX-<namn>" hos Cardmarket (verifierat: EX-Ruby-Sapphire).
// Övriga namn är antaget efter samma mönster -- rapportera om något ger fel.
const EX_ERA_SETS = new Set([
  "sandstorm", "dragon", "team magma vs team aqua", "hidden legends",
  "firered & leafgreen", "team rocket returns", "deoxys", "emerald",
  "unseen forces", "delta species", "legend maker", "holon phantoms",
  "crystal guardians", "dragon frontiers", "power keepers",
]);

// Kort som har en extra version med samma nummer på Cardmarket (stämplad m.m.)
// -> den vanliga heter -V1-. Lägg till fler här när de upptäcks ("set:nummer").
const V_OVERRIDES: Record<string, string> = {
  "scarlet & violet:17": "V1", // Tarountula
  "black & white:1": "V1", // Snivy
  "black & white:42": "V1", // Zebstrika
  "dark explorers:1": "V1", // Bulbasaur
  "plasma blast:105": "V2", // Rare Candy
  "aquapolis:150": "V3", // Nidoking
  "legendary collection:3": "V1", // Charizard (LC S1 = V2-LC3)
  "team rocket:1": "V1", // Dark Alakazam
  "sandstorm:1": "V1", // Armaldo (prerelease-promo finns)
  "dragon:100": "V1", // Charizard
  "stellar crown:1": "V1", // Venusaur ex
  "breakpoint:1": "V1", // Chikorita
  // Verifierat av Christos (omgång 2):
  "steam siege:26": "V1", // Volcanion-EX
  "steam siege:107": "V2",
  "steam siege:115": "V3",
  "flashfire:11": "V1", // Charizard-EX
  "furious fists:55": "V1", // M Lucario-EX
  "furious fists:113": "V3",
  "xy:97": "V1", // Xerneas-EX
  "xy:146": "V2",
  "guardians rising:14": "V1", // Oricorio
  "majestic dawn:20": "V1", // Glaceon Lv46
  "rising rivals:33": "V1", // Snorlax Lv37
  // Verifierat av Christos (omgång 3):
  "call of legends:95": "V1",
  "sun & moon:12": "V1",
  "guardians rising:46": "V1",
  "forbidden light:117": "V1",
  "celestial storm:8": "V1",
  "unified minds:87": "V1",
  "primal clash:55": "V1",
  "ancient origins:69": "V1",
  "breakthrough:158": "V2",
  "breakthrough:164": "V3",
  "breakpoint:26": "V1",
  "breakpoint:123": "V2",
  "breakpoint:114": "V3",
  "generations:28": "V1", // Jolteon-EX
  "fates collide:125": "V3",
  "dragons exalted:117": "V1",
  "paldea evolved:259": "V3", // Chi-Yu ex (SIR)
  "paradox rift:255": "V3", // Parasol Lady (SIR)
  "twilight masquerade:181": "V2", // Hisuian Growlithe (IR)
  "twilight masquerade:99": "V1", // Hisuian Growlithe (antaget, 181 är V2)
  "journey together:168": "V2", // Furret (IR)
  "black bolt:171": "V2", // Victini (BWR), verifierat
  "black bolt:12": "V1", // Victini (antaget)
  "journey together:119": "V1", // Furret (antaget, 168 är V2)
};
// Kort vars Cardmarket-kod avviker (Energy Ark = N275 i Neo Discovery).
const CODE_OVERRIDES: Record<string, string> = {
  "neo discovery:75": "N275",
};
// Kort som INTE har -V- på Cardmarket trots flera kort med samma namn i setet.
const NO_V = new Set<string>([
  "expedition base set:131", // Squirtle (132 verifierat av Christos, 131 antaget lika)
  "expedition base set:132",
]);
function vOverride(setName: string, number: number): string | undefined {
  return V_OVERRIDES[`${setName.trim().toLowerCase()}:${number}`];
}

const SPECIAL_CODES: Record<string, string> = { stormfront: "STF" };

const SEARCH_ONLY = new Set<string>([
  "aquapolis:95",
  "sun & moon:172",
  "nintendo black star promos:12", // Pikachu: Cardmarket har flera varianter (Pikachu-V2 m.fl.)
]);

const BASE = "https://www.cardmarket.com/en/Pokemon/Products";
const FILTERS = "language=1&minCondition=2"; // engelska, minst Near Mint

// "Lillie's Determination" -> "Lillies-Determination", "Poké Pad" -> "Poke-Pad"
export function cardmarketNameSlug(name: string): string {
  return name
    .replace(/\bGrassFirePsychicDarkness\b/gi, "GFPD") // Blend Energy GFPD
    .replace(/\bWaterLightningFightingMetal\b/gi, "WLFM") // Blend Energy WLFM
    .replace(/\bE4\b/g, "4") // "Alakazam E4 LV.X" -> Alakazam-4-LVX
    .replace(/\bLV\.?\s*(\d+)/gi, "Lv$1") // "Dialga LV.68" -> Dialga-Lv68
    .replace(/\s*δ/g, " Delta Species") // "Feraligatr δ" -> Feraligatr-Delta-Species
    .replace(/^M (?=[A-Z])/, "M") // "M Venusaur-EX" -> MVenusaur-EX (verifierat: Evolutions)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accenter
    .replace(/['’`´.]/g, "") // apostrofer och punkter försvinner (Pokégear 3.0 -> Pokegear-30)
    .replace(/[^A-Za-z0-9]+/g, "-") // allt annat blir bindestreck
    .replace(/^-+|-+$/g, "");
}

export interface CardRef {
  name: string;
  number: number;
  // Behövs för kort med internt nummer (>= 500000): originalnumret (H10, SH10,
  // RC1 ...) läses ur bildens filnamn.
  image_url?: string | null;
  // Används av sameRarity-set: V räknas bara bland kort med samma raritet.
  rarity?: string | null;
}

// "https://images.pokemontcg.io/pl4/SH10_hires.png" -> "SH10"
function originalNumberText(c: CardRef): string | null {
  if (c.number < 500000 || !c.image_url) return null;
  const m = c.image_url.match(/\/([A-Za-z]+\d+)(?:_[A-Za-z]+)?_hires\./);
  return m ? m[1] : null;
}

export interface CardmarketLink {
  url: string;
  // true = direktlänk till kortets sida, false = sökning (reservväg)
  exact: boolean;
  // Bara äldre set: sökning på setsidan som visar ALLA utgåvor
  // (reservväg om direktlänken till V1 inte finns).
  listUrl?: string;
}

// siblings = ALLA kort i samma set (med namn + nummer) -- behövs för att
// räkna ut V-siffran.
export function cardmarketLink(
  setName: string,
  card: CardRef,
  siblings: CardRef[],
  opts: { reverseHolo?: boolean } = {}
): CardmarketLink {
  const r = cardmarketLinkBase(setName, card, siblings);
  if (!opts.reverseHolo) return r;
  // Cardmarkets filter för reverse holo (verifierat: isReverseHolo=Y).
  return {
    ...r,
    url: `${r.url}&isReverseHolo=Y`,
    listUrl: r.listUrl ? `${r.listUrl}&isReverseHolo=Y` : undefined,
  };
}

function cardmarketLinkBase(
  setName: string,
  card: CardRef,
  siblings: CardRef[]
): CardmarketLink {
  // 30th Celebration: våra namn har tillägg som "Pikachu (18/30)" och
  // "Pikachu ex (day)" -- Cardmarket heter bara "Pikachu" / "Pikachu ex".
  if (setName.trim().toLowerCase() === "30th celebration") {
    const strip = (c: CardRef): CardRef => ({
      ...c,
      name: c.name.replace(/\s*\([^)]*\)\s*$/, ""),
    });
    if (strip(card).name !== card.name || siblings.some((c) => strip(c).name !== c.name)) {
      return cardmarketLinkBase("30th Celebration ", strip(card), siblings.map(strip));
    }
  }
  const origName = card.name;
  // D&P/Platinum: Cardmarket har nivån i namnet ("Charizard Lv60").
  const levels = CARDMARKET_LEVELS[setName.trim().toLowerCase()];
  if (levels) {
    const withLv = (c: CardRef): CardRef => {
      const lv = levels[originalNumberText(c) ?? String(c.number)];
      return lv && !/\bLV\.?\s*[\dX]/i.test(c.name)
        ? { ...c, name: `${c.name} Lv${lv}` }
        : c;
    };
    card = withLv(card);
    siblings = siblings.map(withLv);
  }
  // Vanliga basenergier finns i flera varianter på Cardmarket (V1, V2, V3 med
  // samma nummer; verifierat: Metal-Energy-V1/V2/V3-BLW112) men bara som ett
  // kort hos oss -> direktlänk till V1 + "Alla utgåvor" för de andra.
  // Bara Black & White är verifierat (Metal-Energy-V1/V2/V3-BLW112); i övriga set
  // saknar basenergier V-siffra (verifierat: 151, Scarlet & Violet, Neo Genesis).
  if (
    setName.trim().toLowerCase() === "black & white" &&
    /^(basic )?(grass|fire|water|lightning|psychic|fighting|darkness|metal|fairy) energy$/i.test(card.name.trim())
  ) {
    const k = setName.trim().toLowerCase();
    const cs = CARDMARKET_SETS[k];
    const ls = LEGACY_SETS[k];
    const slug =
      cs?.slug ??
      ls?.slug ??
      SET_SLUG_OVERRIDES[k] ??
      (EX_ERA_SETS.has(k) ? "EX-" : "") + cardmarketNameSlug(setName);
    const listUrl = `${BASE}/Singles/${slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`;
    const code = cs?.code ?? ls?.code;
    if (code && card.number < 500000) {
      const num = String(card.number).padStart(cs?.pad ?? (ls ? 0 : 3), "0");
      return {
        url: `${BASE}/Singles/${slug}/${cardmarketNameSlug(card.name)}-V1-${code}${num}?${FILTERS}`,
        exact: true,
        listUrl,
      };
    }
    return { url: listUrl, exact: false };
  }
  // Kort som Cardmarket delat upp i flera (Mr. Mime 95 = 95a/95b i Aquapolis)
  // -> visa listan i stället för en direktlänk som ger "invalid product".
  if (SEARCH_ONLY.has(`${setName.trim().toLowerCase()}:${card.number}`)) {
    const k = setName.trim().toLowerCase();
    const slug = CARDMARKET_SETS[k]?.slug ?? LEGACY_SETS[k]?.slug ?? cardmarketNameSlug(setName);
    return {
      url: `${BASE}/Singles/${slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`,
      exact: false,
    };
  }
  const ec = LEGACY_SETS[setName.trim().toLowerCase()];
  if (ec?.eCard) {
    const prefixed = card.number >= 500000;
    const orig = originalNumberText(card);
    const listUrl = `${BASE}/Singles/${ec.slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`;
    if (prefixed && !orig) return { url: listUrl, exact: false };
    const nm = card.name.trim().toLowerCase();
    const dup = siblings.some(
      (c) => c.name.trim().toLowerCase() === nm && c.number >= 500000 !== prefixed
    );
    const ov = prefixed ? undefined : vOverride(setName, card.number);
    const v = ov ? `-${ov}` : dup ? (prefixed ? "-V1" : "-V2") : "";
    const num = prefixed ? orig : String(card.number);
    return {
      url: `${BASE}/Singles/${ec.slug}/${cardmarketNameSlug(card.name)}${v}-${ec.code}${num}?${FILTERS}`,
      exact: true,
      listUrl,
    };
  }
  // Kort med internt nummer (>= 500000) har ett icke-numeriskt nummer i
  // originalet (H10, RC1, XY10 ...) vars Cardmarket-kod vi inte kan räkna ut
  // -> sök på namnet inom setet i stället.
  if (card.number >= 500000) {
    const k = setName.trim().toLowerCase();
    const ps = PROMO_SERIES[k];
    const origText = originalNumberText(card);
    if (ps && origText) {
      const n = parseInt(origText.replace(/\D/g, ""), 10);
      const listUrl = `${BASE}/Singles/${ps.slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`;
      const ex = PROMO_EXCEPTIONS[`${k}:${n}`];
      if (!Number.isFinite(n) || ex?.search) return { url: listUrl, exact: false };
      const code = ex?.code ?? `${ps.code}${String(n).padStart(ps.pad, "0")}`;
      const v = ex?.v ? `${ex.v}-` : "";
      return {
        url: `${BASE}/Singles/${ps.slug}/${cardmarketNameSlug(card.name)}-${v}${code}?${FILTERS}`,
        exact: true,
        listUrl,
      };
    }
    const slug =
      CARDMARKET_SETS[k]?.slug ??
      LEGACY_SETS[k]?.slug ??
      SET_SLUG_OVERRIDES[k] ??
      (EX_ERA_SETS.has(k) ? "EX-" : "") + cardmarketNameSlug(setName);
    const listUrl = `${BASE}/Singles/${slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`;
    // Kod = setkod + originalets prefix och nummer (verifierat: Arceus/Bagon-Lv15-ARSH10).
    // Specialkorten (SH3 m.fl.) i Stormfront har koden STF på Cardmarket (STFSH3),
    // medan vanliga kort har SF (verifierat av Christos).
    const code = SPECIAL_CODES[k] ?? CARDMARKET_SETS[k]?.code ?? LEGACY_SETS[k]?.code;
    const orig = originalNumberText(card);
    // Bara verifierat för D&P/Platinum (Arceus/Bagon-Lv15-ARSH10); övriga set
    // (t.ex. E-Card H1-kort) har annan kodning -> sök tills de verifierats.
    if (code && orig) {
      return {
        url: `${BASE}/Singles/${slug}/${cardmarketNameSlug(card.name)}-${code}${orig}?${FILTERS}`,
        exact: true,
        listUrl,
      };
    }
    return { url: listUrl, exact: false };
  }
  const set = CARDMARKET_SETS[setName.trim().toLowerCase()];
  if (!set) {
    // Övriga set: sök på kortnamnet INOM setets egen sida (verifierat på
    // Base-Set). Visar alla utgåvor (t.ex. Shadowless) så man väljer själv.
    const key = setName.trim().toLowerCase();
    const legacy = LEGACY_SETS[key];
    if (legacy) {
      const ov = vOverride(setName, card.number);
      const co = CODE_OVERRIDES[`${key}:${card.number}`];
      // Jungle/Fossil/Base: bara holo-kort (rare) har -V1- (1st Edition-version);
      // trainers och vanliga kort saknar V (verifierat: Poke-Ball-JU64).
      const v = ov ? `-${ov}-` : legacy.noV || ((key === "jungle" || key === "fossil") && card.rarity !== "rare") ? "-" : "-V1-";
      return {
        url: `${BASE}/Singles/${legacy.slug}/${cardmarketNameSlug(
          // Nidoran ♀/♂ heter Nidoran [F]/[M] på Cardmarket (Nidoran-F-B282).
          key === "base set 2" ? card.name.replace(/\s*♀/, " F").replace(/\s*♂/, " M") : card.name
        )}${v}${co ?? `${legacy.code}${card.number}`}?${FILTERS}`,
        exact: true,
        listUrl: `${BASE}/Singles/${legacy.slug}?searchString=${encodeURIComponent(card.name)}&${FILTERS}`,
      };
    }
    if (!key) {
      return { url: searchUrl(card.name), exact: false };
    }
    const slug =
      SET_SLUG_OVERRIDES[key] ??
      (EX_ERA_SETS.has(key) ? "EX-" : "") + cardmarketNameSlug(setName);
    return {
      url: `${BASE}/Singles/${slug}?searchString=${encodeURIComponent(card.name)}&${FILTERS}`,
      exact: false,
    };
  }

  let version = "";
  if (set.versioned) {
    const sameNameCards = siblings.filter(
      (c) =>
        c.name.trim().toLowerCase() === card.name.trim().toLowerCase() &&
        (!set.sameRarity || !c.rarity || !card.rarity || c.rarity === card.rarity)
    );
    const rarityDiffers =
      new Set(sameNameCards.map((c) => c.rarity ?? "")).size > 1;
    // Kort med bokstavsändelse (55a) ligger i databasen som specialnummer; på
    // Cardmarket kommer de direkt efter grundnumret -> sortera efter det.
    const orderKey = (c: CardRef) => {
      if (c.number < 500000) return c.number;
      const m = c.image_url?.match(/\/(\d+)[a-z]_hires/);
      return m ? Number(m[1]) + 0.5 : c.number;
    };
    const sameName = sameNameCards.map((c) => c.number).sort((a, b) => {
      const ca = sameNameCards.find((c) => c.number === a)!;
      const cb = sameNameCards.find((c) => c.number === b)!;
      return orderKey(ca) - orderKey(cb);
    });
    // Hittas kortet inte bland syskonen vet vi inte säkert -> sökning.
    if (!sameName.includes(card.number)) {
      return { url: searchUrl(`${card.name} ${set.code}`), exact: false };
    }
    if (NO_V.has(`${setName.trim().toLowerCase()}:${card.number}`)) {
      // ingen version
    } else if (set.vIfRarityDiffers) {
      // V = raritetsgrupp i nummerordning (Pikachu ex 53/54 = V1, 149/150 = V2).
      if (rarityDiffers) {
        const groups: string[] = [];
        for (const c of [...sameNameCards].sort((a, b) => a.number - b.number)) {
          const r = c.rarity ?? "";
          if (!groups.includes(r)) groups.push(r);
        }
        version = `V${groups.indexOf(card.rarity ?? "") + 1}-`;
      }
    } else if (vOverride(setName, card.number)) {
      version = `${vOverride(setName, card.number)}-`;
    } else if (
      set.rankIfFullArt &&
      sameName.length > 1 &&
      sameNameCards.some((c) => c.rarity === "ultra_rare")
    ) {
      version = `V${sameName.indexOf(card.number) + 1}-`;
    } else if (set.rankIfRarityDiffers && rarityDiffers) {
      version = `V${sameName.indexOf(card.number) + 1}-`;
    } else if (sameName.length > 1 && (set.rankV || /\bLEGEND\b/.test(card.name))) version = `V${sameName.indexOf(card.number) + 1}-`;
  }

  const num = String(card.number).padStart(set.pad ?? 3, "0");
  const slug = `${cardmarketNameSlug(card.name)}-${version}${set.code}${num}`;
  return {
    url: `${BASE}/Singles/${set.slug}/${slug}?${FILTERS}`,
    exact: true,
    // Alla utgåvor-länk för alla set: Cardmarket har ibland extra versioner
    // (stämplade/Prerelease) som ger V-siffror vi inte kan räkna ut.
    listUrl: `${BASE}/Singles/${set.slug}?searchString=${encodeURIComponent(origName)}&${FILTERS}`,
  };
}

function searchUrl(query: string): string {
  return `${BASE}/Search?searchString=${encodeURIComponent(query)}&${FILTERS}`;
}
