import type { SQLiteDatabase } from 'expo-sqlite';

export type RutinaResumen = {
  id: number;
  nombre: string;
  cantidadEjercicios: number;
};

export async function obtenerRutinasConCantidadEjercicios(
  db: SQLiteDatabase
): Promise<RutinaResumen[]> {
  return db.getAllAsync<RutinaResumen>(
    `SELECT r.id, r.nombre, COUNT(e.id) as cantidadEjercicios
     FROM rutinas r
     LEFT JOIN ejercicios e ON e.rutina_id = r.id
     GROUP BY r.id, r.nombre
     ORDER BY r.id`
  );
}

export async function obtenerRutinaSugerida(
  db: SQLiteDatabase
): Promise<RutinaResumen | null> {
  const rutinas = await obtenerRutinasConCantidadEjercicios(db);

  if (rutinas.length === 0) {
    return null;
  }

  const ultimaSesionConRutina = await db.getFirstAsync<{ rutina_id: number }>(
    `SELECT rutina_id
     FROM sesiones
     WHERE fin IS NOT NULL AND rutina_id IS NOT NULL
     ORDER BY inicio DESC
     LIMIT 1`
  );

  if (!ultimaSesionConRutina) {
    return rutinas[0];
  }

  const indiceActual = rutinas.findIndex((r) => r.id === ultimaSesionConRutina.rutina_id);

  if (indiceActual === -1) {
    return rutinas[0];
  }

  const siguienteIndice = (indiceActual + 1) % rutinas.length;
  return rutinas[siguienteIndice];
}

export async function obtenerRutinaPorId(
  db: SQLiteDatabase,
  rutinaId: number
): Promise<RutinaResumen | null> {
  return db.getFirstAsync<RutinaResumen>(
    `SELECT r.id, r.nombre, COUNT(e.id) as cantidadEjercicios
     FROM rutinas r
     LEFT JOIN ejercicios e ON e.rutina_id = r.id
     WHERE r.id = ?
     GROUP BY r.id, r.nombre`,
    rutinaId
  );
}

export async function existeRutinaConNombre(
  db: SQLiteDatabase,
  nombre: string,
  excluirId?: number
): Promise<boolean> {
  const resultado = await db.getFirstAsync<{ cantidad: number }>(
    `SELECT COUNT(*) as cantidad
     FROM rutinas
     WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?))
       AND (? IS NULL OR id != ?)`,
    nombre,
    excluirId ?? null,
    excluirId ?? null
  );

  return (resultado?.cantidad ?? 0) > 0;
}

export async function crearRutina(
  db: SQLiteDatabase,
  nombre: string
): Promise<number> {
  const resultado = await db.runAsync(
    'INSERT INTO rutinas (nombre) VALUES (?)',
    nombre.trim()
  );

  return resultado.lastInsertRowId;
}

export async function actualizarRutina(
  db: SQLiteDatabase,
  id: number,
  nombre: string
): Promise<void> {
  await db.runAsync(
    'UPDATE rutinas SET nombre = ? WHERE id = ?',
    nombre.trim(),
    id
  );
}

export async function eliminarRutina(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `DELETE FROM series_registradas
       WHERE ejercicio_id IN (
         SELECT id FROM ejercicios WHERE rutina_id = ?
       )`,
      id
    );

    await db.runAsync('DELETE FROM ejercicios WHERE rutina_id = ?', id);
    await db.runAsync('UPDATE sesiones SET rutina_id = NULL WHERE rutina_id = ?', id);
    await db.runAsync('DELETE FROM rutinas WHERE id = ?', id);
  });
}
