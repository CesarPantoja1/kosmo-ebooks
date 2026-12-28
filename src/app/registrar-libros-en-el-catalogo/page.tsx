import { getCatalogOverview } from "@/domain/server";
import { BookCatalogWorkspace } from "@/features/registrar-libros-en-el-catalogo";

export const dynamic = "force-dynamic";

export default async function RegistrarLibrosEnElCatalogoPage() {
  const overview = await getCatalogOverview();

  return (
    <BookCatalogWorkspace
      initialBooks={overview.books}
      initialCounts={overview.counts}
      initialTimeline={overview.timeline}
    />
  );
}
