
import React, { useMemo } from 'react';
import { GameState, Item, ItemRarity, Enemy, Skill } from '../../types';
import { RARITY_COLORS, CITIES, CLASSES, RACES } from '../../constants';
import { Backpack, User, Sword, Heart, Coins, Star, X, Shield, Sparkles, Map, Navigation, Save, LogOut, Skull, Zap, Flame, Tornado, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Hand } from 'lucide-react';

interface InterfaceProps {
  gameState: GameState;
  onToggleView: (view: GameState['viewMode']) => void;
  onAcceptQuest: () => void;
  onCompleteQuest: () => void;
  onCloseDialog: () => void;
  onEquipItem: (item: Item) => void;
  onInteraction: () => void;
  onSaveGame: () => void;
  onReturnToMenu: () => void;
  targetEnemy: Enemy | null;
  setMobileInput: (input: any) => void;
  onAttack: (id: string, skill: Skill) => void;
}

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
    <div className="bg-slate-900 border-2 border-slate-600 rounded-xl shadow-2xl w-full max-w-2xl text-white relative overflow-hidden flex flex-col max-h-[85vh]">
      <div className="bg-slate-950 p-3 md:p-4 flex justify-between items-center border-b border-slate-700 shrink-0">
        <h2 className="text-xl md:text-2xl font-bold text-yellow-500 font-serif flex items-center gap-2">
          <Sparkles size={18} className="md:w-5 md:h-5" />
          {title}
        </h2>
        <button 
          onClick={onClose} 
          className="bg-slate-800 p-1 md:p-2 rounded-full hover:bg-red-500/20 hover:text-red-400 transition-all"
        >
          <X size={20} className="md:w-6 md:h-6" />
        </button>
      </div>
      <div className="p-4 md:p-6 overflow-y-auto custom-scrollbar grow">
        {children}
      </div>
    </div>
  </div>
);

// Componente Bússola
const Compass: React.FC<{ playerPos: { x: number; z: number } }> = ({ playerPos }) => {
  const nearestCityInfo = useMemo(() => {
    let nearest = CITIES[0];
    let minDist = Infinity;
    for (const city of CITIES) {
      const dist = Math.sqrt(Math.pow(city.position.x - playerPos.x, 2) + Math.pow(city.position.z - playerPos.z, 2));
      if (dist < minDist) { minDist = dist; nearest = city; }
    }
    const dx = nearest.position.x - playerPos.x;
    const dz = nearest.position.z - playerPos.z;
    let direction = '';
    if (Math.abs(dz) > Math.abs(dx)) direction = dz < 0 ? 'Norte ⬆️' : 'Sul ⬇️';
    else direction = dx < 0 ? 'Oeste ⬅️' : 'Leste ➡️';
    return { city: nearest, dist: Math.round(minDist), direction };
  }, [playerPos]);

  if (nearestCityInfo.dist < 20) return null; 

  return (
    <div className="absolute top-20 md:top-24 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-md px-3 py-1 md:px-4 md:py-2 rounded-full border border-white/20 text-white flex items-center gap-2 md:gap-3 shadow-lg pointer-events-auto">
        <Navigation size={14} className="text-yellow-400 animate-pulse hidden md:block" />
        <div className="flex flex-col items-center">
             <span className="text-[8px] md:text-xs text-slate-300 uppercase tracking-wider font-bold">Cidade Próxima</span>
             <span className="font-serif font-bold text-yellow-200 text-xs md:text-base">
                {nearestCityInfo.city.name} <span className="text-white mx-1">•</span> {nearestCityInfo.dist}m <span className="text-[10px] md:text-xs ml-1 opacity-80">{nearestCityInfo.direction}</span>
             </span>
        </div>
    </div>
  );
};

