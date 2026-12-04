import { describe, expect, it } from 'vitest'
import type { Game, Outcome, TurnOrder } from '../db/schema'
import {
  gamesDetail,
  gamesMarks,
  isBo3Finished,
  matchResultFromGames,
  nextGameTurn,
} from './games'

/** 'w', 'l', 'd' 문자열로 게임 목록을 만든다 (선후공은 모름) */
const g = (codes: string, turns: (TurnOrder | null)[] = []): Game[] =>
  [...codes].map((c, i) => ({
    turnOrder: turns[i] ?? null,
    result: ({ w: 'win', l: 'loss', d: 'draw' } as Record<string, Outcome>)[c],
  }))

describe('isBo3Finished', () => {
  it.each([
    ['', false],
    ['w', false],
    ['wl', false],
    ['ww', true],
    ['ll', true],
    ['wlw', true],
    ['lwl', true],
    ['wd', false],
    ['wdl', true], // 3게임이면 끝
  ])('%s → %s', (codes, done) => {
    expect(isBo3Finished(g(codes))).toBe(done)
  })
})

describe('matchResultFromGames', () => {
  it.each([
    ['ww', 'win'],
    ['wlw', 'win'],
    ['lwl', 'loss'],
    ['lwd', 'draw'], // 1-1-무
    ['w', 'win'], // 1-0 에서 시간 종료로 저장
    ['d', 'draw'],
  ])('%s → %s', (codes, result) => {
    expect(matchResultFromGames(g(codes))).toBe(result)
  })

  it('게임이 없으면 판정하지 않는다', () => {
    expect(matchResultFromGames([])).toBeNull()
  })
})

describe('nextGameTurn', () => {
  it('직전 게임에서 진 쪽이 선공', () => {
    expect(nextGameTurn({ turnOrder: 'first', result: 'loss' })).toBe('first')
    expect(nextGameTurn({ turnOrder: 'second', result: 'win' })).toBe('second')
    expect(nextGameTurn({ turnOrder: 'first', result: 'win' })).toBe('second')
  })

  it('직전 게임이 무승부면 정하지 않는다', () => {
    expect(nextGameTurn({ turnOrder: 'first', result: 'draw' })).toBeNull()
  })
})

describe('표시', () => {
  it('○×△ 기호로 보여준다', () => {
    expect(gamesMarks(g('wld'))).toBe('○×△')
    expect(gamesDetail(g('wlw', ['first', 'second', 'first']))).toBe('선○ 후× 선○')
    expect(gamesDetail(g('wl', ['first']))).toBe('선○ ×')
  })
})
