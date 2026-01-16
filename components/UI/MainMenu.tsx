
import React, { useState } from 'react';
import { CITIES, RACES, CLASSES } from '../../constants';
import { PlayerRace, PlayerClass, City } from '../../types';
import { Sword, Wand2, User, MapPin, ChevronRight, Check } from 'lucide-react';

interface MainMenuProps {
  onStartGame: (race: PlayerRace, cls: PlayerClass, startCity: City, name: string) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStartGame }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('Aventureiro');
  const [selectedRace, setSelectedRace] = useState<PlayerRace>('human');
  const [selectedClass, setSelectedClass] = useState<PlayerClass>('warrior');
  const [selectedCity, setSelectedCity] = useState<City>(CITIES[0]);

  const handleRaceSelect = (race: PlayerRace) => {
    setSelectedRace(race);
    setStep(2);
  };

  const handleClassSelect = (cls: PlayerClass) => {
    setSelectedClass(cls);
    setStep(3);
  };

  return (
    <div className="absolute inset-0 bg-slate-950 flex items-center justify-center z-50 bg-[url('https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?q=80&w=2544&auto=format&fit=crop')] bg-cover bg-center overflow-hidden">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      
      <div className="relative z-10 w-full h-full md:h-auto md:max-w-4xl md:p-8 flex flex-col justify-center animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-4 md:mb-10 mt-8 md:mt-0 px-4">
          <h1 className="text-4xl md:text-6xl font-serif text-yellow-500 text-shadow-lg mb-1 md:mb-2">Lenda de Aetheria</h1>
          <p className="text-slate-300 text-sm md:text-xl font-light tracking-widest uppercase">Crie sua Lenda</p>
        </div>

        <div className="flex-1 md:flex-none bg-slate-900/90 border-y md:border border-slate-700 md:rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row md:min-h-[500px]">
          
          {/* Steps Sidebar / Topbar on Mobile */}
          <div className="w-full md:w-64 bg-black/40 p-2 md:p-6 flex flex-row md:flex-col gap-2 md:gap-4 border-b md:border-b-0 md:border-r border-slate-700 overflow-x-auto shrink-0 justify-center">
             <div className={`p-2 md:p-4 rounded-lg flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-colors flex-1 md:flex-none ${step === 1 ? 'bg-yellow-600 text-white' : 'text-slate-500 bg-slate-800/50 md:bg-transparent'}`}>
                <User size={16} className="md:w-5 md:h-5" />
                <span className="font-bold text-xs md:text-base whitespace-nowrap">1. Identidade</span>
             </div>
             <div className={`p-2 md:p-4 rounded-lg flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-colors flex-1 md:flex-none ${step === 2 ? 'bg-yellow-600 text-white' : 'text-slate-500 bg-slate-800/50 md:bg-transparent'}`}>
                <Sword size={16} className="md:w-5 md:h-5" />
                <span className="font-bold text-xs md:text-base whitespace-nowrap">2. Classe</span>
             </div>
             <div className={`p-2 md:p-4 rounded-lg flex items-center justify-center md:justify-start gap-2 md:gap-3 transition-colors flex-1 md:flex-none ${step === 3 ? 'bg-yellow-600 text-white' : 'text-slate-500 bg-slate-800/50 md:bg-transparent'}`}>
                <MapPin size={16} className="md:w-5 md:h-5" />
                <span className="font-bold text-xs md:text-base whitespace-nowrap">3. Destino</span>
             </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-4 md:p-8 relative overflow-y-auto custom-scrollbar">
            
            {/* STEP 1: RACE & NAME */}
            {step === 1 && (
              <div className="space-y-4 md:space-y-6 animate-in slide-in-from-right duration-300 pb-20">
                <div>
                  <label className="block text-slate-400 text-xs md:text-sm font-bold mb-2 uppercase">Nome do Herói</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-600 rounded p-3 text-white focus:border-yellow-500 outline-none font-serif text-lg md:text-xl"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-xs md:text-sm font-bold mb-2 md:mb-4 uppercase">Escolha sua Raça</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {(Object.keys(RACES) as PlayerRace[]).map((race) => (
                      <button 
                        key={race}
                        onClick={() => handleRaceSelect(race)}
                        className={`p-3 md:p-4 rounded-lg border-2 text-left transition-all hover:bg-slate-800 flex flex-col gap-1 active:scale-95
                          ${selectedRace === race ? 'border-yellow-500 bg-yellow-500/10' : 'border-slate-700 bg-slate-800/50 opacity-70'}
                        `}
                      >
                        <div className="flex justify-between items-center w-full">
                            <span className="font-bold text-base md:text-lg text-white block">{RACES[race].name}</span>
                            {selectedRace === race && <Check size={16} className="text-yellow-500" />}
                        </div>
                        <span className="text-xs text-yellow-400 font-mono">{RACES[race].bonus}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: CLASS */}
            {step === 2 && (
              <div className="space-y-4 md:space-y-6 animate-in slide-in-from-right duration-300 pb-20">
                 <label className="block text-slate-400 text-xs md:text-sm font-bold mb-2 md:mb-4 uppercase">Escolha sua Classe</label>
                 <div className="grid grid-cols-1 gap-3 md:gap-4">
                    {(Object.keys(CLASSES) as PlayerClass[]).map((cls) => (
                      <button 
                        key={cls}
                        onClick={() => handleClassSelect(cls)}
                        className={`p-4 md:p-6 rounded-lg border-2 text-left transition-all hover:bg-slate-800 flex items-center gap-3 md:gap-4 active:scale-95
                          ${selectedClass === cls ? 'border-yellow-500 bg-yellow-500/10' : 'border-slate-700 bg-slate-800/50 opacity-70'}
                        `}
                      >
                        <div className={`p-2 md:p-3 rounded-full shrink-0 ${selectedClass === cls ? 'bg-yellow-500 text-black' : 'bg-slate-700 text-slate-400'}`}>
                            {cls === 'warrior' && <Sword size={20} className="md:w-6 md:h-6" />}
                            {cls === 'mage' && <Wand2 size={20} className="md:w-6 md:h-6" />}
                            {cls === 'rogue' && <User size={20} className="md:w-6 md:h-6" />}
                        </div>
                        <div className="flex-1">
                            <span className="font-bold text-lg md:text-xl text-white block font-serif flex justify-between">
                                {CLASSES[cls].name}
                                {selectedClass === cls && <Check size={20} className="text-yellow-500" />}
                            </span>
                            <span className="text-xs md:text-sm text-slate-400 leading-tight">{CLASSES[cls].desc}</span>
                        </div>
                      </button>
                    ))}
                  </div>
              </div>
            )}

            {/* STEP 3: CITY */}
            {step === 3 && (
               <div className="space-y-4 md:space-y-6 animate-in slide-in-from-right duration-300 pb-20">
                 <label className="block text-slate-400 text-xs md:text-sm font-bold mb-2 md:mb-4 uppercase">Ponto de Partida</label>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                    {CITIES.map((city) => (
                      <button 
                        key={city.id}
                        onClick={() => setSelectedCity(city)}
                        className={`p-3 md:p-4 rounded-lg border-2 text-left transition-all hover:bg-slate-800 relative overflow-hidden group active:scale-95
                          ${selectedCity.id === city.id ? 'border-yellow-500' : 'border-slate-700 opacity-70'}
                        `}
                      >
                         <div className="absolute inset-0 opacity-20 transition-opacity group-hover:opacity-30" style={{ backgroundColor: city.color }}></div>
                         <div className="relative z-10">
                            <span className="font-bold text-base md:text-lg text-white block font-serif flex justify-between">
                                {city.name}
                                {selectedCity.id === city.id && <Check size={18} className="text-yellow-500" />}
                            </span>
                            <span className="text-[10px] md:text-xs text-slate-300 bg-black/30 px-1 rounded">{city.biome.toUpperCase()}</span>
                            <p className="text-xs text-slate-400 mt-1 md:mt-2 line-clamp-2">{city.description}</p>
                         </div>
                      </button>
                    ))}
                  </div>
               </div>
            )}

            {/* Footer Buttons - Fixed at bottom on mobile */}
            <div className="fixed md:absolute bottom-0 left-0 right-0 p-4 md:p-8 md:bottom-0 md:left-auto md:right-0 bg-slate-900/95 md:bg-transparent border-t border-slate-700 md:border-0 flex justify-between md:justify-end gap-4 z-20">
               {step > 1 && (
                 <button 
                    onClick={() => setStep(prev => (prev - 1) as any)}
                    className="px-4 py-2 md:px-6 md:py-3 rounded text-slate-400 hover:text-white font-bold transition-colors text-sm md:text-base"
                 >
                    Voltar
                 </button>
               )}
               
               {step < 3 ? (
                  <button 
                    onClick={() => setStep(prev => (prev + 1) as any)}
                    className="ml-auto bg-yellow-600 hover:bg-yellow-500 text-white px-6 py-2 md:px-8 md:py-3 rounded font-bold flex items-center gap-2 transition-all hover:scale-105 text-sm md:text-base"
                  >
                    Pular <ChevronRight size={16} />
                  </button>
               ) : (
                  <button 
                    onClick={() => onStartGame(selectedRace, selectedClass, selectedCity, name)}
                    className="w-full md:w-auto bg-green-600 hover:bg-green-500 text-white px-6 py-3 md:px-10 md:py-3 rounded font-bold shadow-[0_0_20px_rgba(34,197,94,0.4)] transition-all hover:scale-110 animate-pulse text-sm md:text-base"
                  >
                    INICIAR JORNADA
                  </button>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
