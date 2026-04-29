import { useState, useCallback, useRef } from 'react';
import { BobailAI, AILevel, globalAI } from '../game/ai';

interface AIPanelProps {
  ai: BobailAI;
  aiEnabled: boolean;
  aiPlayer: 'red' | 'green' | 'both';
  aiLevel: AILevel;
  onToggleAI: () => void;
  onChangeAIPlayer: (p: 'red' | 'green' | 'both') => void;
  onChangeLevel: (l: AILevel) => void;
  onTrainComplete: () => void;
}

export default function AIPanel({
  ai,
  aiEnabled,
  aiPlayer,
  aiLevel,
  onToggleAI,
  onChangeAIPlayer,
  onChangeLevel,
  onTrainComplete,
}: AIPanelProps) {
  const [isTraining, setIsTraining] = useState(false);
  const [trainProgress, setTrainProgress] = useState(0);
  const [trainTotal, setTrainTotal] = useState(0);
  const [lastTrainStats, setLastTrainStats] = useState<string | null>(null);
  const trainingRef = useRef(false);
  const stats = ai.getStats();

  const startTraining = useCallback(async (games: number) => {
    if (isTraining) return;
    setIsTraining(true);
    setTrainProgress(0);
    setTrainTotal(games);
    trainingRef.current = true;

    const BATCH = 50;
    let done = 0;

    const runBatch = () => {
      if (!trainingRef.current) {
        setIsTraining(false);
        return;
      }
      const end = Math.min(done + BATCH, games);
      for (let i = done; i < end; i++) {
        globalAI.trainOneGame();
      }
      done = end;
      setTrainProgress(done);

      if (done < games) {
        requestAnimationFrame(runBatch);
      } else {
        globalAI.saveToStorage();
        setIsTraining(false);
        trainingRef.current = false;
        const s = globalAI.getStats();
        setLastTrainStats(
          `完了: ${s.trainingGames}ゲーム学習済み | 勝率: ${s.trainingGames > 0 ? Math.round((s.wins / s.trainingGames) * 100) : 0}%`
        );
        onTrainComplete();
      }
    };

    requestAnimationFrame(runBatch);
  }, [isTraining, onTrainComplete]);

  const stopTraining = () => {
    trainingRef.current = false;
  };

  const resetAI = () => {
    if (window.confirm('AIの学習データをリセットしますか？')) {
      globalAI.resetTraining();
      setLastTrainStats(null);
      setTrainProgress(0);
      onTrainComplete();
    }
  };

  const levelLabel: Record<AILevel, string> = {
    beginner: '初級',
    intermediate: '中級',
    advanced: '上級',
    rl: 'RL強化学習',
  };

  const levelColors: Record<AILevel, string> = {
    beginner: 'bg-green-500',
    intermediate: 'bg-yellow-500',
    advanced: 'bg-orange-500',
    rl: 'bg-purple-500',
  };

  return (
    <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-700 rounded-2xl p-4 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center">
          <span className="text-white text-sm">🤖</span>
        </div>
        <h2 className="text-white font-bold text-lg">AI設定</h2>
        {/* AI ON/OFF */}
        <button
          onClick={onToggleAI}
          className={`ml-auto px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
            aiEnabled
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'bg-gray-700 text-gray-400'
          }`}
        >
          {aiEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* AIプレイヤー選択 */}
      <div>
        <p className="text-gray-400 text-xs mb-2">AIが操作するプレイヤー</p>
        <div className="flex gap-2">
          {(['red', 'green', 'both'] as const).map(p => (
            <button
              key={p}
              disabled={!aiEnabled}
              onClick={() => onChangeAIPlayer(p)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 ${
                aiPlayer === p
                  ? p === 'red'
                    ? 'bg-red-600 text-white'
                    : p === 'green'
                    ? 'bg-green-600 text-white'
                    : 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
            >
              {p === 'red' ? '赤' : p === 'green' ? '緑' : '両方'}
            </button>
          ))}
        </div>
      </div>

      {/* 難易度選択 */}
      <div>
        <p className="text-gray-400 text-xs mb-2">難易度</p>
        <div className="grid grid-cols-2 gap-2">
          {(['beginner', 'intermediate', 'advanced', 'rl'] as AILevel[]).map(l => (
            <button
              key={l}
              disabled={!aiEnabled}
              onClick={() => onChangeLevel(l)}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 ${
                aiLevel === l
                  ? `${levelColors[l]} text-white shadow-lg`
                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
              }`}
            >
              {levelLabel[l]}
            </button>
          ))}
        </div>
      </div>

      {/* 強化学習セクション */}
      <div className="border-t border-gray-700 pt-4">
        <p className="text-gray-300 text-sm font-semibold mb-3">🧠 強化学習トレーニング</p>

        {/* 学習統計 */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <StatCard label="学習ゲーム数" value={stats.trainingGames.toLocaleString()} />
          <StatCard label="Q-tableサイズ" value={stats.qTableSize.toLocaleString()} />
          <StatCard label="探索率 ε" value={`${(stats.epsilon * 100).toFixed(1)}%`} />
        </div>

        {/* 学習ボタン */}
        {!isTraining ? (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              {[100, 500, 2000].map(n => (
                <button
                  key={n}
                  onClick={() => startTraining(n)}
                  className="flex-1 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold transition-all active:scale-95 shadow-lg shadow-purple-700/30"
                >
                  {n}ゲーム
                </button>
              ))}
            </div>
            <button
              onClick={() => startTraining(10000)}
              className="w-full py-2 rounded-lg bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-600 text-white text-xs font-bold transition-all active:scale-95 shadow-lg"
            >
              🚀 10,000ゲーム集中学習
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-400">
              <span>学習中...</span>
              <span>{trainProgress.toLocaleString()} / {trainTotal.toLocaleString()}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-300"
                style={{ width: `${trainTotal > 0 ? (trainProgress / trainTotal) * 100 : 0}%` }}
              />
            </div>
            <button
              onClick={stopTraining}
              className="w-full py-1.5 rounded-lg bg-gray-600 hover:bg-gray-500 text-white text-xs font-semibold transition-all"
            >
              停止
            </button>
          </div>
        )}

        {lastTrainStats && (
          <p className="text-green-400 text-xs mt-2 text-center">{lastTrainStats}</p>
        )}

        <button
          onClick={resetAI}
          className="w-full mt-2 py-1.5 rounded-lg bg-gray-800 hover:bg-red-900/50 border border-gray-600 hover:border-red-500 text-gray-400 hover:text-red-400 text-xs transition-all"
        >
          学習データをリセット
        </button>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-800 rounded-lg p-2 text-center">
      <div className="text-purple-300 font-bold text-sm">{value}</div>
      <div className="text-gray-500 text-xs mt-0.5 leading-tight">{label}</div>
    </div>
  );
}
