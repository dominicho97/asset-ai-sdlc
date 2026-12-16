import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type Columns = Record<string, string[]>;
export function insertCard(
  columns: Columns,
  id: string,
  stage: string,
  index: number,
): Columns {
  const result = Object.fromEntries(
    Object.entries(columns).map(([key, ids]) => [
      key,
      ids.filter((item) => item !== id),
    ]),
  );
  result[stage].splice(index, 0, id);
  return result;
}
function Card({ id }: { id: string }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-card={id}
    >
      <button {...attributes} {...listeners} aria-label={`Move ${id}`}>
        {id}
      </button>
      <p>Fictional opportunity</p>
    </article>
  );
}
function Column({ stage, ids }: { stage: string; ids: string[] }) {
  const { setNodeRef } = useDroppable({ id: stage });
  return (
    <section className="column" ref={setNodeRef} data-column={stage}>
      <h2>
        {stage} <small>{ids.length}</small>
      </h2>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {ids.map((id) => (
          <Card key={id} id={id} />
        ))}
      </SortableContext>
    </section>
  );
}
export function BoardFixture() {
  const [columns, setColumns] = useState<Columns>({
    New: ["A", "B", "C"],
    Qualified: ["D", "E"],
    Proposal: [],
    Negotiation: [],
    Won: [],
    Lost: [],
  });
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function end({ active, over }: DragEndEvent) {
    if (!over) return;
    const id = String(active.id),
      target = String(over.id);
    const stage =
      target in columns
        ? target
        : Object.keys(columns).find((key) => columns[key].includes(target));
    if (!stage) return;
    const remaining = columns[stage].filter((item) => item !== id);
    const index =
      target in columns
        ? remaining.length
        : columns[stage].includes(id)
          ? columns[stage].indexOf(target)
          : remaining.indexOf(target) +
            ((active.rect.current.translated?.top ?? 0) +
              (active.rect.current.translated?.height ?? 0) / 2 >
            over.rect.top + over.rect.height / 2
              ? 1
              : 0);
    setColumns(insertCard(columns, id, stage, Math.max(index, 0)));
  }
  return (
    <>
      <p className="eyebrow">Development fixture</p>
      <h1>Pipeline interactions</h1>
      <p>
        Drag a card or focus its handle, press Space, use arrow keys and press
        Space again. Empty stages accept cards.
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={(args) =>
          closestCenter({
            ...args,
            droppableContainers: args.droppableContainers.filter(
              (container) =>
                !(String(container.id) in columns) ||
                columns[String(container.id)].length === 0,
            ),
          })
        }
        onDragEnd={end}
      >
        <div className="board">
          {Object.entries(columns).map(([stage, ids]) => (
            <Column key={stage} stage={stage} ids={ids} />
          ))}
        </div>
      </DndContext>
      <output aria-label="Saved order">{JSON.stringify(columns)}</output>
    </>
  );
}
