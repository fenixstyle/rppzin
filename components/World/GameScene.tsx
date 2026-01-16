
import React, { useRef, useState, useEffect, useMemo, useLayoutEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Text, Environment, Stars, Detailed, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { GameState, Position, City, Item, PlayerStats, Enemy, Skill } from '../../types';
import { CITIES, WORLD_SIZE, RACES, CLASSES, ROUTES } from '../../constants';

interface GameSceneProps {
  playerPos: Position;
  setPlayerPos: (pos: Position) => void;
  onEnterCityZone: (city: City | null) => void;
  isViewActive: boolean; 
  equippedItem: Item | null;
  sceneMode: 'overworld' | 'city';
  currentCity: City | null;
  playerStats: PlayerStats;
  enemies: Enemy[];
  onAttackEnemy: (enemyId: string, skill: Skill) => void;
  mobileInput: { up: boolean, down: boolean, left: boolean, right: boolean };
  targetEnemyId: string | null;
}

// --- VFX System ---
interface Particle {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  color: string;
  size: number;
  type: 'normal' | 'crit' | 'death';
}

const ParticleSystem: React.FC<{ events: Particle[] }> = ({ events }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  useFrame((state, delta) => {
    if (!meshRef.current) return;
    events.forEach((p, i) => {
        // Different physics based on type
        if (p.type === 'death') {
            // Explode upwards and spiral
            dummy.position.set(
                p.x + Math.sin(p.life * 10) * p.vx * 2, 
                p.y + p.vy * p.life * 2, 
                p.z + Math.cos(p.life * 10) * p.vz * 2
            );
        } else if (p.type === 'crit') {
             // Violent burst
             dummy.position.set(p.x + p.vx * p.life * 3, p.y + p.vy * p.life * 3, p.z + p.vz * p.life * 3);
        } else {
             // Gravity
             dummy.position.set(p.x + p.vx * p.life, p.y + p.vy * p.life - (p.life*p.life*2), p.z + p.vz * p.life);
        }
        
        dummy.scale.setScalar(p.size * (1 - p.life)); 
        dummy.updateMatrix();
        meshRef.current!.setMatrixAt(i, dummy.matrix);
        meshRef.current!.setColorAt(i, new THREE.Color(p.color));
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.instanceColor!.needsUpdate = true;
  });

  if (events.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, events.length]}>
      <dodecahedronGeometry args={[0.2, 0]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};

// --- Terrain Math Logic ---
const getBiomeData = (x: number, z: number) => {
  let closest = CITIES[0];
  let minDst = Infinity;
  for(const city of CITIES) {
    const dst = Math.sqrt((city.position.x - x)**2 + (city.position.z - z)**2);
    if(dst < minDst) {
      minDst = dst;
      closest = city;
    }
  }
  return { city: closest, distance: minDst };
};

const getTerrainHeight = (x: number, z: number) => {
    let h = Math.sin(x * 0.03) * Math.cos(z * 0.03) * 1.5 + Math.sin(x * 0.1 + z * 0.1) * 0.2;
    const distFromCenter = Math.sqrt(x*x + z*z);
    if (distFromCenter > WORLD_SIZE * 0.65) {
        h += (distFromCenter - WORLD_SIZE * 0.65) * 0.12 * (Math.sin(x*0.05) * 0.5 + 1.2);
    }
    for (const city of CITIES) {
        const distToCity = Math.sqrt((x - city.position.x)**2 + (z - city.position.z)**2);
        if (distToCity < 40) h = THREE.MathUtils.lerp(0.5, h, Math.min(1, distToCity / 40));
    }
    return Math.max(0, h);
};

// --- Character Component ---
const Character: React.FC<{ isMoving: boolean; equippedItem: Item | null; stats: PlayerStats }> = ({ isMoving, equippedItem, stats }) => {
  const group = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Mesh>(null);
  const rightLeg = useRef<THREE.Mesh>(null);
  const rightArm = useRef<THREE.Mesh>(null);
  const leftArm = useRef<THREE.Mesh>(null);

  // Smooth animation state
  const animState = useRef({
      walkFactor: 0, // 0 = Idle, 1 = Walking
      time: 0
  });

  useFrame((state, delta) => {
    if (!group.current || !leftLeg.current || !rightLeg.current || !rightArm.current || !leftArm.current) return;
    
    // Smooth transition between moving/idle
    const targetFactor = isMoving ? 1 : 0;
    animState.current.walkFactor = THREE.MathUtils.lerp(animState.current.walkFactor, targetFactor, delta * 10);
    animState.current.time += delta * (isMoving ? 12 : 2); // Faster time when moving

    const t = animState.current.time;
    const w = animState.current.walkFactor;

    // Body Bobbing
    // Idle: Slow sin wave. Walk: Fast, bigger sin wave.
    const idleBob = Math.sin(state.clock.elapsedTime * 2) * 0.02;
    const walkBob = Math.sin(t) * 0.05;
    group.current.position.y = THREE.MathUtils.lerp(idleBob, walkBob, w);

    // Legs
    // Idle: Static. Walk: Large swing.
    const legSwing = Math.sin(t) * 0.6 * w;
    leftLeg.current.rotation.x = legSwing;
    rightLeg.current.rotation.x = -legSwing;

    // Arms
    const armSwing = -legSwing; // Opposite to legs
    
    // Left Arm (Standard)
    leftArm.current.rotation.x = THREE.MathUtils.lerp(
        Math.sin(state.clock.elapsedTime * 1.5) * 0.05, // Idle sway
        armSwing, 
        w
    );

    // Right Arm (Weapon Logic)
    if (equippedItem?.type === 'weapon') {
        // Combat Idle Pose: Arm slightly up and forward
        const combatIdleX = -0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.05;
        const combatIdleZ = 0.2; // Slightly out
        
        // Walk Pose: Swing heavily
        const combatWalkX = -0.5 + (Math.sin(t) * 0.2); 

        rightArm.current.rotation.x = THREE.MathUtils.lerp(combatIdleX, combatWalkX, w);
        rightArm.current.rotation.z = THREE.MathUtils.lerp(combatIdleZ, 0, w);
    } else {
        // Standard Arm
        rightArm.current.rotation.x = THREE.MathUtils.lerp(
            Math.sin(state.clock.elapsedTime * 1.5 + Math.PI) * 0.05,
            -armSwing,
            w
        );
        rightArm.current.rotation.z = 0;
    }
  });

  const raceConfig = RACES[stats.race];
  const classConfig = CLASSES[stats.class];

  return (
    <group ref={group} scale={raceConfig.scale as any}>
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 0.35, 0.35]} />
        <meshStandardMaterial color={raceConfig.color} roughness={0.5} />
        <mesh position={[0, 0.2, 0]}>
             <boxGeometry args={[0.38, 0.15, 0.38]} />
             <meshStandardMaterial color={classConfig.color} />
        </mesh>
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.55, 0.25]} />
        <meshStandardMaterial color={classConfig.color} roughness={0.7} />
      </mesh>
      <group position={[0.3, 1.2, 0]}>
          <mesh ref={rightArm} position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.15, 0.5, 0.15]} />
            <meshStandardMaterial color={raceConfig.color} />
            {equippedItem?.type === 'weapon' && (
                <group position={[0, -0.2, 0.1]} rotation={[1.5, 0, 0]}>
                    <mesh position={[0, 0.2, 0]}>
                        <boxGeometry args={[0.08, 0.8, 0.02]} />
                        <meshStandardMaterial 
                            color={equippedItem.rarity === 'legendary' ? '#fbbf24' : '#e2e8f0'} 
                            metalness={0.8}
                            roughness={0.2}
                        />
                    </mesh>
                </group>
            )}
          </mesh>
      </group>
      <group position={[-0.3, 1.2, 0]}>
         <mesh ref={leftArm} position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.15, 0.5, 0.15]} />
            <meshStandardMaterial color={raceConfig.color} />
         </mesh>
      </group>
      <mesh ref={rightLeg} position={[0.1, 0.35, 0]} castShadow>
            <boxGeometry args={[0.18, 0.7, 0.18]} />
            <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={leftLeg} position={[-0.1, 0.35, 0]} castShadow>
            <boxGeometry args={[0.18, 0.7, 0.18]} />
            <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

