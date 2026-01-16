
import { City, Item, ItemRarity, PlayerRace, PlayerClass, Enemy, Skill } from './types';

export const WORLD_SIZE = 500; 

export const RARITY_COLORS: Record<ItemRarity, string> = {
  common: '#94a3b8',   // Slate-400
  rare: '#3b82f6',     // Blue-500
  epic: '#a855f7',     // Purple-500
  legendary: '#eab308' // Yellow-500
};

export const CITIES: City[] = [
  { 
    id: 'c1', 
    name: 'Valória', 
    description: 'A capital dourada dos cavaleiros nas planícies centrais.', 
    position: { x: 0, z: 0 }, 
    color: '#FFD700', 
    biome: 'plains' 
  },
  { 
    id: 'c2', 
    name: 'Umbra', 
    description: 'Uma cidade misteriosa escondida na floresta profunda.', 
    position: { x: 250, z: 180 }, 
    color: '#8A2BE2', 
    biome: 'forest' 
  },
  { 
    id: 'c3', 
    name: 'Arenito', 
    description: 'Um posto comercial isolado no deserto escaldante do oeste.', 
    position: { x: -300, z: 120 }, 
    color: '#FF4500', 
    biome: 'desert' 
  },
  { 
    id: 'c4', 
    name: 'Pico Gélido', 
    description: 'Fortaleza antiga nas montanhas congeladas do norte.', 
    position: { x: -150, z: -350 }, 
    color: '#00FFFF', 
    biome: 'snow' 
  }
];

// Definição das estradas conectando as cidades (IDs)
export const ROUTES: { from: string; to: string }[] = [
    { from: 'c1', to: 'c2' }, // Valoria -> Umbra
    { from: 'c1', to: 'c3' }, // Valoria -> Arenito
    { from: 'c3', to: 'c4' }, // Arenito -> Pico
    { from: 'c2', to: 'c4' }, // Umbra -> Pico (Caminho longo)
];

export const RACES: Record<PlayerRace, { name: string; bonus: string; color: string; scale: [number, number, number] }> = {
    human: { name: 'Humano', bonus: '+1 Todos Atributos', color: '#fca5a5', scale: [1, 1, 1] },
    elf: { name: 'Elfo', bonus: '+3 Agilidade', color: '#fecaca', scale: [0.9, 1.1, 0.9] }, 
    dwarf: { name: 'Anão', bonus: '+3 Força', color: '#fdba74', scale: [1.2, 0.8, 1.2] }, 
    orc: { name: 'Orc', bonus: '+5 Vida', color: '#86efac', scale: [1.1, 1.1, 1.1] } 
};

export const CLASSES: Record<PlayerClass, { name: string; desc: string; color: string }> = {
    warrior: { name: 'Guerreiro', desc: 'Mestre em combate corpo a corpo.', color: '#1e293b' },
    mage: { name: 'Mago', desc: 'Controlador das energias arcanas.', color: '#4c1d95' },
    rogue: { name: 'Ladino', desc: 'Rápido e letal nas sombras.', color: '#3f6212' }
};

export const SKILLS_BY_CLASS: Record<PlayerClass, Skill[]> = {
  warrior: [
    { id: 'basic_atk', name: 'Ataque Básico', description: 'Golpe normal.', damageMultiplier: 1.0, cooldown: 0.5, currentCooldown: 0, range: 3, vfxColor: '#ffffff', icon: 'sword' },
    { id: 'whirlwind', name: 'Golpe Giratório', description: 'Gira causando dano massivo.', damageMultiplier: 2.5, cooldown: 5, currentCooldown: 0, range: 4, vfxColor: '#ef4444', icon: 'tornado' }
  ],
  mage: [
    { id: 'basic_atk', name: 'Disparo Arcano', description: 'Pequeno projétil mágico.', damageMultiplier: 0.8, cooldown: 0.5, currentCooldown: 0, range: 10, vfxColor: '#60a5fa', icon: 'wand' },
    { id: 'fireball', name: 'Bola de Fogo', description: 'Explosão de chamas.', damageMultiplier: 3.0, cooldown: 6, currentCooldown: 0, range: 12, vfxColor: '#f97316', icon: 'fire' }
  ],
  rogue: [
    { id: 'basic_atk', name: 'Punhalada', description: 'Golpe rápido.', damageMultiplier: 0.9, cooldown: 0.4, currentCooldown: 0, range: 3, vfxColor: '#a3a3a3', icon: 'dagger' },
    { id: 'shadow_strike', name: 'Ataque Sombrio', description: 'Dano crítico garantido.', damageMultiplier: 2.2, cooldown: 4, currentCooldown: 0, range: 3, vfxColor: '#7e22ce', icon: 'skull' }
  ]
};

export const ENEMY_TYPES: Record<string, Omit<Enemy, 'id' | 'position'>> = {
  wolf: { type: 'wolf', name: 'Lobo Selvagem', hp: 30, maxHp: 30, damage: 5, xpReward: 10, biome: 'forest' },
  bandit: { type: 'bandit', name: 'Bandido', hp: 50, maxHp: 50, damage: 8, xpReward: 20, biome: 'plains' },
  scorpion: { type: 'scorpion', name: 'Escorpião Gigante', hp: 40, maxHp: 40, damage: 12, xpReward: 15, biome: 'desert' },
  yeti: { type: 'yeti', name: 'Yeti Jovem', hp: 80, maxHp: 80, damage: 15, xpReward: 40, biome: 'snow' },
  skeleton: { type: 'skeleton', name: 'Guerreiro Esqueleto', hp: 25, maxHp: 25, damage: 6, xpReward: 12, biome: 'any' }
};

export const STARTING_ITEMS: Item[] = [
  { id: 'i1', name: 'Espada Enferrujada', type: 'weapon', value: 10, description: 'Velha, mas afiada.', power: 2, rarity: 'common' },
  { id: 'i2', name: 'Poção de Vida', type: 'potion', value: 5, description: 'Cura 20 HP.', power: 20, rarity: 'common' },
];

export const DROP_ITEMS: Item[] = [
  { id: 'd1', name: 'Presa de Lobo', type: 'material', value: 15, description: 'Material comum de crafting.', rarity: 'common' },
  { id: 'd2', name: 'Pele de Urso', type: 'material', value: 40, description: 'Resistente e quente.', rarity: 'rare' },
  { id: 'd3', name: 'Lâmina do Bandido', type: 'weapon', value: 80, description: 'Arma roubada de mercadores.', power: 5, rarity: 'rare' },
  { id: 'd4', name: 'Escama de Dragão', type: 'material', value: 500, description: 'Item lendário, brilha no escuro.', rarity: 'legendary' },
  { id: 'd5', name: 'Cajado do Vazio', type: 'weapon', value: 300, description: 'Vibra com energia sombria.', power: 12, rarity: 'epic' },
  { id: 'd6', name: 'Espada de Mithril', type: 'weapon', value: 250, description: 'Leve como pena, dura como diamante.', power: 10, rarity: 'epic' },
];
