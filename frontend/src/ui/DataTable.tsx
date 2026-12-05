import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { text: sortFn_text, basic: sortFn_basic },
})

export type Column<T> = {
  id: string
  header: string
  /** The value searched and sorted on. */
  value: (row: T) => string | number | null
  /** How the cell looks; the value as text when left out. */
  cell?: (row: T) => ReactNode
  align?: 'right'
  width?: string
}

type Props<T> = {
  rows: T[]
  columns: Column<T>[]
  search: string
  onClearSearch: () => void
  rowLabel: (row: T) => string
  onOpen: (row: T) => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  emptyText: string
  initialSort?: SortingState
}

/** A sortable, searchable table with Edit and Delete on each row (T1, T2, T4, T6). */
export function DataTable<T extends { id: number }>(props: Props<T>) {
  const { rows, columns, search, onClearSearch, rowLabel, onOpen, onEdit, onDelete, emptyText } =
    props
  const [sorting, setSorting] = useState<SortingState>(props.initialSort ?? [])

  const columnDefs = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        header: column.header,
        accessorFn: (row: T) => column.value(row) ?? '',
        sortDescFirst: false,
        sortFn: rows.length && typeof column.value(rows[0]) === 'number' ? 'basic' : 'text',
        cell: ({ row }) => column.cell?.(row.original) ?? column.value(row.original),
      })),
    [columns, rows],
  )

  const table = useTable({
    features,
    columns: columnDefs,
    data: rows,
    getRowId: (row) => String(row.id),
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    globalFilterFn: 'includesString',
  })

  const visible = table.getRowModel().rows

  return (
    <div className="panel table-panel">
      <table className="data-table">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header, i) => {
                const sorted = header.column.getIsSorted()
                const column = columns[i]
                return (
                  <th
                    key={header.id}
                    className={column.align === 'right' ? 'right' : ''}
                    style={{ width: column.width }}
                    aria-sort={
                      sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'
                    }
                  >
                    <button
                      type="button"
                      className="sort"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                      {sorted === 'asc' && <ArrowUp size={13} aria-hidden />}
                      {sorted === 'desc' && <ArrowDown size={13} aria-hidden />}
                    </button>
                  </th>
                )
              })}
              <th className="actions-col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} onClick={() => onOpen(row.original)}>
              {row.getAllCells().map((cell, i) => (
                <td key={cell.id} className={columns[i].align === 'right' ? 'right' : ''}>
                  <table.FlexRender cell={cell} />
                </td>
              ))}
              <td className="row-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit ${rowLabel(row.original)}`}
                  onClick={() => onEdit(row.original)}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete ${rowLabel(row.original)}`}
                  onClick={() => onDelete(row.original)}
                >
                  <Trash2 size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible.length === 0 && rows.length > 0 && (
        <div className="empty">
          No matches.{' '}
          <button type="button" className="btn ghost link" onClick={onClearSearch}>
            Clear search
          </button>
        </div>
      )}
      {rows.length === 0 && <p className="empty">{emptyText}</p>}
    </div>
  )
}