// --- Specific Enemy Geometries ---
const WolfGeometry = ({ color }: { color: string }) => (<group><mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.5, 0.5, 1]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0.8, 0.6]} castShadow><boxGeometry args={[0.4, 0.4, 0.5]} /><meshStandardMaterial color={color} /></mesh><mesh position={[0, 0.7, 0.9]} castShadow><boxGeometry args={[0.2, 0.2, 0.3]} /><meshStandardMaterial color="#1a1a1a" /></mesh>{[[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.4], [0.2, -0.4]].map((pos, i) => (<mesh key={i} position={[pos[0], 0.25, pos[1]]} castShadow><boxGeometry args={[0.15, 0.5, 0.15]} /><meshStandardMaterial color={color} /></mesh>))}<mesh position={[0, 0.6, -0.6]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.1, 0.1, 0.5]} /><meshStandardMaterial color={color} /></mesh></group>);
const SkeletonGeometry = () => (<group><mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[0.4, 0.5, 0.25]} /><meshStandardMaterial color="#e2e8f0" /></mesh><mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.05, 0.05, 0.4]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0, 0.5, 0]}><boxGeometry args={[0.3, 0.1, 0.2]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0, 1.6, 0]} castShadow><boxGeometry args={[0.25, 0.3, 0.25]} /><meshStandardMaterial color="#f1f5f9" /></mesh><mesh position={[-0.25, 1.1, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0.25, 1.1, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[-0.15, 0.25, 0]}><cylinderGeometry args={[0.05, 0.05, 0.6]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0.15, 0.25, 0]}><cylinderGeometry args={[0.05, 0.05, 0.6]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0.35, 1.0, 0.2]} rotation={[1.5, 0, 0]}><boxGeometry args={[0.05, 0.6, 0.02]} /><meshStandardMaterial color="#94a3b8" metalness={0.8} /></mesh></group>);
const YetiGeometry = () => (<group><mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[1.2, 1.4, 0.8]} /><meshStandardMaterial color="#f8fafc" roughness={0.9} /></mesh><mesh position={[0, 2.0, 0.2]} castShadow><boxGeometry args={[0.6, 0.5, 0.6]} /><meshStandardMaterial color="#f1f5f9" /></mesh><mesh position={[-0.8, 1.2, 0.2]} rotation={[0, 0, 0.2]}><boxGeometry args={[0.4, 1.4, 0.4]} /><meshStandardMaterial color="#e2e8f0" /></mesh><mesh position={[0.8, 1.2, 0.2]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.4, 1.4, 0.4]} /><meshStandardMaterial color="#e2e8f0" /></mesh><mesh position={[-0.4, 0.4, 0]}><boxGeometry args={[0.5, 0.8, 0.5]} /><meshStandardMaterial color="#cbd5e1" /></mesh><mesh position={[0.4, 0.4, 0]}><boxGeometry args={[0.5, 0.8, 0.5]} /><meshStandardMaterial color="#cbd5e1" /></mesh></group>);
const ScorpionGeometry = () => (<group><mesh position={[0, 0.3, 0]} castShadow><capsuleGeometry args={[0.3, 1, 4, 8]} /><meshStandardMaterial color="#713f12" /></mesh><group position={[0, 0.5, -0.6]} rotation={[0.5, 0, 0]}><mesh position={[0, 0.2, -0.2]}><boxGeometry args={[0.15, 0.15, 0.4]} /><meshStandardMaterial color="#854d0e" /></mesh><group position={[0, 0.2, -0.4]} rotation={[0.5, 0, 0]}><mesh position={[0, 0.2, -0.2]}><boxGeometry args={[0.12, 0.12, 0.4]} /><meshStandardMaterial color="#854d0e" /></mesh><mesh position={[0, 0.2, -0.5]}><coneGeometry args={[0.1, 0.3]} /><meshStandardMaterial color="red" /></mesh></group></group><group position={[0.4, 0.3, 0.6]} rotation={[0, -0.5, 0]}><mesh><boxGeometry args={[0.1, 0.1, 0.6]} /><meshStandardMaterial color="#713f12" /></mesh><mesh position={[0, 0, 0.4]}><sphereGeometry args={[0.2]} /><meshStandardMaterial color="#a16207" /></mesh></group><group position={[-0.4, 0.3, 0.6]} rotation={[0, 0.5, 0]}><mesh><boxGeometry args={[0.1, 0.1, 0.6]} /><meshStandardMaterial color="#713f12" /></mesh><mesh position={[0, 0, 0.4]}><sphereGeometry args={[0.2]} /><meshStandardMaterial color="#a16207" /></mesh></group>{[0.2, 0, -0.2].map((z, i) => (<React.Fragment key={i}><mesh position={[0.4, 0.1, z]} rotation={[0, 0, -0.5]}><cylinderGeometry args={[0.02, 0.02, 0.6]} /><meshStandardMaterial color="#451a03" /></mesh><mesh position={[-0.4, 0.1, z]} rotation={[0, 0, 0.5]}><cylinderGeometry args={[0.02, 0.02, 0.6]} /><meshStandardMaterial color="#451a03" /></mesh></React.Fragment>))}</group>);
const BanditGeometry = () => (<group><mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[0.35, 0.35, 0.35]} /><meshStandardMaterial color="#d4d4d4" /><mesh position={[0, 0.05, 0.18]}><planeGeometry args={[0.3, 0.15]} /><meshBasicMaterial color="#000" /></mesh></mesh><mesh position={[0, 1.0, 0]} castShadow><boxGeometry args={[0.4, 0.55, 0.25]} /><meshStandardMaterial color="#7f1d1d" /></mesh><mesh position={[0.1, 0.35, 0]}><boxGeometry args={[0.18, 0.7, 0.18]} /><meshStandardMaterial color="#171717" /></mesh><mesh position={[-0.1, 0.35, 0]}><boxGeometry args={[0.18, 0.7, 0.18]} /><meshStandardMaterial color="#171717" /></mesh><mesh position={[0.3, 1.1, 0.2]} rotation={[1.5, 0, 0]}><boxGeometry args={[0.05, 0.5, 0.05]} /><meshStandardMaterial color="#525252" /></mesh></group>);

