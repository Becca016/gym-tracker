import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Boton } from '@/components/boton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import {
  borrarConfig,
  CLAVE_DESCANSO_AUMENTO,
  CLAVE_DESCANSO_AUTO,
  CLAVE_DESCANSO_FIN,
  guardarConfig,
  obtenerConfig,
} from '@/db/config';
import { obtenerEjerciciosPorRutina } from '@/db/ejercicios';
import {
  deshacerUltimaSerie,
  obtenerProgresoSesion,
  obtenerUltimosValoresEjercicio,
  obtenerValoresPrecargadosSerie,
  registrarSerie,
  type ProgresoSesion,
} from '@/db/entrenamiento';
import { finalizarSesion, obtenerSesionAbierta } from '@/db/sesiones';

const PASO_PESO = 2.5;
const DESCANSO_MS = 120_000;

function formatearCronometro(milisegundos: number): string {
  const totalSegundos = Math.max(0, Math.floor(milisegundos / 1000));
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;
  const dosDigitos = (valor: number) => String(valor).padStart(2, '0');
  return `${dosDigitos(horas)}:${dosDigitos(minutos)}:${dosDigitos(segundos)}`;
}

function formatearPeso(peso: number): string {
  if (peso === 0) return 'peso corporal';
  return `${String(peso).replace('.', ',')} kg`;
}

