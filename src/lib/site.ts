export const siteConfig = {
  name: "Ebooks",
  description: "Quiero una aplicación web en español para organizar mis libros digitales. En la pantalla principal quiero ver un catálogo con la portada, el título, el autor, el género y el estado de lectura de cada libro. Si un libro no tiene portada, debe aparecer una imagen predeterminada.\n\nQuiero poder registrar, editar y eliminar libros. El título y el autor son obligatorios. Antes de eliminar un libro, la aplicación debe pedirme confirmación. También quiero buscar por título o autor y filtrar por estado de lectura.\n\nCada libro debe tener uno de tres estados: pendiente, en lectura o terminado. Quiero poder cambiar el estado desde el catálogo y ver cuántos libros tengo en cada estado. Los cambios deben conservarse al recargar la página.\n\nIncluye seis libros ficticios de ejemplo, dos por cada estado. Usa un diseño sencillo en azul marino y blanco que funcione en computadora y celular. Para esta primera versión basta con un solo usuario, sin inicio de sesión ni carga de archivos.",
  archetype: "saas_tool" as
    | "storefront"
    | "dashboard"
    | "workflow"
    | "saas_tool"
    | "content",
  primaryColor: "#0f766e",
} as const;
