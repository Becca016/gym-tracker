import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Vibration, View } from 'react-native';

import { Boton } from '@/components/boton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import {
  borrarConfig,
  CLAVE_DESCANSO_AUMENTO,
  CLAVE_DESCANSO_FIN,
  guardarConfig,
  obtenerConfig,
} from '@/db/config';
import {
  obtenerInfoUltimaSerie,
  obtenerPesoProximaSerie,
  obtenerResumenRutinaSesion,
  type EjercicioResumen,
  type UltimaSerieInfo,
} from '@/db/descanso';
import { obtenerSesionAbierta } from '@/db/sesiones';

const DESCANSO_MS = 120_000;
const PASO_AJUSTE_MS = 30_000;

function formatearPeso(peso: number): string {
  if (peso === 0) return 'peso corporal';
  return `${String(peso).replace('.', ',')} kg`;
}

function formatearTiempo(milisegundos: number): string {
  const totalSegundos = Math.max(0, Math.ceil(milisegundos / 1000));
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return `${minutos}:${String(segundos).padStart(2, '0')}`;
}

export default function DescansoScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [finIso, setFinIso] = useState<string | null>(null);
  const [ahora, setAhora] = useState(Date.now());
  const [infoUltima, setInfoUltima] = useState<UltimaSerieInfo | null>(null);
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[]>([]);
  const [indiceEnCurso, setIndiceEnCurso] = useState(-1);
  const [pesoBase, setPesoBase] = useState(0);
  const [aumento, setAumento] = useState(0);
  const navegandoRef = useRef(false);

  const finalizarDescanso = useCallback(
    async (vibrar: boolean) => {
      if (navegandoRef.current) {
        return;
      }

      navegandoRef.current = true;
      await borrarConfig(db, CLAVE_DESCANSO_FIN);

      if (vibrar) {
        Vibration.vibrate([0, 400, 200, 400]);
      }

      router.replace('/entrenando');
    },
    [db, router]
  );

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      navegandoRef.current = false;

      async function cargar() {
        const sesion = await obtenerSesionAbierta(db);
        const finGuardado = await obtenerConfig(db, CLAVE_DESCANSO_FIN);

        if (!sesion || !finGuardado) {
          await borrarConfig(db, CLAVE_DESCANSO_FIN);
          if (activo) {
            router.replace('/' as never);
          }
          return;
        }

        const finMs = Date.parse(finGuardado);
        if (Number.isNaN(finMs) || finMs <= Date.now()) {
          await borrarConfig(db, CLAVE_DESCANSO_FIN);
          if (activo) {
            router.replace('/' as never);
          }
          return;
        }

        const [info, resumen, peso, aumentoGuardado] = await Promise.all([
          obtenerInfoUltimaSerie(db, sesion.id),
          obtenerResumenRutinaSesion(db, sesion.id),
          obtenerPesoProximaSerie(db, sesion.id),
          obtenerConfig(db, CLAVE_DESCANSO_AUMENTO),
        ]);

        if (!activo) {
          return;
        }

        const aumentoNumerico = Number(aumentoGuardado ?? '0');
        setFinIso(finGuardado);
        setInfoUltima(info);
        setEjercicios(resumen.ejercicios);
        setIndiceEnCurso(resumen.indiceEnCurso);
        setPesoBase(peso);
        setAumento(
          Number.isFinite(aumentoNumerico) &&
            (aumentoNumerico === 2.5 || aumentoNumerico === 5)
            ? aumentoNumerico
            : 0
        );
      }

      void cargar();
      return () => {
        activo = false;
      };
    }, [db, router])
  );

  useEffect(() => {
    if (!finIso) {
      return;
    }

    setAhora(Date.now());
    const intervalo = setInterval(() => {
      const momento = Date.now();
      setAhora(momento);
      if (Date.parse(finIso) - momento <= 0) {
        void finalizarDescanso(true);
      }
    }, 250);

    return () => clearInterval(intervalo);
  }, [finIso, finalizarDescanso]);

  async function ajustarTiempo(delta: number) {
    const guardado = await obtenerConfig(db, CLAVE_DESCANSO_FIN);
    if (!guardado) {
      return;
    }

    const finMs = Date.parse(guardado);
    if (Number.isNaN(finMs)) {
      return;
    }

    const nuevoFinMs = Math.max(Date.now(), finMs + delta);
    const nuevoFin = new Date(nuevoFinMs).toISOString();
    await guardarConfig(db, CLAVE_DESCANSO_FIN, nuevoFin);
    setFinIso(nuevoFin);
    setAhora(Date.now());
  }

  async function elegirAumento(valor: number) {
    const nuevoValor = aumento === valor ? 0 : valor;
    setAumento(nuevoValor);
    await guardarConfig(db, CLAVE_DESCANSO_AUMENTO, String(nuevoValor));
  }

  const restanteMs = finIso ? Math.max(0, Date.parse(finIso) - ahora) : 0;
  const porcentajeRestante = Math.max(0, Math.min(100, (restanteMs / DESCANSO_MS) * 100));
  const pesoProxima = Math.min(300, +(pesoBase + aumento).toFixed(1));

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contenido}>
        {infoUltima ? (
          <ThemedText style={styles.textoInfo}>
            Terminaste la serie {infoUltima.numeroSerie} de {infoUltima.series} ·{' '}
            {infoUltima.nombre}
          </ThemedText>
        ) : null}

        <ThemedText style={styles.titulo}>Descansando</ThemedText>

        <View style={styles.bloqueTiempo}>
          <ThemedText style={styles.tiempo}>{formatearTiempo(restanteMs)}</ThemedText>
          <ThemedText style={styles.deTiempo}>de 2:00</ThemedText>
        </View>

        <View style={styles.barraFondo}>
          <View style={[styles.barraRelleno, { width: `${porcentajeRestante}%` }]} />
        </View>

        <View style={styles.filaAjustes}>
          <Boton
            texto="− 30 s"
            variante="secundario"
            onPress={() => void ajustarTiempo(-PASO_AJUSTE_MS)}
            estilo={styles.botonAjuste}
            tamanoTexto={15}
          />
          <Boton
            texto="+ 30 s"
            variante="secundario"
            onPress={() => void ajustarTiempo(PASO_AJUSTE_MS)}
            estilo={styles.botonAjuste}
            tamanoTexto={15}
          />
        </View>

        <View style={styles.tarjeta}>
          <View style={styles.filaTarjeta}>
            <ThemedText style={styles.pregunta}>
              ¿Subís peso en la próxima serie?
            </ThemedText>
            <ThemedText style={styles.proxima}>Próxima: {formatearPeso(pesoProxima)}</ThemedText>
          </View>

          <View style={styles.filaAumentos}>
            <Boton
              texto="+2,5 kg"
              variante="secundario"
              onPress={() => void elegirAumento(2.5)}
              estilo={[styles.botonAumento, aumento === 2.5 && styles.botonAumentoSeleccionado]}
              tamanoTexto={16}
            />
            <Boton
              texto="+5 kg"
              variante="secundario"
              onPress={() => void elegirAumento(5)}
              estilo={[styles.botonAumento, aumento === 5 && styles.botonAumentoSeleccionado]}
              tamanoTexto={16}
            />
          </View>
        </View>

        <Boton
          texto="Saltar descanso"
          variante="primario"
          onPress={() => void finalizarDescanso(false)}
          estilo={styles.botonSaltar}
          tamanoTexto={16}
        />

        <ThemedText style={styles.tituloRutina}>Tu rutina</ThemedText>

        {ejercicios.map((ejercicio, indice) => {
          const enCurso = indice === indiceEnCurso;
          const estado = enCurso
            ? `En curso · ${ejercicio.seriesRegistradas} de ${ejercicio.series} series`
            : indice === indiceEnCurso + 1
              ? 'Siguiente'
              : 'Pendiente';

          return (
            <View
              key={ejercicio.id}
              style={[styles.tarjetaEjercicio, enCurso && styles.tarjetaEjercicioEnCurso]}>
              <ThemedText style={styles.nombreEjercicio}>{ejercicio.nombre}</ThemedText>
              <ThemedText style={[styles.estadoEjercicio, enCurso && styles.estadoEnCurso]}>
                {estado}
              </ThemedText>
            </View>
          );
        })}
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
    paddingBottom: 24,
    gap: 12,
  },
  textoInfo: {
    color: Colores.textoSecundario,
    fontSize: 12,
  },
  titulo: {
    color: Colores.texto,
    fontSize: 28,
    fontWeight: '600',
  },
  bloqueTiempo: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  tiempo: {
    color: Colores.texto,
    fontSize: 56,
    lineHeight: 68,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  deTiempo: {
    color: Colores.textoSecundario,
    fontSize: 13,
    textAlign: 'center',
  },
  barraFondo: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#232733',
    overflow: 'hidden',
    width: '100%',
  },
  barraRelleno: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colores.principal,
  },
  filaAjustes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  botonAjuste: {
    flex: 1,
    maxWidth: 160,
    height: 48,
    minHeight: 48,
  },
  tarjeta: {
    backgroundColor: Colores.tarjetas,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    width: '100%',
  },
  filaTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  pregunta: {
    flexShrink: 1,
    color: Colores.texto,
    fontSize: 15,
    fontWeight: '600',
  },
  proxima: {
    color: Colores.principal,
    fontSize: 14,
    fontWeight: '600',
  },
  filaAumentos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  botonAumento: {
    flex: 1,
    height: 52,
    minHeight: 52,
  },
  botonAumentoSeleccionado: {
    borderWidth: 2,
    borderColor: Colores.principal,
    backgroundColor: '#1E2A22',
  },
  botonSaltar: {
    width: '100%',
    height: 56,
    minHeight: 56,
  },
  tituloRutina: {
    color: Colores.texto,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 4,
  },
  tarjetaEjercicio: {
    backgroundColor: Colores.tarjetas,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colores.bordes,
    padding: 12,
    gap: 4,
  },
  tarjetaEjercicioEnCurso: {
    borderWidth: 2,
    borderColor: Colores.principal,
  },
  nombreEjercicio: {
    color: Colores.texto,
    fontSize: 15,
    fontWeight: '600',
  },
  estadoEjercicio: {
    color: Colores.textoSecundario,
    fontSize: 12,
  },
  estadoEnCurso: {
    color: Colores.principal,
  },
});
