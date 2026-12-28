import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { describe, expect, it } from "vitest";

import { syncSchema } from "@/db";
import * as schema from "@/db/schema";
import { DEFAULT_BOOK_COVER } from "@/domain";
import {
  countBooksByStatus,
  ensureCatalogSeedData,
  getCatalogOverview,
  insertBookWithAuthor,
} from "@/domain/server";
import {
  MAX_COVER_FILE_SIZE_BYTES,
  computeFormProgressStep,
  filterBooksByStatus,
  formatSpanishDate,
  getStatusBadgeMeta,
  isValidCoverDataUrl,
  isValidReadingStatus,
  resolveBookCover,
  validateBookInput,
  validateCoverImageFile,
} from "@/features/registrar-libros-en-el-catalogo/logic";
import { aBookInput, aBookRecord } from "./factories";

function createInMemoryTestDb() {
  const sqlite = new Database(":memory:");
  syncSchema(sqlite, schema);
  const database = drizzle(sqlite, { schema });
  return { sqlite, database };
}

describe("validateBookInput", () => {
  it("accepts a complete valid book registration input and trims text fields", () => {
    // Arrange
    const input = aBookInput({
      titulo: "  Cien años de soledad  ",
      autor: "  Gabriel García Márquez  ",
      genero: "  Realismo mágico  ",
      estadoLectura: "pendiente",
    });

    // Act
    const result = validateBookInput(input);

    // Assert
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.titulo).toBe("Cien años de soledad");
      expect(result.data.autor).toBe("Gabriel García Márquez");
      expect(result.data.genero).toBe("Realismo mágico");
      expect(result.data.estadoLectura).toBe("pendiente");
      expect(result.data.portadaUrl).toBe(DEFAULT_BOOK_COVER);
      expect(result.data.tienePortadaPropia).toBe(false);
    }
  });

  it("associates a valid custom image data URL when provided", () => {
    // Arrange
    const customPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const input = aBookInput({
      titulo: "El Aleph",
      autor: "Jorge Luis Borges",
      portadaDataUrl: customPng,
    });

    // Act
    const result = validateBookInput(input);

    // Assert
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.portadaUrl).toBe(customPng);
      expect(result.data.tienePortadaPropia).toBe(true);
    }
  });

  it("allows empty optional genre", () => {
    // Arrange
    const input = aBookInput({ genero: "   " });

    // Act
    const result = validateBookInput(input);

    // Assert
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.genero).toBe("");
    }
  });

  it.each([
    ["", "Isabel Allende", "El título es obligatorio."],
    ["   ", "Isabel Allende", "El título es obligatorio."],
    ["Pedro Páramo", "", "El autor es obligatorio."],
    ["Pedro Páramo", "   ", "El autor es obligatorio."],
  ])(
    "rejects missing or whitespace-only required fields (titulo=%j, autor=%j)",
    (titulo, autor, expectedError) => {
      // Arrange
      const input = aBookInput({ titulo, autor });

      // Act
      const result = validateBookInput(input);

      // Assert
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.message).toBe(expectedError);
      }
    },
  );

  it("rejects invalid reading status values", () => {
    // Arrange
    const input = aBookInput({ estadoLectura: "archivado" });

    // Act
    const result = validateBookInput(input);

    // Assert
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.estadoLectura).toContain("Selecciona un estado de lectura válido");
    }
  });

  it("rejects malformed or unsupported cover data URLs", () => {
    // Arrange
    const input = aBookInput({
      portadaDataUrl: "data:application/pdf;base64,JVBERi0xLjQ=",
    });

    // Act
    const result = validateBookInput(input);

    // Assert
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.portadaDataUrl).toContain("imagen de portada no es compatible");
    }
  });
});

describe("validateCoverImageFile", () => {
  it.each([
    ["portada.jpg", "image/jpeg", 1024],
    ["portada.jpeg", "image/jpeg", 2048],
    ["cubierta.png", "image/png", 4096],
    ["imagen.webp", "image/webp", 4096],
  ])("accepts valid image file %s (%s)", (name, type, size) => {
    // Arrange
    const file = { name, type, size };

    // Act
    const result = validateCoverImageFile(file);

    // Assert
    expect(result.valid).toBe(true);
  });

  it.each([
    ["documento.pdf", "application/pdf", 1024],
    ["notas.txt", "text/plain", 512],
    ["archivo.svg", "image/svg+xml", 1024],
    ["falsa.png", "application/pdf", 1024],
  ])("rejects incompatible file format %s (%s)", (name, type, size) => {
    // Arrange
    const file = { name, type, size };

    // Act
    const result = validateCoverImageFile(file);

    // Assert
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("El formato de imagen no es compatible");
    }
  });

  it("rejects empty files and files exceeding 5 MB", () => {
    // Arrange
    const emptyFile = { name: "vacia.png", type: "image/png", size: 0 };
    const hugeFile = {
      name: "gigante.jpg",
      type: "image/jpeg",
      size: MAX_COVER_FILE_SIZE_BYTES + 1,
    };

    // Act
    const emptyResult = validateCoverImageFile(emptyFile);
    const hugeResult = validateCoverImageFile(hugeFile);

    // Assert
    expect(emptyResult.valid).toBe(false);
    expect(hugeResult.valid).toBe(false);
  });
});

