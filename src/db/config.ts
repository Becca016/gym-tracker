import type { SQLiteDatabase } from 'expo-sqlite';

export const CLAVE_DESCANSO_AUTO = 'descanso_auto';
export const CLAVE_DESCANSO_FIN = 'descanso_fin';
export const CLAVE_DESCANSO_AUMENTO = 'descanso_aumento';

export async function obtenerConfig(
  db: SQLiteDatabase,
  clave: string
): Promise<string | null> {
  const fila = await db.getFirstAsync<{ valor: string }>(
    'SELECT valor FROM config WHERE clave = ?',
    clave
  );
  return fila?.valor ?? null;
}

export async function guardarConfig(
  db: SQLiteDatabase,
  clave: string,
  valor: string
): Promise<void> {
  await db.runAsync(
    'INSERT INTO config (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor',
    clave,
    valor
  );
}

export async function borrarConfig(db: SQLiteDatabase, clave: string): Promise<void> {
  await db.runAsync('DELETE FROM config WHERE clave = ?', clave);
}