const EnemyModel: React.FC<{ enemy: Enemy; onClick: () => void; isSelected: boolean }> = ({ enemy, onClick, isSelected }) => {
    const ref = useRef<THREE.Group>(null);
    const yPos = useMemo(() => getTerrainHeight(enemy.position.x, enemy.position.z), [enemy.position]);

    useFrame((state) => {
        if(ref.current) {
            ref.current.position.y = yPos + Math.sin(state.clock.elapsedTime * 2 + parseInt(enemy.id.split('-')[1] || '0')) * 0.03;
            ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
        }
    });

    const Geometry = useMemo(() => {
        switch(enemy.type) {
            case 'wolf': return <WolfGeometry color="#475569" />;
            case 'skeleton': return <SkeletonGeometry />;
            case 'yeti': return <YetiGeometry />;
            case 'scorpion': return <ScorpionGeometry />;
            case 'bandit': return <BanditGeometry />;
            default: return <BanditGeometry />;
        }
    }, [enemy.type]);

    return (
        <group position={[enemy.position.x, 0, enemy.position.z]} onClick={(e) => { e.stopPropagation(); onClick(); }}>
            <group ref={ref}>
                {Geometry}
            </group>
            
            {/* Target Marker */}
            {isSelected && (
                <group position={[0, yPos + 2.5, 0]}>
                    <mesh position={[0, 0.5, 0]}>
                         <coneGeometry args={[0.3, 0.8, 4]} rotation={[Math.PI, 0, 0]} />
                         <meshBasicMaterial color="red" />
                    </mesh>
                </group>
            )}
            
            {/* Selection Circle on Ground */}
            {isSelected && (
                <mesh position={[0, yPos + 0.1, 0]} rotation={[-Math.PI/2, 0, 0]}>
                    <ringGeometry args={[1, 1.2, 32]} />
                    <meshBasicMaterial color="red" transparent opacity={0.6} />
                </mesh>
            )}

            <mesh visible={false}>
                <boxGeometry args={[2, 3, 2]} />
                <meshBasicMaterial transparent opacity={0} />
            </mesh>
        </group>
    )
}

