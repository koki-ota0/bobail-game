import {
  GameState,
  Player,
  Position,
  CellType,
  BOARD_SIZE,
} from './types';
import {
  findBobail,
  getBobailMoves,
  getPieceMoves,
  getPlayerPieces,
  applyBobailMove,
  applyPieceMove,
  cloneState,
  isBobailSurrounded,
  isBobailAtFrontRow,
  createInitialState, // eslint-disable-line @typescript-eslint/no-unused-vars -- used in createTrainingState
} from './logic';

// ============================================================
// Q学習 (強化学習) ベースのAI
// ============================================================

export type AILevel = 'beginner' | 'intermediate' | 'advanced' | 'rl';

interface QTable {
  [stateKey: string]: { [actionKey: string]: number };
}

// ゲーム状態の簡易ハッシュ
function stateToKey(board: CellType[][], currentPlayer: Player, phase: string): string {
  return board.map(row => row.map(c => c[0]).join('')).join('|') + `|${currentPlayer[0]}|${phase[0]}`;
}

function actionToKey(from: Position | null, to: Position): string {
  if (from) return `${from.row},${from.col}->${to.row},${to.col}`;
  return `B->${to.row},${to.col}`;
}

// AI状態管理クラス
export class BobailAI {
  private qTable: QTable = {};
  private learningRate = 0.15;
  private discountFactor = 0.95;
  private epsilon = 0.3; // 探索率
  private trainingGames = 0;
  private wins = 0;
  private losses = 0;
  private level: AILevel;

  constructor(level: AILevel = 'intermediate') {
    this.level = level;
    this.loadFromStorage();
  }

  setLevel(level: AILevel) {
    this.level = level;
  }

  getStats() {
    return {
      trainingGames: this.trainingGames,
      wins: this.wins,
      losses: this.losses,
      qTableSize: Object.keys(this.qTable).length,
      epsilon: this.epsilon,
    };
  }

  // Q値を取得（なければ0）
  private getQ(stateKey: string, actionKey: string): number {
    return this.qTable[stateKey]?.[actionKey] ?? 0;
  }

  // Q値を更新
  private setQ(stateKey: string, actionKey: string, value: number) {
    if (!this.qTable[stateKey]) this.qTable[stateKey] = {};
    this.qTable[stateKey][actionKey] = value;
  }

  // 状態評価関数（ヒューリスティック）
  private evaluateState(state: GameState, player: Player): number {
    const { board } = state;
    let score = 0;

    try {
      const bobailPos = findBobail(board);
      const opponent: Player = player === 'red' ? 'green' : 'red';

      // ボバイルの包囲度
      let surroundCount = 0;
      let playerSurroundCount = 0;
      const directions = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      for (const [dr, dc] of directions) {
        const nr = bobailPos.row + dr;
        const nc = bobailPos.col + dc;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) {
          surroundCount++; // 壁は囲みに相当
          playerSurroundCount++;
        } else if (board[nr][nc] === player) {
          surroundCount++;
          playerSurroundCount++;
          score += 15;
        } else if (board[nr][nc] === opponent) {
          surroundCount++;
        }
      }

      if (isBobailSurrounded(board, bobailPos)) {
        score += 1000;
      }

      // ボバイルを自分の「前列」に近づける
      if (player === 'red') {
        score += (bobailPos.row) * 12; // 赤は行が大きいほど有利
      } else {
        score += (BOARD_SIZE - 1 - bobailPos.row) * 12; // 緑は行が小さいほど有利
      }

      if (isBobailAtFrontRow(bobailPos, player)) {
        score += 800;
      }

      // ボバイルと自分のコマの距離（近い方が有利）
      const playerPieces = getPlayerPieces(board, player);
      let totalDist = 0;
      for (const p of playerPieces) {
        const dist = Math.max(Math.abs(p.row - bobailPos.row), Math.abs(p.col - bobailPos.col));
        totalDist += dist;
      }
      score -= totalDist * 3;

      // 敵コマとボバイルの距離（遠い方が有利）
      const opponentPieces = getPlayerPieces(board, opponent);
      let opponentDist = 0;
      for (const p of opponentPieces) {
        const dist = Math.max(Math.abs(p.row - bobailPos.row), Math.abs(p.col - bobailPos.col));
        opponentDist += dist;
      }
      score += opponentDist * 2;

      // ボバイルの移動可能数（少ないほど相手を追い詰めている）
      const bobailMoves = getBobailMoves(board, bobailPos);
      // 次が相手のターンなら、ボバイルの移動先が少ないほど有利
      score -= bobailMoves.length * 5;

    } catch {
      return -1000;
    }

