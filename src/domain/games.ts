// Bo3 게임별 기록 계산 (순수 함수)
import type { Game, Outcome, Result, TurnOrder } from '../db/schema'

/** 결과 표시 기호 (기존 결과 복사와 같은 ○×△) */
export const OUTCOME_MARK: Record<Outcome, string> = {
  win: '○',
  loss: '×',
  draw: '△',
}

/** 한 매치에 기록할 수 있는 최대 게임 수 (무승부가 섞인 경우를 위해 3보다 여유를 둔다) */
export const MAX_GAMES = 5

export function gameScore(games: Game[]): { wins: number; losses: number } {
  let wins = 0
  let losses = 0
  for (const g of games) {
    if (g.result === 'win') wins++
    else if (g.result === 'loss') losses++
  }
  return { wins, losses }
}

/** Bo3 가 끝났는지: 한쪽이 2승했거나 3게임을 마쳤으면 끝 */
export function isBo3Finished(games: Game[]): boolean {
  const { wins, losses } = gameScore(games)
  return wins >= 2 || losses >= 2 || games.length >= 3
}

/** 게임 기록으로 매치 결과를 판정한다. 승수가 많으면 승, 적으면 패, 같으면 무. 게임이 없으면 null */
export function matchResultFromGames(games: Game[]): Exclude<Result, 'bye'> | null {
  if (games.length === 0) return null
  const { wins, losses } = gameScore(games)
  return wins > losses ? 'win' : wins < losses ? 'loss' : 'draw'
}

/**
 * 다음 게임의 선후공 기본값: 직전 게임에서 진 쪽이 선공.
 * 직전 게임이 무승부면 정할 수 없으므로 null (직접 고른다)
 */
export function nextGameTurn(prev: Game): TurnOrder | null {
  if (prev.result === 'loss') return 'first'
  if (prev.result === 'win') return 'second'
  return null
}

/** '○×○' */
export const gamesMarks = (games: Game[]): string => games.map((g) => OUTCOME_MARK[g.result]).join('')

/** '선○ 후× 선○' (선후공을 모르는 게임은 기호만) */
export const gamesDetail = (games: Game[]): string =>
  games
    .map((g) => `${g.turnOrder === 'first' ? '선' : g.turnOrder === 'second' ? '후' : ''}${OUTCOME_MARK[g.result]}`)
    .join(' ')
