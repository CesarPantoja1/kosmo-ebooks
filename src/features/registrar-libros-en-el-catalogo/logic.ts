import {
  DEFAULT_BOOK_COVER,
  READING_STATUSES,
  READING_STATUS_LABELS,
  type BookRecord,
  type ReadingStatus,
} from "@/domain";

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;
export const MAX_COVER_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_STORED_DATA_URL_LENGTH = 900_000;

export interface BookFormInput {
  titulo: string;
  autor: string;
  genero?: string;
  estadoLectura: string;
  portadaDataUrl?: string | null;
}

export interface BookFieldErrors {
  titulo?: string;
  autor?: string;
  estadoLectura?: string;
  portadaDataUrl?: string;
}

export interface NormalizedBookInput {
  titulo: string;
  autor: string;
  genero: string;
  estadoLectura: ReadingStatus;
  portadaUrl: string;
  tienePortadaPropia: boolean;
}

export type BookValidationResult =
  | {
      valid: true;
      data: NormalizedBookInput;
    }
  | {
      valid: false;
      errors: BookFieldErrors;
      message: string;
    };

export interface CoverFileDescriptor {
  name: string;
  type: string;
  size: number;
}

export type CoverFileValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function isValidReadingStatus(value: string): value is ReadingStatus {
  return (READING_STATUSES as readonly string[]).includes(value);
}

export function isValidCoverDataUrl(value: string): boolean {
  if (value.length > MAX_STORED_DATA_URL_LENGTH) {
    return false;
  }

  const validPrefix =
    value.startsWith("data:image/jpeg;base64,") ||
    value.startsWith("data:image/png;base64,") ||
    value.startsWith("data:image/webp;base64,");

  if (!validPrefix) {
    return false;
  }

  const commaIndex = value.indexOf(",");
  if (commaIndex === -1) {
    return false;
  }

  const base64Part = value.slice(commaIndex + 1).trim();
  return base64Part.length > 0;
}

export function resolveBookCover(portadaUrl?: string | null): {
  url: string;
  hasCustomCover: boolean;
} {
  const trimmed = (portadaUrl ?? "").trim();
  if (!trimmed || trimmed === DEFAULT_BOOK_COVER) {
    return {
      url: DEFAULT_BOOK_COVER,
      hasCustomCover: false,
    };
  }

  return {
    url: trimmed,
    hasCustomCover: true,
  };
}

export function validateCoverImageFile(
  file: CoverFileDescriptor,
): CoverFileValidationResult {
  const lowerName = file.name.trim().toLowerCase();
  const hasAllowedExtension = ALLOWED_IMAGE_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  );

  const normalizedMime = file.type.trim().toLowerCase();
  const hasAllowedMime =
    normalizedMime === "" ||
    (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedMime);

  if (!hasAllowedExtension || !hasAllowedMime) {
    return {
      valid: false,
      error:
        "El formato de imagen no es compatible. Selecciona una imagen JPG, PNG o WebP.",
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: "El archivo de imagen está vacío o no pudo procesarse.",
    };
  }

  if (file.size > MAX_COVER_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "La imagen supera el tamaño máximo permitido de 5 MB.",
    };
  }

  return { valid: true };
}

export function validateBookInput(input: BookFormInput): BookValidationResult {
  const errors: BookFieldErrors = {};
  const titulo = input.titulo.trim();
  const autor = input.autor.trim();
  const genero = (input.genero ?? "").trim();
  const portadaRaw = (input.portadaDataUrl ?? "").trim();

  if (titulo.length === 0) {
    errors.titulo = "El título es obligatorio.";
  }

  if (autor.length === 0) {
    errors.autor = "El autor es obligatorio.";
  }

  if (!isValidReadingStatus(input.estadoLectura)) {
    errors.estadoLectura =
      "Selecciona un estado de lectura válido: Pendiente, En lectura o Terminado.";
  }

  if (portadaRaw.length > 0 && portadaRaw !== DEFAULT_BOOK_COVER) {
    if (!isValidCoverDataUrl(portadaRaw)) {
      errors.portadaDataUrl =
        "La imagen de portada no es compatible o supera el límite permitido.";
    }
  }

  const errorMessages = Object.values(errors).filter(
    (msg): msg is string => Boolean(msg),
  );
  if (errorMessages.length > 0) {
    return {
      valid: false,
      errors,
      message: errorMessages[0],
    };
  }

  const cover = resolveBookCover(portadaRaw);
  const estadoLectura = input.estadoLectura as ReadingStatus;

  return {
    valid: true,
    data: {
      titulo,
      autor,
      genero,
      estadoLectura,
      portadaUrl: cover.url,
      tienePortadaPropia: cover.hasCustomCover,
    },
  };
}

export function filterBooksByStatus(
  books: readonly BookRecord[],
  statusFilter: ReadingStatus | "todos",
): BookRecord[] {
  if (statusFilter === "todos") {
    return [...books];
  }
  return books.filter((book) => book.estadoLectura === statusFilter);
}

export function computeFormProgressStep(input: {
  titulo: string;
  autor: string;
  estadoLectura: string;
  hasCustomCover: boolean;
}): number {
  const hasRequiredBasics =
    input.titulo.trim().length > 0 && input.autor.trim().length > 0;
  if (!hasRequiredBasics) {
    return 1;
  }
  if (!isValidReadingStatus(input.estadoLectura)) {
    return 2;
  }
  if (input.hasCustomCover) {
    return 3;
  }
  return 2;
}

export function getStatusBadgeMeta(status: ReadingStatus): {
  badgeStatus: "pending" | "in_progress" | "completed";
  label: string;
} {
  switch (status) {
    case "pendiente":
      return {
        badgeStatus: "pending",
        label: READING_STATUS_LABELS.pendiente,
      };
    case "en_lectura":
      return {
        badgeStatus: "in_progress",
        label: READING_STATUS_LABELS.en_lectura,
      };
    case "terminado":
      return {
        badgeStatus: "completed",
        label: READING_STATUS_LABELS.terminado,
      };
  }
}

const SPANISH_SHORT_MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

export function formatSpanishDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Fecha reciente";
  }
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = SPANISH_SHORT_MONTHS[date.getUTCMonth()] ?? "ene";
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}