// --- Player Container ---
const Player: React.FC<{ 
    position: Position; 
    isMoving: boolean; 
    equippedItem: Item | null;
    rotationTarget: number;
    stats: PlayerStats;
}> = ({ position, isMoving, equippedItem, rotationTarget, stats }) => {
  const meshRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (meshRef.current) {
      const lerpFactor = 0.2;
      meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, position.x, lerpFactor);
      meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, position.z, lerpFactor);
      const currentVisualHeight = getTerrainHeight(meshRef.current.position.x, meshRef.current.position.z);
      meshRef.current.position.y = currentVisualHeight;
      let rotDiff = rotationTarget - meshRef.current.rotation.y;
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      meshRef.current.rotation.y += rotDiff * 0.2;
    }
  });

  return (
    <group ref={meshRef} position={[position.x, 0, position.z]}>
        <Character isMoving={isMoving} equippedItem={equippedItem} stats={stats} />
        
        {/* Ground Shadow */}
        <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.1, 0]}>
            <circleGeometry args={[0.6, 16]} />
            <meshBasicMaterial color="black" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        
        {/* Direction Indicator */}
        <group rotation={[0, rotationTarget - (meshRef.current?.rotation.y || 0), 0]}>
            <mesh position={[0, 0.15, 1.2]} rotation={[-Math.PI/2, 0, 0]}>
                <coneGeometry args={[0.2, 0.5, 8]} />
                <meshBasicMaterial color="yellow" transparent opacity={0.4} depthWrite={false} />
            </mesh>
        </group>
    </group>
  );
};

// --- World Components ---

const RoadSystem: React.FC = () => {
    const roads = useMemo(() => {
        return ROUTES.map((route, i) => {
            const c1 = CITIES.find(c => c.id === route.from);
            const c2 = CITIES.find(c => c.id === route.to);
            if (!c1 || !c2) return null;
            
            const dx = c2.position.x - c1.position.x;
            const dz = c2.position.z - c1.position.z;
            const dist = Math.sqrt(dx*dx + dz*dz);
            const angle = Math.atan2(dx, dz);
            
            const midX = (c1.position.x + c2.position.x) / 2;
            const midZ = (c1.position.z + c2.position.z) / 2;
            const y = getTerrainHeight(midX, midZ); // Approximate height
            
            return (
                <group key={i} position={[midX, 0, midZ]} rotation={[0, angle, 0]}>
                     {/* Draw multiple segments for height adaptation if needed, but one flat plane for now */}
                     <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, 0.1, 0]}>
                         <planeGeometry args={[4, dist]} />
                         <meshStandardMaterial color="#8B4513" roughness={1} />
                     </mesh>
                </group>
            )
        })
    }, []);
    return <group>{roads}</group>
}

