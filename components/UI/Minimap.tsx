
import React from 'react';
import { Position, Enemy } from '../../types';
import { CITIES, WORLD_SIZE, ROUTES } from '../../constants';

interface MinimapProps {
  playerPos: Position;
  enemies: Enemy[];
}

export const Minimap: React.FC<MinimapProps> = ({ playerPos, enemies }) => {
  // Map world coords to percentage (0-100)
  // World is -WORLD_SIZE to +WORLD_SIZE
  const mapScale = (val: number) => {
    return ((val + WORLD_SIZE) / (WORLD_SIZE * 2)) * 100;
  };

  return (
    <div className="absolute top-2 md:top-28 right-2 md:right-6 w-32 h-32 md:w-48 md:h-48 bg-slate-900/90 rounded-xl md:rounded-full border-2 md:border-4 border-slate-600 overflow-hidden shadow-2xl backdrop-blur-sm z-0">
        <div className="absolute inset-0 flex items-center justify-center text-slate-500/30 text-4xl font-serif font-bold select-none pointer-events-none">
            N
       </div>
       <svg width="100%" height="100%" viewBox="0 0 100 100" className="opacity-90">
          
          {/* Background Grid Lines for easier orientation */}
          <line x1="50" y1="0" x2="50" y2="100" stroke="#334155" strokeWidth="0.5" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#334155" strokeWidth="0.5" />

          {/* Roads */}
          {ROUTES.map((route, i) => {
              const c1 = CITIES.find(c => c.id === route.from);
              const c2 = CITIES.find(c => c.id === route.to);
              if (!c1 || !c2) return null;
              return (
                  <line 
                    key={i}
                    x1={mapScale(c1.position.x)} y1={mapScale(c1.position.z)}
                    x2={mapScale(c2.position.x)} y2={mapScale(c2.position.z)}
                    stroke="#8B4513"
                    strokeWidth="1.5"
                    strokeDasharray="2,1"
                    opacity="0.6"
                  />
              );
          })}

          {/* Cities and Houses */}
          {CITIES.map(city => (
             <g key={city.id}>
                 <circle 
                    cx={mapScale(city.position.x)}
                    cy={mapScale(city.position.z)}
                    r="3"
                    fill={city.color}
                    stroke="black"
                    strokeWidth="0.5"
                 />
                 {/* Decorative 'Houses' around city on minimap */}
                 {[0, 90, 180, 270].map((deg, j) => {
                     const rad = deg * (Math.PI/180);
                     return (
                         <rect 
                            key={j}
                            x={mapScale(city.position.x + Math.cos(rad) * 15) - 1}
                            y={mapScale(city.position.z + Math.sin(rad) * 15) - 1}
                            width="2" height="2"
                            fill="#fcd34d"
                            opacity="0.7"
                         />
                     )
                 })}
             </g>
          ))}

          {/* Enemies (Red Dots) - Only show alive ones */}
          {enemies.map(enemy => enemy.hp > 0 && (
             <circle 
                key={enemy.id}
                cx={mapScale(enemy.position.x)}
                cy={mapScale(enemy.position.z)}
                r="1.5"
                fill="#ef4444"
                opacity="0.8"
             />
          ))}

          {/* Player Dot (On Top) */}
          <circle 
            cx={mapScale(playerPos.x)} 
            cy={mapScale(playerPos.z)} 
            r="3.5" 
            fill="#3b82f6" 
            stroke="white" 
            strokeWidth="1.5"
            className="transition-all duration-75 shadow-lg"
          />
       </svg>
    </div>
  );
};
