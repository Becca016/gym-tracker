import type { SQLiteDatabase } from 'expo-sqlite';

export type Sesion = {
  id: number;
  inicio: string;
  fin: string | null;
  rutina_id: number | null;
};

export type SesionConRutina = Sesion & {
  nombre_rutina: string | null;
};

export async function obtenerSesionAbierta(db: SQLiteDatabase): Promise<SesionConRutina | null> {
  return db.getFirstAsync<SesionConRutina>(
    `SELECT s.id, s.inicio, s.fin, s.rutina_id, r.nombre as nombre_rutina
     FROM sesiones s
     LEFT JOIN rutinas r ON r.id = s.rutina_id
     WHERE s.fin IS NULL
     ORDER BY s.id DESC
     LIMIT 1`
  );
}

export async function iniciarSesion(
  db: SQLiteDatabase,
  rutinaId: number | null
): Promise<Sesion> {
  const inicio = new Date().toISOString();
  const resultado = await db.runAsync(
    `INSERT INTO sesiones (inicio, fin, rutina_id)
     VALUES (?, NULL, ?)`,
    inicio,
    rutinaId
  );

  return {
    id: resultado.lastInsertRowId,
    inicio,
    fin: null,
    rutina_id: rutinaId,
  };
}

export async function finalizarSesion(db: SQLiteDatabase, sesionId: number): Promise<void> {
  const fin = new Date().toISOString();
  await db.runAsync(
    `UPDATE sesiones
     SET fin = ?
     WHERE id = ? AND fin IS NULL`,
    fin,
    sesionId
  );
}

export async function obtenerUltimasSesionesTerminadas(
  db: SQLiteDatabase,
  limite = 5
): Promise<SesionConRutina[]> {
  return db.getAllAsync<SesionConRutina>(
    `SELECT s.id, s.inicio, s.fin, s.rutina_id, r.nombre as nombre_rutina
     FROM sesiones s
     LEFT JOIN rutinas r ON r.id = s.rutina_id
     WHERE s.fin IS NOT NULL
     ORDER BY s.inicio DESC
     LIMIT ?`,
    limite
  );
}
