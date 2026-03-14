import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Users, 
  AlertCircle, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  UserPlus, 
  X,
  Info,
  Save,
  RotateCcw
} from 'lucide-react';
import { PLAYERS, GAMES, Player, GameDefinition } from './constants';
import { GameState, ValidationResult } from './types';

export default function App() {
  const [gameStates, setGameStates] = useState<GameState[]>(
    GAMES.map(g => ({ gameNumber: g.number, playerIds: Array(g.playerCount).fill(''), win: null }))
  );
  const [homeTeamName, setHomeTeamName] = useState('HOME');
  const [awayTeamName, setAwayTeamName] = useState('AWAY');
  const [myTeamSide, setMyTeamSide] = useState<'HOME' | 'AWAY'>('HOME');
  const [expandedGame, setExpandedGame] = useState<number | null>(1);
  const [showSummary, setShowSummary] = useState(false);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('zero-league-state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setGameStates(parsed);
        } else if (parsed.gameStates) {
          setGameStates(parsed.gameStates);
          if (parsed.homeTeamName) setHomeTeamName(parsed.homeTeamName);
          if (parsed.awayTeamName) setAwayTeamName(parsed.awayTeamName);
          if (parsed.myTeamSide) setMyTeamSide(parsed.myTeamSide);
        }
      } catch (e) {
        console.error("Failed to load state", e);
      }
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    const stateToSave = {
      gameStates,
      homeTeamName,
      awayTeamName,
      myTeamSide
    };
    localStorage.setItem('zero-league-state', JSON.stringify(stateToSave));
  }, [gameStates, homeTeamName, awayTeamName, myTeamSide]);

  const handlePlayerChange = (gameNumber: number, playerIndex: number, playerId: string) => {
    setGameStates(prev => prev.map(gs => {
      if (gs.gameNumber === gameNumber) {
        const newPlayerIds = [...gs.playerIds];
        newPlayerIds[playerIndex] = playerId;
        return { ...gs, playerIds: newPlayerIds };
      }
      return gs;
    }));
  };

  const toggleWin = (gameNumber: number, win: boolean) => {
    setGameStates(prev => prev.map(gs => {
      if (gs.gameNumber === gameNumber) {
        return { ...gs, win: gs.win === win ? null : win };
      }
      return gs;
    }));
  };

  const resetAll = () => {
    if (window.confirm('全ての入力をリセットしますか？')) {
      setGameStates(GAMES.map(g => ({ gameNumber: g.number, playerIds: Array(g.playerCount).fill(''), win: null })));
      setHomeTeamName('HOME');
      setAwayTeamName('AWAY');
      setMyTeamSide('HOME');
      localStorage.removeItem('zero-league-state');
    }
  };

  // Validation Logic
  const validation = useMemo(() => {
    const results: Record<number, ValidationResult> = {};
    const playerStats: Record<string, { total: number, '501Doubles': number, 'CricketDoubles': number, 'Singles': number }> = {};

    PLAYERS.forEach(p => {
      playerStats[p.id] = { total: 0, '501Doubles': 0, 'CricketDoubles': 0, 'Singles': 0 };
    });

    // Calculate stats and check per-game duplicates
    gameStates.forEach(gs => {
      const gameDef = GAMES.find(g => g.number === gs.gameNumber)!;
      const errors: string[] = [];
      const seenInGame = new Set<string>();

      gs.playerIds.forEach(pid => {
        if (!pid) return;
        
        // Internal duplicate check
        if (seenInGame.has(pid)) {
          errors.push(`同じゲーム内でプレイヤーが重複しています`);
        }
        seenInGame.add(pid);

        // Stats tracking
        if (playerStats[pid]) {
          playerStats[pid].total++;
          if (gameDef.type === 'Doubles') {
            if (gameDef.category === '501') playerStats[pid]['501Doubles']++;
            if (gameDef.category === 'Cricket') playerStats[pid]['CricketDoubles']++;
          }
          if (gameDef.type === 'Singles') {
            playerStats[pid]['Singles']++;
          }
        }
      });

      results[gs.gameNumber] = { isValid: errors.length === 0, errors };
    });

    // Cross-game combination check (1 and 14)
    const g1 = gameStates.find(gs => gs.gameNumber === 1);
    const g14 = gameStates.find(gs => gs.gameNumber === 14);
    if (g1 && g14) {
      const g1Set = new Set(g1.playerIds.filter(id => id !== ''));
      const g14Set = new Set(g14.playerIds.filter(id => id !== ''));
      
      if (g1Set.size === 3 && g14Set.size === 3) {
        let match = true;
        g1Set.forEach(id => { if (!g14Set.has(id)) match = false; });
        if (match) {
          results[1].errors.push("Game 1と14で同じ組み合わせは不可です");
          results[1].isValid = false;
          results[14].errors.push("Game 1と14で同じ組み合わせは不可です");
          results[14].isValid = false;
        }
      }
    }

    // Global limit checks
    Object.entries(playerStats).forEach(([pid, stats]) => {
      const playerName = PLAYERS.find(p => p.id === pid)?.name || pid;
      if (stats['501Doubles'] > 2) {
        gameStates.forEach(gs => {
          const gDef = GAMES.find(g => g.number === gs.gameNumber)!;
          if (gDef.category === '501' && gDef.type === 'Doubles' && gs.playerIds.includes(pid)) {
            results[gs.gameNumber].errors.push(`${playerName}: 501ダブルス上限(2)超過`);
            results[gs.gameNumber].isValid = false;
          }
        });
      }
      if (stats['CricketDoubles'] > 2) {
        gameStates.forEach(gs => {
          const gDef = GAMES.find(g => g.number === gs.gameNumber)!;
          if (gDef.category === 'Cricket' && gDef.type === 'Doubles' && gs.playerIds.includes(pid)) {
            results[gs.gameNumber].errors.push(`${playerName}: クリケットダブルス上限(2)超過`);
            results[gs.gameNumber].isValid = false;
          }
        });
      }
      if (stats['Singles'] > 1) {
        gameStates.forEach(gs => {
          const gDef = GAMES.find(g => g.number === gs.gameNumber)!;
          if (gDef.type === 'Singles' && gs.playerIds.includes(pid)) {
            results[gs.gameNumber].errors.push(`${playerName}: シングルス上限(1)超過`);
            results[gs.gameNumber].isValid = false;
          }
        });
      }
    });

    return { results, playerStats };
  }, [gameStates]);

  const homeScore = useMemo(() => {
    return gameStates.reduce((acc, gs) => {
      if (gs.win === null) return acc;
      if (myTeamSide === 'HOME') {
        return gs.win ? acc + 1 : acc;
      } else {
        return gs.win ? acc : acc + 1;
      }
    }, 0);
  }, [gameStates, myTeamSide]);

  const awayScore = useMemo(() => {
    return gameStates.reduce((acc, gs) => {
      if (gs.win === null) return acc;
      if (myTeamSide === 'AWAY') {
        return gs.win ? acc + 1 : acc;
      } else {
        return gs.win ? acc : acc + 1;
      }
    }, 0);
  }, [gameStates, myTeamSide]);

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans pb-20">
      {/* Header */}
      <header className="bg-[#141414] text-[#E4E3E0] p-4 sticky top-0 z-30 shadow-lg">
        <div className="flex justify-between items-center max-w-2xl mx-auto">
          <div>
            <h1 className="text-xl font-bold tracking-tight italic serif">ZERO LEAGUE</h1>
            <p className="text-[10px] opacity-60 uppercase tracking-widest font-mono">Result Sheet Manager</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setShowSummary(!showSummary)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <Users size={20} />
            </button>
            <button 
              onClick={resetAll}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Score Summary */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-black/5 flex justify-between items-center relative overflow-hidden">
          {/* My Team Indicator Background */}
          <motion.div 
            animate={{ x: myTeamSide === 'HOME' ? '0%' : '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute inset-y-0 left-0 w-1/2 bg-emerald-50/50 pointer-events-none"
          />

          <div className="text-center flex-1 z-10">
            <div className="flex flex-col items-center gap-1">
              <input 
                type="text"
                value={homeTeamName}
                onChange={(e) => setHomeTeamName(e.target.value)}
                className="w-full text-[10px] uppercase tracking-widest opacity-50 text-center bg-transparent border-none focus:outline-none focus:opacity-100 placeholder:opacity-30"
                placeholder="HOME TEAM"
              />
              <button 
                onClick={() => setMyTeamSide('HOME')}
                className={`px-2 py-0.5 rounded-full text-[8px] font-bold tracking-tighter transition-all ${
                  myTeamSide === 'HOME' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-black/5 text-black/30 hover:bg-black/10'
                }`}
              >
                {myTeamSide === 'HOME' ? 'MY TEAM' : 'SET AS MY TEAM'}
              </button>
            </div>
            <p className="text-4xl font-bold font-mono mt-2">{homeScore}</p>
          </div>

          <div className="px-4 text-2xl font-light opacity-20 italic z-10">VS</div>

          <div className="text-center flex-1 z-10">
            <div className="flex flex-col items-center gap-1">
              <input 
                type="text"
                value={awayTeamName}
                onChange={(e) => setAwayTeamName(e.target.value)}
                className="w-full text-[10px] uppercase tracking-widest opacity-50 text-center bg-transparent border-none focus:outline-none focus:opacity-100 placeholder:opacity-30"
                placeholder="AWAY TEAM"
              />
              <button 
                onClick={() => setMyTeamSide('AWAY')}
                className={`px-2 py-0.5 rounded-full text-[8px] font-bold tracking-tighter transition-all ${
                  myTeamSide === 'AWAY' 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-black/5 text-black/30 hover:bg-black/10'
                }`}
              >
                {myTeamSide === 'AWAY' ? 'MY TEAM' : 'SET AS MY TEAM'}
              </button>
            </div>
            <p className="text-4xl font-bold font-mono mt-2">{awayScore}</p>
          </div>
        </div>

        {/* Participation Status Bar (At a glance) */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-black/5 overflow-x-auto whitespace-nowrap scrollbar-hide">
          <div className="flex gap-4 items-center">
            <div className="flex items-center gap-2 shrink-0 border-r border-black/5 pr-4">
              <Users size={16} className="opacity-30" />
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Status</span>
            </div>
            <div className="flex gap-3">
              {PLAYERS.map(player => {
                const stats = validation.playerStats[player.id];
                if (stats.total === 0) return null;
                return (
                  <div key={player.id} className="flex items-center gap-1.5 bg-[#F5F5F0] px-2.5 py-1 rounded-full border border-black/5">
                    <span className="text-xs font-bold">{player.name}</span>
                    <span className="text-[10px] font-mono bg-[#141414] text-white px-1.5 rounded-full">
                      {stats.total}
                    </span>
                  </div>
                );
              })}
              {Object.values(validation.playerStats).every((s: any) => s.total === 0) && (
                <span className="text-xs opacity-30 italic">プレイヤー未選択</span>
              )}
            </div>
          </div>
        </div>

        {/* Game List */}
        <div className="space-y-3">
          {GAMES.map((game) => {
            const state = gameStates.find(gs => gs.gameNumber === game.number)!;
            const res = validation.results[game.number];
            const isExpanded = expandedGame === game.number;

            return (
              <div 
                key={game.number}
                className={`bg-white rounded-2xl border transition-all duration-300 ${
                  res.isValid ? 'border-black/5' : 'border-red-200 bg-red-50/30'
                }`}
              >
                <button 
                  onClick={() => setExpandedGame(isExpanded ? null : game.number)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-[#141414] text-white flex items-center justify-center font-mono text-sm">
                      {game.number}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm">{game.label}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] uppercase tracking-wider opacity-50">{game.type}</span>
                        {!res.isValid && (
                          <span className="flex items-center gap-0.5 text-red-500 text-[10px] font-bold">
                            <AlertCircle size={10} /> ERROR
                          </span>
                        )}
                        {state.playerIds.every(id => id !== '') && res.isValid && (
                          <CheckCircle2 size={12} className="text-emerald-500" />
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {state.win !== null && (
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        state.win ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {state.win ? 'WIN' : 'LOSE'}
                      </span>
                    )}
                    {isExpanded ? <ChevronUp size={20} className="opacity-30" /> : <ChevronDown size={20} className="opacity-30" />}
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 border-t border-black/5 space-y-4">
                        {/* Player Selectors */}
                        <div className="grid gap-3 mt-4">
                          {Array.from({ length: game.playerCount }).map((_, idx) => (
                            <div key={idx} className="space-y-2 p-3 bg-[#F5F5F0] rounded-xl">
                              <div className="flex gap-2">
                                <div className="flex-1 relative">
                                  <select 
                                    value={state.playerIds[idx]}
                                    onChange={(e) => handlePlayerChange(game.number, idx, e.target.value)}
                                    className="w-full h-12 pl-10 pr-4 bg-white rounded-xl text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-black/5"
                                  >
                                    <option value="">プレイヤーを選択</option>
                                    {PLAYERS.map(p => {
                                      const stats = validation.playerStats[p.id];
                                      return (
                                        <option key={p.id} value={p.id}>
                                          {p.name} ({stats.total}回)
                                        </option>
                                      );
                                    })}
                                  </select>
                                  <Users className="absolute left-3 top-3.5 opacity-30" size={18} />
                                  <div className="absolute right-3 top-3.5 pointer-events-none">
                                    <ChevronDown size={18} className="opacity-30" />
                                  </div>
                                </div>
                                <div className="min-w-[80px] h-12 px-3 bg-white border border-black/10 rounded-xl flex items-center justify-center text-xs font-mono font-bold text-[#141414]">
                                  {state.playerIds[idx] || 'ID'}
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <input 
                                  type="text" 
                                  placeholder="Ave." 
                                  className="flex-1 h-10 px-3 bg-white rounded-lg text-xs focus:outline-none"
                                />
                                <input 
                                  type="text" 
                                  placeholder="Awards" 
                                  className="flex-1 h-10 px-3 bg-white rounded-lg text-xs focus:outline-none"
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Win/Lose Toggle */}
                        <div className="flex gap-2 pt-2">
                          <button 
                            onClick={() => toggleWin(game.number, true)}
                            className={`flex-1 h-12 rounded-xl text-xs font-bold transition-all ${
                              state.win === true 
                                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                                : 'bg-[#F5F5F0] text-emerald-600'
                            }`}
                          >
                            WIN
                          </button>
                          <button 
                            onClick={() => toggleWin(game.number, false)}
                            className={`flex-1 h-12 rounded-xl text-xs font-bold transition-all ${
                              state.win === false 
                                ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
                                : 'bg-[#F5F5F0] text-red-600'
                            }`}
                          >
                            LOSE
                          </button>
                        </div>

                        {/* Constraints & Errors */}
                        {game.constraints && (
                          <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-xl text-[10px] text-blue-700">
                            <Info size={14} className="mt-0.5 shrink-0" />
                            <p>{game.constraints}</p>
                          </div>
                        )}
                        
                        {!res.isValid && (
                          <div className="space-y-1">
                            {res.errors.map((err, i) => (
                              <div key={i} className="flex items-start gap-2 p-3 bg-red-50 rounded-xl text-[10px] text-red-700 font-bold">
                                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                <p>{err}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </main>

      {/* Summary Modal */}
      <AnimatePresence>
        {showSummary && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-black/5 flex justify-between items-center">
                <h2 className="text-lg font-bold">参加状況サマリー</h2>
                <button onClick={() => setShowSummary(false)} className="p-2 rounded-full hover:bg-black/5">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                {PLAYERS.map(player => {
                  const stats = validation.playerStats[player.id];
                  if (stats.total === 0) return null;

                  return (
                    <div key={player.id} className="p-4 bg-[#F5F5F0] rounded-2xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="font-bold">{player.name}</span>
                        <span className="text-[10px] font-mono opacity-50">{player.id}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <StatItem label="Total" value={stats.total} />
                        <StatItem label="501 Dbl" value={stats['501Doubles']} max={2} />
                        <StatItem label="Cri Dbl" value={stats['CricketDoubles']} max={2} />
                        <StatItem label="Singles" value={stats['Singles']} max={1} />
                      </div>
                    </div>
                  );
                })}
                {(Object.values(validation.playerStats) as any[]).every(s => s.total === 0) && (
                  <p className="text-center py-10 opacity-30 text-sm">データがありません</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Actions */}
      <div className="fixed bottom-6 right-6 flex flex-col gap-3">
        <button 
          onClick={() => window.print()}
          className="w-14 h-14 rounded-full bg-[#141414] text-white shadow-xl flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
        >
          <Save size={24} />
        </button>
      </div>
    </div>
  );
}

function StatItem({ label, value, max }: { label: string, value: number, max?: number }) {
  const isOver = max !== undefined && value > max;
  return (
    <div className={`p-2 rounded-xl border ${isOver ? 'bg-red-50 border-red-200' : 'bg-white border-black/5'}`}>
      <p className="text-[8px] uppercase tracking-widest opacity-50 mb-0.5">{label}</p>
      <p className={`text-lg font-bold font-mono ${isOver ? 'text-red-500' : ''}`}>
        {value}{max !== undefined && <span className="text-[10px] opacity-30 ml-1">/ {max}</span>}
      </p>
    </div>
  );
}
