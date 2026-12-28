"use client";

import { useEffect, useMemo, useState } from "react";
import { BookMarked, BookOpen, BookPlus, CheckCircle2, Clock, Library, X } from "lucide-react";

import {
  BadgeStatus,
  Button,
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Stat,
  Tabs,
  Timeline,
  TimelineItem,
  Toast,
  ToastContainer,
  type TabItem,
} from "@/components/ui";
import {
  READING_STATUS_LABELS,
  type BookRecord,
  type BookRegistrationTimelineItem,
  type BookStatusCounts,
  type ReadingStatus,
} from "@/domain";
import {
  filterBooksByStatus,
  formatSpanishDate,
  getStatusBadgeMeta,
} from "../logic";
import { BookCoverImage } from "./BookCoverImage";
import { BookRegistrationForm } from "./BookRegistrationForm";

export interface BookCatalogWorkspaceProps {
  initialBooks: BookRecord[];
  initialCounts: BookStatusCounts;
  initialTimeline: BookRegistrationTimelineItem[];
}

type FilterOption = "todos" | ReadingStatus;

export function BookCatalogWorkspace({
  initialBooks,
  initialCounts,
  initialTimeline,
}: BookCatalogWorkspaceProps) {
  const [books, setBooks] = useState<BookRecord[]>(initialBooks);
  const [counts, setCounts] = useState<BookStatusCounts>(initialCounts);
  const [timeline, setTimeline] = useState<BookRegistrationTimelineItem[]>(initialTimeline);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<FilterOption>("todos");
  const [toastMessage, setToastMessage] = useState<{
    id: string;
    title: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    setBooks(initialBooks);
    setCounts(initialCounts);
    setTimeline(initialTimeline);
  }, [initialBooks, initialCounts, initialTimeline]);

  const filteredBooks = useMemo(
    () => filterBooksByStatus(books, statusFilter),
    [books, statusFilter],
  );

  const filterTabs: TabItem[] = [
    { id: "todos", label: "Todos", badge: counts.total },
    { id: "pendiente", label: READING_STATUS_LABELS.pendiente, badge: counts.pendiente },
    { id: "en_lectura", label: READING_STATUS_LABELS.en_lectura, badge: counts.en_lectura },
    { id: "terminado", label: READING_STATUS_LABELS.terminado, badge: counts.terminado },
  ];

  const handleBookRegistered = (payload: {
    book: BookRecord;
    books: BookRecord[];
    counts: BookStatusCounts;
    timeline: BookRegistrationTimelineItem[];
  }) => {
    setBooks(payload.books);
    setCounts(payload.counts);
    setTimeline(payload.timeline);
    setIsFormOpen(false);
    setToastMessage({
      id: payload.book.id,
      title: "Libro registrado en el catálogo",
      description: `"${payload.book.titulo}" de ${payload.book.autor} se guardó en estado ${READING_STATUS_LABELS[payload.book.estadoLectura]}.`,
    });
  };

  return (
    <div className="d-flex flex-column gap-4">
      <PageHeader
        title="Catálogo personal de libros"
        description="Administra tu biblioteca digital, registra nuevas obras y haz seguimiento por estado de lectura."
        actions={
          <Button
            variant={isFormOpen ? "outline-secondary" : "primary"}
            onClick={() => setIsFormOpen((prev) => !prev)}
          >
            {isFormOpen ? <X size={18} /> : <BookPlus size={18} />}
            <span>{isFormOpen ? "Cerrar formulario" : "Registrar libro"}</span>
          </Button>
        }
      />

      <section aria-label="Resumen de estados de lectura">
        <div className="row g-3">
          <div className="col-6 col-lg-3">
            <Stat
              title="Total en catálogo"
              value={counts.total}
              description="Obras registradas"
              icon={Library}
            />
          </div>
          <div className="col-6 col-lg-3">
            <Stat
              title="Pendiente"
              value={counts.pendiente}
              description="Por comenzar"
              icon={Clock}
            />
          </div>
          <div className="col-6 col-lg-3">
            <Stat
              title="En lectura"
              value={counts.en_lectura}
              description="Lecturas activas"
              icon={BookOpen}
            />
          </div>
          <div className="col-6 col-lg-3">
            <Stat
              title="Terminado"
              value={counts.terminado}
              description="Obras completadas"
              icon={CheckCircle2}
            />
          </div>
        </div>
      </section>

      {isFormOpen ? (
        <BookRegistrationForm
          onCancel={() => setIsFormOpen(false)}
          onBookRegistered={handleBookRegistered}
        />
      ) : null}

      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <Card>
            <CardHeader className="border-bottom pb-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
              <div>
                <CardTitle>Biblioteca registrada</CardTitle>
                <CardDescription>
                  Explora tus libros digitales o filtra por su estado de lectura actual.
                </CardDescription>
              </div>
              <Tabs
                variant="pills"
                items={filterTabs}
                activeId={statusFilter}
                onChange={(id) => setStatusFilter(id as FilterOption)}
              />
            </CardHeader>
            <CardBody>
              {filteredBooks.length === 0 ? (
                <EmptyState
                  icon={BookMarked}
                  title="No hay libros en este estado"
                  description="Registra una nueva obra o cambia el filtro para visualizar el resto de tu colección."
                  action={
                    <Button variant="primary" size="sm" onClick={() => setIsFormOpen(true)}>
                      <BookPlus size={16} />
                      <span>Registrar libro</span>
                    </Button>
                  }
                />
              ) : (
                <div className="row g-3 row-cols-1 row-cols-sm-2 row-cols-md-3">
                  {filteredBooks.map((book) => {
                    const statusMeta = getStatusBadgeMeta(book.estadoLectura);
                    return (
                      <div key={book.id} className="col">
                        <Card className="h-100 overflow-hidden d-flex flex-column">
                          <BookCoverImage
                            src={book.portadaUrl}
                            alt={`Portada de ${book.titulo}`}
                          />
                          <CardBody className="d-flex flex-column gap-2 p-3">
                            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                              <BadgeStatus
                                status={statusMeta.badgeStatus}
                                label={statusMeta.label}
                              />
                            </div>
                            <h6 className="fw-semibold text-dark mb-0 text-break">
                              {book.titulo}
                            </h6>
                            <p className="text-secondary small mb-0 text-break">
                              {book.autor}
                            </p>
                            <div className="mt-auto pt-2 border-top d-flex align-items-center justify-content-between gap-2">
                              <span className="small text-muted text-truncate">
                                {book.genero || "Sin género"}
                              </span>
                              <span className="small text-secondary">
                                {book.tienePortadaPropia ? "Portada propia" : "Predeterminada"}
                              </span>
                            </div>
                          </CardBody>
                        </Card>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="col-12 col-xl-4">
          <Card className="h-100">
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Historial reciente de registros</CardTitle>
              <CardDescription>
                Trazabilidad de las últimas incorporaciones en tu catálogo personal.
              </CardDescription>
            </CardHeader>
            <CardBody>
              {timeline.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="Sin actividad registrada"
                  description="Los nuevos registros aparecerán en esta línea de tiempo."
                />
              ) : (
                <Timeline>
                  {timeline.map((item) => {
                    const statusMeta = getStatusBadgeMeta(item.estado);
                    const timelineVariant =
                      item.estado === "terminado"
                        ? "success"
                        : item.estado === "en_lectura"
                          ? "primary"
                          : "warning";

                    return (
                      <TimelineItem
                        key={item.id}
                        title={item.libroTitulo}
                        timestamp={formatSpanishDate(item.createdAt)}
                        description={item.evento}
                        variant={timelineVariant}
                      >
                        <BadgeStatus
                          status={statusMeta.badgeStatus}
                          label={statusMeta.label}
                        />
                      </TimelineItem>
                    );
                  })}
                </Timeline>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {toastMessage ? (
        <ToastContainer position="bottom-end">
          <Toast
            key={toastMessage.id}
            variant="success"
            title={toastMessage.title}
            description={toastMessage.description}
            onClose={() => setToastMessage(null)}
          />
        </ToastContainer>
      ) : null}
    </div>
  );
}