export const Interface: React.FC<InterfaceProps> = ({ 
  gameState, onToggleView, onAcceptQuest, onCompleteQuest, onEquipItem, onInteraction, onSaveGame, onReturnToMenu, targetEnemy, setMobileInput, onAttack
}) => {
  const { stats, inventory, activeQuest, currentCity, viewMode, scene, playerPos } = gameState;

  const SkillIcon = ({ icon }: { icon: string }) => {
      switch(icon) {
          case 'sword': return <Sword size={24} />;
          case 'fire': return <Flame size={24} />;
          case 'wand': return <Sparkles size={24} />;
          case 'tornado': return <Tornado size={24} />;
          case 'dagger': return <Sword size={24} className="rotate-180" />;
          case 'skull': return <Skull size={24} />;
          default: return <Zap size={24} />;
      }
  };

  const handleMobileAttack = () => {
      if (targetEnemy) {
          onAttack(targetEnemy.id, stats.skills[0]); 
      }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 md:p-6 overflow-hidden">
      
      {/* Top Bar: Stats & System Menu */}
      <div className="flex justify-between items-start w-full pointer-events-auto">
        <div className="flex gap-2 md:gap-4">
            <div className="bg-slate-900/90 p-2 md:p-3 rounded-lg border border-slate-700 text-white shadow-lg backdrop-blur-sm origin-top-left">
                <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold border-2 border-blue-400 relative text-sm md:text-base">
                        {stats.level}
                    </div>
                    <div>
                        <div className="text-[10px] md:text-sm text-slate-400 font-bold">Nível</div>
                        <div className="w-20 md:w-32 h-2 md:h-3 bg-slate-700 rounded-full overflow-hidden relative border border-slate-600">
                            <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-500" style={{ width: `${(stats.xp / stats.maxXp) * 100}%` }} />
                        </div>
                    </div>
                </div>
                <div className="flex gap-2 md:gap-4 mt-1 md:mt-2 text-[10px] md:text-sm font-semibold px-1">
                    <div className="flex items-center gap-1 text-red-400"><Heart size={12} className="md:w-4 md:h-4" fill="currentColor" /> {stats.hp}/{stats.maxHp}</div>
                    <div className="flex items-center gap-1 text-yellow-400"><Coins size={12} className="md:w-4 md:h-4" fill="currentColor" /> {stats.gold}</div>
                </div>
            </div>
        </div>

        {/* Target Enemy HUD */}
        {targetEnemy && targetEnemy.hp > 0 && scene === 'overworld' && (
             <div className="absolute top-16 md:top-4 left-1/2 -translate-x-1/2 w-48 md:w-96 bg-black/60 backdrop-blur-md border border-red-900/50 rounded-lg p-2 md:p-3 shadow-2xl animate-in fade-in slide-in-from-top-4">
                 <div className="flex justify-between items-center mb-1">
                     <span className="font-serif font-bold text-red-100 flex items-center gap-1 md:gap-2 text-xs md:text-base truncate max-w-[70%]">
                         <Skull size={12} className="text-red-500 md:w-4 md:h-4" />
                         {targetEnemy.name}
                     </span>
                     <span className="text-[10px] md:text-xs text-red-300 font-mono">{(targetEnemy.hp / targetEnemy.maxHp * 100).toFixed(0)}%</span>
                 </div>
                 <div className="w-full h-2 md:h-4 bg-red-950 rounded overflow-hidden border border-red-900 relative">
                     <div 
                        className="h-full bg-red-600 transition-all duration-200"
                        style={{ width: `${(targetEnemy.hp / targetEnemy.maxHp) * 100}%` }}
                     />
                 </div>
             </div>
        )}

        <div className="flex gap-2">
            <button onClick={onSaveGame} className="bg-slate-800 p-2 md:p-3 rounded-lg border border-slate-600 hover:bg-slate-700 hover:border-green-500 hover:text-green-400 transition-all text-slate-300" title="Salvar Jogo">
                <Save size={16} className="md:w-5 md:h-5" />
            </button>
            <button onClick={onReturnToMenu} className="bg-slate-800 p-2 md:p-3 rounded-lg border border-slate-600 hover:bg-slate-700 hover:border-red-500 hover:text-red-400 transition-all text-slate-300" title="Sair para o Menu">
                <LogOut size={16} className="md:w-5 md:h-5" />
            </button>
        </div>
      </div>

      {scene === 'overworld' && !currentCity && <Compass playerPos={playerPos} />}

      {/* Quest Notification - Smaller & Higher on Mobile */}
      {activeQuest && (
         <div className="absolute top-28 right-2 md:top-60 md:right-6 w-40 md:w-72 bg-slate-900/90 p-2 md:p-4 rounded-lg border-l-4 border-yellow-500 text-white pointer-events-auto backdrop-blur-sm shadow-xl transition-all origin-top-right scale-90 md:scale-100">
            <h4 className="font-bold text-yellow-400 mb-1 text-[10px] md:text-sm uppercase tracking-wider flex justify-between">
              Missão
              <span className="text-[8px] md:text-[10px] bg-yellow-500/20 px-1 md:px-2 rounded text-yellow-200 border border-yellow-500/50">{activeQuest.difficulty}</span>
            </h4>
            <p className="font-bold font-serif text-xs md:text-lg leading-tight truncate">{activeQuest.title}</p>
            <p className="text-[9px] md:text-xs text-slate-300 mt-1 line-clamp-2 md:line-clamp-3">{activeQuest.description}</p>
            {activeQuest.isCompleted ? (
                <button 
                    onClick={onCompleteQuest}
                    className="mt-2 md:mt-3 w-full bg-green-600 hover:bg-green-500 text-white py-1 md:py-2 rounded text-[10px] md:text-sm font-bold transition-colors animate-pulse shadow-[0_0_15px_rgba(22,163,74,0.5)]"
                >
                    RECEBER
                </button>
            ) : null}
         </div>
      )}

      {/* Mobile Controls Layer */}
      <div className="absolute inset-x-0 bottom-0 h-48 md:h-auto pointer-events-none flex flex-col justify-end p-4 md:p-6 z-40">
        
        {/* On-Screen Interaction Button (Contextual) */}
        {currentCity && !viewMode && (
             <div className="absolute bottom-40 md:bottom-32 left-1/2 -translate-x-1/2 pointer-events-auto animate-bounce z-50">
                <button 
                    onClick={onInteraction}
                    className={`
                        group relative overflow-hidden
                        text-black font-bold py-3 px-6 md:py-4 md:px-10 rounded-full border-4 border-white
                        shadow-[0_0_30px_rgba(0,0,0,0.5)] 
                        active:scale-95 transition-all
                        flex items-center gap-2 md:gap-3
                        ${currentCity.id === 'exit_zone' 
                            ? 'bg-gradient-to-r from-red-500 to-red-600' 
                            : 'bg-gradient-to-r from-yellow-400 to-yellow-600'}
                    `}
                >
                    <Hand size={20} className="md:w-6 md:h-6 animate-pulse" />
                    <span className="text-base md:text-xl font-serif uppercase tracking-widest drop-shadow-md whitespace-nowrap">
                       {currentCity.id === 'npc_interaction' ? 'Falar' : currentCity.id === 'exit_zone' ? 'Sair' : 'Entrar'}
                    </span>
                </button>
             </div>
        )}

        {/* Desktop/Tablet Skill Bar */}
        <div className="flex flex-col items-center gap-2 pointer-events-auto mb-2 md:mb-6 self-center scale-90 md:scale-100 origin-bottom">
            <div className="flex gap-2 mb-2">
                {stats.skills.map((skill, idx) => (
                    <div key={skill.id} className="relative group">
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black/80 text-white text-xs p-2 rounded whitespace-nowrap hidden group-hover:block z-50 pointer-events-none">
                            <span className="font-bold text-yellow-400">{skill.name}</span>
                        </div>
                        <button 
                            // Only clickable on desktop via mouse, mobile uses big button or tap
                            onClick={() => targetEnemy && onAttack(targetEnemy.id, skill)}
                            className="w-10 h-10 md:w-14 md:h-14 bg-slate-900 border-2 border-slate-500 rounded-lg flex items-center justify-center relative overflow-hidden shadow-lg active:border-yellow-400 transition-colors"
                        >
                            <SkillIcon icon={skill.icon} />
                            <span className="absolute bottom-0 right-1 text-[10px] md:text-xs font-bold text-slate-400">{idx + 1}</span>
                            {skill.currentCooldown > 0 && (
                                <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-red-400 font-bold text-sm">
                                    {skill.currentCooldown.toFixed(1)}
                                </div>
                            )}
                             {skill.currentCooldown > 0 && (
                                <div className="absolute bottom-0 left-0 right-0 bg-white/10" style={{ height: `${(skill.currentCooldown / skill.cooldown) * 100}%` }}/>
                            )}
                        </button>
                    </div>
                ))}
            </div>

            <div className="flex gap-4">
                <MenuButton icon={<Backpack size={18} />} label="Mochila" onClick={() => onToggleView('inventory')} />
                <MenuButton icon={<User size={18} />} label="Herói" onClick={() => onToggleView('character')} />
            </div>
        </div>
      </div>
    
      {/* Mobile D-Pad (Bottom Left) */}
      <div className="absolute bottom-4 left-4 w-32 h-32 pointer-events-auto md:hidden grid grid-cols-3 grid-rows-3 z-50 opacity-60 hover:opacity-100 transition-opacity">
          <div />
          <button 
            className="bg-slate-800/80 rounded-t-lg border border-slate-600 flex items-center justify-center active:bg-slate-600 touch-none"
            onPointerDown={() => setMobileInput((p: any) => ({ ...p, up: true }))}
            onPointerUp={() => setMobileInput((p: any) => ({ ...p, up: false }))}
            onPointerLeave={() => setMobileInput((p: any) => ({ ...p, up: false }))}
          ><ArrowUp size={20} /></button>
          <div />
          <button 
            className="bg-slate-800/80 rounded-l-lg border border-slate-600 flex items-center justify-center active:bg-slate-600 touch-none"
            onPointerDown={() => setMobileInput((p: any) => ({ ...p, left: true }))}
            onPointerUp={() => setMobileInput((p: any) => ({ ...p, left: false }))}
            onPointerLeave={() => setMobileInput((p: any) => ({ ...p, left: false }))}
          ><ArrowLeft size={20} /></button>
          <div className="bg-slate-900/50 rounded-full" />
          <button 
            className="bg-slate-800/80 rounded-r-lg border border-slate-600 flex items-center justify-center active:bg-slate-600 touch-none"
            onPointerDown={() => setMobileInput((p: any) => ({ ...p, right: true }))}
            onPointerUp={() => setMobileInput((p: any) => ({ ...p, right: false }))}
            onPointerLeave={() => setMobileInput((p: any) => ({ ...p, right: false }))}
          ><ArrowRight size={20} /></button>
          <div />
          <button 
            className="bg-slate-800/80 rounded-b-lg border border-slate-600 flex items-center justify-center active:bg-slate-600 touch-none"
            onPointerDown={() => setMobileInput((p: any) => ({ ...p, down: true }))}
            onPointerUp={() => setMobileInput((p: any) => ({ ...p, down: false }))}
            onPointerLeave={() => setMobileInput((p: any) => ({ ...p, down: false }))}
          ><ArrowDown size={20} /></button>
          <div />
      </div>

      {/* Mobile Attack Button (Bottom Right) */}
      <div className="absolute bottom-6 right-6 pointer-events-auto md:hidden z-50">
          <button 
            onClick={handleMobileAttack}
            className="w-16 h-16 bg-red-900/80 border-4 border-red-500 rounded-full flex items-center justify-center shadow-lg active:scale-95 active:bg-red-700 transition-all opacity-80"
          >
              <Sword size={28} className="text-white" />
          </button>
      </div>

      {viewMode === 'inventory' && (
        <Modal title="Mochila" onClose={() => onToggleView('world')}>
            <div className="grid grid-cols-3 md:grid-cols-5 gap-2 md:gap-3">
                {inventory.map((item, idx) => {
                    const isEquipped = stats.equippedItemId === item.id;
                    const color = RARITY_COLORS[item.rarity];
                    return (
                      <div 
                        key={idx} 
                        className={`aspect-square bg-slate-800 rounded-lg border-2 flex flex-col items-center justify-center hover:bg-slate-700 cursor-pointer group relative transition-all active:scale-95 shadow-lg
                        ${isEquipped ? 'border-green-500 bg-green-900/20' : ''}`}
                        style={{ borderColor: isEquipped ? '#22c55e' : color }}
                        onClick={() => item.type === 'weapon' && onEquipItem(item)}
                      >
                          <div style={{ color: color }}>
                            {item.type === 'weapon' && <Sword size={20} className="md:w-6 md:h-6" />}
                            {item.type === 'potion' && <Heart size={20} className="md:w-6 md:h-6" />}
                            {item.type === 'material' && <Shield size={20} className="md:w-6 md:h-6" />}
                          </div>
                          {isEquipped && <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full shadow-[0_0_5px_rgba(34,197,94,1)]" />}
                          
                          <div className="hidden md:block absolute bottom-full mb-3 bg-slate-950 border border-slate-700 text-white text-xs p-3 rounded-lg w-48 group-hover:block z-50 pointer-events-none shadow-2xl">
                              <p className="font-bold text-base mb-1" style={{ color: color }}>{item.name}</p>
                              <p className="text-slate-400 mb-2 italic">{item.description}</p>
                          </div>
                          {/* Mobile Name Label (always visible) */}
                          <div className="md:hidden mt-1 text-[8px] text-center px-1 truncate w-full opacity-70" style={{color}}>
                              {item.name}
                          </div>
                      </div>
                    );
                })}
            </div>
        </Modal>
      )}

      {viewMode === 'character' && (
        <Modal title="Herói" onClose={() => onToggleView('world')}>
             <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-center md:items-start">
                <div className="w-full md:w-1/3 flex flex-col items-center">
                    <div className="w-20 h-20 md:w-32 md:h-32 bg-gradient-to-br from-slate-700 to-slate-800 rounded-full mb-3 md:mb-4 flex items-center justify-center border-4 border-slate-600 shadow-[0_0_20px_rgba(0,0,0,0.5)] relative">
                        <User size={40} className="text-slate-400 md:w-12 md:h-12" />
                        <div className="absolute -bottom-2 bg-slate-900 px-2 py-0.5 md:px-3 md:py-1 rounded-full border border-slate-600 text-[10px] md:text-xs font-bold text-yellow-500">NVL {stats.level}</div>
                    </div>
                    <div className="text-center">
                        <h3 className="font-bold text-lg md:text-2xl font-serif text-white">{stats.name}</h3>
                        <p className="text-slate-400 text-xs md:text-sm">{CLASSES[stats.class].name} {RACES[stats.race].name}</p>
                    </div>
                </div>
                <div className="w-full md:w-2/3 space-y-2 md:space-y-3">
                    <h4 className="text-slate-500 uppercase text-[10px] md:text-xs font-bold tracking-widest border-b border-slate-700 pb-1 mb-2 md:mb-3">Atributos</h4>
                    <StatRow label="Força" value={stats.strength} icon={<Sword size={14} />} color="text-red-400" />
                    <StatRow label="Agilidade" value={stats.agility} icon={<Star size={14} />} color="text-green-400" />
                    <StatRow label="Inteligência" value={stats.intelligence} icon={<Map size={14} />} color="text-blue-400" />
                </div>
             </div>
        </Modal>
      )}

      {viewMode === 'city_dialog' && currentCity && (
        <Modal title={currentCity.name} onClose={() => onToggleView('world')}>
            <p className="text-slate-300 italic mb-4 md:mb-6 text-center text-xs md:text-lg border-l-4 border-yellow-600 pl-3 md:pl-4 bg-yellow-900/10 py-2 md:py-4 rounded-r">"{currentCity.description}"</p>
            <div className="grid gap-3 md:gap-4">
                <button 
                    onClick={onAcceptQuest} disabled={!!activeQuest}
                    className={`w-full p-4 md:p-6 rounded-xl border-2 text-left transition-all flex justify-between items-center group
                        ${activeQuest ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed opacity-50' : 'bg-gradient-to-r from-yellow-900/40 to-slate-900 border-yellow-600 hover:border-yellow-400 hover:from-yellow-900/60 text-yellow-100 shadow-lg'}`}
                >
                    <div>
                        <span className="font-bold block text-base md:text-xl font-serif mb-1 group-hover:text-yellow-400 transition-colors">Quadro de Missões</span>
                        <span className="text-xs md:text-sm opacity-80">{activeQuest ? 'Volte quando completar sua missão.' : 'Encontre trabalhos disponíveis.'}</span>
                    </div>
                    {!activeQuest && <Star size={20} className="text-yellow-500 animate-pulse md:w-6 md:h-6" />}
                </button>
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <button className="p-3 md:p-4 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-600 text-left text-slate-300 hover:border-slate-400 transition-all flex flex-col gap-1 md:gap-2">
                      <Coins size={18} className="text-yellow-600 md:w-6 md:h-6" />
                      <div><span className="font-bold block text-xs md:text-base">Mercado</span></div>
                  </button>
                  <button className="p-3 md:p-4 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-600 text-left text-slate-300 hover:border-slate-400 transition-all flex flex-col gap-1 md:gap-2">
                      <Heart size={18} className="text-red-600 md:w-6 md:h-6" />
                      <div><span className="font-bold block text-xs md:text-base">Estalagem</span></div>
                  </button>
                </div>
            </div>
        </Modal>
      )}
    </div>
  );
};

const MenuButton: React.FC<{ icon: React.ReactNode, label: string, onClick: () => void, disabled?: boolean }> = ({ icon, label, onClick, disabled }) => (
  <button onClick={onClick} disabled={disabled} className={`p-2 md:p-3 rounded-xl border-2 shadow-lg transition-all flex flex-col items-center gap-1 min-w-[50px] md:min-w-[84px] group relative ${disabled ? 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed' : 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700 hover:border-slate-400 hover:-translate-y-1 hover:text-white hover:shadow-blue-500/20 active:scale-95'}`}>
      <div className="transition-transform group-hover:scale-110 duration-200">{icon}</div>
      <span className="text-[8px] md:text-[10px] uppercase font-bold tracking-wider hidden md:block">{label}</span>
  </button>
);

const StatRow: React.FC<{ label: string; value: string | number; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
    <div className="flex justify-between items-center bg-slate-950/50 p-2 md:p-3 rounded border border-slate-800 hover:border-slate-700 transition-colors">
        <div className={`flex items-center gap-2 md:gap-3 ${color}`}>{icon}<span className="font-semibold text-slate-300 text-xs md:text-sm">{label}</span></div>
        <span className="font-mono font-bold text-white text-sm md:text-lg">{value}</span>
    </div>
);
