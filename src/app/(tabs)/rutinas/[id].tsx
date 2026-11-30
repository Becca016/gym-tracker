import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { obtenerEjerciciosPorRutina, type Ejercicio } from '@/db/ejercicios';
import { eliminarRutina, obtenerRutinaPorId, type RutinaResumen } from '@/db/rutinas';

function formatearPeso(peso: number): string {
  return peso === 0 ? 'peso corporal' : `${peso} kg`;
}

export default function RutinaDetalleScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const rutinaId = Number(id);

  const [rutina, setRutina] = useState<RutinaResumen | null>(null);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function cargarDetalle() {
        if (Number.isNaN(rutinaId)) {
          return;
        }

        const [rutinaObtenida, ejerciciosObtenidos] = await Promise.all([
          obtenerRutinaPorId(db, rutinaId),
          obtenerEjerciciosPorRutina(db, rutinaId),
        ]);

        setRutina(rutinaObtenida);
        setEjercicios(ejerciciosObtenidos);
      }

      cargarDetalle();
    }, [db, rutinaId])
  );

  function confirmarEliminarRutina() {
    Alert.alert(
      'Eliminar rutina',
      '¿Eliminar esta rutina y sus ejercicios? Las sesiones pasadas se conservarán sin rutina.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await eliminarRutina(db, rutinaId);
            router.replace('/rutinas');
          },
        },
      ]
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Pressable
          style={styles.botonVolver}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/rutinas');
            }
          }}>
          <ThemedText style={styles.botonVolverTexto}>Volver</ThemedText>
        </Pressable>

        <ThemedText type="title" style={styles.titulo}>
          {rutina?.nombre ?? 'Rutina'}
        </ThemedText>

        <Pressable
          style={({ pressed }) => [styles.botonSecundario, pressed && styles.botonPresionado]}
          onPress={() => router.push(`/rutinas/nueva?rutinaId=${rutinaId}`)}>
          <ThemedText style={styles.botonSecundarioTexto}>Editar nombre</ThemedText>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.botonAgregar, pressed && styles.botonPresionado]}
          onPress={() => router.push(`/rutinas/agregar-ejercicio?rutinaId=${rutinaId}`)}>
          <ThemedText style={styles.botonAgregarTexto}>+ Agregar ejercicio</ThemedText>
        </Pressable>

        {ejercicios.length === 0 ? (
          <ThemedText themeColor="textSecondary">
            Esta rutina todavía no tiene ejercicios
          </ThemedText>
        ) : (
          <View style={styles.lista}>
            {ejercicios.map((ejercicio) => (
              <Pressable
                key={ejercicio.id}
                style={({ pressed }) => [styles.tarjeta, pressed && styles.botonPresionado]}
                onPress={() =>
                  router.push(
                    `/rutinas/agregar-ejercicio?rutinaId=${rutinaId}&ejercicioId=${ejercicio.id}`
                  )
                }>
                <ThemedText type="default" style={styles.nombreEjercicio}>
                  {ejercicio.nombre}
                </ThemedText>
                <ThemedText themeColor="textSecondary">
                  {ejercicio.series} series × {ejercicio.reps} reps · {formatearPeso(ejercicio.peso_actual)}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        )}

        <Pressable
          style={({ pressed }) => [styles.botonEliminarRutina, pressed && styles.botonPresionado]}
          onPress={confirmarEliminarRutina}>
          <ThemedText style={styles.botonEliminarRutinaTexto}>Eliminar rutina</ThemedText>
        </Pressable>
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
  botonVolver: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
  },
  botonVolverTexto: {
    color: Colores.principal,
    fontWeight: '700',
  },
  botonSecundario: {
    minHeight: 48,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderWidth: 1,
    borderColor: Colores.bordes,
    backgroundColor: 'transparent',
  },
  botonSecundarioTexto: {
    color: Colores.texto,
    fontWeight: '700',
    fontSize: 16,
  },
  botonAgregar: {
    backgroundColor: Colores.principal,
    minHeight: 48,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  botonAgregarTexto: {
    color: Colores.fondo,
    fontWeight: '700',
    fontSize: 16,
  },
  botonPresionado: {
    opacity: 0.85,
  },
  titulo: {
    color: Colores.texto,
  },
  lista: {
    gap: Spacing.three,
  },
  tarjeta: {
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.one,
  },
  nombreEjercicio: {
    fontWeight: '700',
  },
  botonEliminarRutina: {
    minHeight: 48,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    backgroundColor: 'transparent',
    marginTop: Spacing.four,
  },
  botonEliminarRutinaTexto: {
    color: '#FF6B6B',
    fontSize: 16,
    fontWeight: '700',
  },
});
