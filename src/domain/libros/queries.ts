import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { lecturas, libros, type Libro } from "@/db/schema";
import { ensureCatalogSeedData, type AppDatabase } from "./seed";
import {
  DEFAULT_BOOK_COVER,
  READING_STATUSES,
  type BookRecord,
  type BookRegistrationTimelineItem,
  type BookStatusCounts,
  type CatalogOverview,
  type ReadingStatus,
} from "./types";

function normalizeReadingStatus(value: string): ReadingStatus {
  if ((READING_STATUSES as readonly string[]).includes(value)) {
    return value as ReadingStatus;
  }
  return "pendiente";
}

export function mapLibroToRecord(row: Libro): BookRecord {
  const hasCustom = Boolean(row.tienePortadaPropia) && Boolean(row.portadaUrl?.trim());
  return {
    id: row.id,
    titulo: row.titulo,
    autor: row.autor,
    autorId: row.autorId,
    genero: row.genero,
    estadoLectura: normalizeReadingStatus(row.estadoLectura),
    portadaUrl: hasCustom ? row.portadaUrl : DEFAULT_BOOK_COVER,
    tienePortadaPropia: hasCustom,
    catalogoId: row.catalogoId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function countBooksByStatus(books: readonly Pick<BookRecord, "estadoLectura">[]): BookStatusCounts {
  let pendiente = 0;
  let en_lectura = 0;
  let terminado = 0;

  for (const book of books) {
    if (book.estadoLectura === "pendiente") pendiente += 1;
    else if (book.estadoLectura === "en_lectura") en_lectura += 1;
    else if (book.estadoLectura === "terminado") terminado += 1;
  }

  return {
    total: books.length,
    pendiente,
    en_lectura,
    terminado,
  };
}

export async function getCatalogOverview(database: AppDatabase = db): Promise<CatalogOverview> {
  await ensureCatalogSeedData(database);

  const bookRows = await database.select().from(libros).orderBy(desc(libros.createdAt));
  const books = bookRows.map(mapLibroToRecord);
  const counts = countBooksByStatus(books);

  const timelineRows = await database
    .select({
      id: lecturas.id,
      libroId: lecturas.libroId,
      libroTitulo: libros.titulo,
      estado: lecturas.estado,
      evento: lecturas.evento,
      createdAt: lecturas.createdAt,
    })
    .from(lecturas)
    .innerJoin(libros, eq(lecturas.libroId, libros.id))
    .orderBy(desc(lecturas.createdAt))
    .limit(8);

  const timeline: BookRegistrationTimelineItem[] = timelineRows.map((entry) => ({
    id: entry.id,
    libroId: entry.libroId,
    libroTitulo: entry.libroTitulo,
    estado: normalizeReadingStatus(entry.estado),
    evento: entry.evento,
    createdAt: entry.createdAt.toISOString(),
  }));

  return {
    books,
    counts,
    timeline,
  };
}
