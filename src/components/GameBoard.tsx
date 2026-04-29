import { findBobail } from '../game/logic';
import { GameState, Position, BOARD_SIZE } from '../game/types';

interface GameBoardProps {
  state: GameState;
  onCellClick: (pos: Position) => void;
}

export default function GameBoard({ state, onCellClick }: GameBoardProps) {
  const { board, selectedCell, validMoves } = state;

  const isSelected = (r: number, c: number) =>
    selectedCell?.row === r && selectedCell?.col === c;

  const isValidMove = (r: number, c: number) =>
    validMoves.some(m => m.row === r && m.col === c);

  // 前列のハイライト
  const isRedFrontRow = (r: number) => r === BOARD_SIZE - 1;
  const isGreenFrontRow = (r: number) => r === 0;

  let bobailPos: Position | null = null;
  try { bobailPos = findBobail(board); } catch { /* empty */ }

  const rows = [...Array(BOARD_SIZE).keys()];
  const cols = [...Array(BOARD_SIZE).keys()];

  return (
    <div className="relative select-none">
      {/* 上部ラベル: 緑の前列 */}
      <div className="flex items-center justify-center mb-1.5">
        <div className="px-3 py-1 rounded-lg bg-green-900/40 border border-green-700/40 text-green-400 text-xs font-semibold flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
          緑の前列 (ゴール for 赤)
        </div>
      </div>

      {/* ボードの外枠 */}
      <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-800 to-amber-900 shadow-2xl shadow-amber-900/50">
        {/* 列ラベル */}
        <div className="flex mb-1 pl-7">
          {cols.map(c => (
            <div key={c} className="w-14 text-center text-amber-200 text-xs font-bold opacity-80">
              {String.fromCharCode(65 + c)}
            </div>
          ))}
        </div>

        <div className="flex">
          {/* 行ラベル */}
          <div className="flex flex-col">
            {rows.map(r => (
              <div key={r} className="h-14 flex items-center justify-center w-7 text-amber-200 text-xs font-bold opacity-80">
                {r + 1}
              </div>
            ))}
          </div>

          {/* ボード本体 */}
          <div
            className="grid border-2 border-amber-700 rounded-lg overflow-hidden"
            style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, 3.5rem)` }}
          >
            {rows.map(r =>
              cols.map(c => {
                const cell = board[r][c];
                const selected = isSelected(r, c);
                const validMove = isValidMove(r, c);
                const isDark = (r + c) % 2 === 1;
                const isBobailCell = bobailPos?.row === r && bobailPos?.col === c;

                // 前列のスタイル
                const redFront = isRedFrontRow(r);
                const greenFront = isGreenFrontRow(r);

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`
                      w-14 h-14 flex items-center justify-center relative cursor-pointer
                      transition-all duration-150
                      ${isDark ? 'bg-amber-600/40' : 'bg-amber-100/30'}
                      ${greenFront ? 'bg-green-900/25 border-b border-green-600/30' : ''}
                      ${redFront ? 'bg-red-900/25 border-t border-red-600/30' : ''}
                      ${selected ? '!bg-yellow-200/30 ring-4 ring-inset ring-yellow-300' : ''}
                      ${validMove && !selected ? '!bg-emerald-400/25' : ''}
                      hover:brightness-125
                    `}
                    onClick={() => onCellClick({ row: r, col: c })}
                  >
                    {/* 有効移動先のドット */}
                    {validMove && cell === 'empty' && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-4 h-4 rounded-full bg-emerald-400/80 border-2 border-emerald-300 shadow-lg shadow-emerald-500/50 animate-pulse" />
                      </div>
                    )}

                    {/* コマの描画 */}
                    {cell !== 'empty' && (
                      <Piece
                        type={cell}
                        selected={selected}
                        isValidTarget={validMove}
                        isBobail={isBobailCell}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 下部ラベル: 赤の前列 */}
      <div className="flex items-center justify-center mt-1.5">
        <div className="px-3 py-1 rounded-lg bg-red-900/40 border border-red-700/40 text-red-400 text-xs font-semibold flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          赤の前列 (ゴール for 緑)
        </div>
      </div>
    </div>
  );
}

interface PieceProps {
  type: 'red' | 'green' | 'bobail';
  selected: boolean;
  isValidTarget: boolean;
}

function Piece({ type, selected, isValidTarget }: PieceProps) {
  const baseClass = `
    w-10 h-10 rounded-full flex items-center justify-center
    font-bold text-xs shadow-lg
    transition-all duration-200
    ${selected ? 'scale-110 shadow-xl' : 'hover:scale-105'}
  `;

  if (type === 'bobail') {
    return (
      <div className={`${baseClass} relative`}>
        {/* 外リング */}
        <div className={`
          absolute inset-0 rounded-full
          bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-600
          shadow-lg shadow-yellow-500/50
          ${selected ? 'ring-4 ring-yellow-200' : ''}
          ${isValidTarget ? 'ring-4 ring-emerald-400' : ''}
        `} />
        {/* 内円 */}
        <div className="absolute inset-1.5 rounded-full bg-gradient-to-br from-yellow-200 to-amber-300 flex items-center justify-center">
          <span className="text-amber-800 font-black text-xs leading-none">B</span>
        </div>
        {/* 光沢 */}
        <div className="absolute top-1 left-2 w-3 h-2 rounded-full bg-white/50" />
      </div>
    );
  }

  if (type === 'red') {
    return (
      <div className={`${baseClass} relative`}>
        <div className={`
          absolute inset-0 rounded-full
          bg-gradient-to-br from-red-400 via-red-600 to-red-800
          shadow-lg shadow-red-600/50
          ${selected ? 'ring-4 ring-red-200' : ''}
          ${isValidTarget ? 'ring-4 ring-emerald-400' : ''}
        `} />
        <div className="absolute inset-1.5 rounded-full bg-gradient-to-br from-red-300 to-red-500" />
        <div className="absolute top-1 left-2 w-3 h-2 rounded-full bg-white/40" />
      </div>
    );
  }

  if (type === 'green') {
    return (
      <div className={`${baseClass} relative`}>
        <div className={`
          absolute inset-0 rounded-full
          bg-gradient-to-br from-green-400 via-green-600 to-green-800
          shadow-lg shadow-green-600/50
          ${selected ? 'ring-4 ring-green-200' : ''}
          ${isValidTarget ? 'ring-4 ring-emerald-400' : ''}
        `} />
        <div className="absolute inset-1.5 rounded-full bg-gradient-to-br from-green-300 to-green-500" />
        <div className="absolute top-1 left-2 w-3 h-2 rounded-full bg-white/40" />
      </div>
    );
  }

  return null;
}
