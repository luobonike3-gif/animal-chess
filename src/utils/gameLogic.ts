import { Animal, Cell, GameState, Piece, Player } from '../types';
import { BOARD_HEIGHT, BOARD_WIDTH, CELLS } from '../constants';

export const getCell = (x: number, y: number): Cell | undefined => {
  return CELLS.find((c) => c.x === x && c.y === y);
};

export const getPieceAt = (pieces: Piece[], x: number, y: number): Piece | undefined => {
  return pieces.find((p) => p.x === x && p.y === y);
};

export const isValidMove = (
  piece: Piece,
  targetX: number,
  targetY: number,
  gameState: GameState
): { valid: boolean; reason?: string } => {
  const { pieces } = gameState;
  const targetCell = getCell(targetX, targetY);
  const targetPiece = getPieceAt(pieces, targetX, targetY);

  if (!targetCell) return { valid: false, reason: 'Out of bounds' };

  // Cannot move to own den
  if (targetCell.type === 'den' && targetCell.owner === piece.player) {
    return { valid: false, reason: 'Cannot enter own den' };
  }

  // Cannot move to same spot
  if (piece.x === targetX && piece.y === targetY) {
    return { valid: false, reason: 'Must move to a different cell' };
  }

  // Cannot capture own piece
  if (targetPiece && targetPiece.player === piece.player) {
    return { valid: false, reason: 'Cannot capture own piece' };
  }

  const dx = Math.abs(targetX - piece.x);
  const dy = Math.abs(targetY - piece.y);
  const dist = dx + dy;

  // River rules
  if (targetCell.type === 'river') {
    if (piece.animal !== Animal.Rat) {
      return { valid: false, reason: 'Only rats can enter the river' };
    }
  }

  // Lion and Tiger jumping rules
  if (piece.animal === Animal.Lion || piece.animal === Animal.Tiger) {
    // Check horizontal jump
    if (dy === 0 && dx === 3) {
      const stepX = (targetX - piece.x) / 3;
      for (let i = 1; i < 3; i++) {
        const midX = piece.x + stepX * i;
        const midCell = getCell(midX, piece.y);
        if (midCell?.type !== 'river') return { valid: false }; // Should be river
        if (getPieceAt(pieces, midX, piece.y)) return { valid: false, reason: 'Rat in the way' };
      }
      return checkCapture(piece, targetPiece, targetCell);
    }
    // Check vertical jump
    if (dx === 0 && dy === 4) {
      const stepY = (targetY - piece.y) / 4;
      for (let i = 1; i < 4; i++) {
        const midY = piece.y + stepY * i;
        const midCell = getCell(piece.x, midY);
        if (midCell?.type !== 'river') return { valid: false }; // Should be river
        if (getPieceAt(pieces, piece.x, midY)) return { valid: false, reason: 'Rat in the way' };
      }
      return checkCapture(piece, targetPiece, targetCell);
    }
  }

  // Standard move
  if (dist !== 1) {
    return { valid: false, reason: 'Too far' };
  }

  return checkCapture(piece, targetPiece, targetCell);
};

const checkCapture = (
  attacker: Piece,
  defender: Piece | undefined,
  targetCell: Cell
): { valid: boolean; reason?: string } => {
  if (!defender) return { valid: true };

  const attackerCell = getCell(attacker.x, attacker.y)!;

  // Trap rule: If defender is in attacker's opponent's trap (near defender's den)
  // Wait, the rule is: if a piece is in an OPPONENT'S trap, it can be captured by ANY piece.
  // Example: Red piece enters Blue's trap (near Blue's den). Blue can capture it with anything.
  if (targetCell.type === 'trap' && targetCell.owner === defender.player) {
    return { valid: true };
  }

  // River capture rules for Rat
  if (attacker.animal === Animal.Rat) {
    if (attackerCell.type === 'river' && targetCell.type === 'land') {
      return { valid: false, reason: 'Rat cannot capture from river to land' };
    }
    if (attackerCell.type === 'land' && targetCell.type === 'river') {
      return { valid: false, reason: 'Rat cannot capture from land to river' };
    }
    // Rat can capture Elephant or Rat
    if (defender.animal === Animal.Elephant || defender.animal === Animal.Rat) {
      return { valid: true };
    }
    return { valid: false, reason: 'Rat can only capture elephant or rat' };
  }

  // Elephant cannot capture Rat
  if (attacker.animal === Animal.Elephant && defender.animal === Animal.Rat) {
    return { valid: false, reason: 'Elephant cannot capture rat' };
  }

  // Standard rank check
  if (attacker.animal >= defender.animal) {
    return { valid: true };
  }

  return { valid: false, reason: 'Rank too low' };
};

export const checkWinner = (gameState: GameState): Player | null => {
  const { pieces } = gameState;

  // Check if any piece is in opponent's den
  const redInBlueDen = pieces.find(p => p.player === 'red' && p.x === 3 && p.y === 8);
  if (redInBlueDen) return 'red';

  const blueInRedDen = pieces.find(p => p.player === 'blue' && p.x === 3 && p.y === 0);
  if (blueInRedDen) return 'blue';

  // Check if a player has no pieces
  const redPieces = pieces.filter(p => p.player === 'red');
  if (redPieces.length === 0) return 'blue';

  const bluePieces = pieces.filter(p => p.player === 'blue');
  if (bluePieces.length === 0) return 'red';

  return null;
};
