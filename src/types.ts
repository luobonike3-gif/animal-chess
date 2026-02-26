export type Player = 'red' | 'blue';

export enum Animal {
  Rat = 1,
  Cat = 2,
  Dog = 3,
  Wolf = 4,
  Leopard = 5,
  Tiger = 6,
  Lion = 7,
  Elephant = 8,
}

export interface Piece {
  id: string;
  animal: Animal;
  player: Player;
  x: number;
  y: number;
}

export type CellType = 'land' | 'river' | 'trap' | 'den';

export interface Cell {
  x: number;
  y: number;
  type: CellType;
  owner?: Player; // For traps and dens
}

export interface GameState {
  pieces: Piece[];
  currentPlayer: Player;
  selectedPieceId: string | null;
  winner: Player | null;
  history: string[];
  lastMove: { from: { x: number; y: number }; to: { x: number; y: number } } | null;
  status: 'menu' | 'playing';
  mode: 'pvp' | 'ai';
  difficulty: 'easy' | 'medium' | 'hard';
}
