import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Trophy, XCircle, Globe, Play, RotateCcw } from 'lucide-react';
import GameCanvas from './components/GameCanvas';
import { GameState, Language } from './types';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [language, setLanguage] = useState<Language>('zh');
  const [finalScore, setFinalScore] = useState(0);
  const [isVictory, setIsVictory] = useState(false);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'zh' : 'en');
  };

  const startGame = () => {
    setGameState(GameState.PLAYING);
  };

  const handleGameEnd = useCallback((won: boolean, score: number) => {
    setIsVictory(won);
    setFinalScore(score);
    setGameState(won ? GameState.WON : GameState.LOST);
  }, []);

  const t = {
    en: {
      title: "Logan Nova Defense",
      start: "Start Game",
      victory: "Victory!",
      defeat: "Game Over",
      score: "Final Score",
      playAgain: "Play Again",
      desc: "Defend your cities from falling rockets. Click to launch interceptors.",
      mission: "Mission: Reach 1000 points to win.",
      warning: "If all 3 batteries are destroyed, you fail.",
      lang: "中文"
    },
    zh: {
      title: "光头强新星防御",
      start: "开始游戏",
      victory: "任务成功！",
      defeat: "防线崩溃",
      score: "最终得分",
      playAgain: "再玩一次",
      desc: "保卫你的城市免受火箭袭击。点击屏幕发射拦截导弹。",
      mission: "任务：达到 1000 分即可获胜。",
      warning: "如果 3 座炮台全部被毁，任务失败。",
      lang: "English"
    }
  }[language];

  return (
    <div className="min-h-screen bg-[#87CEEB] text-white flex flex-col font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="p-4 flex justify-between items-center border-bottom border-white/10">
        <div className="flex items-center gap-2">
          <Shield className="text-blue-500 w-6 h-6" />
          <h1 className="text-xl font-bold tracking-tight uppercase italic">{t.title}</h1>
        </div>
        <button 
          onClick={toggleLanguage}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/20 hover:bg-white/10 transition-colors text-sm font-medium"
        >
          <Globe className="w-4 h-4" />
          {t.lang}
        </button>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col items-center justify-center p-4">
        <AnimatePresence mode="wait">
          {gameState === GameState.START && (
            <motion.div 
              key="start"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="max-w-md w-full text-center space-y-8 bg-zinc-900/50 p-8 rounded-3xl border border-white/10 backdrop-blur-xl"
            >
              <div className="space-y-4">
                <h2 className="text-4xl font-black italic uppercase tracking-tighter text-blue-500">
                  {t.title}
                </h2>
                <p className="text-zinc-400 leading-relaxed">
                  {t.desc}
                </p>
              </div>

              <div className="space-y-3 text-sm text-zinc-500 font-mono uppercase">
                <p>• {t.mission}</p>
                <p>• {t.warning}</p>
              </div>

              <button 
                onClick={startGame}
                className="group relative w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 overflow-hidden"
              >
                <Play className="w-5 h-5 fill-current" />
                {t.start}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-500" />
              </button>
            </motion.div>
          )}

          {gameState === GameState.PLAYING && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full max-w-5xl"
            >
              <GameCanvas 
                gameState={gameState} 
                onGameEnd={handleGameEnd} 
                language={language}
              />
            </motion.div>
          )}

          {(gameState === GameState.WON || gameState === GameState.LOST) && (
            <motion.div 
              key="end"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md w-full text-center space-y-8 bg-zinc-900/50 p-8 rounded-3xl border border-white/10 backdrop-blur-xl"
            >
              <div className="flex justify-center">
                {isVictory ? (
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <Trophy className="w-10 h-10 text-emerald-500" />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
                    <XCircle className="w-10 h-10 text-red-500" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h2 className={`text-3xl font-black uppercase italic ${isVictory ? 'text-emerald-500' : 'text-red-500'}`}>
                  {isVictory ? t.victory : t.defeat}
                </h2>
                <div className="text-zinc-400 font-mono uppercase tracking-widest">
                  {t.score}: <span className="text-white text-2xl font-bold">{finalScore}</span>
                </div>
              </div>

              <button 
                onClick={startGame}
                className="group relative w-full py-4 bg-white text-black hover:bg-zinc-200 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                {t.playAgain}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-zinc-600 text-[10px] uppercase tracking-[0.2em] font-mono">
        &copy; 2024 Tina Nova Defense Systems // Intercept Protocol Active
      </footer>
    </div>
  );
}