// --- LOD Decorations ---
const DecorationLOD: React.FC<{ type: string; color: string; scale: number }> = ({ type, color, scale }) => {
    const HighDetail = (<group scale={[scale, scale, scale]}>
        {type === 'tree' || type === 'pine' ? (<group><mesh position={[0, 1, 0]} castShadow receiveShadow><cylinderGeometry args={[0.2, 0.3, 2, 7]} /><meshStandardMaterial color="#3f2e18" roughness={0.9} /></mesh><mesh position={[0, 3, 0]} castShadow receiveShadow><coneGeometry args={[1.5, 3, 8]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>{type === 'pine' && (<mesh position={[0, 4.5, 0]} castShadow><coneGeometry args={[1, 2, 8]} /><meshStandardMaterial color={color} roughness={0.8} /></mesh>)}</group>) : 
         type === 'house' ? (
             <group>
                 <mesh position={[0, 1.5, 0]} castShadow receiveShadow><boxGeometry args={[3, 3, 3]} /><meshStandardMaterial color="#fcd34d" /></mesh>
                 <mesh position={[0, 3.5, 0]} castShadow><coneGeometry args={[2.5, 2, 4]} rotation={[0, Math.PI/4, 0]} /><meshStandardMaterial color="#78350f" /></mesh>
                 <mesh position={[0.8, 1, 1.51]}><boxGeometry args={[0.8, 1.5, 0.1]} /><meshStandardMaterial color="#451a03" /></mesh>
             </group>
         ) :
         type === 'cactus' ? (<group><mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.4, 0.4, 3, 8]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh><mesh position={[0.6, 2, 0]} rotation={[0, 0, -0.5]}><cylinderGeometry args={[0.2, 0.2, 1, 6]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh><mesh position={[-0.6, 1, 0]} rotation={[0, 0, 0.5]}><cylinderGeometry args={[0.2, 0.2, 1, 6]} /><meshStandardMaterial color={color} roughness={0.7} /></mesh></group>) : 
         (<mesh position={[0, 0.5, 0]} castShadow receiveShadow><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>)}
    </group>);
    
    const MediumDetail = (<group scale={[scale, scale, scale]}>
        {type.includes('tree') || type === 'pine' ? (<mesh position={[0, 2, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 4, 5]} /><meshStandardMaterial color={color} /></mesh>) : 
         type === 'house' ? (<group><mesh position={[0, 1.5, 0]}><boxGeometry args={[3, 3, 3]} /><meshStandardMaterial color="#fcd34d" /></mesh><mesh position={[0, 3.5, 0]}><coneGeometry args={[2.5, 2, 4]} rotation={[0, Math.PI/4, 0]} /><meshStandardMaterial color="#78350f" /></mesh></group>) :
         (<mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[1.5, 1, 1.5]} /><meshStandardMaterial color={color} /></mesh>)}
    </group>);
    
    const LowDetail = (<group scale={[scale, scale, scale]}><mesh position={[0, 2, 0]}>{type.includes('tree') || type === 'pine' ? <cylinderGeometry args={[0.5, 1.5, 4, 3]} /> : <boxGeometry args={[1, 1, 1]} />}<meshBasicMaterial color={color} /></mesh></group>);
    
    return (<Detailed distances={[0, 60, 150]}>{HighDetail}{MediumDetail}{LowDetail}</Detailed>);
};

const WorldDecorations: React.FC<{ obstaclesRef: React.MutableRefObject<Position[]> }> = ({ obstaclesRef }) => {
    const items = useMemo(() => {
        const decors = [];const positions: Position[] = [];
        for (let i = 0; i < 400; i++) {
            const x = (Math.random() - 0.5) * WORLD_SIZE * 1.9;
            const z = (Math.random() - 0.5) * WORLD_SIZE * 1.9;
            const y = getTerrainHeight(x, z);
            let distToNearestCity = Infinity;
            let nearestCity = CITIES[0];
            
            for (const city of CITIES) {
                const d = Math.sqrt((x - city.position.x)**2 + (z - city.position.z)**2);
                if (d < distToNearestCity) { distToNearestCity = d; nearestCity = city; }
            }
            
            // Logic: No obstacles inside city center (0-20), but Houses in outskirts (20-50), Nature outside (50+)
            let type = 'rock'; let color = '#64748b'; let scale = 0.5 + Math.random();
            let isObstacle = true;

            if (distToNearestCity < 20) {
                 continue; // City center clear
            } else if (distToNearestCity < 55) {
                // Village Zone
                if (Math.random() > 0.6) {
                    type = 'house';
                    color = '#fcd34d';
                    scale = 0.8 + Math.random() * 0.2;
                } else {
                    continue; // Leave some open space in villages
                }
            } else {
                // Wild Zone
                 if (nearestCity.biome === 'forest') { type = 'tree'; color = '#166534'; } 
                 else if (nearestCity.biome === 'desert') { type = Math.random() > 0.6 ? 'rock' : 'cactus'; color = type === 'rock' ? '#d97706' : '#65a30d'; } 
                 else if (nearestCity.biome === 'snow') { type = Math.random() > 0.7 ? 'rock' : 'pine'; color = type === 'rock' ? '#94a3b8' : '#0f766e'; } 
                 else { type = Math.random() > 0.8 ? 'tree' : 'rock'; color = type === 'tree' ? '#15803d' : '#9ca3af'; }
            }

            positions.push({ x, z });
            decors.push({ x, z, y, type, scale, color, rot: Math.random() * Math.PI });
        }
        obstaclesRef.current = positions; return decors;
    }, []);
    return (<group>{items.map((item, idx) => (<group key={idx} position={[item.x, item.y, item.z]} rotation={[0, item.rot, 0]}><DecorationLOD type={item.type} color={item.color} scale={item.scale} /></group>))}</group>);
};

