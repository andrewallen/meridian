import { useConcealed } from "./portal";
import { horizontalEdges } from "./primitives";
import { Minus, Plus, RotateCcw, SlidersHorizontal, Table2, X } from "lucide-react";
import { Action, Disclosure, HelpTip, GridTable, Picker, SortAction, sortOrder } from "./primitives";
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
import { Fragment, useContext, useId, useState, useMemo, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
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
import { InlineRecord, Records, RegisterOriginContext } from "./records";
import { KeyValueList } from "./workspace-shell";
import { useLinkedRow } from "./linking";
import { compareValues, tableMatches, tableValue } from "./table-model";
import { BarChart } from "echarts/charts";
import { EnginePlot } from "./engine";

const barParts = [BarChart];

/** A symmetric axis shared by the entire column. The adjacent signed amount
 * remains the accessible reading, including when a bar is smaller than 1 px. */
function Variance({ value, scale }: { value: number; scale: number }) {
  return (
    <span className="m-variance" aria-hidden="true">
      <EnginePlot parts={barParts} signature={[value, scale]} draw={() => ({
        option: {
          grid: { top: 0, bottom: 0, left: 0, right: 0 },
          xAxis: { type: "value", min: -scale, max: scale, show: false },
          yAxis: { type: "category", data: [""], show: false },
          series: [{
            type: "bar", barWidth: 8, data: [value], silent: true,
            itemStyle: { color: value < 0 ? "var(--bad)" : "var(--ok)" },
            markLine: {
              symbol: "none", label: { show: false },
              lineStyle: { color: "var(--muted)", type: "solid" },
              data: [{ xAxis: 0 }],
            },
          }],
        },
      })} />
    </span>
  );
}

export type DataColumn<T> = {
  label: string;
  /** One identifier opts into the register. Primary fields answer the task,
   * secondary fields add context and other fields move into short evidence. */
  priority?: "identifier" | "primary" | "secondary" | "detail";
  numeric?: boolean;
  /** Symmetric impact bar beside signed numeric values. Positive is favourable.
   * Supply a common minimum extent across pages, in the same unit as value. */
  variance?: number;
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
  /** Enable paging independently of column tools. Reset restores this size. */
  pageSize?: number;
  /** Initial sort column label and direction. Reset restores this order. */
  defaultSort?: { id: string; desc?: boolean };
  /** Change when an external filter changes, to return to the first page. */
  filterKey?: string;
  /** Retain a selected row by stable row key on return from related evidence. */
  selectedKey?: string;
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
  const advanced = props.advanced ?? false;
  return (
    <TableView
      key={JSON.stringify([
        advanced,
        advanced ? props.storageKey : null,
        props.pageSize,
        props.defaultSort?.id, props.defaultSort?.desc,
        props.columns.map((c) => c.label),
      ])}
      {...props}
      advanced={advanced}
    />
  );
}

function LinkedRow({ linkKey, selected, list, children }: {
  linkKey?: string; selected: boolean; list: boolean; children: ReactNode;
}) {
  const props = {
    ...useLinkedRow(linkKey),
    "data-state": selected ? "selected" : undefined,
    "aria-current": selected || undefined,
  };
  return list ? <li {...props}>{children}</li> : <TableRow {...props}>{children}</TableRow>;
}

function TableView<T>({
  label,
  rows,
  columns,
  rowKey,
  linkKey,
  storageKey,
  advanced, pageSize, defaultSort, filterKey, selectedKey,
  columnControls = true,
  filters, featureOptions, onReset, optionsChanged, onClearFilters,
  totalRows = rows.length, compactOrder, concealed: concealedProp,
  searchable = true,
  sortable = true,
  onInspect,
  onFilteredKeys,
}: DataTableProps<T>) {
  const concealed = useConcealed(concealedProp);
  const identifier = columns.find(c => c.priority === "identifier")?.label;
  const id = useId();
  const records = useContext(Records);
  const release = records?.release;
  const active = records?.current?.register?.id === id ? records.current : undefined;
  const selection = active?.register?.row ?? selectedKey;
  const tools = advanced && columnControls;
  const initialSize = pageSize && pageSize > 0 && Number.isInteger(pageSize) ? pageSize : 25;
  const paged = !!advanced || pageSize !== undefined;
  const columnLabel = featureOptions ? "Table options" : "Columns & grouping";
  const ids = columns.map((c) => c.label);
  const [defaults] = useState<Prefs>(() => {
    const prefs: Prefs = advanced && storageKey ? read(storageKey, ids) : { visibility: {}, sizes: {}, pin: "" };
    if (identifier) delete prefs.visibility[identifier];
    return prefs;
  });
  const [visibility, setVisibility] = useState(defaults.visibility),
    [sizes, setSizes] = useState(defaults.sizes),
    [pin, setPin] = useState(defaults.pin);
  const [initialSort] = useState<SortingState>(() =>
    defaultSort && ids.includes(defaultSort.id) ? [{ id: defaultSort.id, desc: !!defaultSort.desc }] : []);
  const [query, filter] = useState(""),
    [group, groupBy] = useState(""),
    [sort, sortBy] = useState(() => initialSort.filter(s => defaults.visibility[s.id] !== false));
  const customised = Boolean(group || pin || ids.some(id => visibility[id] === false || sizes[id] != null));
  const [widthColumn, selectWidthColumn] = useState("");
  const [pagination, paginate] = useState({ pageIndex: 0, pageSize: initialSize });
  const [comparison, compare] = useState(false);
  useLayoutEffect(() => {
    paginate(p => p.pageIndex ? { ...p, pageIndex: 0 } : p);
  }, [filterKey]);
  const built = useMemo(
    () =>
      concealed ? [] : rows.map((row, index) => ({
        id: rowKey(row),
        index,
        values: columns.map((c) => tableValue(c.value(row))),
      })),
    [rows, columns, rowKey, concealed],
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
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(Infinity);
  const compact = width <= 510;
  const compactFilters = !!identifier && compact && !!filters;
  const optionsLabel = compactFilters ? "Filters" : columnLabel;
  const available = identifier && !comparison ? Math.min(width, 1060) : 1060;
  const defaultWidth = Math.floor((available - detailsWidth) / Math.max(1, columns.length));
  const coarse = compact || (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches);
  const responsive = (advanced || !!identifier) && !concealed;
  const restoreSelection = useRef(false);
  useLayoutEffect(() => {
    if (!responsive || !host.current) return;
    function measure(width: number) {
      // Hidden destinations are retained for Back. Keep their last useful size.
      if (width <= 0) return;
      const active = document.activeElement;
      restoreSelection.current = !!active && !!host.current?.contains(active) &&
        active.matches('[aria-current="true"] [data-record-preview]');
      setWidth(Math.round(width));
    }
    measure(host.current.clientWidth);
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [responsive]);
  useLayoutEffect(() => {
    if (restoreSelection.current && document.activeElement === document.body) {
      const current = host.current?.querySelector<HTMLElement>('[aria-current="true"] [data-record-preview]');
      current?.focus({ preventScroll: true });
      current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
    restoreSelection.current = false;
  }, [width]);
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
    manualPagination: !paged,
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
  const previous = useRef<string[]>(undefined);
  useLayoutEffect(() => {
    if (!onFilteredKeys || concealed) {
      previous.current = undefined;
      return;
    }
    const keys = filtered.map(row => row.id);
    const last = previous.current;
    if (last?.length === keys.length && keys.every((key, i) => last[i] === key)) return;
    previous.current = keys;
    onFilteredKeys(keys);
  }, [filtered, onFilteredKeys, concealed]);
  const pages = table.getPageCount();
  useLayoutEffect(() => {
    if (!concealed && pagination.pageIndex >= pages && pagination.pageIndex)
      paginate((p) => ({ ...p, pageIndex: Math.max(0, pages - 1) }));
  }, [pages, pagination.pageIndex, concealed]);
  const sortChanged = sort.length !== initialSort.length ||
    sort.some((entry, i) => entry.id !== initialSort[i].id || entry.desc !== initialSort[i].desc);
  const dirty = customised || optionsChanged || query || onClearFilters || comparison ||
    sortChanged || pagination.pageIndex || pagination.pageSize !== initialSize;
  const visible = table.getVisibleLeafColumns();
  // A fixed comparison has no register preferences to reset. Derive this
  // from the requested features so filtering down to one row keeps controls.
  const fixed = !advanced && !searchable && !sortable && !paged && !filters &&
    !featureOptions && !onReset && !onClearFilters && !defaultSort && !optionsChanged;
  const partial = !!identifier && !group && width < Math.max(700, visible.length * 125 + detailsWidth);
  const inline = partial && !comparison;
  const list = inline && compact;
  const priority = (key: string) => columns[ids.indexOf(key)].priority ?? "detail";
  const displaced = inline ? visible.filter(c => priority(c.id) === "detail") : [];
  const shown = visible.filter(c => !displaced.includes(c));
  const displayed = table.getRowModel().rows;
  function focusFilter() {
    const control = host.current?.querySelector<HTMLElement>('input[type="search"],button:enabled');
    (control ?? host.current)?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => () => release?.(id), [release, id]);
  useLayoutEffect(() => {
    // Only the table that opened this evidence can revoke it. A detached
    // preview has no anchor, but a dock may compare records across pages.
    const key = active?.register?.row;
    if (key == null) return;
    if (concealed || !(active?.mode === "preview" ? displayed : filtered).some(r => r.id === key)) {
      release?.(id);
      if (!concealed) queueMicrotask(() => {
        if (document.activeElement === document.body) focusFilter();
      });
    }
  }, [active, concealed, displayed, filtered, id, release]);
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
    if (onClearFilters !== onReset) onClearFilters?.();
    compare(false);
    setVisibility({});
    setSizes({});
    selectWidthColumn("");
    setPin("");
    filter("");
    groupBy("");
    sortBy(initialSort);
    table.resetExpanded();
    paginate({ pageIndex: 0, pageSize: initialSize });
  }
  if (concealed) return null;
  const variance = columns.map(column => {
    if (!column.variance || !Number.isFinite(column.variance)) return 0;
    return rows.reduce((scale, row) => {
      const amount = column.value(row);
      return typeof amount === "number" && Number.isFinite(amount)
        ? Math.max(scale, Math.abs(amount)) : scale;
    }, Math.abs(column.variance));
  });
  function cell(r: Row<RecordRow>, key: string) {
    const col = columns[ids.indexOf(key)];
    const value = r.getValue<Cell>(key);
    const row = rows[r.original.index];
    if (r.getIsGrouped()) {
      if (key === group)
        return (
          <Action type="button" aria-expanded={r.getIsExpanded()} onClick={r.getToggleExpandedHandler()}>
            {value ?? "Unknown"} ({r.subRows.length})
          </Action>
        );
      if (!col.sum) return "—";
      if (typeof value !== "number" || !Number.isFinite(value)) return "Incomplete";
      return <>Σ {col.aggregateFormat ? col.aggregateFormat(value) : col.format ? col.format(value, row) : value}</>;
    }
    if (value == null) return <><span aria-hidden="true">—</span><span className="sr-only">Not recorded</span></>;
    const content = col.format ? col.format(value, row) : value;
    const scale = variance[ids.indexOf(key)];
    if (scale && typeof value === "number" && Number.isFinite(value)) {
      return <span className="m-impact">{content}<Variance value={value} scale={scale} /></span>;
    }
    if (key !== identifier) return content;
    return (
      <RegisterOriginContext.Provider value={{ id, row: r.id, inline }}>
        {content}
      </RegisterOriginContext.Provider>
    );
  }

  function renderRow(r: Row<RecordRow>) {
    const row = rows[r.original.index];
    const selected = !r.getIsGrouped() && r.id === selection;
    const detail = inline && active?.mode === "preview" && active.register?.row === r.id && (
      <InlineRecord>
        {!!displaced.length && <KeyValueList rows={displaced.map(c => [c.id, cell(r, c.id)])} />}
      </InlineRecord>
    );
    const inspect = onInspect && !r.getIsGrouped() && (
      <Action emphasis="text" onClick={() => onInspect(row)}>Inspect</Action>
    );
    const rowProps = {
      selected, list, linkKey: r.getIsGrouped() ? undefined : linkKey?.(row),
    };
    if (list && identifier) {
      const fields = (kind: "secondary" | "primary") =>
        shown.filter(c => priority(c.id) === kind).map(c => (
          <div key={c.id} className="m-task-field">
            <span>{c.id} </span>{cell(r, c.id)}
          </div>
        ));
      return (
        <LinkedRow key={r.id} {...rowProps}>
          <div className="m-task-line">
            <div>
              {cell(r, identifier)}
              {fields("secondary")}
            </div>
            <div>
              {fields("primary")}
              {inspect}
            </div>
          </div>
          {detail}
        </LinkedRow>
      );
    }
    return (
      <Fragment key={r.id}>
        <LinkedRow {...rowProps}>
          {shown.map(c => {
            const col = columns[ids.indexOf(c.id)];
            return (
              <TableCell key={c.id} data-pin={!inline && pin === c.id}
                data-num={col.numeric} data-number={col.numeric}>
                {cell(r, c.id)}
              </TableCell>
            );
          })}
          {onInspect && <TableCell>{inspect}</TableCell>}
        </LinkedRow>
        {detail && (
          <TableRow className="m-register-detail">
            <TableCell colSpan={shown.length + Number(!!onInspect)}>{detail}</TableCell>
          </TableRow>
        )}
      </Fragment>
    );
  }
  const columnTools = (
    <>
      {featureOptions}
      {tools && <>
      <div className="m-col-list">
        {table.getAllLeafColumns().map((c) => (
          <label key={c.id} className="m-col-item">
            <Checkbox
              aria-label={c.id}
              checked={c.getIsVisible()}
              disabled={c.id === identifier || (c.getIsVisible() && visible.length === 1)}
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
    </>
  );
  const sortPicker = sortable && (list || (inline && sort.some(s => priority(s.id) === "detail"))) && (
    <label className="m-task-sort">
      Sort
      <Picker
        value={sort[0] ? JSON.stringify([sort[0].id, sort[0].desc]) : ""}
        onChange={(event) => {
          const [id, desc] = JSON.parse(event.target.value || "[]");
          sortBy(id ? [{ id, desc }] : []);
          first();
        }}
      >
        <option value="">Original order</option>
        {visible.flatMap(c => [false, true].map(desc => (
          <option key={JSON.stringify([c.id, desc])} value={JSON.stringify([c.id, desc])}>
            {c.id} {desc ? "descending" : "ascending"}
          </option>
        )))}
      </Picker>
    </label>
  );
  const results = (
    <Badge variant="secondary" role="status">
      {count === totalRows ? count : count + " of " + totalRows} {totalRows === 1 ? "record" : "records"}
    </Badge>
  );
  return (
    <div ref={host} className={advanced ? "m-analysis" : "m-table"}
      data-register={identifier ? list ? "list" : inline ? "split" : "table" : undefined}
      tabIndex={identifier ? -1 : undefined}>
      {((identifier && (!fixed || partial)) || tools || searchable || !!group || filters || featureOptions || onReset) && (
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
          {!compactFilters && filters}
          {!list && sortPicker}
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
          {!fixed && !list && results}
          {(identifier || tools || featureOptions || onReset || onClearFilters) && (
            <div className="m-context-actions">
              {partial && (
                <HelpTip label={comparison ? "Show priority fields" : "Show full table"} delay={400}>
                  <Button type="button" variant="ghost" className="m-icon-only"
                    aria-label="Show full table" aria-pressed={comparison}
                    onClick={() => {
                      if (active?.mode === "preview") release?.(id);
                      compare(!comparison);
                    }}>
                    <Table2 aria-hidden="true" />
                  </Button>
                </HelpTip>
              )}
              {(tools || featureOptions || compactFilters) && <PopoverPanel
                closable
                title={optionsLabel}
                triggerHint={optionsLabel}
                description={[
                  sortable && !coarse &&
                    "Shift-click headings to sort by multiple columns.",
                  tools && !coarse && "Focus a column divider and use Left or Right to resize.",
                  advanced && storageKey && "Only column preferences are saved.",
                ]
                  .filter(Boolean)
                  .join(" ")}
                trigger={
                  <Button type="button" variant="ghost" size="sm" className="m-icon-only" data-customised={customised || (compactFilters && !!onClearFilters) || undefined} aria-label={optionsLabel}>
                    <SlidersHorizontal aria-hidden="true" />
                  </Button>
                }
              >
                {compactFilters && <div className="m-register-filters">{filters}</div>}
                {compactFilters && (tools || featureOptions)
                  ? <Disclosure summary={columnLabel}>{columnTools}</Disclosure>
                  : columnTools}
              </PopoverPanel>}
              {!fixed && <HelpTip label="Reset table" delay={400}>
                <Button type="button" variant="ghost" size="sm" disabled={!dirty} onClick={reset} className="m-icon-only" aria-label="Reset table">
                  <RotateCcw aria-hidden="true" />
                </Button>
              </HelpTip>}
            </div>
          )}
          {!fixed && list && <div className="m-task-order">{sortPicker}{results}</div>}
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
                focusFilter();
              }}>Clear filters</Action>
            </>
          ) : "No records available."}
        </Feedback>
      ) : list ? (
        <ul className="m-task-list" aria-label={label}>{displayed.map(renderRow)}</ul>
      ) : (
          <div
            ref={horizontalEdges} className="m-scroll"
            tabIndex={0}
            role="region"
            aria-label={label + " scroll area"}
          >
            <GridTable
              aria-label={label}
              style={
                advanced && !inline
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
                    .headers.filter(h => shown.includes(h.column)).map((h) => {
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
                          style={advanced && !inline && c.id !== flexibleColumn?.id ? { width: c.getSize() } : undefined}
                          data-pin={!inline && pin === c.id}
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
                          {tools && !inline && (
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
              <TableBody>{displayed.map(renderRow)}</TableBody>
            </GridTable>
          </div>
      )}
      {paged && count > 0 && (advanced || pages > 1) && (
        <div className="m-options m-analysis-footer">
          {identifier && !group && (
            <span className="m-page-range">
              {pagination.pageIndex * pagination.pageSize + 1}–{Math.min(count, (pagination.pageIndex + 1) * pagination.pageSize)} of {count}
            </span>
          )}
          <PageNav
            compact
            label={label + " pagination"}
            page={pagination.pageIndex}
            totalPages={Math.max(1, pages)}
            previousLabel="Previous page"
            nextLabel="Next page"
            onPageChange={(next) => {
              table.setPageIndex(next);
              // A new page may be shorter, disabling the current pager button.
              const origin = document.activeElement;
              if (identifier) requestAnimationFrame(() => {
                if (document.activeElement !== origin && document.activeElement !== document.body) return;
                const first = host.current?.querySelector<HTMLElement>("[data-record-preview]");
                first?.focus({ preventScroll: true });
                first?.scrollIntoView({ block: "nearest", inline: "nearest" });
              });
            }}
          />
          {advanced && <label>
            <span>Page size</span>
            <Picker
              value={pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
            >
              {[...new Set([10, 25, 50, 100, initialSize])].sort((a, b) => a - b).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Picker>
          </label>}
        </div>
      )}
    </div>
  );
}
