import { BookPlus } from "lucide-react";

import type { FeatureManifest } from "@/features/types";

export const registrarLibrosEnElCatalogoManifest: FeatureManifest = {
  slug: "registrar-libros-en-el-catalogo",
  title: "Registrar libros en el catálogo",
  description:
    "Añade nuevos libros digitales a tu biblioteca personal con título, autor, género, estado de lectura y portada opcional o predeterminada.",
  route: "/registrar-libros-en-el-catalogo",
  icon: BookPlus,
  group: "Área Lector propietario",
  actor: "Lector propietario",
};
