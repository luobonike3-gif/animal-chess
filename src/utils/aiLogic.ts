import { GameState, Piece, Player } from '../types';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants';
import { isValidMove } from './gameLogic';

export const getAIMove = (gameState: GameState): { pieceId: string; x: number; y: number } | null => {
  const aiPlayer: Player = 'red'; // AI is Red (Top)
  const aiPieces = gameState.pieces.filter(p => p.player === aiPlayer);
  const difficulty = gameState.difficulty;

  const possibleMoves: { piece: Piece; x: number; y: number; score: number }[] = [];

  for (const piece of aiPieces) {
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const moveResult = isValidMove(piece, x, y, gameState);
        if (moveResult.valid) {
          let score = 0;

          // Heuristic 1: Capture
          const targetPiece = gameState.pieces.find(p => p.x === x && p.y === y);
          if (targetPiece) {
            score += 100 + targetPiece.animal * 20;
          }

          // Heuristic 2: Distance to opponent's den (3, 8 for blue den)
          const targetDenX = 3;
          const targetDenY = 8;
          const currentDist = Math.abs(piece.x - targetDenX) + Math.abs(piece.y - targetDenY);
          const nextDist = Math.abs(x - targetDenX) + Math.abs(y - targetDenY);
          
          if (difficulty === 'hard') {
            score += (currentDist - nextDist) * 15;
          } else if (difficulty === 'medium') {
            score += (currentDist - nextDist) * 8;
          } else {
            score += (currentDist - nextDist) * 2;
          }

          // Heuristic 3: Entering den is a win
          if (x === targetDenX && y === targetDenY) {
            score += 20000;
          }

          // Heuristic 4: Avoid traps (unless capturing or entering den)
          const isTrap = (x === 2 && y === 8) || (x === 4 && y === 8) || (x === 3 && y === 7);
          if (isTrap && !targetPiece) {
            score -= 100;
          }

          // Heuristic 5: Hard mode - Check if move makes piece vulnerable
          if (difficulty === 'hard') {
            const opponentPieces = gameState.pieces.filter(p => p.player !== aiPlayer);
            const isVulnerable = opponentPieces.some(op => {
              // Create a hypothetical state where AI has moved
              const hypotheticalPieces = gameState.pieces.map(p => 
                p.id === piece.id ? { ...p, x, y } : p
              ).filter(p => !(p.x === x && p.y === y && p.id !== piece.id));
              
              const hypotheticalState = { ...gameState, pieces: hypotheticalPieces };
              return isValidMove(op, x, y, hypotheticalState).valid;
            });
            if (isVulnerable) score -= 150;
          }

          // Randomness based on difficulty
          if (difficulty === 'easy') {
            score += Math.random() * 100;
          } else if (difficulty === 'medium') {
            score += Math.random() * 20;
          } else {
            score += Math.random() * 5;
          }

          possibleMoves.push({ piece, x, y, score });
        }
      }
    }
  }

  if (possibleMoves.length === 0) return null;

  // Sort by score descending
  possibleMoves.sort((a, b) => b.score - a.score);

  // For easy mode, sometimes pick a random move from top 3
  if (difficulty === 'easy' && possibleMoves.length > 1) {
    const idx = Math.floor(Math.random() * Math.min(3, possibleMoves.length));
    const move = possibleMoves[idx];
    return { pieceId: move.piece.id, x: move.x, y: move.y };
  }

  const bestMove = possibleMoves[0];
  return { pieceId: bestMove.piece.id, x: bestMove.x, y: bestMove.y };
};
