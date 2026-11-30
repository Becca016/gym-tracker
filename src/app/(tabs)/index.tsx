import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Boton } from '@/components/boton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import {
  borrarConfig,
  CLAVE_DESCANSO_AUMENTO,
  CLAVE_DESCANSO_FIN,
} from '@/db/config';
import {
  obtenerRutinaSugerida,
  obtenerRutinasConCantidadEjercicios,
  type RutinaResumen,
} from '@/db/rutinas';
import {
  finalizarSesion,
  iniciarSesion,
  obtenerSesionAbierta,
  obtenerUltimasSesionesTerminadas,
  type SesionConRutina,
} from '@/db/sesiones';

function formatearCronometro(milisegundos: number): string {
  const totalSegundos = Math.max(0, Math.floor(milisegundos / 1000));
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;

  const dosDigitos = (valor: number) => String(valor).padStart(2, '0');
  return `${dosDigitos(horas)}:${dosDigitos(minutos)}:${dosDigitos(segundos)}`;
}

function formatearDuracion(milisegundos: number): string {
  const totalMinutos = Math.max(0, Math.floor(milisegundos / 60000));
  const horas = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;

  if (horas > 0) {
    return `${horas}h ${String(minutos).padStart(2, '0')}m`;
  }

  return `${minutos}m`;
}

function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR');
}

function formatearHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HoyScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [sesionAbierta, setSesionAbierta] = useState<SesionConRutina | null>(null);
  const [ultimasSesiones, setUltimasSesiones] = useState<SesionConRutina[]>([]);
  const [rutinasDisponibles, setRutinasDisponibles] = useState<RutinaResumen[]>([]);
  const [rutinaSeleccionada, setRutinaSeleccionada] = useState<RutinaResumen | null>(null);
  const seleccionManualRef = useRef(false);
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const [ahora, setAhora] = useState(Date.now());

  const cargarDatos = useCallback(async () => {
    const [abierta, terminadas, rutinas, sugerida] = await Promise.all([
      obtenerSesionAbierta(db),
      obtenerUltimasSesionesTerminadas(db, 5),
      obtenerRutinasConCantidadEjercicios(db),
      obtenerRutinaSugerida(db),
    ]);

    setSesionAbierta(abierta);
    setUltimasSesiones(terminadas);
    setRutinasDisponibles(rutinas);

    if (!abierta) {
      setRutinaSeleccionada((actual) => {
        if (seleccionManualRef.current && actual) {
          const rutinaActualizada = rutinas.find((r) => r.id === actual.id);
          if (rutinaActualizada) {
            return rutinaActualizada;
          }
        }

        seleccionManualRef.current = false;
        return sugerida;
      });

      if (!seleccionManualRef.current) {
        setMostrarSelector(false);
      }
    } else {
      setMostrarSelector(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      cargarDatos();
    }, [cargarDatos])
  );

  useEffect(() => {
    if (!sesionAbierta) {
      setAhora(Date.now());
      return;
    }

    setAhora(Date.now());
    const intervalo = setInterval(() => {
      setAhora(Date.now());
    }, 1000);

    return () => clearInterval(intervalo);
  }, [sesionAbierta]);

  const cronometro = sesionAbierta
    ? formatearCronometro(ahora - Date.parse(sesionAbierta.inicio))
    : '00:00:00';

  async function manejarBotonSesion() {
    if (sesionAbierta) {
      await finalizarSesion(db, sesionAbierta.id);
      await borrarConfig(db, CLAVE_DESCANSO_FIN);
      await borrarConfig(db, CLAVE_DESCANSO_AUMENTO);
      seleccionManualRef.current = false;
      setRutinaSeleccionada(null);
      await cargarDatos();
      return;
    }

    const sesionCreada = await iniciarSesion(db, rutinaSeleccionada?.id ?? null);
    await cargarDatos();

    if (rutinaSeleccionada && rutinaSeleccionada.cantidadEjercicios > 0) {
      router.push('/entrenando');
    } else if (sesionCreada.rutina_id !== null) {
      router.push('/entrenando');
    }
  }

  function manejarSeleccionRutina(rutina: RutinaResumen) {
    setRutinaSeleccionada(rutina);
    seleccionManualRef.current = true;
    setMostrarSelector(false);
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <ThemedText type="subtitle" style={styles.estado}>
          {sesionAbierta ? 'Entrenando...' : 'Fuera del gym'}
        </ThemedText>

        {sesionAbierta ? (
          <ThemedText style={styles.rutinaEnCurso} themeColor="textSecondary">
            {sesionAbierta.nombre_rutina ?? 'Sin rutina'}
          </ThemedText>
        ) : null}

        <ThemedText style={styles.cronometro}>{cronometro}</ThemedText>

        {!sesionAbierta ? (
          <View style={styles.tarjetaRutina}>
            <View style={styles.tarjetaRutinaEncabezado}>
              <ThemedText type="default" style={styles.tarjetaTitulo}>
                Rutina de hoy
              </ThemedText>
              {rutinasDisponibles.length > 0 ? (
                <Pressable
                  style={styles.botonCambiar}
                  onPress={() => setMostrarSelector((valor) => !valor)}>
                  <ThemedText style={styles.botonCambiarTexto}>Cambiar</ThemedText>
                </Pressable>
              ) : null}
            </View>

            <ThemedText type="default">
              {rutinaSeleccionada
                ? `${rutinaSeleccionada.nombre} · ${rutinaSeleccionada.cantidadEjercicios} ejercicios`
                : 'Sin rutinas todavía'}
            </ThemedText>

            {mostrarSelector ? (
              <View style={styles.selector}>
                {rutinasDisponibles.map((rutina) => {
                  const seleccionada = rutina.id === rutinaSeleccionada?.id;
                  return (
                    <Pressable
                      key={rutina.id}
                      style={[styles.opcionRutina, seleccionada && styles.opcionRutinaSeleccionada]}
                      onPress={() => manejarSeleccionRutina(rutina)}>
                      <ThemedText style={seleccionada ? styles.opcionTextoSeleccionada : undefined}>
                        {rutina.nombre} · {rutina.cantidadEjercicios} ejercicios
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        {sesionAbierta && sesionAbierta.rutina_id !== null ? (
          <Boton
            texto="Ir al entrenamiento"
            variante="primario"
            onPress={() => router.push('/entrenando')}
            estilo={styles.boton}
            tamanoTexto={18}
            pesoTexto="600"
          />
        ) : null}

        <Boton
          texto={sesionAbierta ? 'Salir del gym' : 'Entrar al gym'}
          variante={sesionAbierta ? 'secundario' : 'primario'}
          onPress={manejarBotonSesion}
          estilo={styles.boton}
          tamanoTexto={18}
          pesoTexto="600"
        />

        <View style={styles.historial}>
          <ThemedText type="default" style={styles.historialTitulo}>
            Últimas sesiones
          </ThemedText>

          {ultimasSesiones.length === 0 ? (
            <ThemedText themeColor="textSecondary">Todavía no hay sesiones</ThemedText>
          ) : (
            ultimasSesiones.map((sesion) => {
              const fin = sesion.fin ?? sesion.inicio;
              const duracion = formatearDuracion(Date.parse(fin) - Date.parse(sesion.inicio));

              return (
                <View key={sesion.id} style={styles.tarjeta}>
                  <ThemedText type="default" style={styles.tarjetaFecha}>
                    {formatearFecha(sesion.inicio)}
                  </ThemedText>
                  <ThemedText themeColor="textSecondary">
                    {sesion.nombre_rutina ?? 'Sin rutina'}
                  </ThemedText>
                  <ThemedText themeColor="textSecondary">
                    {formatearHora(sesion.inicio)} - {formatearHora(fin)} · {duracion}
                  </ThemedText>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contenido: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.four,
    gap: Spacing.four,
  },
  estado: {
    textAlign: 'center',
  },
  rutinaEnCurso: {
    textAlign: 'center',
    marginTop: -Spacing.two,
  },
  cronometro: {
    fontSize: 56,
    lineHeight: 64,
    fontWeight: '700',
    textAlign: 'center',
    color: Colores.texto,
  },
  tarjetaRutina: {
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  tarjetaRutinaEncabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  tarjetaTitulo: {
    fontWeight: '700',
  },
  botonCambiar: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  botonCambiarTexto: {
    color: Colores.principal,
    fontWeight: '700',
  },
  selector: {
    gap: Spacing.two,
  },
  opcionRutina: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: Colores.bordes,
    backgroundColor: Colores.fondo,
  },
  opcionRutinaSeleccionada: {
    borderColor: Colores.principal,
  },
  opcionTextoSeleccionada: {
    color: Colores.principal,
  },
  boton: {
    minHeight: 56,
    borderRadius: 16,
  },
  historial: {
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  historialTitulo: {
    color: Colores.texto,
    fontWeight: '700',
  },
  tarjeta: {
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.one,
  },
  tarjetaFecha: {
    fontWeight: '700',
  },
});
