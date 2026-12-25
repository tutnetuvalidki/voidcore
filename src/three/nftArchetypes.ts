import type { NftGiftDefinition, NftGiftIconKey, NftTheme } from '../data/nftGifts';

export type Nft3DArchetype =
  | 'core-monolith'
  | 'terminal-deck'
  | 'hex-monolith'
  | 'pulse-visor'
  | 'shield-emblem'
  | 'cpu-node'
  | 'cipher-key'
  | 'orbital-glyph'
  | 'voltage-bolt'
  | 'crystal-prism'
  | 'binary-lotus'
  | 'void-eclipse'
  | 'ember-flame'
  | 'royal-crown'
  | 'apex-star'
  | 'chess-king'
  | 'crossed-swords'
  | 'chess-rook'
  | 'blitz-shield'
  | 'opening-compass'
  | 'code-brackets'
  | 'database-stack'
  | 'shader-layers'
  | 'daemon-bot'
  | 'voxel-pickaxe'
  | 'voxel-emerald'
  | 'voxel-redstone'
  | 'nether-portal'
  | 'orbital-rocket'
  | 'signal-beacon'
  | 'quantum-die';

export const EXACT_NFT_ARCHETYPES: Record<string, Nft3DArchetype> = {
  // Voidcore 15 launch gifts
  'vc-obsidian-core': 'core-monolith',
  'vc-ghost-terminal': 'terminal-deck',
  'vc-hex-monolith': 'hex-monolith',
  'vc-pulse-visor': 'pulse-visor',
  'vc-binary-shield': 'shield-emblem',
  'vc-phantom-node': 'cpu-node',
  'vc-zero-day-key': 'cipher-key',
  'vc-astral-byte': 'orbital-glyph',
  'vc-voltage-core': 'voltage-bolt',
  'vc-cipher-prism': 'crystal-prism',
  'vc-binary-lotus': 'binary-lotus',
  'vc-neon-eclipse': 'void-eclipse',
  'vc-ember-shard': 'ember-flame',
  'vc-kernel-crown': 'royal-crown',
  'vc-crimson-apex': 'apex-star',

  // Chess themed
  'ch-obsidian-king': 'chess-king',
  'ch-crimson-queen': 'crossed-swords',
  'ch-endgame-rook': 'chess-rook',
  'ch-blitz-shield': 'blitz-shield',
  'ch-opening-compass': 'opening-compass',

  // Software themed
  'sw-root-kernel': 'code-brackets',
  'sw-database-vault': 'database-stack',
  'sw-shader-stack': 'shader-layers',
  'sw-automaton-bot': 'daemon-bot',

  // Minecraft themed
  'mc-diamond-pick': 'voxel-pickaxe',
  'mc-voxel-block': 'voxel-emerald',
  'mc-redstone-spark': 'voxel-redstone',
  'mc-nether-ember': 'nether-portal',

  // Other themed
  'ot-orbital-rocket': 'orbital-rocket',
  'ot-signal-tower': 'signal-beacon',
  'ot-quantum-die': 'quantum-die',
};

const ICON_FALLBACK_MAP: Record<NftGiftIconKey, Nft3DArchetype> = {
  Hexagon: 'core-monolith',
  Flame: 'ember-flame',
  Terminal: 'terminal-deck',
  KeyRound: 'cipher-key',
  Crown: 'royal-crown',
  Cpu: 'cpu-node',
  Flower2: 'binary-lotus',
  MoonStar: 'void-eclipse',
  Box: 'hex-monolith',
  Gem: 'crystal-prism',
  Eye: 'pulse-visor',
  Sparkles: 'apex-star',
  Zap: 'voltage-bolt',
  Orbit: 'orbital-glyph',
  Shield: 'shield-emblem',
  Swords: 'crossed-swords',
  Castle: 'chess-rook',
  Code2: 'code-brackets',
  Database: 'database-stack',
  Pickaxe: 'voxel-pickaxe',
  Blocks: 'voxel-emerald',
  Rocket: 'orbital-rocket',
  Radio: 'signal-beacon',
  Dices: 'quantum-die',
  Bot: 'daemon-bot',
  Layers: 'shader-layers',
  Compass: 'opening-compass',
};

