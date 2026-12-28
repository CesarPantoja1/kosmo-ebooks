import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const lectors = sqliteTable("lectors", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const propietarios = sqliteTable("propietarios", {
  id: text("id").primaryKey(),
  lectorId: text("lector_id")
    .notNull()
    .references(() => lectors.id),
  alias: text("alias").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const catalogos = sqliteTable("catalogos", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion").notNull(),
  propietarioId: text("propietario_id")
    .notNull()
    .references(() => propietarios.id),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const autors = sqliteTable("autors", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const libros = sqliteTable("libros", {
  id: text("id").primaryKey(),
  titulo: text("titulo").notNull(),
  autor: text("autor").notNull(),
  autorId: text("autor_id")
    .notNull()
    .references(() => autors.id),
  genero: text("genero").notNull(),
  estadoLectura: text("estado_lectura").notNull(),
  portadaUrl: text("portada_url").notNull(),
  tienePortadaPropia: integer("tiene_portada_propia", { mode: "boolean" }).notNull(),
  catalogoId: text("catalogo_id")
    .notNull()
    .references(() => catalogos.id),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const lecturas = sqliteTable("lecturas", {
  id: text("id").primaryKey(),
  libroId: text("libro_id")
    .notNull()
    .references(() => libros.id, { onDelete: "cascade" }),
  lectorId: text("lector_id")
    .notNull()
    .references(() => lectors.id),
  estado: text("estado").notNull(),
  evento: text("evento").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export type Lector = typeof lectors.$inferSelect;
export type NewLector = typeof lectors.$inferInsert;

export type Propietario = typeof propietarios.$inferSelect;
export type NewPropietario = typeof propietarios.$inferInsert;

export type Catalogo = typeof catalogos.$inferSelect;
export type NewCatalogo = typeof catalogos.$inferInsert;

export type Autor = typeof autors.$inferSelect;
export type NewAutor = typeof autors.$inferInsert;

export type Libro = typeof libros.$inferSelect;
export type NewLibro = typeof libros.$inferInsert;

export type Lectura = typeof lecturas.$inferSelect;
export type NewLectura = typeof lecturas.$inferInsert;
