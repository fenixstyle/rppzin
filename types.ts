
export interface Position {
  x: number;
  z: number;
}

export interface City {
  id: string;
  name: string;
  description: string;
  position: Position;
  color: string;
  biome: 'forest' | 'desert' | 'snow' | 'plains';
}

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface Item {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'potion' | 'material';
  value: number;
  description: string;
  power?: number;
  rarity: ItemRarity;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  rewardGold: number;
  rewardXp: number;
  difficulty: string;
  isCompleted: boolean;
}

export type PlayerRace = 'human' | 'elf' | 'dwarf' | 'orc';
export type PlayerClass = 'warrior' | 'mage' | 'rogue';

export interface Skill {
  id: string;
  name: string;
  description: string;
  damageMultiplier: number; // Multiplica o dano base (força/int)
  cooldown: number; // Tempo total em segundos
  currentCooldown: number; // Tempo atual restante
  range: number;
  vfxColor: string;
  icon: string; // Identificador para ícone
}

export interface PlayerStats {
  name: string;
  race: PlayerRace;
  class: PlayerClass;
  level: number;
  xp: number;
  maxXp: number;
  hp: number;
  maxHp: number;
  gold: number;
  strength: number;
  agility: number;
  intelligence: number;
  equippedItemId: string | null;
  skills: Skill[];
}

export interface Enemy {
  id: string;
  type: 'wolf' | 'bandit' | 'skeleton' | 'scorpion' | 'yeti';
  name: string;
  hp: number;
  maxHp: number;
  position: Position;
  damage: number;
  xpReward: number;
  biome: string;
}

export interface GameState {
  playerPos: Position;
  isMoving: boolean;
  currentCity: City | null;
  activeQuest: Quest | null;
  inventory: Item[];
  stats: PlayerStats;
  enemies: Enemy[];
  viewMode: 'world' | 'city_dialog' | 'inventory' | 'character';
  scene: 'overworld' | 'city';
}