export default function EntrenandoScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [sesionId, setSesionId] = useState<number | null>(null);
  const [inicioSesion, setInicioSesion] = useState<string | null>(null);
  const [progreso, setProgreso] = useState<ProgresoSesion | null>(null);
  const [pesoActual, setPesoActual] = useState(0);
  const [pesoPrecargado, setPesoPrecargado] = useState(0);
  const [repsActuales, setRepsActuales] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [mostrarCambiarReps, setMostrarCambiarReps] = useState(false);
  const [ahora, setAhora] = useState(Date.now());
  const [descansoAuto, setDescansoAuto] = useState(true);
  const [avisoSubida, setAvisoSubida] = useState<string | null>(null);

  const cargarProgreso = useCallback(async (): Promise<ProgresoSesion | null> => {
    const sesion = await obtenerSesionAbierta(db);

    if (!sesion || sesion.rutina_id === null) {
      setSesionId(null);
      setInicioSesion(null);
      setProgreso(null);
      router.replace('/' as never);
      return null;
    }

    setSesionId(sesion.id);
    setInicioSesion(sesion.inicio);

    const finGuardado = await obtenerConfig(db, CLAVE_DESCANSO_FIN);
    if (finGuardado !== null) {
      const finMs = Date.parse(finGuardado);
      if (!Number.isNaN(finMs) && finMs > Date.now()) {
        router.replace('/descanso' as never);
        return null;
      }
      await borrarConfig(db, CLAVE_DESCANSO_FIN);
    }

    const datosProgreso = await obtenerProgresoSesion(db, sesion.id);
    setProgreso(datosProgreso);

    if (datosProgreso.ejercicioActual) {
      const valores = await obtenerValoresPrecargadosSerie(
        db,
        sesion.id,
        datosProgreso.ejercicioActual.id,
        datosProgreso.ejercicioActual.peso_actual,
        datosProgreso.ejercicioActual.reps
      );
      const peso = valores.peso;
      const aumentoGuardado = Number(
        (await obtenerConfig(db, CLAVE_DESCANSO_AUMENTO)) ?? '0'
      );
      const aumento = Number.isFinite(aumentoGuardado) && aumentoGuardado > 0 ? aumentoGuardado : 0;

      if (aumento > 0) {
        const pesoConAumento = Math.min(300, +(peso + aumento).toFixed(1));
        setPesoActual(pesoConAumento);
        setPesoPrecargado(peso);
        setAvisoSubida(`Subiste a ${formatearPeso(pesoConAumento)}`);
        await guardarConfig(db, CLAVE_DESCANSO_AUMENTO, '0');
      } else {
        setPesoActual(peso);
        setPesoPrecargado(peso);
        setAvisoSubida(null);
      }

      setRepsActuales(valores.reps);
    }

    return datosProgreso;
  }, [db, router]);

  useFocusEffect(
    useCallback(() => {
      void cargarProgreso();
    }, [cargarProgreso])
  );

  useEffect(() => {
    let activo = true;

    async function cargarDescansoAuto() {
      const valor = await obtenerConfig(db, CLAVE_DESCANSO_AUTO);
      if (activo) {
        setDescansoAuto(valor !== '0');
      }
    }

    void cargarDescansoAuto();
    return () => {
      activo = false;
    };
  }, [db]);

  async function cambiarDescansoAuto(valor: boolean) {
    setDescansoAuto(valor);
    await guardarConfig(db, CLAVE_DESCANSO_AUTO, valor ? '1' : '0');
  }

  useEffect(() => {
    if (!inicioSesion) {
      return;
    }

    setAhora(Date.now());
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [inicioSesion]);

  const cronometro = inicioSesion
    ? formatearCronometro(ahora - Date.parse(inicioSesion))
    : '00:00:00';

  function ajustarPeso(delta: number) {
    setPesoActual((valor) => {
      const siguiente = Math.max(0, Math.min(300, +(valor + delta).toFixed(1)));
      return siguiente;
    });
  }

  function ajustarReps(delta: number) {
    setRepsActuales((valor) => Math.max(1, Math.min(50, valor + delta)));
  }

  async function tocarHecho() {
    if (
      guardando ||
      sesionId === null ||
      !progreso ||
      progreso.completada ||
      !progreso.ejercicioActual
    ) {
      return;
    }

    setMostrarCambiarReps(false);
    setGuardando(true);

    try {
      await registrarSerie(db, {
        sesionId,
        ejercicioId: progreso.ejercicioActual.id,
        numeroSerie: progreso.numeroSerieActual,
        peso: pesoActual,
        reps: repsActuales,
      });

      const progresoDespues = await cargarProgreso();

      if (descansoAuto && progresoDespues && !progresoDespues.completada) {
        const fin = new Date(Date.now() + DESCANSO_MS).toISOString();
        await guardarConfig(db, CLAVE_DESCANSO_FIN, fin);
        router.replace('/descanso' as never);
      }
    } finally {
      setGuardando(false);
    }
  }

  async function deshacer() {
    if (sesionId === null) {
      return;
    }

    await deshacerUltimaSerie(db, sesionId);
    await cargarProgreso();
  }

  function terminarSesion() {
    Alert.alert('Terminar sesión', '¿Querés terminar la sesión actual?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Terminar',
        onPress: async () => {
          if (sesionId !== null) {
            await finalizarSesion(db, sesionId);
          }
          await borrarConfig(db, CLAVE_DESCANSO_FIN);
          await borrarConfig(db, CLAVE_DESCANSO_AUMENTO);
          router.replace('/' as never);
        },
      },
    ]);
  }

  const [nombreSiguiente, setNombreSiguiente] = useState<string | null>(null);
  const [seriesSiguiente, setSeriesSiguiente] = useState<number | null>(null);
  const [repsSiguiente, setRepsSiguiente] = useState<number | null>(null);
  const [pesoSiguiente, setPesoSiguiente] = useState<number | null>(null);

  useEffect(() => {
    async function cargarSiguiente() {
      if (!progreso?.ejercicioActual || progreso.rutinaId === null) {
        setNombreSiguiente(null);
        setSeriesSiguiente(null);
        setRepsSiguiente(null);
        setPesoSiguiente(null);
        return;
      }

      const ejercicios = await obtenerEjerciciosPorRutina(db, progreso.rutinaId);
      const indiceActual = ejercicios.findIndex(
        (ejercicio) => ejercicio.id === progreso.ejercicioActual?.id
      );
      const siguiente = indiceActual >= 0 ? ejercicios[indiceActual + 1] : undefined;

      if (!siguiente) {
        setNombreSiguiente(null);
        setSeriesSiguiente(null);
        setRepsSiguiente(null);
        setPesoSiguiente(null);
        return;
      }

      const ultimosValores = await obtenerUltimosValoresEjercicio(db, siguiente.id);
      setNombreSiguiente(siguiente.nombre);
      setSeriesSiguiente(siguiente.series);
      setRepsSiguiente(ultimosValores?.reps ?? siguiente.reps);
      setPesoSiguiente(ultimosValores?.peso ?? siguiente.peso_actual);
    }

    cargarSiguiente();
  }, [db, progreso]);

  const seriesCompletadas = progreso?.seriesDelEjercicio.length ?? 0;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <View style={styles.encabezadoFila}>
          <ThemedText style={styles.rutinaNombre} numberOfLines={1} adjustsFontSizeToFit>
            {progreso?.rutinaNombre ?? 'Entrenamiento'}
          </ThemedText>

          <View style={styles.pastillaCronometro}>
            <ThemedText style={styles.iconoReloj}>◷</ThemedText>
            <ThemedText style={styles.cronometro}>{cronometro}</ThemedText>
          </View>
        </View>

        {progreso?.completada ? (
          <View style={styles.completada}>
            <ThemedText style={styles.tituloCompletada}>¡Rutina completada!</ThemedText>
          </View>
        ) : progreso?.ejercicioActual ? (
          <>
            <ThemedText
              style={styles.ejercicioNombre}
              numberOfLines={2}
              adjustsFontSizeToFit>
              {progreso.ejercicioActual.nombre}
            </ThemedText>

            <View style={styles.bloqueSerie}>
              <ThemedText style={styles.numeroSerie}>
                Serie {progreso.numeroSerieActual} de {progreso.ejercicioActual.series}
              </ThemedText>

              <View style={styles.progreso}>
                {Array.from({ length: progreso.ejercicioActual.series }).map((_, indice) => (
                  <View
                    key={indice}
                    style={[
                      styles.segmentoProgreso,
                      indice < seriesCompletadas
                        ? styles.segmentoCompletado
                        : styles.segmentoPendiente,
                    ]}
                  />
                ))}
              </View>
            </View>

            {progreso.seriesDelEjercicio.length > 0 ? (
              <View style={styles.seriesHechas}>
                {progreso.seriesDelEjercicio.map((serie) => (
                  <ThemedText key={serie.id} style={styles.lineaSerieHecha}>
                    ✓ Serie {serie.numero_serie} · {formatearPeso(serie.peso)} × {serie.reps}
                  </ThemedText>
                ))}
              </View>
            ) : null}

            <View style={styles.valores}>
              <View style={styles.filaPeso}>
                <Boton
                  texto=""
                  variante="secundario"
                  onPress={() => ajustarPeso(-PASO_PESO)}
                  disabled={pesoActual <= 0}
                  estilo={styles.botonPeso}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  icono={
                    <ThemedText style={styles.iconoPeso}>−</ThemedText>
                  }
                />

                <View style={styles.pesoContenedor}>
                  {pesoActual === 0 ? (
                    <ThemedText style={styles.pesoCorporal} numberOfLines={1}>
                      Peso corporal
                    </ThemedText>
                  ) : (
                    <View style={styles.filaPesoTexto}>
                      <ThemedText style={styles.pesoNumero} numberOfLines={1}>
                        {String(pesoActual).replace('.', ',')}
                      </ThemedText>
                      <ThemedText style={styles.unidadPeso}>kg</ThemedText>
                    </View>
                  )}
                </View>

                <Boton
                  texto=""
                  variante="secundario"
                  onPress={() => ajustarPeso(PASO_PESO)}
                  disabled={pesoActual >= 300}
                  estilo={styles.botonPeso}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  icono={<ThemedText style={styles.iconoPeso}>+</ThemedText>}
                />
              </View>

              <ThemedText style={styles.valorSecundario}>{repsActuales} repeticiones</ThemedText>

              {avisoSubida ? (
                <ThemedText style={styles.avisoSubida}>{avisoSubida}</ThemedText>
              ) : null}

              {pesoActual !== pesoPrecargado ? (
                <ThemedText style={styles.textoAntes}>
                  Antes: {formatearPeso(pesoPrecargado)}
                </ThemedText>
              ) : null}

              <Boton
                texto="Cambiar repeticiones"
                variante="secundario"
                onPress={() => setMostrarCambiarReps((valor) => !valor)}
                estilo={styles.botonCambiarReps}
                tamanoTexto={15}
              />

              {mostrarCambiarReps ? (
                <View style={styles.ajusteReps}>
                  <Boton
                    texto="−"
                    variante="secundario"
                    onPress={() => ajustarReps(-1)}
                    disabled={repsActuales <= 1}
                    estilo={styles.botonPequeno}
                    tamanoTexto={22}
                  />
                  <ThemedText style={styles.repsAjustadas}>{repsActuales} reps</ThemedText>
                  <Boton
                    texto="+"
                    variante="secundario"
                    onPress={() => ajustarReps(1)}
                    disabled={repsActuales >= 50}
                    estilo={styles.botonPequeno}
                    tamanoTexto={22}
                  />
                </View>
              ) : null}
            </View>

            <Boton
              texto="Hecho"
              variante="primario"
              disabled={guardando}
              onPress={tocarHecho}
              estilo={[styles.botonAncho, styles.botonHecho]}
              tamanoTexto={18}
              pesoTexto="600"
            />

            <View style={styles.filaDescanso}>
              <ThemedText style={styles.textoDescanso}>
                Descanso automático de 2:00
              </ThemedText>
              <Switch
                value={descansoAuto}
                onValueChange={cambiarDescansoAuto}
                trackColor={{ false: Colores.bordes, true: Colores.principal }}
                thumbColor={descansoAuto ? '#0B1F10' : Colores.textoSecundario}
                ios_backgroundColor={Colores.bordes}
              />
            </View>

            {nombreSiguiente ? (
              <ThemedText style={styles.siguiente}>
                Siguiente: {nombreSiguiente} · {seriesSiguiente} × {repsSiguiente} ·{' '}
                {pesoSiguiente === 0 ? 'peso corporal' : `${String(pesoSiguiente).replace('.', ',')} kg`}
              </ThemedText>
            ) : null}

            {progreso.totalSeriesRegistradas > 0 ? (
              <Boton
                texto="Deshacer última serie"
                variante="secundario"
                onPress={deshacer}
                estilo={[styles.botonAncho, styles.botonDeshacer]}
                tamanoTexto={15}
                icono={<ThemedText style={styles.iconoDeshacer}>↶</ThemedText>}
              />
            ) : null}
          </>
        ) : null}

        <Boton
          texto="Terminar sesión"
          variante="secundario"
          onPress={terminarSesion}
          estilo={[styles.botonAncho, styles.botonTerminar]}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  encabezadoFila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    maxWidth: '100%',
  },
  rutinaNombre: {
    flexShrink: 1,
    color: Colores.textoSecundario,
    fontSize: 13,
  },
  pastillaCronometro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colores.tarjetas,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  iconoReloj: {
    color: Colores.textoSecundario,
    fontSize: 16,
    lineHeight: 18,
  },
  cronometro: {
    color: Colores.texto,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  ejercicioNombre: {
    color: Colores.texto,
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 30,
    maxWidth: '100%',
  },
  bloqueSerie: {
    gap: 8,
  },
  numeroSerie: {
    color: Colores.textoSecundario,
    fontSize: 15,
  },
  progreso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  segmentoProgreso: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  segmentoCompletado: {
    backgroundColor: Colores.principal,
  },
  segmentoPendiente: {
    backgroundColor: Colores.bordes,
  },
  seriesHechas: {
    backgroundColor: Colores.tarjetas,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  lineaSerieHecha: {
    color: Colores.textoSecundario,
    fontSize: 14,
  },
  valores: {
    backgroundColor: Colores.tarjetas,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    maxWidth: '100%',
  },
  filaPeso: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    maxWidth: '100%',
  },
  botonPeso: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 0,
    marginHorizontal: 0,
  },
  iconoPeso: {
    color: Colores.texto,
    fontSize: 22,
    lineHeight: 22,
    fontWeight: '600',
  },
  pesoContenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filaPesoTexto: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  pesoNumero: {
    color: Colores.texto,
    fontSize: 40,
    fontWeight: '600',
    lineHeight: 44,
    flexShrink: 0,
  },
  unidadPeso: {
    color: Colores.textoSecundario,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    marginLeft: 6,
    flexShrink: 0,
  },
  pesoCorporal: {
    color: Colores.texto,
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
    textAlign: 'center',
    maxWidth: '100%',
  },
  valorSecundario: {
    color: Colores.textoSecundario,
    fontSize: 16,
    textAlign: 'center',
  },
  textoAntes: {
    color: Colores.textoSecundario,
    fontSize: 12,
    textAlign: 'center',
  },
  avisoSubida: {
    color: Colores.principal,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  filaDescanso: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 4,
  },
  textoDescanso: {
    flexShrink: 1,
    color: Colores.texto,
    fontSize: 14,
  },
  botonCambiarReps: {
    width: '100%',
    alignSelf: 'stretch',
  },
  ajusteReps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  botonPequeno: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 0,
  },
  repsAjustadas: {
    color: Colores.texto,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  botonAncho: {
    width: '100%',
    alignSelf: 'stretch',
    marginHorizontal: 0,
  },
  botonHecho: {
    height: 64,
    minHeight: 64,
    borderRadius: 16,
  },
  botonDeshacer: {
    height: 48,
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 0,
  },
  iconoDeshacer: {
    color: Colores.texto,
    fontSize: 20,
    lineHeight: 20,
  },
  siguiente: {
    color: Colores.textoSecundario,
    fontSize: 13,
    textAlign: 'center',
  },
  completada: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  tituloCompletada: {
    color: Colores.principal,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  botonTerminar: {
    height: 48,
    minHeight: 48,
    borderRadius: 14,
    marginTop: 4,
  },
});
