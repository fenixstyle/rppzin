
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameScene } from './components/World/GameScene';
import { Interface } from './components/UI/Interface';
import { Minimap } from './components/UI/Minimap';
import { MainMenu } from './components/UI/MainMenu';
import { GameState, City, Position, Quest, PlayerStats, Item, PlayerRace, PlayerClass, Enemy, Skill } from './types';
import { STARTING_ITEMS, DROP_ITEMS, RACES, CLASSES, ENEMY_TYPES, WORLD_SIZE, CITIES, SKILLS_BY_CLASS } from './constants';
import { generateQuestForCity } from './services/geminiService';

const App: React.FC = () => {
  const [gameStatus, setGameStatus] = useState<'menu' | 'playing'>('menu');
  const [scene, setScene] = useState<'overworld' | 'city'>('overworld');
  const [playerPos, setPlayerPos] = useState<Position>({ x: 0, z: 0 });
  const [savedOverworldPos, setSavedOverworldPos] = useState<Position>({ x: 0, z: 0 });
  
  // Mobile Input State
  const [mobileInput, setMobileInput] = useState({ up: false, down: false, left: false, right: false });

  const [currentCity, setCurrentCity] = useState<City | null>(null);
  const [interactionTarget, setInteractionTarget] = useState<City | null>(null);
  const [viewMode, setViewMode] = useState<GameState['viewMode']>('world');
  
  const [inventory, setInventory] = useState<Item[]>([...STARTING_ITEMS]);
  const [activeQuest, setActiveQuest] = useState<Quest | null>(null);
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  
  const [stats, setStats] = useState<PlayerStats>({
    name: 'Aventureiro',
    race: 'human',
    class: 'warrior',
    level: 1,
    xp: 0,
    maxXp: 100,
    hp: 100,
    maxHp: 100,
    gold: 50,
    strength: 5,
    agility: 5,
    intelligence: 5,
    equippedItemId: null,
    skills: []
  });

  const equippedItem = useMemo(() => inventory.find(i => i.id === stats.equippedItemId) || null, [inventory, stats.equippedItemId]);

  // Skill Cooldown Loop
  useEffect(() => {
    if (gameStatus !== 'playing') return;
    const interval = setInterval(() => {
        setStats(prev => ({
            ...prev,
            skills: prev.skills.map(s => ({
                ...s,
                currentCooldown: Math.max(0, s.currentCooldown - 0.1)
            }))
        }));
    }, 100);
    return () => clearInterval(interval);
  }, [gameStatus]);

  // Find Target Enemy logic
  // Priority: 1. Manually Selected Target (if alive/close), 2. Closest Enemy
  const targetEnemy = useMemo(() => {
    if (scene !== 'overworld') return null;
    
    // Check if selected target is valid
    if (selectedTargetId) {
        const selected = enemies.find(e => e.id === selectedTargetId);
        if (selected && selected.hp > 0) {
            const dist = Math.sqrt((selected.position.x - playerPos.x)**2 + (selected.position.z - playerPos.z)**2);
            if (dist < 40) return selected; // Keep target if within reasonably far range (magic range)
        }
    }

    // Auto-target closest if no manual selection
    let closest: Enemy | null = null;
    let minDist = 15; // Auto-target range
    for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        const dist = Math.sqrt((enemy.position.x - playerPos.x)**2 + (enemy.position.z - playerPos.z)**2);
        if (dist < minDist) {
            minDist = dist;
            closest = enemy;
        }
    }
    return closest;
  }, [playerPos, enemies, scene, selectedTargetId]);

  // Generate Enemies - Populating Map
  const spawnEnemies = useCallback(() => {
     const newEnemies: Enemy[] = [];
     const count = 80; // Increased population
     for(let i=0; i<count; i++) {
        // Spawn anywhere but keep away from absolute center (starting zone safe-ish)
        let x = 0, z = 0;
        do {
            x = (Math.random() - 0.5) * WORLD_SIZE * 1.8;
            z = (Math.random() - 0.5) * WORLD_SIZE * 1.8;
        } while (Math.sqrt(x*x + z*z) < 25);

        // Determine Biome based on nearest city
        let closestCity = CITIES[0];
        let minDst = Infinity;
        for(const city of CITIES) {
           const dst = Math.sqrt((city.position.x - x)**2 + (city.position.z - z)**2);
           if(dst < minDst) { minDst = dst; closestCity = city; }
        }

        let typeKey = 'bandit';
        // Randomize based on biome
        const rand = Math.random();
        if (closestCity.biome === 'forest') {
            typeKey = rand > 0.6 ? 'wolf' : (rand > 0.3 ? 'bandit' : 'skeleton');
        } else if (closestCity.biome === 'desert') {
             typeKey = rand > 0.4 ? 'scorpion' : 'skeleton';
        } else if (closestCity.biome === 'snow') {
             typeKey = rand > 0.5 ? 'yeti' : 'wolf';
        } else if (closestCity.biome === 'plains') {
             typeKey = rand > 0.5 ? 'bandit' : 'skeleton';
        }

        const template = ENEMY_TYPES[typeKey];
        newEnemies.push({
            id: `enemy-${i}-${Date.now()}`,
            ...template,
            position: { x, z }
        } as Enemy);
     }
     setEnemies(newEnemies);
  }, []);

  const handleStartGame = (race: PlayerRace, cls: PlayerClass, startCity: City, name: string) => {
    let str = 5, agi = 5, int = 5, hp = 100;
    if (cls === 'warrior') { str += 3; hp += 20; }
    if (cls === 'rogue') { agi += 3; }
    if (cls === 'mage') { int += 3; }
    if (race === 'orc') { hp += 30; str += 2; }
    if (race === 'elf') { agi += 2; int += 1; }
    if (race === 'dwarf') { str += 2; hp += 10; }
    if (race === 'human') { str += 1; agi += 1; int += 1; }

    setStats({
        name,
        race,
        class: cls,
        level: 1,
        xp: 0,
        maxXp: 100,
        hp,
        maxHp: hp,
        gold: 100,
        strength: str,
        agility: agi,
        intelligence: int,
        equippedItemId: STARTING_ITEMS[0].id,
        skills: SKILLS_BY_CLASS[cls]
    });
    setPlayerPos(startCity.position);
    setGameStatus('playing');
    spawnEnemies();
  };

  const handleSaveGame = () => {
     const save = { stats, inventory, activeQuest, playerPos, scene, currentCity: currentCity?.id || null };
     localStorage.setItem('aetheria_save', JSON.stringify(save));
     alert('Jogo Salvo!');
  };

  const handleReturnToMenu = () => {
    setGameStatus('menu');
  };

  // Combat Logic
  const handleAttackEnemy = (enemyId: string, skill: Skill) => {
    const enemy = enemies.find(e => e.id === enemyId);
    if (!enemy) return;

    // Mark enemy as target when attacking
    setSelectedTargetId(enemyId);

    // Put skill on cooldown
    setStats(prev => ({
        ...prev,
        skills: prev.skills.map(s => s.id === skill.id ? { ...s, currentCooldown: s.cooldown } : s)
    }));

    // Damage Calculation
    let baseStat = stats.strength;
    if (stats.class === 'rogue') baseStat = stats.agility;
    if (stats.class === 'mage') baseStat = stats.intelligence;

    let dmg = (baseStat + (equippedItem?.power || 0)) * skill.damageMultiplier;
    
    // Crit chance
    const critChance = 0.1 + (stats.agility * 0.01);
    const isCrit = Math.random() < critChance;
    if (isCrit) dmg *= 2.0;

    dmg = Math.floor(dmg);

    // Update Enemy
    const updatedEnemies = enemies.map(e => {
        if (e.id === enemyId) {
            return { ...e, hp: e.hp - dmg };
        }
        return e;
    }).filter(e => e.hp > 0);

    if (updatedEnemies.length < enemies.length) {
        // Enemy Died
        const enemy = enemies.find(e => e.id === enemyId)!;
        setStats(prev => {
            let newXp = prev.xp + enemy.xpReward;
            let newLvl = prev.level;
            let newMax = prev.maxXp;
            if(newXp >= prev.maxXp) { newLvl++; newXp = 0; newMax = Math.floor(prev.maxXp * 1.5); }
            return { ...prev, xp: newXp, level: newLvl, maxXp: newMax, gold: prev.gold + Math.floor(Math.random() * 10) };
        });
        
        // Clear target if dead
        if (selectedTargetId === enemyId) setSelectedTargetId(null);
        
        if (Math.random() > 0.7) {
             const drop = DROP_ITEMS[Math.floor(Math.random() * DROP_ITEMS.length)];
             setInventory(prev => [...prev, { ...drop, id: `loot-${Date.now()}` }]);
        }
    }
    setEnemies(updatedEnemies);
  };

  // AI Logic: Chase and Flee
  useEffect(() => {
    if (gameStatus !== 'playing' || scene !== 'overworld') return;
    const interval = setInterval(() => {
        setEnemies(prev => prev.map(e => {
            if (e.hp <= 0) return e;

            const dist = Math.sqrt((playerPos.x - e.position.x)**2 + (playerPos.z - e.position.z)**2);
            
            // AI Configuration
            const isLowHp = e.hp < (e.maxHp * 0.3); // Flee if below 30% HP
            const detectionRange = 18;
            const stopDistance = 1.2;
            const speed = isLowHp ? 0.15 : 0.08; // Flee faster than chase

            if (dist < detectionRange) {
                 let dx = playerPos.x - e.position.x;
                 let dz = playerPos.z - e.position.z;
                 
                 // Normalize vector
                 const len = Math.sqrt(dx*dx + dz*dz);
                 if (len > 0) {
                     dx /= len;
                     dz /= len;
                 }

                 if (isLowHp) {
                     // FLEE BEHAVIOR: Move AWAY from player
                     return {
                        ...e,
                        position: {
                            x: e.position.x - dx * speed,
                            z: e.position.z - dz * speed
                        }
                     };
                 } else if (dist > stopDistance) {
                     // CHASE BEHAVIOR: Move TOWARDS player
                     return {
                        ...e,
                        position: {
                            x: e.position.x + dx * speed,
                            z: e.position.z + dz * speed
                        }
                     };
                 }
            }
            return e;
        }));
    }, 50); // Faster update rate for smoother movement
    return () => clearInterval(interval);
  }, [playerPos, gameStatus, scene]);

  const handleZoneChange = useCallback((target: City | null) => {
    if (scene === 'overworld') {
        setCurrentCity(target); 
        setInteractionTarget(target); 
    } else {
        if (!target) setInteractionTarget({ id: 'exit_zone', name: 'Sair da Cidade', description: '', position: {x:0,z:0}, color: '', biome: 'plains' });
        else if (target.id === 'npc_interaction') setInteractionTarget(target);
        else setInteractionTarget(null);
    }
  }, [scene]);

  const handleEquipItem = (item: Item) => {
    if (item.type !== 'weapon') return;
    setStats(prev => ({ ...prev, equippedItemId: item.id }));
  };

  const handleInteraction = useCallback(() => {
    if (viewMode !== 'world' || gameStatus !== 'playing') return;
    if (scene === 'overworld' && interactionTarget) {
        setSavedOverworldPos(playerPos);
        setScene('city');
        setPlayerPos({ x: 0, z: 12 });
        setInteractionTarget(null);
    } else if (scene === 'city') {
            if (interactionTarget?.id === 'npc_interaction') setViewMode('city_dialog');
            else if (interactionTarget?.id === 'exit_zone') {
                setScene('overworld');
                setSavedOverworldPos(prev => {
                    const offset = 12; 
                    return { x: prev.x, z: prev.z + (prev.z > 0 ? offset : -offset) }; 
                }); 
                setPlayerPos({ x: savedOverworldPos.x, z: savedOverworldPos.z + 5 });
                setInteractionTarget(null);
            }
    }
  }, [scene, interactionTarget, playerPos, savedOverworldPos, viewMode, gameStatus]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (viewMode !== 'world') { if (e.code === 'Escape') setViewMode('world'); return; }
        if (e.code === 'KeyE' || e.code === 'KeyB') handleInteraction();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleInteraction, viewMode]);

  const handleAcceptQuest = async () => {
    if (!currentCity) return;
    const newQuest = await generateQuestForCity(currentCity, stats);
    if (newQuest) { setActiveQuest(newQuest); setViewMode('world'); }
  };

  const handleCompleteQuest = () => {
    if (!activeQuest) return;
    if (Math.random() > 0.5) {
        const randomItem = DROP_ITEMS[Math.floor(Math.random() * DROP_ITEMS.length)];
        setInventory(prev => [...prev, { ...randomItem, id: `drop-${Date.now()}` }]);
    }
    setStats(prev => {
        let newXp = prev.xp + activeQuest.rewardXp;
        let newLvl = prev.level;
        let newMaxXp = prev.maxXp;
        if (newXp >= prev.maxXp) {
            newLvl++; newXp = newXp - prev.maxXp; newMaxXp = Math.floor(prev.maxXp * 1.5);
            return { ...prev, gold: prev.gold + activeQuest.rewardGold, xp: newXp, level: newLvl, maxXp: newMaxXp, hp: prev.maxHp + 20, maxHp: prev.maxHp + 20, strength: prev.strength + 2, agility: prev.agility + 2, intelligence: prev.intelligence + 2 };
        }
        return { ...prev, gold: prev.gold + activeQuest.rewardGold, xp: newXp };
    });
    setActiveQuest(null);
  };

  useEffect(() => {
    if (activeQuest && !activeQuest.isCompleted && viewMode === 'world') {
        const timer = setTimeout(() => { setActiveQuest({ ...activeQuest, isCompleted: true }); }, 10000);
        return () => clearTimeout(timer);
    }
  }, [activeQuest, viewMode]);

  const gameState: GameState = {
    playerPos, isMoving: false, currentCity: interactionTarget, activeQuest, inventory, stats, enemies, viewMode, scene
  };

  if (gameStatus === 'menu') return <MainMenu onStartGame={handleStartGame} />;

  return (
    <div className="w-full h-screen relative bg-black select-none touch-none overflow-hidden">
      <div className="absolute inset-0 z-0">
        <GameScene 
            playerPos={playerPos} setPlayerPos={setPlayerPos} onEnterCityZone={handleZoneChange}
            isViewActive={viewMode === 'world'} equippedItem={equippedItem} sceneMode={scene}
            currentCity={currentCity} playerStats={stats} enemies={enemies} onAttackEnemy={handleAttackEnemy}
            mobileInput={mobileInput}
            targetEnemyId={selectedTargetId}
        />
      </div>
      <div className="absolute inset-0 z-10 pointer-events-none">
        <Interface 
            gameState={gameState} onToggleView={setViewMode} onAcceptQuest={handleAcceptQuest}
            onCompleteQuest={handleCompleteQuest} onCloseDialog={() => setViewMode('world')}
            onEquipItem={handleEquipItem} onInteraction={handleInteraction}
            onSaveGame={handleSaveGame} onReturnToMenu={handleReturnToMenu}
            targetEnemy={targetEnemy}
            setMobileInput={setMobileInput}
            onAttack={handleAttackEnemy}
        />
        {scene === 'overworld' && <Minimap playerPos={playerPos} enemies={enemies} />}
      </div>
    </div>
  );
};
export default App;
