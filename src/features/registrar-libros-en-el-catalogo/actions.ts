"use server";

import { revalidatePath } from "next/cache";

import type {
  BookRecord,
  BookRegistrationTimelineItem,
  BookStatusCounts,
} from "@/domain";
import { getCatalogOverview, insertBookWithAuthor } from "@/domain/server";
import { validateBookInput, type BookFieldErrors } from "./logic";

export interface RegisterBookActionPayload {
  titulo: string;
  autor: string;
  genero?: string;
  estadoLectura: string;
  portadaDataUrl?: string | null;
  submissionToken?: string;
}

export type RegisterBookActionResult =
  | {
      success: true;
      book: BookRecord;
      books: BookRecord[];
      counts: BookStatusCounts;
      timeline: BookRegistrationTimelineItem[];
    }
  | {
      success: false;
      error: string;
      fieldErrors?: BookFieldErrors;
      duplicateIgnored?: boolean;
    };

const inFlightSubmissions = new Set<string>();
const completedSubmissions = new Map<string, number>();
const SUBMISSION_TTL_MS = 15_000;

function pruneExpiredTokens(now: number): void {
  for (const [token, timestamp] of completedSubmissions.entries()) {
    if (now - timestamp > SUBMISSION_TTL_MS) {
      completedSubmissions.delete(token);
    }
  }
}

export async function registerBookAction(
  payload: RegisterBookActionPayload,
): Promise<RegisterBookActionResult> {
  const token = payload.submissionToken?.trim();
  const now = Date.now();
  pruneExpiredTokens(now);

  if (token) {
    if (inFlightSubmissions.has(token) || completedSubmissions.has(token)) {
      return {
        success: false,
        error: "El registro ya está siendo procesado.",
        duplicateIgnored: true,
      };
    }
    inFlightSubmissions.add(token);
  }

  try {
    const validation = validateBookInput({
      titulo: payload.titulo,
      autor: payload.autor,
      genero: payload.genero,
      estadoLectura: payload.estadoLectura,
      portadaDataUrl: payload.portadaDataUrl,
    });

    if (!validation.valid) {
      return {
        success: false,
        error: validation.message,
        fieldErrors: validation.errors,
      };
    }

    const book = await insertBookWithAuthor(validation.data);
    if (token) {
      completedSubmissions.set(token, Date.now());
    }

    const overview = await getCatalogOverview();
    revalidatePath("/registrar-libros-en-el-catalogo");
    revalidatePath("/");

    return {
      success: true,
      book,
      books: overview.books,
      counts: overview.counts,
      timeline: overview.timeline,
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Ocurrió un error inesperado al guardar el libro.",
    };
  } finally {
    if (token) {
      inFlightSubmissions.delete(token);
    }
  }
}
