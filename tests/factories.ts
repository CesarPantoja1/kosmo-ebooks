import { DEFAULT_BOOK_COVER, DEFAULT_CATALOGO_ID, type BookRecord } from "@/domain";
import type { BookFormInput } from "@/features/registrar-libros-en-el-catalogo/logic";

export function aBookInput(overrides: Partial<BookFormInput> = {}): BookFormInput {
  return {
    titulo: "Cien años de soledad",
    autor: "Gabriel García Márquez",
    genero: "Realismo mágico",
    estadoLectura: "pendiente",
    portadaDataUrl: null,
    ...overrides,
  };
}

export function aBookRecord(overrides: Partial<BookRecord> = {}): BookRecord {
  return {
    id: "book-1",
    titulo: "Rayuela",
    autor: "Julio Cortázar",
    autorId: "autor-1",
    genero: "Novela",
    estadoLectura: "en_lectura",
    portadaUrl: DEFAULT_BOOK_COVER,
    tienePortadaPropia: false,
    catalogoId: DEFAULT_CATALOGO_ID,
    createdAt: "2026-01-15T10:00:00.000Z",
    updatedAt: "2026-01-15T10:00:00.000Z",
    ...overrides,
  };
}
