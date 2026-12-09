import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { teamToday } from '../../lib/format'
import { Money } from '../../ui/Money'
import { moveDeal, useDeals, type Deal } from '../deals/api'
import { DealForm } from '../deals/DealForm'
import { STAGE_COLOR, STAGE_LABEL, STAGES, type Stage } from '../deals/stages'
import {
  boardTotals,
  buildBoard,
  columnTotals,
  dropTarget,
  findCard,
  isStage,
  moveCard,
  openShares,
  type Board,
} from './board'
import { DealCard } from './DealCard'
import './pipeline.css'

export function PipelinePage() {
  const { data, error } = useDeals()
  const queryClient = useQueryClient()
  const today = teamToday()
  const [override, setOverride] = useState<Board | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [saveError, setSaveError] = useState('')
  const [adding, setAdding] = useState<Stage | null>(null)
  const board = override ?? buildBoard(data ?? [])
  const totals = boardTotals(board)
  const activeDeal = STAGES.flatMap((stage) => board[stage]).find((d) => d.id === activeId)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  )

  const onDragStart = ({ active }: DragStartEvent) => {
    setSaveError('')
    setActiveId(Number(active.id))
    setOverride(board)
  }

  /** Moving over another column moves the card there at once, so the totals follow it (P4). */
  const onDragOver = ({ active, over }: DragOverEvent) => {
    setOverride((current) => {
      if (!current) return current
      const from = findCard(current, Number(active.id))
      const to = over && dropTarget(current, over.id)
      if (!from || !to || from.stage === to.stage) return current
      return moveCard(current, Number(active.id), to.stage, to.index, today)
    })
  }

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    if (!override) return
    const id = Number(active.id)
    const to = over && dropTarget(override, over.id)
    const final = to ? moveCard(override, id, to.stage, to.index, today) : override
    const placed = findCard(final, id)!
    setOverride(final)
    try {
      await moveDeal(id, placed.stage, placed.index)
      await queryClient.invalidateQueries()
    } catch {
      setSaveError("Couldn't save the move, so the card is back where it was.")
    }
    setOverride(null)
  }

  const nameOf = (id: string | number) =>
    (data ?? []).find((d) => d.id === Number(id))?.name ?? 'Deal'
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${nameOf(active.id)} is over ${isStage(over.id) ? STAGE_LABEL[over.id] : nameOf(over.id)}.`
        : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${nameOf(active.id)}.` : `${nameOf(active.id)} was put back.`,
    onDragCancel: ({ active }) => `Moving ${nameOf(active.id)} was cancelled.`,
  }

  return (
    <main className="main">
      <div className="page-head">
        <h1>Pipeline</h1>
        <div className="actions sumrow">
          <Figure label="Open deals">
            <span className="mono">{totals.count}</span>
          </Figure>
          <Figure label="Open value">
            <Money value={totals.value} />
          </Figure>
          <Figure label="Expected revenue">
            <Money value={totals.expected} className="primary-text" />
          </Figure>
          <button type="button" className="btn primary" onClick={() => setAdding('new')}>
            <Plus size={16} /> Add deal
          </button>
        </div>
      </div>
      {(error || saveError) && (
        <p className="error-banner" role="alert">
          {error?.message ?? saveError}
        </p>
      )}
      <section className="panel share-panel">
        <div className="share-head small muted">
          <span>Share of open value by stage</span>
          <span>Drag a card to change its stage or its place</span>
        </div>
        <div className="share" aria-label="Share of open value by stage">
          {openShares(board)
            .filter((s) => s.share > 0)
            .map((s) => (
              <div
                key={s.stage}
                style={{ flexGrow: s.share, background: STAGE_COLOR[s.stage].fill }}
                title={`${STAGE_LABEL[s.stage]} ${Math.round(s.share * 100)}%`}
              />
            ))}
        </div>
      </section>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null)
          setOverride(null)
        }}
        accessibility={{ announcements }}
      >
        <div className="board">
          {STAGES.map((stage) => (
            <Column
              key={stage}
              stage={stage}
              deals={board[stage]}
              board={board}
              today={today}
              onAdd={() => setAdding(stage)}
            />
          ))}
        </div>
        <DragOverlay>
          {/* The tilt sits on the inner card, so the box dnd-kit measures for keyboard moves stays upright. */}
          {activeDeal ? (
            <div>
              <DealCard deal={activeDeal} lifted />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <DealForm
        open={adding !== null}
        onOpenChange={() => setAdding(null)}
        stage={adding ?? 'new'}
      />
    </main>
  )
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="figure">
      <p>{label}</p>
      <div className="v">{children}</div>
    </div>
  )
}

function Column({
  stage,
  deals,
  board,
  today,
  onAdd,
}: {
  stage: Stage
  deals: Deal[]
  board: Board
  today: string
  onAdd: () => void
}) {
  const { setNodeRef } = useDroppable({ id: stage })
  const totals = columnTotals(board, stage, today)
  const { fill, ink } = STAGE_COLOR[stage]
  const scroller = useRef<HTMLDivElement>(null)
  const [hidden, setHidden] = useState(0)

  const countHidden = () => {
    const box = scroller.current!
    const bottom = box.getBoundingClientRect().bottom
    setHidden(
      [...box.querySelectorAll('.sortable-card')].filter(
        (card) => card.getBoundingClientRect().top >= bottom,
      ).length,
    )
  }
  useEffect(countHidden, [deals])

  return (
    <section className="col" aria-label={`${STAGE_LABEL[stage]} column`}>
      <header className="col-top" style={{ background: fill, color: ink }}>
        <div className="t">
          <span>{STAGE_LABEL[stage]}</span>
          <span className="n" aria-label={`${totals.count} deals`}>
            {totals.count}
          </span>
        </div>
        <div className="val">
          <Money value={totals.value} />
        </div>
        <div className="exp mono">
          {stage === 'won' ? (
            'Last 12 months'
          ) : stage === 'lost' ? (
            'Not counted'
          ) : (
            <>
              Exp. <Money value={totals.expected} />
            </>
          )}
        </div>
      </header>
      <div className="cards" ref={scroller} onScroll={countHidden}>
        <SortableContext
          id={stage}
          items={deals.map((d) => d.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef} className="card-list">
            {deals.map((deal) => (
              <SortableCard key={deal.id} deal={deal} />
            ))}
          </div>
        </SortableContext>
      </div>
      {hidden > 0 && <p className="more">{hidden} more below</p>}
      <div className="col-foot">
        <button type="button" className="addrow" onClick={onAdd}>
          <Plus size={14} /> Add deal
        </button>
      </div>
    </section>
  )
}

/**
 * A card that opens its deal on click or Enter, and is picked up by a drag or Space.
 * dnd-kit's attributes already make it a focusable button; the role and tabIndex are written
 * out too, so the element's semantics are stated beside its handlers.
 */
function SortableCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  })
  const navigate = useNavigate()
  return (
    <div
      ref={setNodeRef}
      className={`sortable-card${isDragging ? ' slot' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={`${deal.name}, ${STAGE_LABEL[deal.stage]}. Press Enter to open, Space to move.`}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') navigate(`/deals/${deal.id}`)
        else listeners?.onKeyDown?.(e)
      }}
    >
      <DealCard deal={deal} />
    </div>
  )
}
