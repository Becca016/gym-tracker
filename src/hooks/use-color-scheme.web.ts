/**
 * La app siempre usa tema oscuro, sin depender del tema del sistema.
 */
export function useColorScheme() {
  return 'dark' as const;
}
