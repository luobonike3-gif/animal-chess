import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Trophy, RotateCcw, History, Info, ChevronRight, ChevronLeft } from 'lucide-react';
import { Player, Piece, GameState, Animal } from './types';
import { 
  BOARD_WIDTH, 
  BOARD_HEIGHT, 
  CELLS, 
  INITIAL_PIECES, 
  ANIMAL_EMOJIS, 
  ANIMAL_NAMES 
} from './constants';
import { isValidMove, checkWinner, getPieceAt, getCell } from './utils/gameLogic';
import { getAIMove } from './utils/aiLogic';
import { useEffect, useRef } from 'react';
import { moveSound, captureSound, winSound, selectSound, playAnimalSound, clickSound, bgm } from './services/soundService';

const PieceComponent: React.FC<{
  piece: Piece;
  isSelected: boolean;
  isTargetable: boolean;
  onClick: () => void;
}> = ({ piece, isSelected, isTargetable, onClick }) => {
  const isRed = piece.player === 'red';
  
  return (
    <motion.div
      layoutId={piece.id}
      initial={false}
      animate={{
        scale: isSelected ? 1.15 : 1,
        zIndex: isSelected ? 30 : 10,
        y: isSelected ? -4 : 0,
      }}
      whileHover={{ scale: 1.05, y: -2 }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`
        absolute inset-0.5 flex flex-col items-center justify-center rounded-full cursor-pointer
        transition-all duration-300
        ${isRed 
          ? 'bg-gradient-to-br from-red-50 to-red-100 border-2 border-red-600/80 text-red-700 shadow-[0_4px_0_0_rgba(185,28,28,0.8)]' 
          : 'bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-600/80 text-blue-700 shadow-[0_4px_0_0_rgba(29,78,216,0.8)]'}
        ${isSelected ? 'ring-4 ring-yellow-400/60 !shadow-[0_8px_20px_rgba(0,0,0,0.2)]' : ''}
        ${isTargetable ? 'ring-4 ring-green-400/50 animate-pulse' : ''}
      `}
    >
      <div className="relative">
        <span className="text-2xl sm:text-3xl leading-none drop-shadow-sm">
          {ANIMAL_EMOJIS[piece.animal]}
        </span>
      </div>
      <span className={`text-[8px] sm:text-[10px] font-bold uppercase mt-0.5 leading-none tracking-tighter ${isRed ? 'text-red-800/60' : 'text-blue-800/60'}`}>
        {ANIMAL_NAMES[piece.animal]}
      </span>
      
      {/* Glossy effect */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
    </motion.div>
  );
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    pieces: INITIAL_PIECES,
    currentPlayer: 'blue',
    selectedPieceId: null,
    winner: null,
    history: [],
    lastMove: null,
    status: 'menu',
    mode: 'pvp',
    difficulty: 'medium',
  });

  const [showHistory, setShowHistory] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [bgmVolume, setBgmVolume] = useState(0.5);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  // BGM Management
  useEffect(() => {
    bgm.volume(bgmVolume);
  }, [bgmVolume]);

  useEffect(() => {
    if (isMuted) {
      bgm.pause();
    } else {
      // Browsers require interaction before playing audio
      // We try to play it, but it might fail if no interaction yet
      if (!bgm.playing()) {
        bgm.play();
      }
    }
  }, [isMuted]);

  // Handle first interaction to start BGM if browser blocked it
  useEffect(() => {
    const startBGM = () => {
      if (!isMuted && !bgm.playing()) {
        bgm.play();
      }
      window.removeEventListener('click', startBGM);
      window.removeEventListener('touchstart', startBGM);
    };
    window.addEventListener('click', startBGM);
    window.addEventListener('touchstart', startBGM);
    return () => {
      window.removeEventListener('click', startBGM);
      window.removeEventListener('touchstart', startBGM);
    };
  }, [isMuted]);

  const selectedPiece = useMemo(() => 
    gameState.pieces.find(p => p.id === gameState.selectedPieceId),
    [gameState.pieces, gameState.selectedPieceId]
  );

  const handleCellClick = useCallback((x: number, y: number) => {
    if (gameState.winner) return;

    const clickedPiece = getPieceAt(gameState.pieces, x, y);

    // If a piece is already selected
    if (selectedPiece) {
      // If clicking same piece, deselect
      if (selectedPiece.x === x && selectedPiece.y === y) {
        setGameState(prev => ({ ...prev, selectedPieceId: null }));
        return;
      }

      // Try to move or capture
      const moveResult = isValidMove(selectedPiece, x, y, gameState);
      if (moveResult.valid) {
        if (!isMuted) {
          const targetPiece = getPieceAt(gameState.pieces, x, y);
          if (targetPiece) {
            captureSound.play();
          } else {
            moveSound.play();
          }
        }

        const newPieces = gameState.pieces
          .filter(p => !(p.x === x && p.y === y)) // Remove captured piece
          .map(p => p.id === selectedPiece.id ? { ...p, x, y } : p); // Move selected piece

        const moveDesc = `${selectedPiece.player === 'red' ? '红' : '蓝'}${ANIMAL_NAMES[selectedPiece.animal]} (${selectedPiece.x},${selectedPiece.y}) -> (${x},${y})`;
        
        const nextState: GameState = {
          ...gameState,
          pieces: newPieces,
          currentPlayer: gameState.currentPlayer === 'red' ? 'blue' : 'red',
          selectedPieceId: null,
          history: [moveDesc, ...gameState.history].slice(0, 50),
          lastMove: { from: { x: selectedPiece.x, y: selectedPiece.y }, to: { x, y } },
        };

        const winner = checkWinner(nextState);
        if (winner && !isMuted) winSound.play();
        setGameState({ ...nextState, winner });
        return;
      } else {
        // If invalid move but clicked another own piece, select that instead
        if (clickedPiece && clickedPiece.player === gameState.currentPlayer) {
          setGameState(prev => ({ ...prev, selectedPieceId: clickedPiece.id }));
        } else {
          // Deselect if clicking invalid empty space or opponent piece
          setGameState(prev => ({ ...prev, selectedPieceId: null }));
        }
      }
    } else {
      // No piece selected, try to select one
      if (clickedPiece && clickedPiece.player === gameState.currentPlayer) {
        setGameState(prev => ({ ...prev, selectedPieceId: clickedPiece.id }));
        if (!isMuted) {
          selectSound.play();
          playAnimalSound(clickedPiece.animal, ANIMAL_NAMES[clickedPiece.animal]);
        }
      }
    }
  }, [gameState, selectedPiece]);

  const resetGame = () => {
    if (!isMuted) clickSound.play();
    setGameState(prev => ({
      ...prev,
      pieces: INITIAL_PIECES,
      currentPlayer: 'blue',
      selectedPieceId: null,
      winner: null,
      history: [],
      lastMove: null,
      status: 'playing',
    }));
  };

  const startGame = (mode: 'pvp' | 'ai') => {
    if (!isMuted) clickSound.play();
    setGameState(prev => ({ ...prev, status: 'playing', mode, difficulty: selectedDifficulty }));
  };

  // AI Turn Handling
  useEffect(() => {
    if (gameState.status === 'playing' && gameState.mode === 'ai' && gameState.currentPlayer === 'red' && !gameState.winner) {
      const timer = setTimeout(() => {
        const aiMove = getAIMove(gameState);
        if (aiMove) {
          const piece = gameState.pieces.find(p => p.id === aiMove.pieceId)!;
          const { x, y } = aiMove;
          
          const newPieces = gameState.pieces
            .filter(p => !(p.x === x && p.y === y))
            .map(p => p.id === piece.id ? { ...p, x, y } : p);

          const moveDesc = `红${ANIMAL_NAMES[piece.animal]} (${piece.x},${piece.y}) -> (${x},${y})`;
          
          const nextState: GameState = {
            ...gameState,
            pieces: newPieces,
            currentPlayer: 'blue',
            selectedPieceId: null,
            history: [moveDesc, ...gameState.history].slice(0, 50),
            lastMove: { from: { x: piece.x, y: piece.y }, to: { x, y } },
          };

          const winner = checkWinner(nextState);
          if (winner && !isMuted) winSound.play();
          setGameState({ ...nextState, winner });
          
          // Play AI move sound
          if (!isMuted) {
            const targetPiece = gameState.pieces.find(p => p.x === x && p.y === y);
            if (targetPiece) {
              captureSound.play();
            } else {
              moveSound.play();
            }
          }
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [gameState, isMuted]);

  if (gameState.status === 'menu') {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#0a0a0a] overflow-hidden relative">
        {/* Immersive Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-red-900/20 blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-900/20 blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
               style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </div>

        <div className="relative z-10 w-full max-w-4xl px-6 flex flex-col items-center">
          {/* Hero Section */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="mb-12 text-center"
          >
            <motion.div 
              animate={{ 
                y: [0, -10, 0],
                rotate: [0, 2, -2, 0]
              }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
              className="text-9xl mb-6 drop-shadow-[0_0_30px_rgba(255,255,255,0.1)]"
            >
              🐯
            </motion.div>
            
            <div className="relative">
              <motion.h1 
                initial={{ letterSpacing: "0.2em", opacity: 0 }}
                animate={{ letterSpacing: "-0.02em", opacity: 1 }}
                transition={{ duration: 1.2, ease: "circOut" }}
                className="text-7xl sm:text-9xl font-serif font-light text-white leading-none mb-2"
              >
                LUOBO
              </motion.h1>
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ delay: 0.5, duration: 1 }}
                className="h-px bg-gradient-to-r from-transparent via-white/30 to-transparent mb-4" 
              />
              <motion.h2 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="text-2xl sm:text-3xl font-serif italic text-white/60 tracking-[0.2em]"
              >
                斗兽棋 • JUNGLE CHESS
              </motion.h2>
            </div>
          </motion.div>

          {/* Action Section */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.8 }}
            className="w-full max-w-md space-y-8"
          >
            <div className="grid grid-cols-1 gap-4">
              <button 
                onClick={() => startGame('pvp')}
                className="group relative overflow-hidden py-5 bg-white text-black rounded-full font-bold text-xl transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_40px_rgba(255,255,255,0.1)]"
              >
                <span className="relative z-10 flex items-center justify-center gap-3">
                  真人对战 <ChevronRight size={24} className="group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-red-100 via-white to-blue-100 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>

              <div className="space-y-3">
                <button 
                  onClick={() => startGame('ai')}
                  className="group w-full py-5 bg-transparent text-white border border-white/20 rounded-full font-bold text-xl transition-all hover:bg-white/5 hover:border-white/40 active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  人机对战 <ChevronRight size={24} className="group-hover:translate-x-1 transition-transform" />
                </button>
                
                <div className="flex gap-2 p-1.5 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
                  {(['easy', 'medium', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        if (!isMuted) clickSound.play();
                        setSelectedDifficulty(d);
                      }}
                      className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-widest rounded-xl transition-all ${
                        selectedDifficulty === d 
                          ? 'bg-white text-black shadow-lg scale-[1.02]' 
                          : 'text-white/40 hover:text-white/80'
                      }`}
                    >
                      {d === 'easy' ? '简单' : d === 'medium' ? '普通' : '困难'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <button 
                onClick={() => {
                  if (!isMuted) clickSound.play();
                  setShowRules(true);
                }}
                className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm text-center hover:bg-white/10 transition-colors"
              >
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-1">Guide</p>
                <p className="text-white/80 font-mono text-xs flex items-center justify-center gap-2">
                  <Info size={12} /> 游戏指南
                </p>
              </button>
              <button 
                onClick={() => {
                  if (isMuted) clickSound.play();
                  setIsMuted(!isMuted);
                }}
                className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm text-center hover:bg-white/10 transition-colors"
              >
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-1">Audio</p>
                <p className="text-white/80 font-mono text-xs flex items-center justify-center gap-2">
                  {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />} {isMuted ? '已静音' : '音效开启'}
                </p>
              </button>
            </div>

            {/* Volume Slider in Menu */}
            {!isMuted && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-4 px-6 py-3 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm"
              >
                <Volume2 size={16} className="text-white/40" />
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  value={bgmVolume} 
                  onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
                  className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white"
                />
                <span className="text-[10px] font-mono text-white/40 w-8 text-right">
                  {Math.round(bgmVolume * 100)}%
                </span>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Rules Modal */}
        <AnimatePresence>
          {showRules && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
              onClick={() => setShowRules(false)}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-[#1a1a1a] border border-white/10 p-8 rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-serif text-white">游戏规则</h3>
                  <button onClick={() => setShowRules(false)} className="text-white/40 hover:text-white">✕</button>
                </div>
                <div className="space-y-6 text-white/70 text-sm leading-relaxed">
                  <section>
                    <h4 className="text-white font-bold mb-2 flex items-center gap-2">等级制度</h4>
                    <p>象(8) &gt; 狮(7) &gt; 虎(6) &gt; 豹(5) &gt; 狼(4) &gt; 狗(3) &gt; 猫(2) &gt; 鼠(1)。<br/>
                    <span className="text-red-400">特殊：鼠可以吃象。</span></p>
                  </section>
                  <section>
                    <h4 className="text-white font-bold mb-2">地形规则</h4>
                    <ul className="list-disc list-inside space-y-2">
                      <li><span className="text-blue-400">小河</span>：仅鼠可进入。狮虎可跳过，但河中不能有鼠。</li>
                      <li><span className="text-red-400">陷阱</span>：进入对方陷阱的棋子，任何等级皆可捕食。</li>
                      <li><span className="text-yellow-400">兽穴</span>：进入对方兽穴即获胜。</li>
                    </ul>
                  </section>
                  <button 
                    onClick={() => {
                      if (!isMuted) clickSound.play();
                      setShowRules(false);
                    }}
                    className="w-full py-3 bg-white text-black rounded-xl font-bold mt-4"
                  >
                    准备好了
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.3 }}
          transition={{ delay: 2 }}
          className="absolute bottom-10 w-full text-center"
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.5em] text-white">
            Crafted with Precision • Luobo Games
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center p-2 sm:p-4 bg-board-bg overflow-hidden">
      {/* Header */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-2 sm:mb-4 shrink-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-light tracking-tight text-ink">
            Luobo <span className="italic">斗兽棋</span>
          </h1>
          <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
            Jungle Chess Strategy
          </p>
        </div>
        
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 bg-white/50 backdrop-blur-sm rounded-full border border-board-line shadow-sm">
            <Volume2 size={12} className="text-gray-400 sm:w-[14px] sm:h-[14px]" />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={bgmVolume} 
              onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
              className="w-12 sm:w-20 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-ink"
            />
          </div>
          <button 
            onClick={() => {
              if (isMuted) clickSound.play();
              setIsMuted(!isMuted);
            }}
            className="p-3 rounded-full border border-board-line hover:bg-white transition-colors shadow-sm"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <button 
            onClick={() => {
              if (!isMuted) clickSound.play();
              setGameState(prev => ({ ...prev, status: 'menu' }));
            }}
            className="p-3 rounded-full border border-board-line hover:bg-white transition-colors shadow-sm"
            title="Back to Menu"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={() => {
              if (!isMuted) clickSound.play();
              setShowHistory(!showHistory);
            }}
            className="p-3 rounded-full border border-board-line hover:bg-white transition-colors shadow-sm"
            title="History"
          >
            <History size={20} />
          </button>
          <button 
            onClick={resetGame}
            className="p-3 rounded-full border border-board-line hover:bg-white transition-colors shadow-sm"
            title="Reset Game"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4 items-center overflow-hidden flex-1 min-h-0">
        {/* Game Board Container */}
        <div className="relative aspect-[7/9] h-full max-h-[78vh] w-auto mx-auto bg-[#fdfbf7] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] border-[12px] border-[#4a3728] p-1 overflow-hidden">
          {/* Board Texture Overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]" />
          
          <div className="board-grid w-full h-full relative z-10">
            {/* Grid Cells */}
            {CELLS.map((cell) => {
              const isTargetable = selectedPiece && isValidMove(selectedPiece, cell.x, cell.y, gameState).valid;
              const isLastMoveFrom = gameState.lastMove?.from.x === cell.x && gameState.lastMove?.from.y === cell.y;
              const isLastMoveTo = gameState.lastMove?.to.x === cell.x && gameState.lastMove?.to.y === cell.y;

              return (
                <div
                  key={`${cell.x}-${cell.y}`}
                  onClick={() => handleCellClick(cell.x, cell.y)}
                  className={`
                    relative border-[0.5px] border-[#4a3728]/10 flex items-center justify-center transition-colors duration-300
                    ${cell.type === 'river' ? 'cell-river' : ''}
                    ${cell.type === 'trap' ? 'bg-[#fff5f5]' : ''}
                    ${cell.type === 'den' ? 'bg-[#fff0f0]' : ''}
                    ${isTargetable ? 'cursor-pointer hover:bg-green-100/40' : ''}
                    ${isLastMoveFrom || isLastMoveTo ? 'bg-yellow-400/10' : ''}
                  `}
                >
                  {/* Cell Indicators */}
                  {cell.type === 'den' && (
                    <div className={`flex flex-col items-center opacity-60 ${cell.owner === 'red' ? 'text-red-700' : 'text-blue-700'}`}>
                      <div className="text-[10px] font-serif italic leading-none mb-0.5">Den</div>
                      <div className="text-sm font-bold leading-none">巢</div>
                    </div>
                  )}
                  {cell.type === 'trap' && (
                    <div className={`flex flex-col items-center opacity-40 ${cell.owner === 'red' ? 'text-red-700' : 'text-blue-700'}`}>
                      <div className="text-[8px] font-serif italic leading-none">Trap</div>
                      <div className="text-[10px] font-bold leading-none">陷阱</div>
                    </div>
                  )}
                  
                  {/* Target Indicator */}
                  {isTargetable && (
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500/40 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                  )}
                </div>
              );
            })}

            {/* Pieces */}
            <AnimatePresence>
              {gameState.pieces.map((piece) => (
                <div
                  key={piece.id}
                  className="absolute"
                  style={{
                    width: `${100 / BOARD_WIDTH}%`,
                    height: `${100 / BOARD_HEIGHT}%`,
                    left: `${(piece.x * 100) / BOARD_WIDTH}%`,
                    top: `${(piece.y * 100) / BOARD_HEIGHT}%`,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  <PieceComponent
                    piece={piece}
                    isSelected={gameState.selectedPieceId === piece.id}
                    isTargetable={selectedPiece ? isValidMove(selectedPiece, piece.x, piece.y, gameState).valid : false}
                    onClick={() => handleCellClick(piece.x, piece.y)}
                  />
                </div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Sidebar / Info */}
        <div className="flex flex-col gap-3 h-full max-h-[70vh]">
          {/* Turn Indicator */}
          <div className="bg-white rounded-xl p-4 shadow-md border border-board-line shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400">
                {gameState.mode === 'ai' 
                  ? `AI Mode (${gameState.difficulty === 'easy' ? '简单' : gameState.difficulty === 'medium' ? '普通' : '困难'})` 
                  : 'PvP Mode'}
              </span>
              <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${gameState.currentPlayer === 'red' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                {gameState.currentPlayer === 'red' ? 'Red' : 'Blue'}
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-inner ${gameState.currentPlayer === 'red' ? 'bg-red-50' : 'bg-blue-50'}`}>
                {gameState.currentPlayer === 'red' ? '🔴' : '🔵'}
              </div>
              <div>
                <h3 className="text-lg font-serif leading-tight">
                  {gameState.currentPlayer === 'red' ? '红方' : '蓝方'} 行动
                </h3>
                <p className="text-xs text-gray-500">
                  {selectedPiece ? `已选择: ${ANIMAL_NAMES[selectedPiece.animal]}` : '请选择棋子'}
                </p>
              </div>
            </div>
          </div>

          {/* Winner Modal / Overlay */}
          {gameState.winner && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-ink text-white rounded-2xl p-8 shadow-2xl flex flex-col items-center text-center"
            >
              <Trophy className="text-yellow-400 mb-4" size={48} />
              <h2 className="text-3xl font-serif mb-2">
                {gameState.winner === 'red' ? '红方' : '蓝方'} 获胜!
              </h2>
              <p className="text-gray-400 mb-6">
                精彩的对决！{gameState.winner === 'red' ? '红方' : '蓝方'}成功占领了对方的兽穴。
              </p>
              <button 
                onClick={resetGame}
                className="w-full py-3 bg-white text-ink rounded-xl font-bold hover:bg-gray-200 transition-colors"
              >
                再来一局
              </button>
            </motion.div>
          )}

          {/* History / Rules Toggle */}
          <div className="bg-white rounded-xl overflow-hidden shadow-md border border-board-line flex-1 flex flex-col min-h-0">
            <div className="flex border-b border-board-line shrink-0">
              <button 
                onClick={() => {
                  if (!isMuted) clickSound.play();
                  setShowHistory(true);
                }}
                className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors ${showHistory ? 'bg-ink text-white' : 'hover:bg-gray-50'}`}
              >
                记录
              </button>
              <button 
                onClick={() => {
                  if (!isMuted) clickSound.play();
                  setShowHistory(false);
                }}
                className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors ${!showHistory ? 'bg-ink text-white' : 'hover:bg-gray-50'}`}
              >
                规则
              </button>
            </div>
            
            <div className="p-3 flex-1 overflow-y-auto">
              {showHistory ? (
                <div className="space-y-2">
                  {gameState.history.length === 0 ? (
                    <p className="text-center text-gray-400 py-8 italic">暂无记录</p>
                  ) : (
                    gameState.history.map((entry, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm py-2 border-b border-gray-50 last:border-0">
                        <span className="font-mono text-[10px] text-gray-300 w-6">{(gameState.history.length - i).toString().padStart(2, '0')}</span>
                        <span className={entry.startsWith('红') ? 'text-red-600' : 'text-blue-600'}>{entry}</span>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="text-sm space-y-4 text-gray-600">
                  <section>
                    <h4 className="font-bold text-ink mb-1 flex items-center gap-2">
                      <Info size={14} /> 棋子等级
                    </h4>
                    <p className="text-xs leading-relaxed">
                      象(8) &gt; 狮(7) &gt; 虎(6) &gt; 豹(5) &gt; 狼(4) &gt; 狗(3) &gt; 猫(2) &gt; 鼠(1)。
                      <br />
                      <span className="text-red-500 font-medium">特例：鼠可以吃象。</span>
                    </p>
                  </section>
                  <section>
                    <h4 className="font-bold text-ink mb-1">特殊规则</h4>
                    <ul className="text-xs list-disc list-inside space-y-1">
                      <li>鼠可以进入小河，但不能在河里吃岸上的象。</li>
                      <li>狮、虎可以纵横跳过小河，前提是河中无鼠。</li>
                      <li>进入对方陷阱的棋子，任何等级的棋子皆可捕食。</li>
                    </ul>
                  </section>
                  <section>
                    <h4 className="font-bold text-ink mb-1">获胜条件</h4>
                    <p className="text-xs">
                      任一棋子进入对方的兽穴，或吃掉对方所有棋子。
                    </p>
                  </section>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Decoration */}
      <div className="mt-4 text-center opacity-30 shrink-0">
        <p className="text-[8px] font-mono uppercase tracking-tighter">Luobo Dou Shou Qi Engine v1.0</p>
      </div>
    </div>
  );
}
