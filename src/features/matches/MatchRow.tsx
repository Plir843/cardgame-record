import { Link } from 'react-router'
import { RESULT_LABEL, TURN_LABEL, type Match } from '../../db/schema'
import { gamesMarks } from '../../domain/games'
import { matchLabel } from '../../domain/summary'

const RESULT_STYLE = {
  win: 'bg-win text-win-ink',
  bye: 'bg-win text-win-ink',
  loss: 'bg-loss text-loss-ink',
  draw: 'bg-draw text-white',
} as const

/** 팀 결과는 내 결과와 구분되도록 테두리만 칠한다 */
const TEAM_STYLE = {
  win: 'border-win text-win',
  loss: 'border-loss text-loss',
  draw: 'border-draw text-draw',
} as const

interface Props {
  match: Match
  /** 상대 덱 이름 */
  oppName: string
  /** 라운드 이름 대신 보여줄 글자 (단독 기록의 날짜 등) */
  label?: string
  /** 상대 덱 아래에 보여줄 보조 설명 */
  note?: string
  /** 팀전 라운드면 팀 결과도 보여준다 */
  team?: boolean
}

/** 라운드 한 줄. 누르면 수정 화면으로 간다 */
export function MatchRow({ match, oppName, label, note, team }: Props) {
  const hasGames = match.matchFormat === 'bo3' && match.games.length > 0
  // Bo3 게임 기록이 있으면 '○×○', 없으면 기존처럼 1게임 선후공
  const format = match.matchFormat === 'bo3' ? (hasGames ? `Bo3 ${gamesMarks(match.games)}` : 'Bo3') : ''
  const turn = !hasGames && match.turnOrder ? TURN_LABEL[match.turnOrder] : ''
  const teamResult = match.teamResult ?? (match.result === 'bye' ? 'win' : null)
  const teamNote = team && !teamResult ? '팀 결과 미입력' : ''
  const meta = [format, turn, note, teamNote].filter(Boolean).join(' · ')
  return (
    <Link to={`/match/${match.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-surface-2">
      <span className="w-11 shrink-0 text-[15px] font-bold tabular-nums text-ink-2">
        {label ?? matchLabel(match)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-medium">
          {match.result === 'bye' ? '부전승' : oppName}
        </span>
        {meta && <span className="block truncate text-[13px] text-ink-2">{meta}</span>}
      </span>
      {team && teamResult && (
        <span
          className={`flex h-9 shrink-0 items-center justify-center rounded-lg border-2 px-2 text-[14px] font-bold ${TEAM_STYLE[teamResult]}`}
        >
          팀{RESULT_LABEL[teamResult]}
        </span>
      )}
      <span
        className={`flex h-9 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-[15px] font-bold ${RESULT_STYLE[match.result]}`}
      >
        {match.result === 'bye' ? '승' : RESULT_LABEL[match.result]}
      </span>
    </Link>
  )
}
