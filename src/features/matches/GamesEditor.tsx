import { Segmented } from '../../components/Segmented'
import { ghostBtnCls } from '../../components/styles'
import type { Game, TurnOrder } from '../../db/schema'
import { MAX_GAMES, nextGameTurn } from '../../domain/games'

interface Props {
  games: Game[]
  onChange: (games: Game[]) => void
  /** 첫 게임을 추가할 때 쓸 선후공 (기존 기록의 1게임 선후공) */
  firstTurn: TurnOrder | null
}

/** 수정 화면의 Bo3 게임 목록: 게임마다 선/후와 결과(○×△)를 고친다 */
export function GamesEditor({ games, onChange, firstTurn }: Props) {
  const update = (i: number, patch: Partial<Game>) => {
    const next = games.map((g, j) => (j === i ? { ...g, ...patch } : g))
    // 결과를 바꾸면 다음 게임의 선후공도 '진 쪽이 선공' 규칙으로 다시 맞춘다 (직접 다시 바꿀 수 있음)
    if (patch.result && next[i + 1]) {
      const turn = nextGameTurn(next[i])
      if (turn) next[i + 1] = { ...next[i + 1], turnOrder: turn }
    }
    onChange(next)
  }
  const remove = (i: number) => onChange(games.filter((_, j) => j !== i))
  const add = () => {
    const prev = games[games.length - 1]
    onChange([...games, { turnOrder: prev ? nextGameTurn(prev) : firstTurn, result: 'win' }])
  }

  return (
    <div className="space-y-2">
      {games.length === 0 && (
        <p className="text-[14px] text-ink-2">게임 기록이 없습니다. 추가하면 매치 결과가 게임으로 판정됩니다.</p>
      )}
      {games.map((g, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-11 shrink-0 text-[14px] font-semibold text-ink-2">{i + 1}게임</span>
          <div className="w-26 shrink-0">
            <Segmented
              label={`${i + 1}게임 선후공`}
              options={[
                { value: 'first', label: '선' },
                { value: 'second', label: '후' },
              ]}
              value={g.turnOrder}
              onChange={(t) => update(i, { turnOrder: t })}
            />
          </div>
          <div className="min-w-0 flex-1">
            <Segmented
              label={`${i + 1}게임 결과`}
              options={[
                { value: 'win', label: '○' },
                { value: 'loss', label: '×' },
                { value: 'draw', label: '△' },
              ]}
              value={g.result}
              onChange={(r) => update(i, { result: r })}
            />
          </div>
          <button
            type="button"
            aria-label={`${i + 1}게임 삭제`}
            className="h-12 w-9 shrink-0 rounded-lg text-[16px] text-ink-2 active:bg-surface-2"
            onClick={() => remove(i)}
          >
            ✕
          </button>
        </div>
      ))}
      {games.length < MAX_GAMES && (
        <button type="button" className={`${ghostBtnCls} w-full`} onClick={add}>
          ＋ 게임 추가
        </button>
      )}
    </div>
  )
}
