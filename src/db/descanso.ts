import type { SQLiteDatabase } from 'expo-sqlite';

import type { Ejercicio } from './ejercicios';
import {
  obtenerProgresoSesion,
  obtenerValoresPrecargadosSerie,
} from './entrenamiento';

export type UltimaSerieInfo = {
  numeroSerie: number;
  series: number;
  nombre: string;
  peso: number;
  reps: number;
};

export type EjercicioResumen = Ejercicio & {
  seriesRegistradas: number;
};

export type ResumenRutinaSesion = {
  nombreRutina: string | null;
  ejercicios: EjercicioResumen[];
  indiceEnCurso: number;
};

export async function obtenerInfoUltimaSerie(
  db: SQLiteDatabase,
  sesionId: number
): Promise<UltimaSerieInfo | null> {
  return db.getFirstAsync<UltimaSerieInfo>(
    `SELECT sr.numero_serie AS numeroSerie,
            e.series AS series,
            e.nombre AS nombre,
            sr.peso AS peso,
            sr.reps AS reps
     FROM series_registradas sr
     INNER JOIN ejercicios e ON e.id = sr.ejercicio_id
     WHERE sr.sesion_id = ?
     ORDER BY sr.id DESC
     LIMIT 1`,
    sesionId
  );
}

export async function obtenerResumenRutinaSesion(
  db: SQLiteDatabase,
  sesionId: number
): Promise<ResumenRutinaSesion> {
  const sesion = await db.getFirstAsync<{
    rutina_id: number | null;
    nombre_rutina: string | null;
  }>(
    `SELECT s.rutina_id, r.nombre AS nombre_rutina
     FROM sesiones s
     LEFT JOIN rutinas r ON r.id = s.rutina_id
     WHERE s.id = ?`,
    sesionId
  );

  if (!sesion || sesion.rutina_id === null) {
    return { nombreRutina: sesion?.nombre_rutina ?? null, ejercicios: [], indiceEnCurso: -1 };
  }

  const ejercicios = await db.getAllAsync<EjercicioResumen>(
    `SELECT e.id, e.rutina_id, e.nombre, e.series, e.reps, e.peso_actual, e.orden,
            COUNT(sr.id) AS seriesRegistradas
     FROM ejercicios e
     LEFT JOIN series_registradas sr
       ON sr.ejercicio_id = e.id AND sr.sesion_id = ?
     WHERE e.rutina_id = ?
     GROUP BY e.id, e.rutina_id, e.nombre, e.series, e.reps, e.peso_actual, e.orden
     ORDER BY e.orden ASC`,
    sesionId,
    sesion.rutina_id
  );

  const indiceEnCurso = ejercicios.findIndex(
    (ejercicio) => ejercicio.seriesRegistradas < ejercicio.series
  );

  return {
    nombreRutina: sesion.nombre_rutina,
    ejercicios,
    indiceEnCurso,
  };
}

export async function obtenerPesoProximaSerie(
  db: SQLiteDatabase,
  sesionId: number
): Promise<number> {
  const progreso = await obtenerProgresoSesion(db, sesionId);

  if (!progreso.ejercicioActual) {
    return 0;
  }

  const valores = await obtenerValoresPrecargadosSerie(
    db,
    sesionId,
    progreso.ejercicioActual.id,
    progreso.ejercicioActual.peso_actual,
    progreso.ejercicioActual.reps
  );

  return valores.peso;
}
