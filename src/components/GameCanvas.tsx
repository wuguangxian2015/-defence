import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Point, Missile, Rocket, Explosion, City, Battery, GameState, Language 
} from '../types';
import { 
  CANVAS_WIDTH, CANVAS_HEIGHT, CITY_COUNT, BATTERY_COUNT, 
  INITIAL_MISSILES_SIDE, INITIAL_MISSILES_CENTER, 
  ROCKET_SPAWN_RATE, ROCKET_SPEED_MIN, ROCKET_SPEED_MAX,
  MISSILE_SPEED, EXPLOSION_MAX_RADIUS, EXPLOSION_GROWTH_RATE,
  WIN_SCORE, SCORE_PER_KILL, COLORS
} from '../constants';

interface GameCanvasProps {
  gameState: GameState;
  onGameEnd: (won: boolean, score: number) => void;
  language: Language;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, onGameEnd, language }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  
  // Game State Refs (to avoid closure issues in game loop)
  const scoreRef = useRef(0);
  const citiesRef = useRef<City[]>([]);
  const batteriesRef = useRef<Battery[]>([]);
  const missilesRef = useRef<Missile[]>([]);
  const rocketsRef = useRef<Rocket[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  
  const [hudScore, setHudScore] = useState(0);
  const [hudMissiles, setHudMissiles] = useState<number[]>([]);

  const initGame = useCallback(() => {
    scoreRef.current = 0;
    setHudScore(0);
    
    // Initialize batteries
    const batteries: Battery[] = [
      { id: 'b0', x: 40, missiles: INITIAL_MISSILES_SIDE, maxMissiles: INITIAL_MISSILES_SIDE, isDestroyed: false },
      { id: 'b1', x: CANVAS_WIDTH / 2, missiles: INITIAL_MISSILES_CENTER, maxMissiles: INITIAL_MISSILES_CENTER, isDestroyed: false },
      { id: 'b2', x: CANVAS_WIDTH - 40, missiles: INITIAL_MISSILES_SIDE, maxMissiles: INITIAL_MISSILES_SIDE, isDestroyed: false },
    ];
    batteriesRef.current = batteries;
    setHudMissiles(batteries.map(b => b.missiles));

    // Initialize cities
    const cities: City[] = [];
    const spacing = (CANVAS_WIDTH - 200) / (CITY_COUNT - 1);
    for (let i = 0; i < CITY_COUNT; i++) {
      cities.push({
        id: `c${i}`,
        x: 100 + i * spacing,
        isDestroyed: false
      });
    }
    citiesRef.current = cities;
    
    missilesRef.current = [];
    rocketsRef.current = [];
    explosionsRef.current = [];
  }, []);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      initGame();
    }
  }, [gameState, initGame]);

  const handleCanvasClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (gameState !== GameState.PLAYING) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    // Don't fire if clicking too low (near ground)
    if (y > CANVAS_HEIGHT - 60) return;

    // Find closest battery with missiles
    let bestBatteryIdx = -1;
    let minDist = Infinity;

    batteriesRef.current.forEach((b, idx) => {
      if (!b.isDestroyed && b.missiles > 0) {
        const dist = Math.abs(b.x - x);
        if (dist < minDist) {
          minDist = dist;
          bestBatteryIdx = idx;
        }
      }
    });

    if (bestBatteryIdx !== -1) {
      const battery = batteriesRef.current[bestBatteryIdx];
      battery.missiles -= 1;
      setHudMissiles([...batteriesRef.current.map(b => b.missiles)]);

      missilesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        start: { x: battery.x, y: CANVAS_HEIGHT - 40 },
        current: { x: battery.x, y: CANVAS_HEIGHT - 40 },
        target: { x, y },
        speed: MISSILE_SPEED,
        progress: 0
      });
    }
  };

  const update = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;

    // 1. Spawn Rockets
    if (Math.random() < ROCKET_SPAWN_RATE) {
      const startX = Math.random() * CANVAS_WIDTH;
      // Target a random city or battery
      const targets = [
        ...citiesRef.current.filter(c => !c.isDestroyed).map(c => ({ x: c.x, y: CANVAS_HEIGHT - 20, type: 'city', id: c.id })),
        ...batteriesRef.current.filter(b => !b.isDestroyed).map(b => ({ x: b.x, y: CANVAS_HEIGHT - 20, type: 'battery', id: b.id }))
      ];
      
      if (targets.length > 0) {
        const target = targets[Math.floor(Math.random() * targets.length)];
        rocketsRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          start: { x: startX, y: 0 },
          current: { x: startX, y: 0 },
          target: { x: target.x, y: target.y },
          speed: ROCKET_SPEED_MIN + Math.random() * (ROCKET_SPEED_MAX - ROCKET_SPEED_MIN),
          progress: 0
        });
      }
    }

    // 2. Update Missiles
    missilesRef.current.forEach((m, idx) => {
      const dx = m.target.x - m.start.x;
      const dy = m.target.y - m.start.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = m.speed / dist;
      
      m.progress += step;
      m.current.x = m.start.x + dx * m.progress;
      m.current.y = m.start.y + dy * m.progress;

      if (m.progress >= 1) {
        // Create explosion
        explosionsRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          x: m.target.x,
          y: m.target.y,
          radius: 0,
          maxRadius: EXPLOSION_MAX_RADIUS,
          growthRate: EXPLOSION_GROWTH_RATE,
          isShrinking: false
        });
        missilesRef.current.splice(idx, 1);
      }
    });

    // 3. Update Rockets
    rocketsRef.current.forEach((r, idx) => {
      const dx = r.target.x - r.start.x;
      const dy = r.target.y - r.start.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = r.speed / dist;

      r.progress += step;
      r.current.x = r.start.x + dx * r.progress;
      r.current.y = r.start.y + dy * r.progress;

      // Check collision with ground/target
      if (r.progress >= 1) {
        // Impact!
        explosionsRef.current.push({
          id: Math.random().toString(36).substr(2, 9),
          x: r.target.x,
          y: r.target.y,
          radius: 0,
          maxRadius: EXPLOSION_MAX_RADIUS / 2,
          growthRate: EXPLOSION_GROWTH_RATE,
          isShrinking: false
        });

        // Destroy target
        const city = citiesRef.current.find(c => Math.abs(c.x - r.target.x) < 5);
        if (city) city.isDestroyed = true;
        
        const battery = batteriesRef.current.find(b => Math.abs(b.x - r.target.x) < 5);
        if (battery) battery.isDestroyed = true;

        rocketsRef.current.splice(idx, 1);
      }
    });

    // 4. Update Explosions
    explosionsRef.current.forEach((e, idx) => {
      if (!e.isShrinking) {
        e.radius += e.growthRate;
        if (e.radius >= e.maxRadius) {
          e.isShrinking = true;
        }
      } else {
        e.radius -= e.growthRate;
        if (e.radius <= 0) {
          explosionsRef.current.splice(idx, 1);
        }
      }

      // Check collision with rockets
      rocketsRef.current.forEach((r, rIdx) => {
        const dx = r.current.x - e.x;
        const dy = r.current.y - e.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < e.radius) {
          // Rocket destroyed
          rocketsRef.current.splice(rIdx, 1);
          scoreRef.current += SCORE_PER_KILL;
          setHudScore(scoreRef.current);
          
          // Secondary explosion
          explosionsRef.current.push({
            id: Math.random().toString(36).substr(2, 9),
            x: r.current.x,
            y: r.current.y,
            radius: 0,
            maxRadius: EXPLOSION_MAX_RADIUS * 0.8,
            growthRate: EXPLOSION_GROWTH_RATE,
            isShrinking: false
          });
        }
      });
    });

    // 5. Check Game Over / Victory
    const allBatteriesDestroyed = batteriesRef.current.every(b => b.isDestroyed);
    if (allBatteriesDestroyed) {
      onGameEnd(false, scoreRef.current);
    } else if (scoreRef.current >= WIN_SCORE) {
      onGameEnd(true, scoreRef.current);
    }

  }, [gameState, onGameEnd]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Ground
    ctx.fillStyle = COLORS.GROUND;
    ctx.fillRect(0, CANVAS_HEIGHT - 20, CANVAS_WIDTH, 20);

    // Draw Cities
    citiesRef.current.forEach(c => {
      if (!c.isDestroyed) {
        ctx.fillStyle = COLORS.CITY;
        ctx.fillRect(c.x - 15, CANVAS_HEIGHT - 35, 30, 15);
        // Add some "windows"
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(c.x - 10, CANVAS_HEIGHT - 30, 4, 4);
        ctx.fillRect(c.x + 6, CANVAS_HEIGHT - 30, 4, 4);
      }
    });

    // Draw Batteries
    batteriesRef.current.forEach(b => {
      if (!b.isDestroyed) {
        ctx.fillStyle = COLORS.BATTERY;
        ctx.beginPath();
        ctx.moveTo(b.x - 20, CANVAS_HEIGHT - 20);
        ctx.lineTo(b.x, CANVAS_HEIGHT - 50);
        ctx.lineTo(b.x + 20, CANVAS_HEIGHT - 20);
        ctx.fill();
        
        // Draw missile count indicator
        ctx.fillStyle = COLORS.TEXT;
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(b.missiles.toString(), b.x, CANVAS_HEIGHT - 55);
      }
    });

    // Draw Rockets
    rocketsRef.current.forEach(r => {
      // Draw trail
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.start.x, r.start.y);
      ctx.lineTo(r.current.x, r.current.y);
      ctx.stroke();
      
      // Draw Missile Icon
      const angle = Math.atan2(r.target.y - r.start.y, r.target.x - r.start.x) + Math.PI / 2;
      ctx.save();
      ctx.translate(r.current.x, r.current.y);
      ctx.rotate(angle);
      
      ctx.fillStyle = COLORS.ROCKET;
      // Body
      ctx.fillRect(-4, -12, 8, 20);
      // Nose
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.lineTo(0, -24);
      ctx.lineTo(4, -12);
      ctx.fill();
      // Fins
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(-10, 12);
      ctx.lineTo(-4, 8);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(10, 12);
      ctx.lineTo(4, 8);
      ctx.fill();
      
      ctx.restore();
    });

    // Draw Missiles
    missilesRef.current.forEach(m => {
      ctx.strokeStyle = COLORS.MISSILE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(m.start.x, m.start.y);
      ctx.lineTo(m.current.x, m.current.y);
      ctx.stroke();

      // Target X
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(m.target.x - 3, m.target.y - 3);
      ctx.lineTo(m.target.x + 3, m.target.y + 3);
      ctx.moveTo(m.target.x + 3, m.target.y - 3);
      ctx.lineTo(m.target.x - 3, m.target.y + 3);
      ctx.stroke();
    });

    // Draw Explosions
    explosionsRef.current.forEach(e => {
      ctx.fillStyle = COLORS.EXPLOSION;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner white core
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
    });

  }, []);

  const loop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    update();
    draw(ctx);
    
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-black overflow-hidden">
      {/* HUD */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
        <div className="bg-black/50 p-2 rounded border border-white/20">
          <p className="text-white font-mono text-sm uppercase tracking-wider">
            {language === 'en' ? 'Score' : '得分'}: {hudScore} / {WIN_SCORE}
          </p>
        </div>
        
        <div className="flex gap-4">
          {hudMissiles.map((count, i) => (
            <div key={i} className="bg-black/50 p-2 rounded border border-white/20 text-center">
              <p className="text-xs text-gray-400 uppercase mb-1">
                {i === 1 ? (language === 'en' ? 'Center' : '中间') : (i === 0 ? (language === 'en' ? 'Left' : '左侧') : (language === 'en' ? 'Right' : '右侧'))}
              </p>
              <p className={`font-mono text-lg ${count === 0 ? 'text-red-500' : 'text-green-400'}`}>
                {count}
              </p>
            </div>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onClick={handleCanvasClick}
        onTouchStart={handleCanvasClick}
        className="w-full max-w-4xl aspect-[4/3] bg-black cursor-crosshair shadow-2xl border border-white/10"
      />
      
      <div className="mt-4 text-gray-500 text-xs font-mono uppercase tracking-widest">
        {language === 'en' ? 'Click to Intercept' : '点击进行拦截'}
      </div>
    </div>
  );
};

export default GameCanvas;
