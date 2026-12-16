import {
  createTable,
  getCoreRowModel,
  type ColumnDef,
} from "@tanstack/react-table";

export function createRecordTable<Record>(
  data: Record[],
  columns: ColumnDef<Record>[],
) {
  // Sorting and filtering are handled by the API, so the table needs no mutable state.
  const table = createTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: {},
    onStateChange: () => {},
    renderFallbackValue: null,
  });
  table.setOptions((options) => ({ ...options, state: table.initialState }));
  return table;
}
