import type { SQLiteDatabase } from 'expo-sqlite';

type EjercicioSeed = {
  nombre: string;
  series: number;
  reps: number;
  pesoActual: number;
  orden: number;
};

type RutinaSeed = {
  nombre: string;
  ejercicios: EjercicioSeed[];
};

const RUTINAS_SEED: RutinaSeed[] = [
  {
    nombre: 'Pecho y tríceps',
    ejercicios: [
      { nombre: 'Press banca', series: 4, reps: 8, pesoActual: 45, orden: 1 },
      { nombre: 'Aperturas', series: 3, reps: 12, pesoActual: 14, orden: 2 },
      { nombre: 'Fondos', series: 3, reps: 10, pesoActual: 0, orden: 3 },
      { nombre: 'Press francés', series: 3, reps: 12, pesoActual: 20, orden: 4 },
    ],
  },
  {
    nombre: 'Espalda y bíceps',
    ejercicios: [
      { nombre: 'Remo con barra', series: 4, reps: 8, pesoActual: 40, orden: 1 },
      { nombre: 'Jalón al pecho', series: 3, reps: 12, pesoActual: 35, orden: 2 },
      { nombre: 'Curl de bíceps', series: 3, reps: 12, pesoActual: 10, orden: 3 },
    ],
  },
];

export async function inicializarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS rutinas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ejercicios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rutina_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      series INTEGER NOT NULL,
      reps INTEGER NOT NULL,
      peso_actual REAL NOT NULL,
      orden INTEGER NOT NULL,
      FOREIGN KEY (rutina_id) REFERENCES rutinas(id)
    );

    CREATE TABLE IF NOT EXISTS sesiones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inicio TEXT NOT NULL,
      fin TEXT,
      rutina_id INTEGER,
      FOREIGN KEY (rutina_id) REFERENCES rutinas(id)
    );

    CREATE TABLE IF NOT EXISTS series_registradas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sesion_id INTEGER NOT NULL,
      ejercicio_id INTEGER NOT NULL,
      numero_serie INTEGER NOT NULL,
      peso REAL NOT NULL,
      reps INTEGER NOT NULL,
      aumento_de_peso INTEGER NOT NULL DEFAULT 0,
      fecha TEXT NOT NULL,
      FOREIGN KEY (sesion_id) REFERENCES sesiones(id),
      FOREIGN KEY (ejercicio_id) REFERENCES ejercicios(id)
    );

    CREATE TABLE IF NOT EXISTS config (
      clave TEXT PRIMARY KEY NOT NULL,
      valor TEXT NOT NULL
    );
  `);

  await cargarDatosDeEjemplo(db);
}

async function cargarDatosDeEjemplo(db: SQLiteDatabase): Promise<void> {
  for (const rutina of RUTINAS_SEED) {
    const existente = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM rutinas WHERE nombre = ?',
      rutina.nombre
    );

    if (!existente) {
      const resultadoRutina = await db.runAsync(
        'INSERT INTO rutinas (nombre) VALUES (?)',
        rutina.nombre
      );

      for (const ejercicio of rutina.ejercicios) {
        await db.runAsync(
          `INSERT INTO ejercicios (rutina_id, nombre, series, reps, peso_actual, orden)
           VALUES (?, ?, ?, ?, ?, ?)`,
          resultadoRutina.lastInsertRowId,
          ejercicio.nombre,
          ejercicio.series,
          ejercicio.reps,
          ejercicio.pesoActual,
          ejercicio.orden
        );
      }
    }
  }

  await db.runAsync(
    'INSERT OR IGNORE INTO config (clave, valor) VALUES (?, ?)',
    'meta_semanal',
    '4'
  );
  await db.runAsync(
    'INSERT OR IGNORE INTO config (clave, valor) VALUES (?, ?)',
    'descanso_auto',
    '1'
  );
  await db.runAsync(
    'INSERT OR IGNORE INTO config (clave, valor) VALUES (?, ?)',
    'descanso_aumento',
    '0'
  );
}
