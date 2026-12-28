import { eq } from "drizzle-orm";

import { db } from "@/db";
import { autors, lecturas, libros } from "@/db/schema";
import { mapLibroToRecord } from "./queries";
import { ensureCatalogSeedData, type AppDatabase } from "./seed";
import {
  DEFAULT_CATALOGO_ID,
  DEFAULT_LECTOR_ID,
  type BookRecord,
  type ReadingStatus,
} from "./types";

export interface CreateBookRecordInput {
  titulo: string;
  autor: string;
  genero: string;
  estadoLectura: ReadingStatus;
  portadaUrl: string;
  tienePortadaPropia: boolean;
}

export async function insertBookWithAuthor(
  input: CreateBookRecordInput,
  database: AppDatabase = db,
): Promise<BookRecord> {
  await ensureCatalogSeedData(database);

  const now = new Date();
  const existingAuthor = await database
    .select()
    .from(autors)
    .where(eq(autors.nombre, input.autor))
    .limit(1);

  let autorId: string;
  if (existingAuthor.length > 0) {
    autorId = existingAuthor[0].id;
  } else {
    autorId = crypto.randomUUID();
    await database.insert(autors).values({
      id: autorId,
      nombre: input.autor,
      createdAt: now,
    });
  }

  const libroId = crypto.randomUUID();
  const [inserted] = await database
    .insert(libros)
    .values({
      id: libroId,
      titulo: input.titulo,
      autor: input.autor,
      autorId,
      genero: input.genero,
      estadoLectura: input.estadoLectura,
      portadaUrl: input.portadaUrl,
      tienePortadaPropia: input.tienePortadaPropia,
      catalogoId: DEFAULT_CATALOGO_ID,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await database.insert(lecturas).values({
    id: crypto.randomUUID(),
    libroId,
    lectorId: DEFAULT_LECTOR_ID,
    estado: input.estadoLectura,
    evento: "Libro registrado en catálogo",
    createdAt: now,
  });

  return mapLibroToRecord(inserted);
}