describe("cover resolution, status helpers, filtering and counts", () => {
  it("assigns default cover when no custom cover is provided", () => {
    // Arrange & Act
    const fromNull = resolveBookCover(null);
    const fromBlank = resolveBookCover("   ");
    const fromDefault = resolveBookCover(DEFAULT_BOOK_COVER);

    // Assert
    expect(fromNull).toEqual({ url: DEFAULT_BOOK_COVER, hasCustomCover: false });
    expect(fromBlank).toEqual({ url: DEFAULT_BOOK_COVER, hasCustomCover: false });
    expect(fromDefault).toEqual({ url: DEFAULT_BOOK_COVER, hasCustomCover: false });
  });

  it("validates reading status values accurately", () => {
    // Arrange & Act & Assert
    expect(isValidReadingStatus("pendiente")).toBe(true);
    expect(isValidReadingStatus("en_lectura")).toBe(true);
    expect(isValidReadingStatus("terminado")).toBe(true);
    expect(isValidReadingStatus("desconocido")).toBe(false);
  });

  it("validates base64 data URLs with empty or valid payload", () => {
    // Arrange
    const valid = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    const emptyPayload = "data:image/jpeg;base64,";

    // Act & Assert
    expect(isValidCoverDataUrl(valid)).toBe(true);
    expect(isValidCoverDataUrl(emptyPayload)).toBe(false);
  });

  it("filters books by reading status", () => {
    // Arrange
    const books = [
      aBookRecord({ id: "1", estadoLectura: "pendiente" }),
      aBookRecord({ id: "2", estadoLectura: "en_lectura" }),
      aBookRecord({ id: "3", estadoLectura: "terminado" }),
    ];

    // Act
    const all = filterBooksByStatus(books, "todos");
    const inProgress = filterBooksByStatus(books, "en_lectura");

    // Assert
    expect(all).toHaveLength(3);
    expect(inProgress).toHaveLength(1);
    expect(inProgress[0].id).toBe("2");
  });

  it("counts books per reading status accurately", () => {
    // Arrange
    const books = [
      aBookRecord({ id: "1", estadoLectura: "pendiente" }),
      aBookRecord({ id: "2", estadoLectura: "pendiente" }),
      aBookRecord({ id: "3", estadoLectura: "en_lectura" }),
    ];

    // Act
    const counts = countBooksByStatus(books);
    const emptyCounts = countBooksByStatus([]);

    // Assert
    expect(counts).toEqual({ total: 3, pendiente: 2, en_lectura: 1, terminado: 0 });
    expect(emptyCounts).toEqual({ total: 0, pendiente: 0, en_lectura: 0, terminado: 0 });
  });

  it("computes form progress step and status badge metadata", () => {
    // Arrange & Act
    const step1 = computeFormProgressStep({
      titulo: "",
      autor: "Borges",
      estadoLectura: "pendiente",
      hasCustomCover: false,
    });
    const step2 = computeFormProgressStep({
      titulo: "Ficciones",
      autor: "Borges",
      estadoLectura: "en_lectura",
      hasCustomCover: false,
    });
    const step3 = computeFormProgressStep({
      titulo: "El Aleph",
      autor: "Borges",
      estadoLectura: "terminado",
      hasCustomCover: true,
    });
    const badge = getStatusBadgeMeta("en_lectura");
    const formattedDate = formatSpanishDate("2026-01-15T10:00:00.000Z");

    // Assert
    expect(step1).toBe(1);
    expect(step2).toBe(2);
    expect(step3).toBe(3);
    expect(badge).toEqual({ badgeStatus: "in_progress", label: "En lectura" });
    expect(formattedDate).toBe("15 ene 2026");
  });
});

describe("SQLite persistence and automatic catalog seeding", () => {
  it("seeds exactly 6 books with 2 per reading status on initial empty database", async () => {
    // Arrange
    const { sqlite, database } = createInMemoryTestDb();

    try {
      // Act
      await ensureCatalogSeedData(database);
      const overview = await getCatalogOverview(database);

      // Assert
      expect(overview.books).toHaveLength(6);
      expect(overview.counts).toEqual({
        total: 6,
        pendiente: 2,
        en_lectura: 2,
        terminado: 2,
      });
      expect(overview.books.every((b) => b.portadaUrl === DEFAULT_BOOK_COVER)).toBe(true);
      expect(overview.timeline).toHaveLength(6);
    } finally {
      sqlite.close();
    }
  });

  it("persists a newly registered book and updates status counts accurately", async () => {
    // Arrange
    const { sqlite, database } = createInMemoryTestDb();

    try {
      const validation = validateBookInput({
        titulo: "Cien años de soledad",
        autor: "Gabriel García Márquez",
        genero: "Realismo mágico",
        estadoLectura: "pendiente",
        portadaDataUrl: null,
      });
      if (!validation.valid) {
        throw new Error("Validation unexpectedly failed");
      }

      // Act
      const created = await insertBookWithAuthor(validation.data, database);
      const overview = await getCatalogOverview(database);

      // Assert
      expect(created.titulo).toBe("Cien años de soledad");
      expect(created.portadaUrl).toBe(DEFAULT_BOOK_COVER);
      expect(overview.counts).toEqual({
        total: 7,
        pendiente: 3,
        en_lectura: 2,
        terminado: 2,
      });
      expect(overview.books[0].titulo).toBe("Cien años de soledad");
    } finally {
      sqlite.close();
    }
  });
});
