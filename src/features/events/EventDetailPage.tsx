import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { Sheet } from '../../components/Sheet'
import { cardCls, ghostBtnCls, primaryBtnCls, sectionTitleCls } from '../../components/styles'
import { useToast } from '../../components/toast-context'
import { useDecks, useEvents, useMatches } from '../../db/hooks'
import { deleteEvent, restoreEvent, updateEvent } from '../../db/repo'
import { STAGE_LABEL, TOP_STAGES, type EventRecord } from '../../db/schema'
import { deckNamer } from '../../domain/deckName'
import { nextAction, shareText, sortMatches, summarizeEvent } from '../../domain/summary'
import { recordShort, recordText } from '../../domain/tally'
import { copyText } from '../../lib/clipboard'
import { formatDate } from '../../lib/date'
import { MatchRow } from '../matches/MatchRow'

export default function EventDetailPage() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const events = useEvents()
  const allMatches = useMatches()
  const decks = useDecks()
  const [stageSheet, setStageSheet] = useState(false)

  if (!events || !allMatches || !decks) return null
  const event = events.find((e) => e.id === eventId)
  if (!event) return <Navigate to="/" replace />

  const deckName = deckNamer(decks)
  const matches = sortMatches(allMatches.filter((m) => m.eventId === event.id))
  const isTeam = event.kind === 'team'
  const summary = summarizeEvent(matches, event.kind)
  const next = nextAction(matches, event.closed, event.kind)
  const hasTop = matches.some((m) => m.stage !== 'swiss')
  const swissCount = matches.filter((m) => m.stage === 'swiss').length
  const entry = (stage: string) => `/events/${event.id}/match/new?stage=${stage}`
  const meta = [formatDate(event.date), isTeam && '팀전', event.store, event.format]
    .filter(Boolean)
    .join(' · ')
  // 팀전은 팀 전적이 대회 결과이고, 내 개인 전적은 보조로 보여준다
  const mainRecord = summary.team ?? summary.total
  const swissRecord = summary.teamSwiss ?? summary.swiss

  const copy = async () => {
    const ok = await copyText(shareText(event, matches, deckName))
    toast({ message: ok ? '결과를 복사했습니다' : '복사하지 못했습니다', duration: 2500 })
  }

  const setClosed = async (closed: boolean) => {
    await updateEvent(event.id, { closed })
    if (closed) {
      toast({
        message: '대회를 종료했습니다',
        actionLabel: '되돌리기',
        onAction: () => updateEvent(event.id, { closed: false }),
      })
    }
  }

  const remove = async () => {
    navigate('/', { replace: true })
    const snap = await deleteEvent(event.id)
    if (!snap) return
    toast({
      message: `'${event.name}' 삭제됨`,
      actionLabel: '되돌리기',
      onAction: () => restoreEvent(snap),
      duration: 7000,
    })
  }

  return (
    <div className="mx-auto max-w-md pb-36">
      <PageHeader title={event.name} subtitle={meta} backTo="/" />

      <div className="space-y-5 px-4 pt-2">
        <section className={`${cardCls} p-4`}>
          <p className="text-[14px] text-ink-2">{deckName(event.myDeckId)}</p>
          <p className="mt-1 text-[34px] font-bold leading-none tabular-nums">
            {matches.length === 0 ? '기록 전' : `${isTeam ? '팀 ' : ''}${recordText(mainRecord)}`}
          </p>
          {(isTeam || summary.topLabel) && matches.length > 0 && (
            <p className="mt-2 text-[15px] text-ink-2">
              {[
                isTeam && `개인 ${recordText(summary.total)}`,
                summary.topLabel && `예선 ${recordShort(swissRecord)} · ${summary.topLabel}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <RankInputs key={event.id} event={event} />
          {event.closed && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[14px] text-ink-2">종료한 대회</span>
              <button
                type="button"
                className="h-10 shrink-0 rounded-lg px-3 text-[14px] font-medium text-accent active:bg-surface-2"
                onClick={() => void setClosed(false)}
              >
                종료 취소
              </button>
            </div>
          )}
        </section>

        <section>
          <h2 className={sectionTitleCls}>라운드</h2>
          {matches.length === 0 ? (
            <p className="py-3 text-[15px] text-ink-2">아래 버튼으로 첫 라운드를 기록하세요.</p>
          ) : (
            <ul className={`${cardCls} divide-y divide-line overflow-hidden`}>
              {matches.map((m) => (
                <li key={m.id}>
                  <MatchRow match={m} oppName={deckName(m.oppDeckId)} team={isTeam} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid grid-cols-3 gap-2">
          <button type="button" className={ghostBtnCls} onClick={() => void copy()} disabled={matches.length === 0}>
            결과 복사
          </button>
          <Link to={`/events/${event.id}/edit`} className={ghostBtnCls}>
            대회 수정
          </Link>
          <button type="button" className={`${ghostBtnCls} text-loss`} onClick={() => void remove()}>
            삭제
          </button>
        </section>
      </div>

      {/* 엄지가 닿는 하단 고정 영역 */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2 px-4 pt-3">
          {next ? (
            <>
              <Link to={entry(next.stage)} className={`${primaryBtnCls} h-16 flex-1 text-[19px]`}>
                {next.label} 기록
              </Link>
              {hasTop ? (
                <Link to={entry('swiss')} className={`${ghostBtnCls} h-16 shrink-0`}>
                  예선 R{swissCount + 1}
                </Link>
              ) : (
                <button type="button" className={`${ghostBtnCls} h-16 shrink-0`} onClick={() => setStageSheet(true)}>
                  본선
                </button>
              )}
              {/* 스위스만으로 끝나는 대회 등은 직접 종료한다 */}
              {matches.length > 0 && (
                <button type="button" className={`${ghostBtnCls} h-16 shrink-0`} onClick={() => void setClosed(true)}>
                  종료
                </button>
              )}
            </>
          ) : (
            // 본선에서 탈락했거나 결승까지 끝났거나 직접 종료한 대회: 빠진 기록을 추가하는 버튼만 둔다
            <>
              <Link to={entry('swiss')} className={`${ghostBtnCls} h-14 flex-1`}>
                예선 R{swissCount + 1} 추가
              </Link>
              <button type="button" className={`${ghostBtnCls} h-14 flex-1`} onClick={() => setStageSheet(true)}>
                본선 추가
              </button>
            </>
          )}
        </div>
      </div>

      {stageSheet && (
        <Sheet
          title="본선 단계"
          description="4강과 결승은 Bo3 가 기본이며, 입력 화면에서 바꿀 수 있습니다."
          onClose={() => setStageSheet(false)}
        >
          <div className="grid grid-cols-2 gap-2 pb-2">
            {TOP_STAGES.map((s) => (
              <Link key={s} to={entry(s)} className={`${ghostBtnCls} h-16 text-[18px] font-bold`}>
                {STAGE_LABEL[s]}
              </Link>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  )
}

/**
 * 최종 순위는 자동 계산할 수 없어 직접 입력한다.
 * 입력하는 즉시 저장한다 (폰에서 앱을 바로 닫으면 blur 가 오지 않아 값이 사라질 수 있으므로)
 */
function RankInputs({ event }: { event: EventRecord }) {
  const parse = (v: string) => {
    const n = Number.parseInt(v, 10)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  const save = (key: 'finalRank' | 'participants', raw: string) => {
    const v = parse(raw)
    if (v === event[key]) return
    void updateEvent(event.id, key === 'finalRank' ? { finalRank: v } : { participants: v })
  }
  const small =
    'h-11 w-16 shrink-0 rounded-xl border border-line bg-bg text-center tabular-nums text-ink placeholder:text-ink-2 focus:border-accent focus:outline-none'
  return (
    <div className="mt-4 flex items-center gap-2 whitespace-nowrap text-[15px] text-ink-2">
      <span>최종 순위</span>
      <input
        className={small}
        inputMode="numeric"
        defaultValue={event.finalRank ?? ''}
        placeholder="-"
        aria-label="최종 순위"
        onChange={(e) => save('finalRank', e.target.value)}
      />
      <span>위 /</span>
      <input
        className={small}
        inputMode="numeric"
        defaultValue={event.participants ?? ''}
        placeholder="-"
        aria-label="참가자 수"
        onChange={(e) => save('participants', e.target.value)}
      />
      <span>{event.kind === 'team' ? '팀' : '명'}</span>
    </div>
  )
}
