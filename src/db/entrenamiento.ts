import type { SQLiteDatabase } from 'expo-sqlite';

import type { Ejercicio } from './ejercicios';

export type SerieRegistrada = {
  id: number;
  ejercicio_id: number;
  numero_serie: number;
  peso: number;
  reps: number;
  fecha: string;
};

export type ProgresoSesion = {
  completada: boolean;
  rutinaNombre: string | null;
  ejercicioActual: Ejercicio | null;
  numeroSerieActual: number;
  seriesDelEjercicio: SerieRegistrada[];
  totalSeriesRegistradas: number;
  rutinaId: number | null;
};

type EjercicioConSerieCount = Ejercicio & {
  seriesRegistradas: number;
};

export async function obtenerProgresoSesion(
  db: SQLiteDatabase,
  sesionId: number
): Promise<ProgresoSesion> {
  const sesion = await db.getFirstAsync<{
    rutina_id: number | null;
    nombre_rutina: string | null;
  }>(
    `SELECT s.rutina_id, r.nombre as nombre_rutina
     FROM sesiones s
     LEFT JOIN rutinas r ON r.id = s.rutina_id
     WHERE s.id = ?`,
    sesionId
  );

  if (!sesion || sesion.rutina_id === null) {
    return {
      completada: false,
      rutinaNombre: sesion?.nombre_rutina ?? null,
      ejercicioActual: null,
      numeroSerieActual: 1,
      seriesDelEjercicio: [],
      totalSeriesRegistradas: 0,
      rutinaId: sesion?.rutina_id ?? null,
    };
  }

  const ejercicios = await db.getAllAsync<EjercicioConSerieCount>(
    `SELECT e.id, e.rutina_id, e.nombre, e.series, e.reps, e.peso_actual, e.orden,
            COUNT(sr.id) as seriesRegistradas
     FROM ejercicios e
     LEFT JOIN series_registradas sr
       ON sr.ejercicio_id = e.id AND sr.sesion_id = ?
     WHERE e.rutina_id = ?
     GROUP BY e.id, e.rutina_id, e.nombre, e.series, e.reps, e.peso_actual, e.orden
     ORDER BY e.orden ASC`,
    sesionId,
    sesion.rutina_id
  );

  const seriesRegistradas = await db.getAllAsync<SerieRegistrada>(
    `SELECT id, ejercicio_id, numero_serie, peso, reps, fecha
     FROM series_registradas
     WHERE sesion_id = ?
     ORDER BY id ASC`,
    sesionId
  );

  const ejercicioPendiente = ejercicios.find((ejercicio) => {
    return ejercicio.seriesRegistradas < ejercicio.series;
  });

  if (!ejercicioPendiente) {
    return {
      completada: true,
      rutinaNombre: sesion.nombre_rutina,
      ejercicioActual: null,
      numeroSerieActual: 1,
      seriesDelEjercicio: [],
      totalSeriesRegistradas: seriesRegistradas.length,
      rutinaId: sesion.rutina_id,
    };
  }

  return {
    completada: false,
    rutinaNombre: sesion.nombre_rutina,
    ejercicioActual: ejercicioPendiente,
    numeroSerieActual: ejercicioPendiente.seriesRegistradas + 1,
    seriesDelEjercicio: seriesRegistradas.filter(
      (serie) => serie.ejercicio_id === ejercicioPendiente.id
    ),
    totalSeriesRegistradas: seriesRegistradas.length,
    rutinaId: sesion.rutina_id,
  };
}

export async function obtenerUltimosValoresEjercicio(
  db: SQLiteDatabase,
  ejercicioId: number,
  sesionId?: number
): Promise<{ peso: number; reps: number } | null> {
  return db.getFirstAsync<{ peso: number; reps: number }>(
    `SELECT peso, reps
     FROM series_registradas
     WHERE ejercicio_id = ?
       AND (? IS NULL OR sesion_id != ?)
     ORDER BY fecha DESC, id DESC
     LIMIT 1`,
    ejercicioId,
    sesionId ?? null,
    sesionId ?? null
  );
}

export async function obtenerValoresPrecargadosSerie(
  db: SQLiteDatabase,
  sesionId: number,
  ejercicioId: number,
  pesoPorDefecto: number,
  repsPorDefecto: number
): Promise<{ peso: number; reps: number }> {
  const ultimaDeLaSesion = await db.getFirstAsync<{ peso: number; reps: number }>(
    `SELECT peso, reps
     FROM series_registradas
     WHERE sesion_id = ? AND ejercicio_id = ?
     ORDER BY id DESC
     LIMIT 1`,
    sesionId,
    ejercicioId
  );

  if (ultimaDeLaSesion) {
    return ultimaDeLaSesion;
  }

  const ultimaOtraSesion = await obtenerUltimosValoresEjercicio(db, ejercicioId, sesionId);
  return ultimaOtraSesion ?? { peso: pesoPorDefecto, reps: repsPorDefecto };
}

async function obtenerPesoPrevio(
  db: SQLiteDatabase,
  sesionId: number,
  ejercicioId: number,
  numeroSerie: number
): Promise<number | null> {
  if (numeroSerie > 1) {
    const seriePrevia = await db.getFirstAsync<{ peso: number }>(
      `SELECT peso
       FROM series_registradas
       WHERE sesion_id = ? AND ejercicio_id = ? AND numero_serie = ?
       ORDER BY id DESC
       LIMIT 1`,
      sesionId,
      ejercicioId,
      numeroSerie - 1
    );
    return seriePrevia?.peso ?? null;
  }

  const seriePreviaSesionAnterior = await db.getFirstAsync<{ peso: number }>(
    `SELECT peso
     FROM series_registradas
     WHERE ejercicio_id = ? AND sesion_id != ?
     ORDER BY fecha DESC, id DESC
     LIMIT 1`,
    ejercicioId,
    sesionId
  );

  return seriePreviaSesionAnterior?.peso ?? null;
}

export async function registrarSerie(
  db: SQLiteDatabase,
  datos: {
    sesionId: number;
    ejercicioId: number;
    numeroSerie: number;
    peso: number;
    reps: number;
  }
): Promise<void> {
  const pesoPrevio = await obtenerPesoPrevio(
    db,
    datos.sesionId,
    datos.ejercicioId,
    datos.numeroSerie
  );
  const aumentoDePeso = pesoPrevio !== null && datos.peso > pesoPrevio ? 1 : 0;

  await db.runAsync(
    `INSERT INTO series_registradas
      (sesion_id, ejercicio_id, numero_serie, peso, reps, aumento_de_peso, fecha)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    datos.sesionId,
    datos.ejercicioId,
    datos.numeroSerie,
    datos.peso,
    datos.reps,
    aumentoDePeso,
    new Date().toISOString()
  );
}

export async function deshacerUltimaSerie(
  db: SQLiteDatabase,
  sesionId: number
): Promise<void> {
  await db.runAsync(
    `DELETE FROM series_registradas
     WHERE id = (
       SELECT id FROM series_registradas
       WHERE sesion_id = ?
       ORDER BY id DESC
       LIMIT 1
     )`,
    sesionId
  );
}