export interface ArchetypeInput {
  id: string;
  name?: string;
  description?: string;
  theme?: NftTheme;
  iconKey: NftGiftIconKey;
}

/**
 * Pure resolver mapping any built-in or community NFT definition to its bespoke 3D archetype.
 * Checks exact catalog ID first, then parses name/description keywords, then theme/icon fallbacks.
 */
export function resolveNft3DArchetype(gift: ArchetypeInput | NftGiftDefinition): Nft3DArchetype {
  const exact = EXACT_NFT_ARCHETYPES[gift.id];
  if (exact) return exact;

  const text = `${gift.name || ''} ${gift.description || ''}`.toLowerCase();

  if (/\bpickaxe\b|кирк|წერაქვ/i.test(text)) return 'voxel-pickaxe';
  if (/\bportal\b|портал|პორტალ/i.test(text)) return 'nether-portal';
  if (/\bredstone\b|редстоун|რედსტოუნ/i.test(text)) return 'voxel-redstone';
  if (/\b(emerald|minecraft|voxel|cube block)\b|изумруд|майнкрафт|ბლოკ/i.test(text)) return 'voxel-emerald';
  if (/\b(king|monarch)\b|король|королев|მეფე/i.test(text)) return 'chess-king';
  if (/\b(rook|castle|tower|fortress)\b|ладья|башн|крепост|ეტლი/i.test(text)) return 'chess-rook';
  if (/\b(sword|blade|gambit)\b|меч|клинк|гамбит|ხმალი/i.test(text)) return 'crossed-swords';
  if (/\b(compass|64 square)\b|компас|дебют|კომპასი/i.test(text)) return 'opening-compass';
  if (/\b(rocket|booster|space)\b|ракет|космос|ორბიტ/i.test(text)) return 'orbital-rocket';
  if (/\b(radio|beacon|antenna|signal)\b|радио|маяк|შუქურა/i.test(text)) return 'signal-beacon';
  if (/\b(die|dice|probability)\b|кубик|კამათ/i.test(text)) return 'quantum-die';
  if (/\b(database|shard|sql)\b|баз[аы]|шард|ბაზ/i.test(text)) return 'database-stack';
  if (/\b(terminal|cli|shell)\b|терминал|команд/i.test(text)) return 'terminal-deck';
  if (/\b(robot|bot|daemon)\b|робот|демон|бот/i.test(text)) return 'daemon-bot';
  if (/\b(shader|layer)\b|шейдер|слой/i.test(text)) return 'shader-layers';
  if (/\b(compiler|code|script)\b|компил|код/i.test(text)) return 'code-brackets';
  if (/\bcrown\b|корон|გვირგვინ/i.test(text)) return 'royal-crown';
  if (/\b(flame|fire|ember)\b|плам|огон|осколок|ალ/i.test(text)) return 'ember-flame';
  if (/\b(eclipse|moon|night)\b|затмен|лун|ноч/i.test(text)) return 'void-eclipse';
  if (/\b(lotus|flower)\b|лотос|цвет/i.test(text)) return 'binary-lotus';
  if (/\b(key|zero-day)\b|ключ|გასაღებ/i.test(text)) return 'cipher-key';
  if (/\bshield\b|защит|щит|ფარი/i.test(text)) return 'shield-emblem';
  if (/\b(lightning|spark|volt)\b|молн|разряд|импульс/i.test(text)) return 'voltage-bolt';
  if (/\b(visor|eye)\b|визор|глаз/i.test(text)) return 'pulse-visor';

  if (gift.theme === 'Chess' && gift.iconKey === 'Crown') return 'chess-king';
  if (gift.theme === 'Chess' && gift.iconKey === 'Shield') return 'blitz-shield';

  return ICON_FALLBACK_MAP[gift.iconKey] || 'core-monolith';
}

export function getNftArchetypeCacheKey(gift: {
  id: string;
  accentHex: string;
  iconKey: NftGiftIconKey;
  rarity: string;
  name?: string;
  description?: string;
  theme?: NftTheme;
}): string {
  const arch = resolveNft3DArchetype(gift);
  return `${arch}|${gift.accentHex.toLowerCase()}|${gift.rarity}`;
}
