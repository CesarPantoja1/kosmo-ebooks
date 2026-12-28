import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { autors, catalogos, lectors, lecturas, libros, propietarios } from "@/db/schema";
import {
  DEFAULT_BOOK_COVER,
  DEFAULT_CATALOGO_ID,
  DEFAULT_LECTOR_ID,
  DEFAULT_PROPIETARIO_ID,
  type ReadingStatus,
} from "./types";

export type AppDatabase = BetterSQLite3Database<typeof schema>;

export interface SeedBookDefinition {
  id: string;
  titulo: string;
  autor: string;
  autorId: string;
  genero: string;
  estadoLectura: ReadingStatus;
  offsetMinutes: number;
}

export const INITIAL_BOOKS_SEED: readonly SeedBookDefinition[] = [
  {
    id: "seed-libro-1",
    titulo: "La sombra del viento",
    autor: "Carlos Ruiz Zafón",
    autorId: "seed-autor-1",
    genero: "Misterio",
    estadoLectura: "pendiente",
    offsetMinutes: 60,
  },
  {
    id: "seed-libro-2",
    titulo: "El laberinto de la soledad",
    autor: "Octavio Paz",
    autorId: "seed-autor-2",
    genero: "Ensayo",
    estadoLectura: "pendiente",
    offsetMinutes: 50,
  },
  {
    id: "seed-libro-3",
    titulo: "Don Quijote de la Mancha",
    autor: "Miguel de Cervantes",
    autorId: "seed-autor-3",
    genero: "Clásico",
    estadoLectura: "en_lectura",
    offsetMinutes: 40,
  },
  {
    id: "seed-libro-4",
    titulo: "La casa de los espíritus",
    autor: "Isabel Allende",
    autorId: "seed-autor-4",
    genero: "Realismo mágico",
    estadoLectura: "en_lectura",
    offsetMinutes: 30,
  },
  {
    id: "seed-libro-5",
    titulo: "El principito",
    autor: "Antoine de Saint-Exupéry",
    autorId: "seed-autor-5",
    genero: "Fábula",
    estadoLectura: "terminado",
    offsetMinutes: 20,
  },
  {
    id: "seed-libro-6",
    titulo: "Veinte poemas de amor y una canción desesperada",
    autor: "Pablo Neruda",
    autorId: "seed-autor-6",
    genero: "Poesía",
    estadoLectura: "terminado",
    offsetMinutes: 10,
  },
];

export async function ensureCatalogSeedData(database: AppDatabase = db): Promise<void> {
  const existingCatalogs = await database.select().from(catalogos).limit(1);
  if (existingCatalogs.length > 0) {
    return;
  }

  const baseTime = new Date("2026-01-15T10:00:00.000Z");

  const existingLector = await database.select().from(lectors).limit(1);
  if (existingLector.length === 0) {
    await database.insert(lectors).values({
      id: DEFAULT_LECTOR_ID,
      nombre: "Lector propietario",
      createdAt: baseTime,
    });
  }

  const existingPropietario = await database.select().from(propietarios).limit(1);
  if (existingPropietario.length === 0) {
    await database.insert(propietarios).values({
      id: DEFAULT_PROPIETARIO_ID,
      lectorId: DEFAULT_LECTOR_ID,
      alias: "Biblioteca Personal",
      createdAt: baseTime,
    });
  }

  await database.insert(catalogos).values({
    id: DEFAULT_CATALOGO_ID,
    nombre: "Mi biblioteca digital",
    descripcion: "Catálogo personal de libros digitales",
    propietarioId: DEFAULT_PROPIETARIO_ID,
    createdAt: baseTime,
  });

  const existingBooks = await database.select().from(libros).limit(1);
  if (existingBooks.length > 0) {
    return;
  }

  await database.insert(autors).values(
    INITIAL_BOOKS_SEED.map((book) => ({
      id: book.autorId,
      nombre: book.autor,
      createdAt: baseTime,
    })),
  );

  await database.insert(libros).values(
    INITIAL_BOOKS_SEED.map((book) => {
      const timestamp = new Date(baseTime.getTime() - book.offsetMinutes * 60 * 1000);
      return {
        id: book.id,
        titulo: book.titulo,
        autor: book.autor,
        autorId: book.autorId,
        genero: book.genero,
        estadoLectura: book.estadoLectura,
        portadaUrl: DEFAULT_BOOK_COVER,
        tienePortadaPropia: false,
        catalogoId: DEFAULT_CATALOGO_ID,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
    }),
  );

  await database.insert(lecturas).values(
    INITIAL_BOOKS_SEED.map((book) => {
      const timestamp = new Date(baseTime.getTime() - book.offsetMinutes * 60 * 1000);
      return {
        id: `seed-lectura-${book.id}`,
        libroId: book.id,
        lectorId: DEFAULT_LECTOR_ID,
        estado: book.estadoLectura,
        evento: "Registro inicial en catálogo",
        createdAt: timestamp,
      };
    }),
  );
}
