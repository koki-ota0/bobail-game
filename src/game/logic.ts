import { GameState, Position, CellType, Player, BOARD_SIZE, DIRECTIONS } from './types';

// 初期ボード配置
export function createInitialBoard(): CellType[][] {
  const board: CellType[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array(BOARD_SIZE).fill('empty')
  );

  // 赤コマ: 上段 (row 0)
  board[0][0] = "green";
  board[0][1] = "green";
  board[0][2] = "green";
  board[0][3] = "green";
  board[0][4] = "green";

  // 緑コマ: 下段 (row 4)
  board[4][0] = 'red';
  board[4][1] = 'red';
  board[4][2] = 'red';
  board[4][3] = 'red';
  board[4][4] = 'red';

  // ボバイル: 中央
  board[2][2] = 'bobail';

  return board;
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'red',
    phase: 'movePiece', // 最初のターンはボバイルを動かさない
    firstTurn: true,
    winner: null,
    winReason: null,
    selectedCell: null,
    validMoves: [],
    bobailMoved: false,
    turnCount: 0,
  };
}

export function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

// ボバイルの位置を取得
export function findBobail(board: CellType[][]): Position {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === 'bobail') return { row: r, col: c };
    }
  }
  throw new Error('Bobail not found on board');
}

// ボバイルの有効な移動先（キングの動き）
export function getBobailMoves(board: CellType[][], bobailPos: Position): Position[] {
  const moves: Position[] = [];
  for (const [dr, dc] of DIRECTIONS) {
    const nr = bobailPos.row + dr;
    const nc = bobailPos.col + dc;
    if (isInBounds(nr, nc) && board[nr][nc] === 'empty') {
      moves.push({ row: nr, col: nc });
    }
  }
  return moves;
}

// コマの有効な移動先（最も遠いマスへ：はさみ将棋的な動き）
export function getPieceMoves(board: CellType[][], pos: Position, _player?: Player): Position[] {
  const moves: Position[] = [];
  for (const [dr, dc] of DIRECTIONS) {
    let nr = pos.row + dr;
    let nc = pos.col + dc;
    let lastEmpty: Position | null = null;

    while (isInBounds(nr, nc) && board[nr][nc] === 'empty') {
      lastEmpty = { row: nr, col: nc };
      nr += dr;
      nc += dc;
    }

    if (lastEmpty) {
      moves.push(lastEmpty);
    }
  }
  return moves;
}

// ボバイルが全方位を囲まれているか確認
export function isBobailSurrounded(board: CellType[][], bobailPos: Position): boolean {
  for (const [dr, dc] of DIRECTIONS) {
    const nr = bobailPos.row + dr;
    const nc = bobailPos.col + dc;
    if (!isInBounds(nr, nc)) continue;
    if (board[nr][nc] === 'empty') return false;
  }
  return true;
}

// 前列(一番手前のマス)に到達しているか確認
// 赤にとっての「手前」は row 4 (緑の開始位置側)
// 緑にとっての「手前」は row 0 (赤の開始位置側)
export function isBobailAtFrontRow(bobailPos: Position, currentPlayer: Player): boolean {
  if (currentPlayer === 'red') {
    return bobailPos.row === BOARD_SIZE - 1;
  } else {
    return bobailPos.row === 0;
  }
}

// 勝利条件チェック（ボバイル移動後）
export function checkWinAfterBobailMove(
  board: CellType[][],
  bobailPos: Position,
  movedBy: Player
): { winner: Player; reason: 'surrounded' | 'frontRow' } | null {
  if (isBobailSurrounded(board, bobailPos)) {
    return { winner: movedBy, reason: 'surrounded' };
  }
  if (isBobailAtFrontRow(bobailPos, movedBy)) {
    return { winner: movedBy, reason: 'frontRow' };
  }
  if (isBobailAtFrontRow(bobailPos, movedBy === 'red' ? 'green' : 'red')) {
    return { winner: movedBy === 'red' ? 'green' : 'red', reason: 'frontRow' };
  }
  return null;
}

