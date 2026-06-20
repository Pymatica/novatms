import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usePagination, Pagination } from "@/components/shared/pagination";

export interface Column<T> { key: string; header: string; render: (row: T) => React.ReactNode; }

export function DataTable<T extends { id: string }>({ columns, rows, onRowClick, empty = "Sin resultados", pageSize, noun }: {
  columns: Column<T>[]; rows: T[]; onRowClick?: (row: T) => void; empty?: string; pageSize?: number; noun?: string;
}) {
  const pg = usePagination(rows, pageSize ?? (rows.length || 1));
  const view = pageSize ? pg.pageItems : rows;
  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>{columns.map((c) => <TableHead key={c.key}>{c.header}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {view.length === 0 ? (
              <TableRow><TableCell colSpan={columns.length} className="text-center text-muted-foreground py-8">{empty}</TableCell></TableRow>
            ) : view.map((row) => (
              <TableRow key={row.id} onClick={() => onRowClick?.(row)} className={onRowClick ? "cursor-pointer" : ""}>
                {columns.map((c) => <TableCell key={c.key}>{c.render(row)}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {pageSize && rows.length > 0 && (
        <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} noun={noun} />
      )}
    </>
  );
}