const RealisticTerrain = () => {
    const geometryRef = useRef<THREE.PlaneGeometry>(null);
    useLayoutEffect(() => {
        if (!geometryRef.current) return;
        const geom = geometryRef.current;
        const posAttr = geom.attributes.position;
        const count = posAttr.count;
        for (let i = 0; i < count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getY(i); 
            const h = getTerrainHeight(x, -z);
            posAttr.setZ(i, h);
        }
        geom.computeVertexNormals();
        posAttr.needsUpdate = true;
    }, []);

    const onBeforeCompile = (shader: THREE.Shader) => {
        shader.uniforms.uTime = { value: 0 };
        shader.vertexShader = `
          varying vec3 vPos;
          ${shader.vertexShader}
        `.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vPos = position;
          `
        );
        shader.fragmentShader = `
          varying vec3 vPos;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float noise(vec2 p) {
              vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
              return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), f.x),
                         mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), f.x), f.y);
          }
          ${shader.fragmentShader}
        `.replace(
          '#include <map_fragment>',
          `
          float n = noise(vPos.xy * 0.2); 
          float n2 = noise(vPos.xy * 1.5); 
          vec3 colGrass = vec3(0.1, 0.35, 0.1);
          vec3 colDirt = vec3(0.4, 0.3, 0.2);
          vec3 colRock = vec3(0.3, 0.3, 0.35);
          vec3 colSnow = vec3(0.95, 0.98, 1.0);
          vec3 colSand = vec3(0.8, 0.7, 0.5);

          float height = vPos.z;
          vec3 finalColor = colGrass;
          
          bool isDesert = vPos.x < -100.0 && vPos.y > 0.0;
          bool isSnow = vPos.y < -150.0;
          
          if(isDesert) {
             finalColor = mix(colSand, colRock, smoothstep(5.0, 15.0, height + n*5.0));
          } else if (isSnow) {
             finalColor = mix(colRock, colSnow, smoothstep(1.0, 8.0, height + n*3.0));
          } else {
             float dirtFactor = smoothstep(-1.0, 1.5, n2 * 2.0 - 1.0);
             vec3 base = mix(colGrass, colDirt, dirtFactor);
             
             float rockFactor = smoothstep(2.0, 5.0, height + n*2.0);
             float snowFactor = smoothstep(7.0, 12.0, height + n*2.0);
             
             finalColor = mix(base, colRock, rockFactor);
             finalColor = mix(finalColor, colSnow, snowFactor);
          }
          finalColor *= (0.8 + n2 * 0.4);
          diffuseColor = vec4(finalColor, 1.0);
          `
        );
    };

    return (
        <group position={[0, -0.1, 0]}>
             <mesh rotation={[-Math.PI/2, 0, 0]} receiveShadow>
                <planeGeometry ref={geometryRef} args={[WORLD_SIZE * 2, WORLD_SIZE * 2, 256, 256]} />
                <meshStandardMaterial 
                    roughness={0.9} 
                    metalness={0.0}
                    onBeforeCompile={onBeforeCompile}
                />
            </mesh>
        </group>
    )
}

const CityMarker: React.FC<{ city: City }> = ({ city }) => (
    <group position={[city.position.x, getTerrainHeight(city.position.x, city.position.z), city.position.z]}>
      <mesh position={[0, 50, 0]}>
        <cylinderGeometry args={[1, 6, 100, 8, 1, true]} />
        <meshBasicMaterial color={city.color} transparent opacity={0.2} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group position={[0, 20, 0]}>
          <Text fontSize={3} color={city.color} anchorX="center" anchorY="middle" outlineWidth={0.1} outlineColor="#000000">
            {city.name}
          </Text>
      </group>
    </group>
);

const CameraFollow: React.FC<{ target: Position }> = ({ target }) => {
    const { camera } = useThree();
    useFrame(() => {
        const offset = new THREE.Vector3(0, 35, 35);
        const yHeight = Math.max(0, getTerrainHeight(target.x, target.z));
        const targetPos = new THREE.Vector3(target.x, yHeight, target.z).add(offset);
        camera.position.lerp(targetPos, 0.1);
        camera.lookAt(target.x, yHeight, target.z);
    });
    return null;
}

export const GameScene: React.FC<GameSceneProps> = ({ 
    playerPos, setPlayerPos, onEnterCityZone, isViewActive, equippedItem, sceneMode, currentCity, playerStats, enemies, onAttackEnemy, mobileInput, targetEnemyId
}) => {
  const [keys, setKeys] = useState<{ [key: string]: boolean }>({});
  const [isMoving, setIsMoving] = useState(false);
  const [targetRotation, setTargetRotation] = useState(0);
  const obstaclesRef = useRef<Position[]>([]);
  
  const [particles, setParticles] = useState<Particle[]>([]);
  
  const triggerVfx = (x: number, z: number, type: 'normal' | 'crit' | 'death', color: string) => {
      const count = type === 'death' ? 40 : type === 'crit' ? 20 : 10;
      const sizeMultiplier = type === 'death' ? 2 : 1;
      
      const y = getTerrainHeight(x, z) + 1;
      const newParticles: Particle[] = [];
      for(let i=0; i<count; i++) {
          newParticles.push({
              id: Math.random(), 
              x, y, z, 
              vx: (Math.random() - 0.5) * 0.4 * sizeMultiplier, 
              vy: Math.random() * 0.4 * sizeMultiplier, 
              vz: (Math.random() - 0.5) * 0.4 * sizeMultiplier, 
              life: 0, 
              color, 
              size: (Math.random() * 0.5 + 0.2) * sizeMultiplier,
              type
          });
      }
      setParticles(prev => [...prev, ...newParticles]);
  };

  useEffect(() => {
      const interval = setInterval(() => {
          setParticles(prev => {
              if (prev.length === 0) return prev;
              return prev.map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, z: p.z + p.vz, life: p.life + 0.05 })).filter(p => p.life < 1);
          });
      }, 30);
      return () => clearInterval(interval);
  }, []);

  // Handle skill usage via keyboard
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if (!isViewActive) return;
          
          let skillIndex = -1;
          if (e.key === '1') skillIndex = 0;
          if (e.key === '2') skillIndex = 1;

          if (skillIndex !== -1 && playerStats.skills[skillIndex]) {
              // Priority: Selected Target -> Closest
              let target: Enemy | null = null;
              
              if (targetEnemyId) {
                  const selected = enemies.find(e => e.id === targetEnemyId);
                  if (selected && selected.hp > 0) {
                       const dist = Math.sqrt((selected.position.x - playerPos.x)**2 + (selected.position.z - playerPos.z)**2);
                       if (dist <= playerStats.skills[skillIndex].range + 10) { // Slight range forgiveness for magic
                           target = selected;
                       }
                  }
              }

              if (!target) {
                  let minDist = playerStats.skills[skillIndex].range + 1;
                  for (const en of enemies) {
                      const dist = Math.sqrt((en.position.x - playerPos.x)**2 + (en.position.z - playerPos.z)**2);
                      if (dist < minDist && dist < playerStats.skills[skillIndex].range) {
                          minDist = dist;
                          target = en;
                      }
                  }
              }

              if (target && playerStats.skills[skillIndex].currentCooldown <= 0) {
                  onAttackEnemy(target.id, playerStats.skills[skillIndex]);
                  triggerVfx(target.position.x, target.position.z, 'normal', playerStats.skills[skillIndex].vfxColor);
              }
          }
          setKeys((k) => ({ ...k, [e.code]: true }));
      };
      
      const handleKeyUp = (e: KeyboardEvent) => setKeys((k) => ({ ...k, [e.code]: false }));
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [enemies, playerPos, playerStats, onAttackEnemy, isViewActive, targetEnemyId]);

  // Handle click attack (basic skill)
  const handleClickAttack = (id: string) => {
      // Always mark first
      onAttackEnemy(id, playerStats.skills[0]); // This now handles targeting logic in App.tsx
      
      const skill = playerStats.skills[0];
      if (skill && skill.currentCooldown <= 0) {
          const enemy = enemies.find(e => e.id === id);
          if (enemy) {
               const dist = Math.sqrt((enemy.position.x - playerPos.x)**2 + (enemy.position.z - playerPos.z)**2);
               // Magicians can attack further if clicking
               const rangeBuffer = playerStats.class === 'mage' ? 5 : 0;
               if (dist <= skill.range + rangeBuffer) {
                   triggerVfx(enemy.position.x, enemy.position.z, 'normal', skill.vfxColor);
               }
          }
      }
  };

  // Watch for enemy deaths or hits based on HP changes (simplified)
  const prevEnemiesRef = useRef<Enemy[]>(enemies);
  useEffect(() => {
      // Detect deaths
      const prevIds = prevEnemiesRef.current.map(e => e.id);
      const currentIds = enemies.map(e => e.id);
      const died = prevEnemiesRef.current.filter(e => !currentIds.includes(e.id));
      
      died.forEach(d => {
           triggerVfx(d.position.x, d.position.z, 'death', '#000000');
           triggerVfx(d.position.x, d.position.z, 'crit', '#fbbf24'); // Gold burst for loot
      });
      prevEnemiesRef.current = enemies;
  }, [enemies]);


  // Movement Logic
  useEffect(() => {
    if (!isViewActive) { setIsMoving(false); return; }
    const speed = 0.6;
    const interval = setInterval(() => {
      let dx = 0; let dz = 0; let moving = false; let newRot = targetRotation;
      
      // Combine Keyboard and Mobile Input
      const up = keys['ArrowUp'] || keys['KeyW'] || mobileInput.up;
      const down = keys['ArrowDown'] || keys['KeyS'] || mobileInput.down;
      const left = keys['ArrowLeft'] || keys['KeyA'] || mobileInput.left;
      const right = keys['ArrowRight'] || keys['KeyD'] || mobileInput.right;

      if (up) { dz -= speed; moving = true; newRot = Math.PI; }
      if (down) { dz += speed; moving = true; newRot = 0; }
      if (left) { dx -= speed; moving = true; newRot = -Math.PI / 2; }
      if (right) { dx += speed; moving = true; newRot = Math.PI / 2; }
      
      if (up && left) newRot = -Math.PI * 0.75;
      if (up && right) newRot = Math.PI * 0.75;
      if (down && left) newRot = -Math.PI * 0.25;
      if (down && right) newRot = Math.PI * 0.25;

      if (dx !== 0 && dz !== 0) { dx *= 0.707; dz *= 0.707; }

      if (moving) {
        setTargetRotation(newRot);
        let nextX = playerPos.x + dx;
        let nextZ = playerPos.z + dz;
        let canMove = true;
        if (nextX < -WORLD_SIZE + 5 || nextX > WORLD_SIZE - 5 || nextZ < -WORLD_SIZE + 5 || nextZ > WORLD_SIZE - 5) canMove = false;
        
        const curY = getTerrainHeight(playerPos.x, playerPos.z);
        const nextY = getTerrainHeight(nextX, nextZ);
        const heightDiff = Math.abs(nextY - curY);
        
        if (heightDiff > 0.5) canMove = false; 

        if (canMove && sceneMode === 'overworld') {
            for (const ob of obstaclesRef.current) {
                if (Math.sqrt((nextX - ob.x)**2 + (nextZ - ob.z)**2) < 1.5) { canMove = false; break; }
            }
        }
        if (canMove && sceneMode === 'overworld') {
            for (const en of enemies) {
                if (Math.sqrt((nextX - en.position.x)**2 + (nextZ - en.position.z)**2) < 2.0) { canMove = false; break; }
            }
        }
        if (canMove) setPlayerPos({ x: nextX, z: nextZ });
      }
      setIsMoving(moving);

      if (sceneMode === 'overworld') {
          let nearestCity: City | null = null;
          for (const city of CITIES) {
            if (Math.sqrt((city.position.x - playerPos.x)**2 + (city.position.z - playerPos.z)**2) < 25) { nearestCity = city; break; }
          }
          onEnterCityZone(nearestCity);
      } else if (sceneMode === 'city') {
          if (playerPos.z > 18) onEnterCityZone(null); 
          if (Math.sqrt(playerPos.x**2 + (-8 - playerPos.z)**2) < 5) onEnterCityZone({ ...currentCity!, id: 'npc_interaction' }); 
          else if (playerPos.z <= 18) onEnterCityZone({ ...currentCity!, id: 'walking' });
      }
    }, 16); 
    return () => clearInterval(interval);
  }, [keys, mobileInput, playerPos, isViewActive, setPlayerPos, onEnterCityZone, targetRotation, sceneMode, currentCity, enemies]);

  return (
    <Canvas shadows dpr={[1, 1.5]} performance={{ min: 0.5 }}>
      <PerspectiveCamera makeDefault position={[0, 30, 30]} fov={50} />
      <ambientLight intensity={0.4} color="#ccccff" />
      <hemisphereLight args={['#87ceeb', '#3f2e18', 0.5]} />
      <directionalLight position={[80, 100, 50]} intensity={1.5} castShadow shadow-bias={-0.0005} shadow-mapSize={[2048, 2048]}>
        <orthographicCamera attach="shadow-camera" args={[-100, 100, 100, -100, 0.1, 500]} />
      </directionalLight>
      <Stars radius={200} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
      <Environment preset="night" />
      <fog attach="fog" args={['#0f172a', 30, 140]} />
      <ParticleSystem events={particles} />

      {sceneMode === 'overworld' ? (
        <>
            <RealisticTerrain />
            <RoadSystem />
            <WorldDecorations obstaclesRef={obstaclesRef} />
            {CITIES.map(city => <CityMarker key={city.id} city={city} />)}
            {enemies.map(enemy => (
                <EnemyModel key={enemy.id} enemy={enemy} onClick={() => handleClickAttack(enemy.id)} isSelected={targetEnemyId === enemy.id} />
            ))}
        </>
      ) : (
        currentCity && 
        <group>
             <pointLight position={[0, 20, 0]} intensity={2} color={currentCity.color} distance={60} decay={2} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
                <planeGeometry args={[60, 60]} />
                <meshStandardMaterial color="#334155" />
            </mesh>
            <group position={[0, 0, -8]}>
                <mesh position={[0, 1.5, 0]} castShadow><capsuleGeometry args={[0.5, 1.5, 4]} /><meshStandardMaterial color="#fbbf24" /></mesh>
            </group>
             <group position={[0, 0, 20]}>
                <Text position={[0, 2, 0]} fontSize={1} color="red">SAÍDA</Text>
            </group>
        </group>
      )}

      <Player position={playerPos} isMoving={isMoving} equippedItem={equippedItem} rotationTarget={targetRotation} stats={playerStats} />
      <CameraFollow target={playerPos} />
    </Canvas>
  );
};