    return score;
  }

  // 全ての有効なアクションを取得
  private getAllActions(state: GameState): Array<{ from: Position | null; to: Position }> {
    const actions: Array<{ from: Position | null; to: Position }> = [];
    const { board, currentPlayer, phase, firstTurn } = state;

    if (phase === 'moveBobail' && !firstTurn) {
      try {
        const bobailPos = findBobail(board);
        const moves = getBobailMoves(board, bobailPos);
        for (const move of moves) {
          actions.push({ from: null, to: move });
        }
      } catch { /* empty */ }
    } else if (phase === 'movePiece') {
      const pieces = getPlayerPieces(board, currentPlayer);
      for (const piece of pieces) {
        const moves = getPieceMoves(board, piece);
        for (const move of moves) {
          actions.push({ from: piece, to: move });
        }
      }
    }

    return actions;
  }

  // ε-greedy方策で行動選択
  private selectAction(
    state: GameState,
    actions: Array<{ from: Position | null; to: Position }>,
    training: boolean
  ): { from: Position | null; to: Position } | null {
    if (actions.length === 0) return null;

    const eps = training ? this.epsilon : (this.level === 'beginner' ? 0.5 : this.level === 'intermediate' ? 0.2 : 0.05);

    if (Math.random() < eps) {
      // ランダム探索
      return actions[Math.floor(Math.random() * actions.length)];
    }

    // 最大Q値の行動を選択
    const stateKey = stateToKey(state.board, state.currentPlayer, state.phase);
    let bestAction = actions[0];
    let bestValue = -Infinity;

    for (const action of actions) {
      const actionKey = actionToKey(action.from, action.to);
      const qVal = this.getQ(stateKey, actionKey);
      const heuristic = this.evaluateActionHeuristic(state, action);
      const combined = qVal + heuristic * 0.3;

      if (combined > bestValue) {
        bestValue = combined;
        bestAction = action;
      }
    }

    return bestAction;
  }

  // 行動のヒューリスティック評価
  private evaluateActionHeuristic(
    state: GameState,
    action: { from: Position | null; to: Position }
  ): number {
    try {
      let nextState: GameState;
      if (action.from === null) {
        nextState = applyBobailMove(cloneState(state), action.to);
      } else {
        nextState = applyPieceMove(cloneState(state), action.from, action.to);
      }
      return this.evaluateState(nextState, state.currentPlayer);
    } catch {
      return 0;
    }
  }

  // ミニマックス（深さ制限付き）
  private minimax(state: GameState, depth: number, isMaximizing: boolean, player: Player, alpha: number, beta: number): number {
    if (state.winner !== null) {
      return state.winner === player ? 1000 + depth * 10 : -1000 - depth * 10;
    }
    if (depth === 0) {
      return this.evaluateState(state, player);
    }

    const actions = this.getAllActions(state);
    if (actions.length === 0) return 0;

    if (isMaximizing) {
      let maxVal = -Infinity;
      for (const action of actions) {
        try {
          let nextState: GameState;
          if (action.from === null) {
            nextState = applyBobailMove(cloneState(state), action.to);
          } else {
            nextState = applyPieceMove(cloneState(state), action.from, action.to);
          }
          const val = this.minimax(nextState, depth - 1, false, player, alpha, beta);
          maxVal = Math.max(maxVal, val);
          alpha = Math.max(alpha, val);
          if (beta <= alpha) break;
        } catch { /* empty */ }
      }
      return maxVal;
    } else {
      let minVal = Infinity;
      for (const action of actions) {
        try {
          let nextState: GameState;
          if (action.from === null) {
            nextState = applyBobailMove(cloneState(state), action.to);
          } else {
            nextState = applyPieceMove(cloneState(state), action.from, action.to);
          }
          const val = this.minimax(nextState, depth - 1, true, player, alpha, beta);
          minVal = Math.min(minVal, val);
          beta = Math.min(beta, val);
          if (beta <= alpha) break;
        } catch { /* empty */ }
      }
      return minVal;
    }
  }

  // AIの行動を取得（実際のゲームで使用）
  getBestAction(state: GameState): { from: Position | null; to: Position } | null {
    const actions = this.getAllActions(state);
    if (actions.length === 0) return null;

    // RLレベルではQ学習+ミニマックスのハイブリッド
    if (this.level === 'rl') {
      return this.getRLAction(state, actions);
    }

    // 他のレベルはミニマックスを使用
    const depth = this.level === 'beginner' ? 1 : this.level === 'intermediate' ? 3 : 5;

    if (Math.random() < (this.level === 'beginner' ? 0.4 : 0.1)) {
      return actions[Math.floor(Math.random() * actions.length)];
    }

    let bestAction = actions[0];
    let bestVal = -Infinity;

    for (const action of actions) {
      try {
        let nextState: GameState;
        if (action.from === null) {
          nextState = applyBobailMove(cloneState(state), action.to);
        } else {
          nextState = applyPieceMove(cloneState(state), action.from, action.to);
        }
        const val = this.minimax(nextState, depth - 1, false, state.currentPlayer, -Infinity, Infinity);
        if (val > bestVal) {
          bestVal = val;
          bestAction = action;
        }
      } catch { /* empty */ }
    }

    return bestAction;
  }

  // RL行動取得（Q学習）
  private getRLAction(
    state: GameState,
    actions: Array<{ from: Position | null; to: Position }>
  ): { from: Position | null; to: Position } | null {
    return this.selectAction(state, actions, false);
  }

  // 自己対戦トレーニング（1ゲーム）
  trainOneGame(): { winner: Player | 'draw'; moves: number } {
    let state = this.createTrainingState();
    const history: Array<{
      stateKey: string;
      actionKey: string;
      player: Player;
    }> = [];

    let moves = 0;
    const MAX_MOVES = 200;

    while (!state.winner && moves < MAX_MOVES) {
      const actions = this.getAllActions(state);
      if (actions.length === 0) break;

      const action = this.selectAction(state, actions, true);
      if (!action) break;

      const stateKey = stateToKey(state.board, state.currentPlayer, state.phase);
      const actionKey = actionToKey(action.from, action.to);

      history.push({ stateKey, actionKey, player: state.currentPlayer });

      try {
        if (action.from === null) {
          state = applyBobailMove(cloneState(state), action.to);
        } else {
          state = applyPieceMove(cloneState(state), action.from, action.to);
        }
      } catch {
        break;
      }

      moves++;
    }

    // Q値の更新（バックプロパゲーション）
    const winner = state.winner;

    for (let i = history.length - 1; i >= 0; i--) {
      const { stateKey, actionKey, player } = history[i];
      let reward = 0;

      if (winner === player) {
        reward = 1.0;
      } else if (winner !== null) {
        reward = -1.0;
      } else {
        reward = 0; // 引き分け/タイムアウト
      }

      // 割引報酬
      const distanceFromEnd = history.length - 1 - i;
      const discountedReward = reward * Math.pow(this.discountFactor, distanceFromEnd);

      const currentQ = this.getQ(stateKey, actionKey);
      const newQ = currentQ + this.learningRate * (discountedReward - currentQ);
      this.setQ(stateKey, actionKey, newQ);
    }

    this.trainingGames++;

    if (winner === 'red') this.wins++;
    else if (winner === 'green') this.losses++;

    // イプシロン減衰
    this.epsilon = Math.max(0.05, this.epsilon * 0.9999);

    return { winner: winner ?? 'draw', moves };
  }

  // トレーニング用の初期状態作成
  private createTrainingState(): GameState {
    return createInitialState();
  }

  // ローカルストレージへの保存
  saveToStorage() {
    try {
      const data = {
        qTable: this.qTable,
        trainingGames: this.trainingGames,
        wins: this.wins,
        losses: this.losses,
        epsilon: this.epsilon,
      };
      // Q-tableが大きすぎる場合は上位エントリのみ保存
      const qEntries = Object.entries(this.qTable);
      if (qEntries.length > 5000) {
        const trimmed: QTable = {};
        qEntries.slice(0, 5000).forEach(([k, v]) => { trimmed[k] = v; });
        data.qTable = trimmed;
      }
      localStorage.setItem('bobail_ai_data', JSON.stringify(data));
    } catch { /* ストレージ容量超過の場合は無視 */ }
  }

  // ローカルストレージからの読み込み
  loadFromStorage() {
    try {
      const saved = localStorage.getItem('bobail_ai_data');
      if (saved) {
        const data = JSON.parse(saved);
        this.qTable = data.qTable ?? {};
        this.trainingGames = data.trainingGames ?? 0;
        this.wins = data.wins ?? 0;
        this.losses = data.losses ?? 0;
        this.epsilon = data.epsilon ?? 0.3;
      }
    } catch { /* 読み込みエラーは無視 */ }
  }

  resetTraining() {
    this.qTable = {};
    this.trainingGames = 0;
    this.wins = 0;
    this.losses = 0;
    this.epsilon = 0.3;
    localStorage.removeItem('bobail_ai_data');
  }
}

// シングルトンAIインスタンス
export const globalAI = new BobailAI('rl');
