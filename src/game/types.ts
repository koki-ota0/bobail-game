export type Player = 'red' | 'green';
export type CellType = 'empty' | 'red' | 'green' | 'bobail';

export interface Position {
  row: number;
  col: number;
}

export interface GameState {
  board: CellType[][];
  currentPlayer: Player;
  phase: 'moveBobail' | 'movePiece';
  firstTurn: boolean; // 最初のターンはボバイルを動かさない
  winner: Player | null;
  winReason: 'surrounded' | 'frontRow' | 'cantMove' | null;
  selectedCell: Position | null;
  validMoves: Position[];
  bobailMoved: boolean; // このターンでボバイルを動かしたか
  turnCount: number;
}

export const BOARD_SIZE = 5;

export const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
] as const;

export type Direction = typeof DIRECTIONS[number];
