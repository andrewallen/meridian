import { useConcealed } from "./portal";
import { horizontalEdges } from "./primitives";
import { Minus, Plus, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { Action, HelpTip, GridTable, Picker, SortAction, sortOrder } from "./primitives";
import { PageNav, PopoverPanel, SearchInput } from "./surfaces";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { useState, useMemo, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  type ColumnSizingState,
  type VisibilityState,
  type SortingState,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import { Feedback } from "./workspace";
import { useLinkedRow } from "./linking";
import { compareValues, tableMatches, tableValue } from "./table-model";

export type DataColumn<T> = {
  label: string;
  numeric?: boolean;
  /** Provide only caller-approved values for filtering, sorting and totals. */
  value: (row: T) => string | number | null;
  format?: (value: string | number, row: T) => ReactNode;
  /** Optional order for the displayed values, e.g. calendar months. */
  compare?: (a: string | number, b: string | number) => number;
  sum?: boolean;
  aggregateFormat?: (total: number) => ReactNode;
};

export type DataTableProps<T> = {
  label: string;
  rows: readonly T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  /** The record key a row shares with charts inside LinkedViews. */
  linkKey?: (row: T) => string | undefined;
  /** Add column controls, grouping and paging. Preferences are opt-in. */
  advanced?: boolean;
  /** Toggle column tools without remounting or changing pagination. */
  columnControls?: boolean;
  filters?: ReactNode;
  /** Total before the caller's filters, within the current reporting period. */
  totalRows?: number;
  onClearFilters?: () => void;
  optionsChanged?: boolean;
  compactOrder?: string[];
  concealed?: boolean;
  featureOptions?: ReactNode;
  onReset?: () => void;
  storageKey?: string;
  searchable?: boolean;
  sortable?: boolean;
  onInspect?: (row: T) => void;
  onFilteredKeys?: (keys: string[]) => void;
};

type Prefs = {
  visibility: VisibilityState;
  sizes: ColumnSizingState;
  pin: string;
};
function read(key: string, ids: string[]): Prefs {
  const saved: Prefs = { visibility: {}, sizes: {}, pin: "" };
  try {
    const input = JSON.parse(localStorage.getItem(key) || "{}");
    for (const id of ids) {
      if (input.visibility?.[id] === false) saved.visibility[id] = false;
      const width = input.sizes?.[id];
      if (Number.isFinite(width) && width >= 100 && width <= 520)
        saved.sizes[id] = width;
    }
    if (ids.every((id) => saved.visibility[id] === false))
      saved.visibility = {};
    if (ids.includes(input.pin) && saved.visibility[input.pin] !== false)
      saved.pin = input.pin;
  } catch {}
  return saved;
}

type Cell = string | number | undefined;
type RecordRow = { id: string; values: Cell[]; index: number };
// Stable engine inputs let TanStack Table reuse its row models between renders.
const noSorting: SortingState = [];
const rowId = (r: RecordRow) => r.id;
const searchVisible = (c: { getIsVisible: () => boolean }) => c.getIsVisible();
const matchRow = (row: Row<RecordRow>, id: string, value: string) =>
  tableMatches(row.getValue<Cell>(id), value);
const sameRows = (a: RecordRow[], b: RecordRow[]) =>
  a.length === b.length &&
  a.every((r, i) =>
    r.id === b[i].id && r.index === b[i].index &&
    r.values.every((v, j) => Object.is(v, b[i].values[j])),
  );

/**
 * Governed data table backed by TanStack Table with search, sorting, column
 * visibility, pinning, grouping, resizing and keyboard navigation.
 */
export function DataTable<T>(props: DataTableProps<T>) {
  // Never carry a previous configuration's local preferences into another.
  const advanced = props.advanced ?? !!props.storageKey;
  return (
    <TableView
      key={JSON.stringify([
        advanced,
        props.storageKey,
        props.columns.map((c) => c.label),
      ])}
      {...props}
      advanced={advanced}
    />
  );
}

function LinkedRow({ linkKey, children }: { linkKey?: string; children: ReactNode }) {
  return <TableRow {...useLinkedRow(linkKey)}>{children}</TableRow>;
}

function TableView<T>({
  label,
  rows,
  columns,
  rowKey,
  linkKey,
  storageKey,
  advanced,
  columnControls = true,
  filters, featureOptions, onReset, optionsChanged, onClearFilters,
  totalRows = rows.length, compactOrder, concealed: concealedProp,
  searchable = true,
  sortable = true,
  onInspect,
  onFilteredKeys,
}: DataTableProps<T>) {
  const concealed = useConcealed(concealedProp);
  const tools = advanced && columnControls;
  const optionsLabel = featureOptions ? "Table options" : "Columns & grouping";
  const ids = columns.map((c) => c.label);
  const [defaults] = useState<Prefs>(() =>
    advanced && storageKey
      ? read(storageKey, ids)
      : { visibility: {}, sizes: {}, pin: "" },
  );
  const [visibility, setVisibility] = useState(defaults.visibility),
    [sizes, setSizes] = useState(defaults.sizes),
    [pin, setPin] = useState(defaults.pin);
  const [query, filter] = useState(""),
    [group, groupBy] = useState(""),
    [sort, sortBy] = useState<SortingState>([]);
  const customised = Boolean(group || pin || ids.some(id => visibility[id] === false || sizes[id] != null));
  const [widthColumn, selectWidthColumn] = useState("");
  const [pagination, paginate] = useState({ pageIndex: 0, pageSize: 25 });
  const built = useMemo(
    () =>
      rows.map((row, index) => ({
        id: rowKey(row),
        index,
        values: columns.map((c) => tableValue(c.value(row))),
      })),
    [rows, columns, rowKey],
  );
  // Callers often pass fresh rows, columns and keys on each render. Keep the
  // previous data while its contents are unchanged. A change of visibility,
  // search or sort still supplies new data so the filtered rows are rebuilt.
  const kept = useRef<{ data: RecordRow[]; keys: unknown[] }>(undefined);
  const data = useMemo(() => {
    const keys = [visibility, searchable, sortable];
    const previous = kept.current;
    if (previous && previous.keys.every((k, i) => k === keys[i]) && sameRows(previous.data, built))
      return previous.data;
    kept.current = { data: built, keys };
    return built;
  }, [built, visibility, searchable, sortable]);
  // Reserve room for the inspector action and size wide registers to the
  // reference workspace. Explicit user sizes still take precedence.
  const detailsWidth = onInspect ? 100 : 0;
  const defaultWidth = Math.floor(
    (1060 - detailsWidth) / Math.max(1, columns.length),
  );
  const host = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const coarse = compact || (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches);
  const responsive = advanced && !concealed;
  useLayoutEffect(() => {
    if (!responsive || !host.current) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width <= 510));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [responsive]);
  // Rebuild column definitions only when their shape changes, building them
  // from that shape. Sorting reads the caller's latest comparison.
  const latest = useRef(columns);
  latest.current = columns;
  const shape = JSON.stringify(columns.map((c) => [c.label, !!c.numeric, !!c.sum]));
  const narrow = compact && !!compactOrder;
  const defs = useMemo<ColumnDef<RecordRow>[]>(() => (JSON.parse(shape) as [string, boolean, boolean][]).map(([label, numeric, sum], i) => ({
    id: label,
    accessorFn: (r) => r.values[i],
    sortDescFirst: false,
    sortUndefined: "last",
    sortingFn: (a, b, id) =>
      (latest.current[i]?.compare ?? compareValues)(a.getValue(id), b.getValue(id)),
    aggregationFn: sum
      ? (_id, leaf) => {
          const v = leaf.map((r) => r.original.values[i]);
          return v.every((x) => typeof x === "number")
            ? (v as number[]).reduce((a, b) => a + b, 0)
            : undefined;
        }
      : "count",
    size: Math.max(100, Math.min(defaultWidth, narrow ? (numeric ? 100 : 158) : (numeric ? 125 : 185))),
    minSize: 100,
    maxSize: 520,
  })), [shape, defaultWidth, narrow]);
  const grouping = useMemo(() => (group ? [group] : []), [group]);
  const columnOrder = useMemo(() => {
    if (!pin && !(compact && compactOrder)) return [];
    const rank = (id: string) => {
      if (pin === id) return -1;
      const idx = compact ? (compactOrder?.indexOf(id) ?? -1) : -1;
      return idx < 0 ? ids.length : idx;
    };
    return [...ids].sort((a, b) => rank(a) - rank(b));
  }, [pin, compact, compactOrder, ids]);
  const table = useReactTable({
    data,
    columns: defs,
    getRowId: rowId,
    state: {
      columnOrder,
      columnVisibility: visibility,
      columnSizing: sizes,
      sorting: sortable ? sort : noSorting,
      globalFilter: searchable ? query : "",
      grouping,
      pagination,
    },
    onColumnVisibilityChange: setVisibility,
    onColumnSizingChange: setSizes,
    onSortingChange: sortBy,
    enableSorting: sortable,
    onPaginationChange: paginate,
    manualPagination: !advanced,
    enableSortingRemoval: advanced,
    enableMultiSort: advanced,
    autoResetPageIndex: false,
    autoResetExpanded: false,
    columnResizeMode: "onChange",
    getColumnCanGlobalFilter: searchVisible,
    globalFilterFn: matchRow,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  // Save widths once a drag ends rather than on every resize step.
  const resizing = !!table.getState().columnSizingInfo.isResizingColumn;
  const saved = useRef<string>(undefined);
  useEffect(() => {
    if (!advanced || !storageKey || resizing) return;
    const next = JSON.stringify({ visibility, sizes, pin });
    if (next === saved.current) return;
    try {
      localStorage.setItem(storageKey, next);
      saved.current = next;
    } catch {}
  }, [advanced, storageKey, visibility, sizes, pin, resizing]);
  const filtered = table.getFilteredRowModel().rows;
  const count = filtered.length;
  const previous = useRef<string[]>([]);
  useLayoutEffect(() => {
    if (!onFilteredKeys) return;
    const keys = filtered.map(row => row.id);
    if (previous.current.length === keys.length && keys.every((key,i) => previous.current[i] === key)) return;
    previous.current = keys;
    onFilteredKeys(keys);
  }, [filtered, onFilteredKeys]);
  const pages = table.getPageCount();
  useEffect(() => {
    if (pagination.pageIndex >= pages && pagination.pageIndex)
      paginate((p) => ({ ...p, pageIndex: Math.max(0, pages - 1) }));
  }, [pages, pagination.pageIndex]);
  const dirty = customised || optionsChanged || query || sort.length || onClearFilters ||
    pagination.pageIndex || pagination.pageSize !== 25;
  const visible = table.getVisibleLeafColumns();
  // Let one descriptive column absorb extra width before expanding numeric columns.
  const flexibleColumn = visible.find(c => !columns[ids.indexOf(c.id)].numeric && sizes[c.id] == null);
  const sizing = visible.find((c) => c.id === widthColumn) ?? visible[0];
  function adjustWidth(id: string, width: number) {
    setSizes((current) => ({
      ...current,
      [id]: Math.max(100, Math.min(520, width)),
    }));
  }
  const first = () => table.setPageIndex(0);
  function reset() {
    onReset?.();
    setVisibility({});
    setSizes({});
    selectWidthColumn("");
    setPin("");
    filter("");
    groupBy("");
    sortBy([]);
    table.resetExpanded();
    paginate({ pageIndex: 0, pageSize: 25 });
  }
  if (concealed) return null;
  return (
    <div ref={host} className={advanced ? "m-analysis" : "m-table"}>
      {(tools || searchable || !!group || filters || featureOptions || onReset) && (
        <div
          className={advanced ? "m-options m-analysis-toolbar" : "m-table-bar"}
        >
          {searchable && (
            <div className={advanced ? "m-analysis-search" : "m-table-filter"}>
              <SearchInput
                label={"Filter " + label}
                placeholder="Filter rows…"
                value={query}
                onChange={(next) => {
                  filter(next);
                  first();
                }}
              />
            </div>
          )}
          {filters}
          {group && (
            <Button type="button" variant="ghost" className="m-group-chip" size="sm"
              aria-label={"Clear grouping by " + group}
              onClick={() => {
                groupBy("");
                table.resetExpanded();
                first();
              }}
            >
              Grouped by {group} <X aria-hidden="true" />
            </Button>
          )}
          <Badge variant="secondary" role="status">
            {count === totalRows ? count : count + " of " + totalRows} {totalRows === 1 ? "record" : "records"}
          </Badge>
          {(tools || featureOptions || onReset) && (
            <div className="m-context-actions">
              {(tools || featureOptions) && <PopoverPanel
                closable
                title={optionsLabel}
                triggerHint={optionsLabel}
                description={[
                  sortable && !coarse &&
                    "Shift-click headings to sort by multiple columns.",
                  tools && !coarse && "Focus a column divider and use Left or Right to resize.",
                  storageKey && "Only column preferences are saved.",
                ]
                  .filter(Boolean)
                  .join(" ")}
                trigger={
                  <Button type="button" variant="ghost" size="sm" className="m-icon-only" data-customised={customised || undefined} aria-label={optionsLabel}>
                    <SlidersHorizontal aria-hidden="true" />
                  </Button>
                }
              >
                {featureOptions}
                {tools && <>
                <div className="m-col-list">
                  {table.getAllLeafColumns().map((c) => (
                    <label key={c.id} className="m-col-item">
                      <Checkbox
                        aria-label={c.id}
                        checked={c.getIsVisible()}
                        disabled={c.getIsVisible() && visible.length === 1}
                        onCheckedChange={() => {
                          if (pin === c.id) setPin("");
                          if (group === c.id) groupBy("");
                          sortBy((s) => s.filter((x) => x.id !== c.id));
                          c.toggleVisibility();
                          first();
                        }}
                      />
                      <span>{c.id}</span>
                    </label>
                  ))}
                </div>
                <div className="m-col-controls">
                  <label>
                    <span>Pin column</span>
                    <Picker
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                    >
                      <option value="">None</option>
                      {visible.map((c) => (
                        <option key={c.id}>{c.id}</option>
                      ))}
                    </Picker>
                  </label>
                  <label>
                    <span>Group by</span>
                    <Picker
                      value={group}
                      onChange={(e) => {
                        groupBy(e.target.value);
                        table.resetExpanded();
                        first();
                      }}
                    >
                      <option value="">None</option>
                      {visible
                        .filter((c) => !columns[ids.indexOf(c.id)].numeric)
                        .map((c) => (
                          <option key={c.id}>{c.id}</option>
                        ))}
                    </Picker>
                  </label>
                  {sizing && (
                    <>
                      <label>
                        <span>Column width</span>
                        <Picker
                          value={sizing.id}
                          onChange={(e) => selectWidthColumn(e.target.value)}
                        >
                          {visible.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.id}
                            </option>
                          ))}
                        </Picker>
                      </label>
                      <div className="m-column-width-actions">
                        <HelpTip label="Narrower" delay={400}>
                          <Button className="m-icon-only" aria-label="Narrower"
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={sizing.getSize() <= 100}
                            onClick={() =>
                              adjustWidth(sizing.id, sizing.getSize() - 10)
                            }
                          >
                            <Minus aria-hidden="true" />
                          </Button>
                        </HelpTip>
                        <output>{sizing.getSize()}px</output>
                        <HelpTip label="Wider" delay={400}>
                          <Button className="m-icon-only" aria-label="Wider"
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={sizing.getSize() >= 520}
                            onClick={() =>
                              adjustWidth(sizing.id, sizing.getSize() + 10)
                            }
                          >
                            <Plus aria-hidden="true" />
                          </Button>
                        </HelpTip>
                        <HelpTip label="Reset width" delay={400}>
                          <Button className="m-icon-only" aria-label="Reset width"
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => sizing.resetSize()}
                          >
                            <RotateCcw aria-hidden="true" />
                          </Button>
                        </HelpTip>
                      </div>
                    </>
                  )}
                </div>
                </>}
              </PopoverPanel>}
              <HelpTip label="Reset table" delay={400}>
                <Button type="button" variant="ghost" size="sm" disabled={!dirty} onClick={reset} className="m-icon-only" aria-label="Reset table">
                  <RotateCcw aria-hidden="true" />
                </Button>
              </HelpTip>
            </div>
          )}
        </div>
      )}
      {!count ? (
        <Feedback kind="empty">
          {totalRows && (query || onClearFilters) ? (
            <>No records match your filters.{" "}
              <Action emphasis="text" onClick={() => {
                filter("");
                onClearFilters?.();
                first();
              }}>Clear filters</Action>
            </>
          ) : "No records available."}
        </Feedback>
      ) : (
        <>
          <div
            ref={horizontalEdges} className="m-scroll"
            tabIndex={0}
            role="region"
            aria-label={label + " scroll area"}
          >
            <GridTable
              aria-label={label}
              style={
                advanced
                  ? {
                      width:
                        visible.reduce((sum, c) => sum + c.getSize(), 0) +
                        detailsWidth,
                    }
                  : undefined
              }
            >
              <TableHeader>
                <TableRow>
                  {table
                    .getHeaderGroups()[0]
                    .headers.map((h) => {
                      const c = h.column,
                        order = c.getIsSorted();
                      return (
                        <TableHead
                          key={c.id}
                          scope="col"
                          aria-label={c.id}
                          aria-sort={sortOrder(order)}
                          data-num={columns[ids.indexOf(c.id)].numeric}
                          data-number={columns[ids.indexOf(c.id)].numeric}
                          style={advanced && c.id !== flexibleColumn?.id ? { width: c.getSize() } : undefined}
                          data-pin={pin === c.id}
                        >
                          {sortable ? (
                            <SortAction
                              label={c.id}
                              order={order}
                              priority={
                                sort.length > 1
                                  ? c.getSortIndex() + 1
                                  : undefined
                              }
                              onClick={(e) => {
                                c.getToggleSortingHandler()?.(e);
                                first();
                              }}
                            />
                          ) : (
                            <span className="m-sort-static">{c.id}</span>
                          )}
                          {tools && (
                            <span
                              role="separator"
                              aria-orientation="vertical"
                              aria-label={"Resize " + c.id}
                              aria-valuenow={c.getSize()}
                              aria-valuemin={100}
                              aria-valuemax={520}
                              tabIndex={0}
                              className="m-resize"
                              onMouseDown={h.getResizeHandler()}
                              onTouchStart={h.getResizeHandler()}
                              onKeyDown={(e) => {
                                if (
                                  ["ArrowLeft", "ArrowRight"].includes(e.key)
                                ) {
                                  e.preventDefault();
                                  adjustWidth(
                                    c.id,
                                    c.getSize() +
                                      (e.key === "ArrowLeft" ? -10 : 10),
                                  );
                                }
                              }}
                            />
                          )}
                        </TableHead>
                      );
                    })}
                  {onInspect && (
                    <TableHead style={{ width: detailsWidth }}>
                      Details
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((r) => (
                  <LinkedRow key={r.id} linkKey={r.getIsGrouped() || concealed ? undefined : linkKey?.(rows[r.original.index])}>
                    {visible.map((c) => {
                      const col = columns[ids.indexOf(c.id)],
                        v = r.getValue<Cell>(c.id);
                      return (
                        <TableCell
                          key={c.id}
                          data-pin={pin === c.id}
                          data-num={col.numeric}
                          data-number={col.numeric}
                        >
                          {r.getIsGrouped() ? (
                            c.id === group ? (
                              <Action
                                type="button"
                                aria-expanded={r.getIsExpanded()}
                                onClick={r.getToggleExpandedHandler()}
                              >
                                {v ?? "Unknown"} ({r.subRows.length})
                              </Action>
                            ) : !col.sum ? (
                              "—"
                            ) : typeof v !== "number" || !Number.isFinite(v) ? (
                              "Incomplete"
                            ) : (
                              <>
                                Σ{" "}
                                {col.aggregateFormat
                                  ? col.aggregateFormat(v)
                                  : col.format
                                    ? col.format(v, rows[r.original.index])
                                    : v}
                              </>
                            )
                          ) : v == null ? (
                            "—"
                          ) : col.format ? (
                            col.format(v, rows[r.original.index])
                          ) : (
                            v
                          )}
                        </TableCell>
                      );
                    })}
                    {onInspect && (
                      <TableCell>
                        {!r.getIsGrouped() && (
                          <Action emphasis="text" onClick={() => onInspect(rows[r.original.index])}>
                            Inspect
                          </Action>
                        )}
                      </TableCell>
                    )}
                  </LinkedRow>
                ))}
              </TableBody>
            </GridTable>
          </div>
        </>
      )}
      {advanced && count > 0 && (
        <div className="m-options m-analysis-footer">
          <PageNav
            compact
            label={label + " pagination"}
            page={pagination.pageIndex}
            totalPages={Math.max(1, pages)}
            previousLabel="Previous page"
            nextLabel="Next page"
            onPageChange={(next) => table.setPageIndex(next)}
          />
          <label>
            <span>Page size</span>
            <Picker
              value={pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Picker>
          </label>
        </div>
      )}
    </div>
  );
}
