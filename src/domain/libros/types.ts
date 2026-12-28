export const READING_STATUSES = ["pendiente", "en_lectura", "terminado"] as const;

export type ReadingStatus = (typeof READING_STATUSES)[number];

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  pendiente: "Pendiente",
  en_lectura: "En lectura",
  terminado: "Terminado",
};

export const DEFAULT_BOOK_COVER = "/images/default-book-cover.svg";

export const DEFAULT_LECTOR_ID = "lector-propietario";
export const DEFAULT_PROPIETARIO_ID = "propietario-principal";
export const DEFAULT_CATALOGO_ID = "catalogo-principal";

export interface BookRecord {
  id: string;
  titulo: string;
  autor: string;
  autorId: string;
  genero: string;
  estadoLectura: ReadingStatus;
  portadaUrl: string;
  tienePortadaPropia: boolean;
  catalogoId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookStatusCounts {
  total: number;
  pendiente: number;
  en_lectura: number;
  terminado: number;
}

export interface BookRegistrationTimelineItem {
  id: string;
  libroId: string;
  libroTitulo: string;
  estado: ReadingStatus;
  evento: string;
  createdAt: string;
}

export interface CatalogOverview {
  books: BookRecord[];
  counts: BookStatusCounts;
  timeline: BookRegistrationTimelineItem[];
}
