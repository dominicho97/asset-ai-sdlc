import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  closestCenter,
  pointerWithin,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api, ApiError } from "../lib/api";
import {
  closed,
  defaults,
  stages,
  title,
  type Deal,
  type Stage,
} from "../deals";
import {
  aggregateCents,
  dateOnly,
  money,
  percent,
  type AggregateCents,
} from "../format";
import { DealForm } from "../components/DealForm";

interface Totals {
  value_cents: AggregateCents;
  expected_revenue_cents: AggregateCents;
}
interface Column extends Totals {
  stage: Stage;
  count: number;
  deals: Deal[];
}
export interface Board {
  revision: number;
  totals: Totals;
  columns: Column[];
}
type Move = { id: string; stage: Stage; index: number };
const key = ["pipeline"];

function totals(cards: Deal[], weighted = true): Totals {
  const value = cards.reduce((sum, card) => sum + BigInt(card.value_cents), 0n);
  const fraction = weighted
    ? cards.reduce(
        (sum, card) =>
          sum + BigInt(card.value_cents) * BigInt(card.probability),
        0n,
      )
    : 0n;
  return {
    value_cents: aggregateCents(value),
    expected_revenue_cents: aggregateCents((fraction + 50n) / 100n),
  };
}

export function preview(board: Board, { id, stage, index }: Move): Board {
  const card = board.columns
    .flatMap((column) => column.deals)
    .find((card) => card.id === id);
  if (!card) return board;
  const columns = board.columns.map((column) => {
    const deals = column.deals.filter((card) => card.id !== id);
    if (column.stage === stage)
      deals.splice(
        index,
        0,
        card.stage === stage
          ? card
          : {
              ...card,
              stage,
              probability: defaults[stage],
              late: !closed(stage) && card.late,
            },
      );
    return {
      ...column,
      count: deals.length,
      deals: deals.map((card, position) => ({ ...card, position })),
      ...totals(deals, !closed(column.stage)),
    };
  });
  return {
    ...board,
    columns,
    totals: totals(
      columns
        .filter((column) => !closed(column.stage))
        .flatMap((column) => column.deals),
    ),
  };
}

function Card({
  card,
  index,
  count,
  busy,
  onMove,
  board,
}: {
  card: Deal;
  index: number;
  count: number;
  busy: boolean;
  onMove: (move: Move) => void;
  board: Board;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    attributes,
    listeners,
  } = useSortable({ id: card.id, disabled: busy });
  return (
    <article
      ref={setNodeRef}
      data-card={card.id}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: transition,
      }}
    >
      <div className="card-title">
        <Link to={"/deals/" + card.id}>{card.name}</Link>
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="drag-handle"
          disabled={busy}
          aria-label={"Move " + card.name}
        >
          ↕
        </button>
      </div>
      <p>{card.organization_name}</p>
      <strong className="card-amount">{money(card.value_cents)}</strong>
      <p className="card-person">{card.main_contact_name}</p>
      <div className="card-figures">
        <span>
          {dateOnly(card.expected_close_date)}{" "}
          {card.late && <strong className="late-label">Late</strong>}
        </span>
        <span>{percent(card.probability)}</span>
      </div>
      <div className="card-controls">
        <select
          aria-label={"Stage for " + card.name}
          value={card.stage}
          disabled={busy}
          onChange={(event) => {
            const stage = event.target.value as Stage;
            onMove({
              id: card.id,
              stage,
              index: board.columns.find((column) => column.stage === stage)!
                .deals.length,
            });
          }}
        >
          {stages.map((stage) => (
            <option key={stage} value={stage}>
              {title(stage)}
            </option>
          ))}
        </select>
        <button
          aria-label={"Move " + card.name + " up"}
          disabled={busy || index === 0}
          onClick={() =>
            onMove({ id: card.id, stage: card.stage, index: index - 1 })
          }
        >
          ↑
        </button>
        <button
          aria-label={"Move " + card.name + " down"}
          disabled={busy || index === count - 1}
          onClick={() =>
            onMove({ id: card.id, stage: card.stage, index: index + 1 })
          }
        >
          ↓
        </button>
      </div>
    </article>
  );
}

