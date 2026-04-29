import type { ReactNode } from 'react';

interface RulesModalProps {
  onClose: () => void;
}

export default function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 bg-gray-900 border border-gray-700 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-white text-xl font-black">📖 Bobail ルール</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-400 hover:text-white transition-all flex items-center justify-center"
            >
              ✕
            </button>
          </div>

          <div className="space-y-5 text-sm text-gray-300">
            <Section icon="🌍" title="ゲーム概要">
              <p>Bobailはアフリカ発祥の2人用ボードゲームです。5×5のボードで行います。</p>
              <ul className="mt-2 space-y-1 list-disc list-inside text-gray-400">
                <li>赤プレイヤー: 5つの赤コマ（上段スタート）</li>
                <li>緑プレイヤー: 5つの緑コマ（下段スタート）</li>
                <li>中央に黄色の<strong className="text-yellow-300">ボバイル</strong>コマ</li>
              </ul>
            </Section>

            <Section icon="🏆" title="勝利条件">
              <p>以下のどちらかを達成したプレイヤーが勝利します：</p>
              <ul className="mt-2 space-y-2">
                <li className="flex gap-2">
                  <span className="text-yellow-400 flex-shrink-0">①</span>
                  <span><strong className="text-white">包囲捕獲：</strong>ボバイルを全方位（8方向）のコマまたは壁で取り囲む</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-yellow-400 flex-shrink-0">②</span>
                  <span><strong className="text-white">前列到達：</strong>ボバイルを相手側の最前列（端の行）に移動させる</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-yellow-400 flex-shrink-0">③</span>
                  <span><strong className="text-white">動けない：</strong>相手がボバイルを動かせない状況にする</span>
                </li>
              </ul>
            </Section>

            <Section icon="🎮" title="ターンの流れ">
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-yellow-500/20 border border-yellow-500/50 text-yellow-300 text-xs flex items-center justify-center flex-shrink-0 font-bold">1</div>
                  <div>
                    <p className="text-white font-semibold">ボバイルを動かす</p>
                    <p className="text-gray-400 text-xs mt-0.5">チェスのキングと同様に、隣接する空きマスへ1マス移動できます。</p>
                    <p className="text-yellow-400/70 text-xs mt-0.5">※ 最初のターンはスキップ</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/50 text-blue-300 text-xs flex items-center justify-center flex-shrink-0 font-bold">2</div>
                  <div>
                    <p className="text-white font-semibold">自分のコマを動かす</p>
                    <p className="text-gray-400 text-xs mt-0.5">縦・横・斜めの8方向のうち1つを選び、その方向で<strong className="text-white">行けるところまで最大限</strong>移動します（はさみ将棋と同じ動き）。途中で止まることはできません。</p>
                  </div>
                </li>
              </ol>
            </Section>

            <Section icon="♟️" title="コマの動き詳細">
              <div className="space-y-3">
                <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-3">
                  <p className="text-yellow-300 font-semibold mb-1">🟡 ボバイル（黄）</p>
                  <p className="text-gray-400 text-xs">チェスのキングと同じ。隣接する8マスのうち、空いているマスへ1マスだけ移動。</p>
                </div>
                <div className="bg-red-900/20 border border-red-700/30 rounded-lg p-3">
                  <p className="text-red-300 font-semibold mb-1">🔴 赤・緑コマ</p>
                  <p className="text-gray-400 text-xs">選んだ方向へ、障害物に当たる1マス手前まで一気に移動。空きマスがない方向へは動けない。</p>
                </div>
              </div>
            </Section>

            <Section icon="💡" title="戦略のヒント">
              <ul className="space-y-1 text-gray-400 text-xs list-disc list-inside">
                <li>ボバイルを相手の陣地（前列）に向けて誘導しよう</li>
                <li>自コマをボバイルの周囲に集めて包囲しよう</li>
                <li>相手コマがボバイルの逃げ道を防いでいる場合を利用しよう</li>
                <li>初手はボバイルを動かせないので、序盤の陣形が重要</li>
              </ul>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-white font-bold mb-2 flex items-center gap-2">
        <span>{icon}</span> {title}
      </h3>
      <div className="pl-2">{children}</div>
    </div>
  );
}
