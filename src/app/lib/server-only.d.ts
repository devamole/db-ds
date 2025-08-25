/**
 * Declaración mínima para permitir `import "server-only"`
 * en módulos que deben ejecutarse únicamente en el servidor.
 *
 * Next.js provee el paquete, pero esta declaración evita errores de tipos
 * cuando TypeScript no lo resuelve en tiempo de desarrollo.
 */
declare module "server-only";