function StageColumn({
  column,
  board,
  busy,
  onMove,
  onAdd,
}: {
  column: Column;
  board: Board;
  busy: boolean;
  onMove: (move: Move) => void;
  onAdd: (stage: Stage) => void;
}) {
  const { setNodeRef } = useDroppable({ id: column.stage, disabled: busy });
  return (
    <section
      ref={setNodeRef}
      className="column pipeline-column"
      data-column={column.stage}
      aria-label={title(column.stage)}
    >
      <h2>
        <span className="stage-dot" />
        {title(column.stage)} <small>{column.count}</small>
      </h2>
      <p className="column-value">{money(column.value_cents)}</p>
      <p>{money(column.expected_revenue_cents)} expected</p>
      <SortableContext
        items={column.deals.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        {column.deals.map((card, index) => (
          <Card
            key={card.id}
            card={card}
            index={index}
            count={column.count}
            board={board}
            busy={busy}
            onMove={onMove}
          />
        ))}
      </SortableContext>
      <button
        className="add-column"
        aria-label={"Add deal to " + title(column.stage)}
        disabled={busy}
        onClick={() => onAdd(column.stage)}
      >
        + Add deal
      </button>
    </section>
  );
}

export function PipelinePage() {
  const cache = useQueryClient();
  const pending = useRef(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState<Move>();
  const [create, setCreate] = useState<Stage>();
  const query = useQuery({
    queryKey: key,
    queryFn: () => api<Board>("/pipeline"),
    refetchOnWindowFocus: !busy,
  });
  const board = query.data;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  async function refresh() {
    const result = await query.refetch();
    setLocked(result.isError);
    if (result.isError)
      setNotice(
        "The latest board is unavailable. Refresh before moving a deal.",
      );
    return result;
  }

  async function move(move: Move) {
    if (pending.current || locked || !board) return;
    pending.current = true;
    setBusy(true);
    setRetry(undefined);
    setNotice("");
    const previous = board;
    await cache.cancelQueries({ queryKey: key });
    cache.setQueryData(key, preview(previous, move));
    try {
      const confirmed = await api<Board>(
        "/deals/" + move.id + "/move",
        "POST",
        {
          stage: move.stage,
          insertion_index: move.index,
          expected_revision: previous.revision,
        },
      );
      cache.setQueryData(key, confirmed);
      await cache.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== "pipeline",
      });
    } catch (error) {
      cache.setQueryData(key, previous);
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 409 || status === 0 || status >= 500) {
        setNotice(
          status === 409
            ? "The board changed. Refreshing the order."
            : "Save status is uncertain. Checking the board.",
        );
        const result = await refresh();
        if (!result.isError)
          setNotice(
            status === 409
              ? "The board changed. Review the current order before moving again."
              : "The board is up to date. Check the current position before moving again.",
          );
        await cache.invalidateQueries({
          predicate: (query) => query.queryKey[0] !== "pipeline",
        });
      } else {
        setNotice((error as Error).message);
        setRetry(move);
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function end({ active, over }: DragEndEvent) {
    if (!board || !over || active.id === over.id) return;
    const target = board.columns.find(
      (column) =>
        column.stage === over.id ||
        column.deals.some((card) => card.id === over.id),
    );
    if (!target) return;
    const index = target.deals.findIndex((card) => card.id === over.id);
    const same = target.deals.some((card) => card.id === active.id);
    const middle = over.rect.top + over.rect.height / 2;
    const rect = active.rect.current.translated;
    const after = pointer.current
      ? pointer.current.y > middle
      : !!rect && rect.top + rect.height / 2 > middle;
    const remaining = target.deals.filter((card) => card.id !== active.id);
    const insertion =
      index < 0
        ? remaining.length
        : same && !pointer.current
          ? index
          : remaining.findIndex((card) => card.id === over.id) +
            (after ? 1 : 0);
    void move({ id: String(active.id), stage: target.stage, index: insertion });
  }

  function description(id: UniqueIdentifier) {
    const column = board?.columns.find((column) => column.stage === id);
    if (column) return title(column.stage);
    return (
      board?.columns
        .flatMap((column) => column.deals)
        .find((card) => card.id === id)?.name ?? "deal"
    );
  }

  return (
    <>
      <div className="page-heading pipeline-heading">
        <div>
          <h1>Pipeline</h1>
          <p>Every opportunity, from first conversation to close.</p>
        </div>
        <button
          className="primary add-deal"
          disabled={!board || busy || locked}
          onClick={() => setCreate("new")}
        >
          Add deal
        </button>
      </div>
      {notice && (
        <p role="alert">
          {notice}{" "}
          {retry && (
            <button disabled={busy} onClick={() => move(retry)}>
              Retry move
            </button>
          )}
          {locked && (
            <button
              disabled={query.isFetching}
              onClick={async () => {
                if (!(await refresh()).isError)
                  setNotice("The board is up to date.");
              }}
            >
              Refresh board
            </button>
          )}
        </p>
      )}
      {busy && <p role="status">Saving move…</p>}
      {!board ? (
        query.error ? (
          <section role="alert">
            <h2>API unavailable</h2>
            <p>{query.error.message}</p>
            <button onClick={() => query.refetch()}>Try again</button>
          </section>
        ) : (
          <section role="status">Loading pipeline…</section>
        )
      ) : (
        <>
          <div className="pipeline-totals">
            <div>
              Open pipeline <strong>{money(board.totals.value_cents)}</strong>
            </div>
            <div>
              Expected revenue{" "}
              <strong>{money(board.totals.expected_revenue_cents)}</strong>
            </div>
          </div>
          <DndContext
            sensors={sensors}
            onDragEnd={end}
            accessibility={{
              announcements: {
                onDragStart: ({ active }) =>
                  "Picked up " + description(active.id),
                onDragOver: ({ active, over }) =>
                  over
                    ? description(active.id) + " over " + description(over.id)
                    : "Outside the board",
                onDragEnd: ({ active, over }) =>
                  over
                    ? "Dropped " +
                      description(active.id) +
                      " near " +
                      description(over.id)
                    : "Move cancelled",
                onDragCancel: () => "Move cancelled",
              },
            }}
            collisionDetection={(args) => {
              pointer.current = args.pointerCoordinates;
              if (args.pointerCoordinates) {
                const hits = pointerWithin(args);
                const card = hits.find(
                  (hit) =>
                    !board.columns.some((column) => column.stage === hit.id),
                );
                if (card) return [card];
                const column = board.columns.find(
                  (column) => column.stage === hits[0]?.id,
                );
                if (!column?.deals.length) return hits;
                const { x, y } = args.pointerCoordinates;
                return closestCenter({
                  ...args,
                  collisionRect: {
                    left: x,
                    right: x,
                    top: y,
                    bottom: y,
                    width: 0,
                    height: 0,
                  },
                  droppableContainers: args.droppableContainers.filter(
                    (container) =>
                      column.deals.some((card) => card.id === container.id),
                  ),
                });
              }
              return closestCenter({
                ...args,
                droppableContainers: args.droppableContainers.filter(
                  (container) =>
                    !board.columns.some(
                      (column) =>
                        column.stage === container.id && column.count > 0,
                    ),
                ),
              });
            }}
          >
            <div
              className="board pipeline-board"
              role="region"
              aria-label="Pipeline stages"
            >
              {board.columns.map((column) => (
                <StageColumn
                  key={column.stage}
                  column={column}
                  board={board}
                  busy={busy || locked}
                  onMove={move}
                  onAdd={setCreate}
                />
              ))}
            </div>
          </DndContext>
        </>
      )}
      {create && (
        <DealForm
          initialStage={create}
          onClose={() => setCreate(undefined)}
          onSaved={() => {
            setCreate(undefined);
            void cache.invalidateQueries();
          }}
        />
      )}
    </>
  );
}