// プレイヤーのコマ位置一覧
export function getPlayerPieces(board: CellType[][], player: Player): Position[] {
  const pieces: Position[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === player) pieces.push({ row: r, col: c });
    }
  }
  return pieces;
}

// 現在のプレイヤーが動かせるコマがあるか確認
export function hasAnyPieceMoves(board: CellType[][], player: Player): boolean {
  const pieces = getPlayerPieces(board, player);
  for (const piece of pieces) {
    const moves = getPieceMoves(board, piece, player);
    if (moves.length > 0) return true;
  }
  return false;
}

// ボバイル移動を適用
export function applyBobailMove(state: GameState, to: Position): GameState {
  const newBoard = state.board.map(row => [...row]);
  const bobailPos = findBobail(newBoard);
  newBoard[bobailPos.row][bobailPos.col] = 'empty';
  newBoard[to.row][to.col] = 'bobail';

  const winResult = checkWinAfterBobailMove(newBoard, to, state.currentPlayer);

  const newState: GameState = {
    ...state,
    board: newBoard,
    phase: 'movePiece',
    bobailMoved: true,
    winner: winResult ? winResult.winner : null,
    winReason: winResult ? winResult.reason : null,
    selectedCell: null,
    validMoves: [],
  };

  return newState;
}

// コマ移動を適用
export function applyPieceMove(state: GameState, from: Position, to: Position): GameState {
  const newBoard = state.board.map(row => [...row]);
  const piece = newBoard[from.row][from.col];
  newBoard[from.row][from.col] = 'empty';
  newBoard[to.row][to.col] = piece;

  const nextPlayer: Player = state.currentPlayer === 'red' ? 'green' : 'red';

  // 次のプレイヤーがボバイルを動かせるか確認
  const bobailPos = findBobail(newBoard);
  const bobailMoves = getBobailMoves(newBoard, bobailPos);
  let winner = state.winner;
  let winReason = state.winReason;

  if (bobailMoves.length === 0 && !state.firstTurn) {
    // 次のプレイヤーがボバイルを動かせない → 現在のプレイヤーが勝利
    winner = state.currentPlayer;
    winReason = 'cantMove';
  }

  const newState: GameState = {
    ...state,
    board: newBoard,
    currentPlayer: nextPlayer,
    phase: 'moveBobail',
    firstTurn: false,
    winner,
    winReason,
    selectedCell: null,
    validMoves: [],
    bobailMoved: false,
    turnCount: state.turnCount + 1,
  };

  return newState;
}

// セル選択処理
export function handleCellClick(state: GameState, pos: Position): GameState {
  if (state.winner) return state;

  const { board, currentPlayer, phase, selectedCell } = state;
  const cell = board[pos.row][pos.col];

  if (phase === 'moveBobail') {
    if (cell === 'bobail') {
      const bobailPos = findBobail(board);
      const moves = getBobailMoves(board, bobailPos);
      return { ...state, selectedCell: pos, validMoves: moves };
    }
    if (selectedCell && state.validMoves.some(m => m.row === pos.row && m.col === pos.col)) {
      return applyBobailMove(state, pos);
    }
    return { ...state, selectedCell: null, validMoves: [] };
  }

  if (phase === 'movePiece') {
    if (selectedCell) {
      const isValidMove = state.validMoves.some(m => m.row === pos.row && m.col === pos.col);
      if (isValidMove) {
        return applyPieceMove(state, selectedCell, pos);
      }
    }
    if (cell === currentPlayer) {
      const moves = getPieceMoves(board, pos, currentPlayer);
      return { ...state, selectedCell: pos, validMoves: moves };
    }
    return { ...state, selectedCell: null, validMoves: [] };
  }

  return state;
}

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    board: state.board.map(row => [...row]),
    validMoves: [...state.validMoves],
    selectedCell: state.selectedCell ? { ...state.selectedCell } : null,
  };
}
