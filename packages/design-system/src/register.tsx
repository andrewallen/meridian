import { compareValues, tableMatches } from "./table-model";
import { Action, GridTable, Picker, Field, sortOrder, SortAction } from "./primitives";
import { Badge } from "./ui/badge";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import {
  ChevronRight,
  Search,
} from "lucide-react";
import { Choice } from "./components";
import { Status } from "./patterns";

export type Row = {
  id: string;
  name: string;
  group: string;
  state: string;
  detail: string;
  sequence?: number;
  order?: number;
  tone: "ok" | "review" | "critical" | "unknown";
};
export const initialFilter = {
  query: "",
  state: "All",
  sort: -1,
  desc: false,
  start: 0,
};
export type Filter = typeof initialFilter & { group?: string };
type Option = { value: string; label: string };
export type Controls = {
  states: Option[];
  groups: Option[];
  matches: (row: Row, state: string) => boolean;
  reset: Filter;
  batchSize: number;
};
export function Register({
  rows,
  labels,
  tableLabel = "Records",
  filter,
  setFilter,
  open,
  controls,
  selectedId,
}: {
  rows: Row[];
  labels: string[];
  tableLabel?: string;
  filter: Filter;
  setFilter: (s: Filter) => void;
  open: (r: Row) => void;
  controls?: Controls;
  selectedId?: string;
}) {
  const { query, state, sort, desc, group = "" } = filter;
  const set = (v: Partial<Filter>) => setFilter({ ...filter, start: 0, ...v });
  const cells = (r: Row) => [r.name, r.group, r.state, r.detail];
  const result = rows.filter(
    (r) =>
      (controls
        ? controls.matches(r, state)
        : state === "All" || state === r.state) &&
      (!group || group === r.group) &&
      tableMatches((controls ? [r.name, r.group, r.detail] : cells(r)).join(" "), query),
  );
  if (sort >= 0 && sort < 4)
    result.sort((a, b) => {
      const ordered = sort === 0 ? "sequence" : sort === 3 ? "order" : undefined;
      const x = ordered && a[ordered], y = ordered && b[ordered];
      const comparison = x !== undefined && y !== undefined
        ? compareValues(x, y)
        : compareValues(cells(a)[sort], cells(b)[sort]);
      return desc ? -comparison : comparison;
    });
  const size = Math.max(1, controls?.batchSize ?? 8);
  const start = Math.min(
    filter.start,
    Math.max(0, Math.ceil(result.length / size) - 1) * size,
  );
  const end = Math.min(start + size, result.length);
  return (
    <div className="register">
      {controls ? (
        <div className="register-tools">
          <label>
            Search
            <Field
              type="search"
              value={query}
              placeholder="Search records"
              onChange={(e) => set({ query: e.target.value })}
            />
          </label>
          <label>
            {labels[2]}
            <Picker
              aria-label={labels[2]}
              value={state}
              onChange={(e) => set({ state: e.target.value })}
            >
              {controls.states.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Picker>
          </label>
          <label>
            {labels[1]}
            <Picker
              aria-label={labels[1]}
              value={group}
              onChange={(e) => set({ group: e.target.value })}
            >
              {controls.groups.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Picker>
          </label>
          <Action
            type="button"
            emphasis="text"
            onClick={() => setFilter(controls.reset)}
          >
            Reset
          </Action>
          <small role="status">
            Showing {end} of {result.length} matches · {rows.length} total
          </small>
        </div>
      ) : (
        <div className="filters">
          <label>
            <Search />
            <Field
              type="search"
              value={query}
              aria-label="Filter rows"
              placeholder="Filter rows…"
              onChange={(e) => set({ query: e.target.value })}
            />
          </label>
          <Choice
            label="Filter status"
            value={state}
            options={["All", ...new Set(rows.map((r) => r.state))]}
            change={(state) => set({ state })}
          />
          <Action
            type="button"
            emphasis="text"
            onClick={() => setFilter(initialFilter)}
          >
            Reset
          </Action>
          <Badge variant="secondary" role="status">
            {result.length} of {rows.length} records
          </Badge>
        </div>
      )}
      {result.length ? (
        <>
          <div
            className="table-scroll"
            role="region"
            aria-label={(tableLabel.trim() || "Records") + " results"}
            tabIndex={0}
          >
            <GridTable aria-label={tableLabel.trim() || "Records"}>
              <TableHeader>
                <TableRow>
                  {labels.map((label, i) => {
                    const order = sort !== i ? false : desc ? "desc" : "asc";
                    return (
                      <TableHead key={label} scope="col" aria-sort={sortOrder(order) ?? "none"}>
                        <SortAction
                          label={label}
                          order={order}
                          onClick={() => set({ sort: i, desc: sort === i && !desc })}
                        />
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.slice(controls ? 0 : start, end).map((r) => (
                  <TableRow
                    key={r.id}
                    className={
                      selectedId === r.id ? "m-row-selected" : undefined
                    }
                    aria-selected={
                      selectedId === undefined ? undefined : selectedId === r.id
                    }
                    onClick={() => open(r)}
                  >
                    <TableCell>
                      <Action
                        onClick={(e) => {
                          e.stopPropagation();
                          open(r);
                        }}
                      >
                        {r.name}
                        <ChevronRight />
                      </Action>
                    </TableCell>
                    <TableCell>{r.group}</TableCell>
                    <TableCell>
                      <Status tone={r.tone}>{r.state}</Status>
                    </TableCell>
                    <TableCell>{r.detail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </GridTable>
          </div>
          {controls && end < result.length && (
            <Action
              type="button"
              emphasis="text"
              onClick={() => set({ start: start + size })}
            >
              Show more ({end} of {result.length})
            </Action>
          )}
          {!controls && result.length > size && (
            <footer>
              <Action
                type="button"
                emphasis="text"
                disabled={!start}
                onClick={() => set({ start: start - size })}
              >
                Previous
              </Action>
              <small>
                {start + 1}–{Math.min(result.length, start + size)} of{" "}
                {result.length}
              </small>
              <Action
                type="button"
                emphasis="text"
                disabled={start + size >= result.length}
                onClick={() => set({ start: start + size })}
              >
                Next
              </Action>
            </footer>
          )}
        </>
      ) : (
        <p>
          {rows.length
            ? "No matches. Try another search or change the filters."
            : "No records have been added yet."}
        </p>
      )}
    </div>
  );
}
