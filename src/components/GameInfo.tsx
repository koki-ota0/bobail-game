import { GameState } from '../game/types';

interface GameInfoProps {
  state: GameState;
  onRestart: () => void;
  aiEnabled: boolean;
  aiPlayer: 'red' | 'green' | 'both';
}

export default function GameInfo({ state, onRestart, aiEnabled, aiPlayer }: GameInfoProps) {
  const { winner, winReason, currentPlayer, phase, turnCount, firstTurn } = state;

  const phaseLabel = () => {
    if (winner) return '';
    if (firstTurn && phase === 'movePiece') return '自分のコマを動かしてください（初手）';
    if (phase === 'moveBobail') return 'ボバイル（黄）を動かしてください';
    return '自分のコマを動かしてください';
  };

  const winReasonLabel = () => {
    if (!winReason) return '';
    if (winReason === 'surrounded') return 'ボバイルを全方位で包囲しました！';
    if (winReason === 'frontRow') return 'ボバイルを前列に到達させました！';
    if (winReason === 'cantMove') return 'ボバイルを動かせなくしました！';
    return '';
  };

  const isAITurn =
    aiEnabled &&
    (aiPlayer === 'both' || aiPlayer === currentPlayer);

  return (
    <div className="space-y-3">
      {/* ターン情報 */}
      <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-gray-400 text-sm">ターン {turnCount + 1}</span>
          <div className="flex gap-2">
            {/* 凡例 */}
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-gradient-to-br from-red-400 to-red-600" />
              <span className="text-gray-400 text-xs">
                赤 {aiEnabled && (aiPlayer === 'red' || aiPlayer === 'both') ? '🤖' : '👤'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-gradient-to-br from-green-400 to-green-600" />
              <span className="text-gray-400 text-xs">
                緑 {aiEnabled && (aiPlayer === 'green' || aiPlayer === 'both') ? '🤖' : '👤'}
              </span>
            </div>
          </div>
        </div>

        {/* 現在のプレイヤー */}
        {!winner && (
          <div className={`
            flex items-center gap-3 p-3 rounded-xl
            ${currentPlayer === 'red'
              ? 'bg-red-900/30 border border-red-700/50'
              : 'bg-green-900/30 border border-green-700/50'}
          `}>
            <div className={`
              w-8 h-8 rounded-full shadow-lg
              ${currentPlayer === 'red'
                ? 'bg-gradient-to-br from-red-400 to-red-700 shadow-red-600/40'
                : 'bg-gradient-to-br from-green-400 to-green-700 shadow-green-600/40'}
            `} />
            <div>
              <p className={`font-bold text-sm ${currentPlayer === 'red' ? 'text-red-300' : 'text-green-300'}`}>
                {currentPlayer === 'red' ? '赤' : '緑'}のターン
                {isAITurn && <span className="ml-2 text-purple-400 text-xs">🤖 AI思考中...</span>}
              </p>
              <p className="text-gray-400 text-xs">{phaseLabel()}</p>
            </div>
          </div>
        )}

        {/* 勝利表示 */}
        {winner && (
          <div className={`
            text-center p-4 rounded-xl
            ${winner === 'red'
              ? 'bg-red-900/40 border-2 border-red-500'
              : 'bg-green-900/40 border-2 border-green-500'}
          `}>
            <div className="text-3xl mb-2">🎉</div>
            <p className={`font-black text-xl ${winner === 'red' ? 'text-red-300' : 'text-green-300'}`}>
              {winner === 'red' ? '赤' : '緑'}の勝利！
            </p>
            <p className="text-gray-400 text-sm mt-1">{winReasonLabel()}</p>
            <button
              onClick={onRestart}
              className="mt-3 px-6 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-all active:scale-95"
            >
              もう一度プレイ
            </button>
          </div>
        )}
      </div>

      {/* フェーズ進捗バー */}
      {!winner && (
        <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-xl p-3">
          <p className="text-gray-500 text-xs mb-2">このターンの進行</p>
          <div className="flex gap-2">
            <StepBadge
              step={1}
              label="ボバイルを動かす"
              active={phase === 'moveBobail' && !firstTurn}
              done={phase === 'movePiece'}
              skip={firstTurn}
            />
            <div className="flex items-center text-gray-600">→</div>
            <StepBadge
              step={2}
              label="自コマを動かす"
              active={phase === 'movePiece'}
              done={false}
              skip={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function StepBadge({
  step,
  label,
  active,
  done,
  skip,
}: {
  step: number;
  label: string;
  active: boolean;
  done: boolean;
  skip: boolean;
}) {
  return (
    <div className={`
      flex-1 p-2 rounded-lg text-center text-xs transition-all
      ${active ? 'bg-yellow-500/20 border border-yellow-500/50 text-yellow-300' : ''}
      ${done ? 'bg-green-800/20 border border-green-800/40 text-green-600 line-through' : ''}
      ${skip ? 'bg-gray-800/50 border border-gray-700 text-gray-600 line-through' : ''}
      ${!active && !done && !skip ? 'bg-gray-800/50 border border-gray-700 text-gray-500' : ''}
    `}>
      <span className="font-bold">{step}.</span> {label}
      {skip && <span className="block text-xs opacity-60">(初手はスキップ)</span>}
    </div>
  );
}
