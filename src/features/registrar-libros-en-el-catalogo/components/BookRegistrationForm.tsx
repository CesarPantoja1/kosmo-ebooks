"use client";

import { useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Image as ImageIcon, RotateCcw, Save, UploadCloud, X } from "lucide-react";

import {
  Alert,
  BadgeStatus,
  Button,
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Steps,
} from "@/components/ui";
import {
  DEFAULT_BOOK_COVER,
  READING_STATUSES,
  READING_STATUS_LABELS,
  type BookRecord,
  type BookRegistrationTimelineItem,
  type BookStatusCounts,
  type ReadingStatus,
} from "@/domain";
import { registerBookAction } from "../actions";
import {
  MAX_STORED_DATA_URL_LENGTH,
  computeFormProgressStep,
  getStatusBadgeMeta,
  validateBookInput,
  validateCoverImageFile,
  type BookFieldErrors,
} from "../logic";
import { BookCoverImage } from "./BookCoverImage";

export interface BookRegistrationFormProps {
  onCancel: () => void;
  onBookRegistered: (payload: {
    book: BookRecord;
    books: BookRecord[];
    counts: BookStatusCounts;
    timeline: BookRegistrationTimelineItem[];
  }) => void;
}

const REGISTRATION_STEPS = [
  { id: 1, title: "Datos obligatorios", description: "Título y autor" },
  { id: 2, title: "Estado y género", description: "Clasificación" },
  { id: 3, title: "Portada y guardado", description: "Propia o predeterminada" },
];

async function readAndOptimizeImageFile(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("No se pudo leer el archivo seleccionado."));
      }
    };
    reader.onerror = () => {
      reject(new Error("No se pudo procesar la imagen seleccionada."));
    };
    reader.readAsDataURL(file);
  });

  if (rawDataUrl.length <= MAX_STORED_DATA_URL_LENGTH) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const maxWidth = 480;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("No se pudo procesar la imagen de portada."));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
      const compressed = canvas.toDataURL(outputType, 0.82);
      if (compressed.length <= MAX_STORED_DATA_URL_LENGTH) {
        resolve(compressed);
      } else {
        resolve(canvas.toDataURL("image/jpeg", 0.65));
      }
    };
    img.onerror = () => {
      reject(new Error("El archivo no corresponde a una imagen válida."));
    };
    img.src = rawDataUrl;
  });
}

