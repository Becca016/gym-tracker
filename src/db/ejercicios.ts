import type { SQLiteDatabase } from 'expo-sqlite';

export type Ejercicio = {
  id: number;
  rutina_id: number;
  nombre: string;
  series: number;
  reps: number;
  peso_actual: number;
  orden: number;
};

export async function obtenerEjerciciosPorRutina(
  db: SQLiteDatabase,
  rutinaId: number
): Promise<Ejercicio[]> {
  return db.getAllAsync<Ejercicio>(
    `SELECT id, rutina_id, nombre, series, reps, peso_actual, orden
     FROM ejercicios
     WHERE rutina_id = ?
     ORDER BY orden ASC`,
    rutinaId
  );
}

export async function obtenerMayorOrdenEjercicio(
  db: SQLiteDatabase,
  rutinaId: number
): Promise<number> {
  const resultado = await db.getFirstAsync<{ maxOrden: number | null }>(
    `SELECT MAX(orden) as maxOrden
     FROM ejercicios
     WHERE rutina_id = ?`,
    rutinaId
  );

  return resultado?.maxOrden ?? 0;
}

export async function crearEjercicio(
  db: SQLiteDatabase,
  datos: {
    rutinaId: number;
    nombre: string;
    series: number;
    reps: number;
    pesoActual: number;
    orden: number;
  }
): Promise<number> {
  const resultado = await db.runAsync(
    `INSERT INTO ejercicios (rutina_id, nombre, series, reps, peso_actual, orden)
     VALUES (?, ?, ?, ?, ?, ?)`,
    datos.rutinaId,
    datos.nombre.trim(),
    datos.series,
    datos.reps,
    datos.pesoActual,
    datos.orden
  );

  return resultado.lastInsertRowId;
}

export async function obtenerEjercicioPorId(
  db: SQLiteDatabase,
  ejercicioId: number
): Promise<Ejercicio | null> {
  return db.getFirstAsync<Ejercicio>(
    `SELECT id, rutina_id, nombre, series, reps, peso_actual, orden
     FROM ejercicios
     WHERE id = ?`,
    ejercicioId
  );
}

export async function actualizarEjercicio(
  db: SQLiteDatabase,
  ejercicioId: number,
  datos: {
    nombre: string;
    series: number;
    reps: number;
    pesoActual: number;
  }
): Promise<void> {
  await db.runAsync(
    `UPDATE ejercicios
     SET nombre = ?, series = ?, reps = ?, peso_actual = ?
     WHERE id = ?`,
    datos.nombre.trim(),
    datos.series,
    datos.reps,
    datos.pesoActual,
    ejercicioId
  );
}

export async function eliminarEjercicio(
  db: SQLiteDatabase,
  ejercicioId: number
): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM series_registradas WHERE ejercicio_id = ?', ejercicioId);
    await db.runAsync('DELETE FROM ejercicios WHERE id = ?', ejercicioId);
  });
}
