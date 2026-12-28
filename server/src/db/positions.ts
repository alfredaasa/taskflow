import type { Db } from "./index.js";

type OrderedTable = "columns" | "cards";
type ParentColumn = "board_id" | "column_id";

/** Ids of the items under `parentId`, in display order. */
export function orderedIds(
  db: Db,
  table: OrderedTable,
  parentColumn: ParentColumn,
  parentId: string,
): string[] {
  return db
    .prepare(`SELECT id FROM ${table} WHERE ${parentColumn} = ? ORDER BY position, created_at`)
    .all(parentId)
    .map((row) => String(row.id));
}

/** Rewrites positions so `ids` are stored as 0..n-1 in the given order. */
export function writePositions(db: Db, table: OrderedTable, ids: string[]): void {
  const update = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`);
  ids.forEach((id, index) => update.run(index, id));
}

/** Inserts `id` into `ids` at `index` (clamped to the list bounds). */
export function insertAt(ids: string[], id: string, index: number): string[] {
  const without = ids.filter((existing) => existing !== id);
  const target = Math.max(0, Math.min(index, without.length));
  return [...without.slice(0, target), id, ...without.slice(target)];
}
