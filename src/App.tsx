import { useState, useCallback, useEffect, useRef } from 'react';
import { GameState, Position } from './game/types';
import { createInitialState, handleCellClick, applyBobailMove, applyPieceMove, cloneState } from './game/logic';
import { AILevel, globalAI } from './game/ai';
import GameBoard from './components/GameBoard';
import GameInfo from './components/GameInfo';
import AIPanel from './components/AIPanel';
import RulesModal from './components/RulesModal';

type AIPlayerSetting = 'red' | 'green' | 'both';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(createInitialState());
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiPlayer, setAiPlayer] = useState<AIPlayerSetting>('green');
  const [aiLevel, setAiLevel] = useState<AILevel>('intermediate');
  const [showRules, setShowRules] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState<GameState[]>([]);
  const [, setStatsRefresh] = useState(0);
  const aiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // AIのレベルを更新
  useEffect(() => {
    globalAI.setLevel(aiLevel);
  }, [aiLevel]);

  // AIのターン処理
  const processAITurn = useCallback((state: GameState) => {
    if (!aiEnabled) return;
    if (state.winner) return;

    const isAIPlayer = aiPlayer === 'both' || aiPlayer === state.currentPlayer;
    if (!isAIPlayer) return;

    setAiThinking(true);

    // 少し遅延を入れてユーザーに思考中を見せる
    const delay = aiLevel === 'advanced' || aiLevel === 'rl' ? 600 : 400;

    aiTimeoutRef.current = setTimeout(() => {
      try {
        const action = globalAI.getBestAction(state);
        if (!action) {
          setAiThinking(false);
          return;
        }

        let newState: GameState;
        if (action.from === null) {
          // ボバイルを動かす
          newState = applyBobailMove(cloneState(state), action.to);
        } else {
          // コマを動かす
          newState = applyPieceMove(cloneState(state), action.from, action.to);
        }

        setMoveHistory(prev => [...prev, state]);
        setGameState(newState);
        setAiThinking(false);
      } catch (e) {
        console.error('AI error:', e);
        setAiThinking(false);
      }
    }, delay);
  }, [aiEnabled, aiPlayer, aiLevel]);

  // ゲーム状態が変わったらAIのターンをチェック
  useEffect(() => {
    if (gameState.winner) return;
    if (aiThinking) return;

    const isAIPlayer = aiPlayer === 'both' || aiPlayer === gameState.currentPlayer;
    if (!aiEnabled || !isAIPlayer) return;

    // AIの次のアクションをトリガー
    const timer = setTimeout(() => {
      processAITurn(gameState);
    }, 200);

    return () => clearTimeout(timer);
  }, [gameState, aiEnabled, aiPlayer, processAITurn, aiThinking]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    };
  }, []);

  const handleClick = useCallback((pos: Position) => {
    if (aiThinking) return;

    const isAIPlayer = aiEnabled && (aiPlayer === 'both' || aiPlayer === gameState.currentPlayer);
    if (isAIPlayer) return; // AIのターンはクリック無効

    setGameState(prev => {
      const newState = handleCellClick(prev, pos);
      if (newState !== prev) {
        setMoveHistory(hist => [...hist, prev]);
      }
      return newState;
    });
  }, [aiThinking, aiEnabled, aiPlayer, gameState.currentPlayer]);

  const restart = useCallback(() => {
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    setAiThinking(false);
    setMoveHistory([]);
    setGameState(createInitialState());
  }, []);

  const undoMove = useCallback(() => {
    if (moveHistory.length === 0) return;
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    setAiThinking(false);
    const prev = moveHistory[moveHistory.length - 1];
    setMoveHistory(h => h.slice(0, -1));
    setGameState(prev);
  }, [moveHistory]);

  const handleToggleAI = useCallback(() => {
    setAiEnabled(prev => !prev);
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    setAiThinking(false);
  }, []);

  const handleChangeAIPlayer = useCallback((p: AIPlayerSetting) => {
    setAiPlayer(p);
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    setAiThinking(false);
  }, []);

  const handleChangeLevel = useCallback((l: AILevel) => {
    setAiLevel(l);
    globalAI.setLevel(l);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-slate-950 text-white">
      {/* ヘッダー */}
      <header className="border-b border-gray-800 bg-gray-950/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-600/30">
              <span className="text-gray-900 font-black text-sm">B</span>
            </div>
            <div>
              <h1 className="text-white font-black text-xl leading-none">Bobail</h1>
              <p className="text-gray-500 text-xs">アフリカの戦略ボードゲーム</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 元に戻す */}
            <button
              onClick={undoMove}
              disabled={moveHistory.length === 0}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-gray-300 text-sm transition-all flex items-center gap-1.5"
            >
              <span>↩</span>
              <span className="hidden sm:inline">戻す</span>
            </button>

            {/* リスタート */}
            <button
              onClick={restart}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm transition-all flex items-center gap-1.5"
            >
              <span>🔄</span>
              <span className="hidden sm:inline">リセット</span>
            </button>

            {/* ルール */}
            <button
              onClick={() => setShowRules(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-700/50 hover:bg-amber-700/70 text-amber-300 text-sm transition-all flex items-center gap-1.5"
            >
              <span>📖</span>
              <span className="hidden sm:inline">ルール</span>
            </button>
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col xl:flex-row gap-6 items-start justify-center">
          {/* ゲームボード */}
          <div className="flex flex-col items-center gap-4">
            {/* AIターンインジケーター */}
            {aiThinking && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-900/40 border border-purple-500/40 text-purple-300 text-sm animate-pulse">
                <div className="w-4 h-4 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
                AI思考中...
              </div>
            )}

            <GameBoard
              state={gameState}
              onCellClick={handleClick}
            />

            {/* 凡例 */}
            <div className="flex flex-wrap justify-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-red-400 to-red-700" />
                <span>赤コマ</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-green-400 to-green-700" />
                <span>緑コマ</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500" />
                <span>ボバイル</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-emerald-400/70 border border-emerald-500" />
                <span>移動先候補</span>
              </div>
            </div>
          </div>

          {/* サイドパネル */}
          <div className="w-full xl:w-80 space-y-4">
            {/* ゲーム情報 */}
            <GameInfo
              state={gameState}
              onRestart={restart}
              aiEnabled={aiEnabled}
              aiPlayer={aiPlayer}
            />

            {/* AIパネル */}
            <AIPanel
              ai={globalAI}
              aiEnabled={aiEnabled}
              aiPlayer={aiPlayer}
              aiLevel={aiLevel}
              onToggleAI={handleToggleAI}
              onChangeAIPlayer={handleChangeAIPlayer}
              onChangeLevel={handleChangeLevel}
              onTrainComplete={() => setStatsRefresh(n => n + 1)}
            />

            {/* 移動履歴 */}
            {moveHistory.length > 0 && (
              <div className="bg-gray-900/80 border border-gray-700 rounded-2xl p-4">
                <p className="text-gray-400 text-sm font-semibold mb-2">📋 移動履歴</p>
                <p className="text-gray-600 text-xs">{moveHistory.length} 手経過</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ルールモーダル */}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