export function BookRegistrationForm({
  onCancel,
  onBookRegistered,
}: BookRegistrationFormProps) {
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");
  const [genero, setGenero] = useState("");
  const [estadoLectura, setEstadoLectura] = useState<ReadingStatus>("pendiente");
  const [portadaDataUrl, setPortadaDataUrl] = useState<string | null>(null);
  const [coverFileName, setCoverFileName] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<BookFieldErrors>({});
  const [coverWarning, setCoverWarning] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isSubmittingRef = useRef(false);
  const submissionTokenRef = useRef<string>(crypto.randomUUID());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentStep = computeFormProgressStep({
    titulo,
    autor,
    estadoLectura,
    hasCustomCover: Boolean(portadaDataUrl),
  });

  const statusBadgeMeta = getStatusBadgeMeta(estadoLectura);
  const busy = isSubmitting || isPending;

  const handleClearCover = () => {
    setPortadaDataUrl(null);
    setCoverFileName(null);
    setCoverWarning(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateCoverImageFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!validation.valid) {
      e.target.value = "";
      setCoverWarning(validation.error);
      return;
    }

    try {
      const processedDataUrl = await readAndOptimizeImageFile(file);
      if (processedDataUrl.length > MAX_STORED_DATA_URL_LENGTH) {
        e.target.value = "";
        setCoverWarning(
          "La imagen es demasiado pesada incluso tras optimizarla. Elige otra imagen más liviana o continúa con la portada predeterminada.",
        );
        return;
      }
      setCoverWarning(null);
      setFieldErrors((prev) => ({ ...prev, portadaDataUrl: undefined }));
      setPortadaDataUrl(processedDataUrl);
      setCoverFileName(file.name);
    } catch (err) {
      e.target.value = "";
      setCoverWarning(
        err instanceof Error
          ? err.message
          : "No se pudo procesar la imagen seleccionada. Se mantendrá la portada predeterminada.",
      );
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingRef.current) {
      return;
    }

    setSubmitError(null);
    const localValidation = validateBookInput({
      titulo,
      autor,
      genero,
      estadoLectura,
      portadaDataUrl,
    });

    if (!localValidation.valid) {
      setFieldErrors(localValidation.errors);
      setSubmitError(localValidation.message);
      return;
    }

    setFieldErrors({});
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    const token = submissionTokenRef.current;

    startTransition(async () => {
      try {
        const result = await registerBookAction({
          titulo,
          autor,
          genero,
          estadoLectura,
          portadaDataUrl,
          submissionToken: token,
        });

        if (!result.success) {
          if (result.duplicateIgnored) {
            return;
          }
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          setSubmitError(result.error);
          submissionTokenRef.current = crypto.randomUUID();
          return;
        }

        setTitulo("");
        setAutor("");
        setGenero("");
        setEstadoLectura("pendiente");
        setPortadaDataUrl(null);
        setCoverFileName(null);
        setCoverWarning(null);
        setFieldErrors({});
        setSubmitError(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        submissionTokenRef.current = crypto.randomUUID();

        onBookRegistered({
          book: result.book,
          books: result.books,
          counts: result.counts,
          timeline: result.timeline,
        });
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    });
  };

  return (
    <Card className="mb-4 border-primary-subtle">
      <CardHeader className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 pb-2 border-bottom">
        <div>
          <CardTitle>Registrar nuevo libro en el catálogo</CardTitle>
          <CardDescription>
            Completa los datos obligatorios y elige una portada opcional o conserva la predeterminada.
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCancel}
          disabled={busy}
          aria-label="Cerrar formulario de registro"
        >
          <X size={16} />
          <span>Cerrar</span>
        </Button>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardBody className="d-flex flex-column gap-4">
          <Steps steps={REGISTRATION_STEPS} currentStep={currentStep} className="py-1" />

          {submitError ? (
            <Alert variant="danger" title="Revisa los datos del formulario">
              {submitError}
            </Alert>
          ) : null}

          <div className="row g-3">
            <div className="col-12 col-lg-7 d-flex flex-column gap-3">
              <Card>
                <CardHeader>
                  <CardTitle className="fs-6">1. Información bibliográfica obligatoria</CardTitle>
                  <CardDescription>
                    Los campos marcados con asterisco (*) son requeridos para guardar el libro.
                  </CardDescription>
                </CardHeader>
                <CardBody className="d-flex flex-column gap-3">
                  <div>
                    <Label htmlFor="libro-titulo">
                      Título <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="libro-titulo"
                      name="titulo"
                      type="text"
                      placeholder="Ej. Cien años de soledad"
                      value={titulo}
                      onChange={(e) => {
                        setTitulo(e.target.value);
                        if (fieldErrors.titulo) {
                          setFieldErrors((prev) => ({ ...prev, titulo: undefined }));
                        }
                      }}
                      isInvalid={Boolean(fieldErrors.titulo)}
                      aria-required="true"
                      disabled={busy}
                    />
                    {fieldErrors.titulo ? (
                      <div className="invalid-feedback d-block">{fieldErrors.titulo}</div>
                    ) : null}
                  </div>

                  <div>
                    <Label htmlFor="libro-autor">
                      Autor <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="libro-autor"
                      name="autor"
                      type="text"
                      placeholder="Ej. Gabriel García Márquez"
                      value={autor}
                      onChange={(e) => {
                        setAutor(e.target.value);
                        if (fieldErrors.autor) {
                          setFieldErrors((prev) => ({ ...prev, autor: undefined }));
                        }
                      }}
                      isInvalid={Boolean(fieldErrors.autor)}
                      aria-required="true"
                      disabled={busy}
                    />
                    {fieldErrors.autor ? (
                      <div className="invalid-feedback d-block">{fieldErrors.autor}</div>
                    ) : null}
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="fs-6">2. Clasificación y estado de lectura</CardTitle>
                  <CardDescription>
                    Indica el género literario y la etapa actual de tu lectura.
                  </CardDescription>
                </CardHeader>
                <CardBody>
                  <div className="row g-3">
                    <div className="col-12 col-sm-6">
                      <Label htmlFor="libro-genero">Género</Label>
                      <Input
                        id="libro-genero"
                        name="genero"
                        type="text"
                        placeholder="Ej. Realismo mágico, Ensayo"
                        value={genero}
                        onChange={(e) => setGenero(e.target.value)}
                        disabled={busy}
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <Label htmlFor="libro-estado">
                        Estado de lectura <span className="text-danger">*</span>
                      </Label>
                      <Select
                        id="libro-estado"
                        name="estadoLectura"
                        value={estadoLectura}
                        onChange={(e) => {
                          const val = e.target.value;
                          if ((READING_STATUSES as readonly string[]).includes(val)) {
                            setEstadoLectura(val as ReadingStatus);
                          }
                        }}
                        isInvalid={Boolean(fieldErrors.estadoLectura)}
                        disabled={busy}
                      >
                        {READING_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {READING_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </Select>
                      {fieldErrors.estadoLectura ? (
                        <div className="invalid-feedback d-block">{fieldErrors.estadoLectura}</div>
                      ) : null}
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>

            <div className="col-12 col-lg-5">
              <Card className="h-100">
                <CardHeader>
                  <CardTitle className="fs-6">3. Portada opcional y vista previa</CardTitle>
                  <CardDescription>
                    Si no adjuntas una imagen, se asignará automáticamente la portada predeterminada.
                  </CardDescription>
                </CardHeader>
                <CardBody className="d-flex flex-column gap-3">
                  {coverWarning ? (
                    <Alert
                      variant="warning"
                      title="Archivo de portada no compatible"
                      onClose={() => setCoverWarning(null)}
                    >
                      {coverWarning}
                    </Alert>
                  ) : null}

                  <div>
                    <Label htmlFor="libro-portada">Portada del libro (JPG, PNG o WebP)</Label>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <input
                        ref={fileInputRef}
                        id="libro-portada"
                        name="portada"
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="form-control form-control-sm"
                        onChange={handleFileChange}
                        disabled={busy}
                      />
                      {portadaDataUrl ? (
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          onClick={handleClearCover}
                          disabled={busy}
                        >
                          <RotateCcw size={14} />
                          <span>Usar predeterminada</span>
                        </Button>
                      ) : null}
                    </div>
                    <div className="form-text small">
                      {coverFileName
                        ? `Imagen seleccionada: ${coverFileName}`
                        : "Opcional. Formatos admitidos: JPG, PNG o WebP."}
                    </div>
                  </div>

                  <div className="border rounded p-3 bg-light bg-opacity-50">
                    <div className="small fw-semibold text-secondary mb-2 d-flex align-items-center gap-2">
                      <ImageIcon size={15} className="text-primary" />
                      <span>Vista previa en catálogo</span>
                    </div>
                    <div className="row g-3 align-items-center">
                      <div className="col-5 col-sm-4">
                        <div className="rounded overflow-hidden border shadow-sm">
                          <BookCoverImage
                            src={portadaDataUrl ?? DEFAULT_BOOK_COVER}
                            alt="Vista previa de portada"
                          />
                        </div>
                      </div>
                      <div className="col-7 col-sm-8 d-flex flex-column gap-1">
                        <BadgeStatus
                          status={statusBadgeMeta.badgeStatus}
                          label={statusBadgeMeta.label}
                          className="align-self-start mb-1"
                        />
                        <div className="fw-semibold text-dark text-break">
                          {titulo.trim() || "Título del libro"}
                        </div>
                        <div className="small text-secondary text-break">
                          {autor.trim() || "Autor del libro"}
                        </div>
                        <div className="small text-muted">
                          {genero.trim() || "Sin género especificado"}
                        </div>
                        <div className="small text-primary mt-1 d-flex align-items-center gap-1">
                          <UploadCloud size={14} />
                          <span>
                            {portadaDataUrl ? "Portada propia lista" : "Portada predeterminada"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        </CardBody>

        <CardFooter className="border-top bg-light bg-opacity-50 py-3 px-3 d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={onCancel} disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            <Save size={16} />
            <span>{busy ? "Guardando libro..." : "Guardar libro"}</span>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
