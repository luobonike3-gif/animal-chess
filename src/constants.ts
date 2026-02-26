import { Animal, Cell, Piece, Player } from './types';

export const BOARD_WIDTH = 7;
export const BOARD_HEIGHT = 9;

export const ANIMAL_NAMES: Record<Animal, string> = {
  [Animal.Rat]: '鼠',
  [Animal.Cat]: '猫',
  [Animal.Dog]: '狗',
  [Animal.Wolf]: '狼',
  [Animal.Leopard]: '豹',
  [Animal.Tiger]: '虎',
  [Animal.Lion]: '狮',
  [Animal.Elephant]: '象',
};

export const ANIMAL_EMOJIS: Record<Animal, string> = {
  [Animal.Rat]: '🐭',
  [Animal.Cat]: '🐱',
  [Animal.Dog]: '🐶',
  [Animal.Wolf]: '🐺',
  [Animal.Leopard]: '🐆',
  [Animal.Tiger]: '🐯',
  [Animal.Lion]: '🦁',
  [Animal.Elephant]: '🐘',
};

export const CELLS: Cell[] = [];

for (let y = 0; y < BOARD_HEIGHT; y++) {
  for (let x = 0; x < BOARD_WIDTH; x++) {
    let type: Cell['type'] = 'land';
    let owner: Player | undefined;

    // Rivers
    if (
      (y >= 3 && y <= 5) &&
      ((x >= 1 && x <= 2) || (x >= 4 && x <= 5))
    ) {
      type = 'river';
    }

    // Dens
    if (x === 3 && y === 0) {
      type = 'den';
      owner = 'red';
    }
    if (x === 3 && y === 8) {
      type = 'den';
      owner = 'blue';
    }

    // Traps
    const redTraps = [[2, 0], [4, 0], [3, 1]];
    const blueTraps = [[2, 8], [4, 8], [3, 7]];

    if (redTraps.some(([tx, ty]) => tx === x && ty === y)) {
      type = 'trap';
      owner = 'red';
    }
    if (blueTraps.some(([tx, ty]) => tx === x && ty === y)) {
      type = 'trap';
      owner = 'blue';
    }

    CELLS.push({ x, y, type, owner });
  }
}

export const INITIAL_PIECES: Piece[] = [
  // Red pieces (Top)
  { id: 'red-elephant', animal: Animal.Elephant, player: 'red', x: 0, y: 2 },
  { id: 'red-lion', animal: Animal.Lion, player: 'red', x: 6, y: 0 },
  { id: 'red-tiger', animal: Animal.Tiger, player: 'red', x: 0, y: 0 },
  { id: 'red-leopard', animal: Animal.Leopard, player: 'red', x: 4, y: 2 },
  { id: 'red-wolf', animal: Animal.Wolf, player: 'red', x: 2, y: 2 },
  { id: 'red-dog', animal: Animal.Dog, player: 'red', x: 1, y: 1 },
  { id: 'red-cat', animal: Animal.Cat, player: 'red', x: 5, y: 1 },
  { id: 'red-rat', animal: Animal.Rat, player: 'red', x: 6, y: 2 },

  // Blue pieces (Bottom)
  { id: 'blue-elephant', animal: Animal.Elephant, player: 'blue', x: 6, y: 6 },
  { id: 'blue-lion', animal: Animal.Lion, player: 'blue', x: 0, y: 8 },
  { id: 'blue-tiger', animal: Animal.Tiger, player: 'blue', x: 6, y: 8 },
  { id: 'blue-leopard', animal: Animal.Leopard, player: 'blue', x: 2, y: 6 },
  { id: 'blue-wolf', animal: Animal.Wolf, player: 'blue', x: 4, y: 6 },
  { id: 'blue-dog', animal: Animal.Dog, player: 'blue', x: 5, y: 7 },
  { id: 'blue-cat', animal: Animal.Cat, player: 'blue', x: 1, y: 7 },
  { id: 'blue-rat', animal: Animal.Rat, player: 'blue', x: 0, y: 6 },
];
