import type { FeatureGroup, FeatureManifest } from "@/features/types";
import { registrarLibrosEnElCatalogoManifest } from "@/features/registrar-libros-en-el-catalogo/manifest";

export const features: FeatureManifest[] = [registrarLibrosEnElCatalogoManifest];

export const featureGroups: FeatureGroup[] = [
  {
    label: "Área Lector propietario",
    features: [registrarLibrosEnElCatalogoManifest],
  },
];
