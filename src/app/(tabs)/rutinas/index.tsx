import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import { obtenerRutinasConCantidadEjercicios, type RutinaResumen } from '@/db/rutinas';

export default function RutinasScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [rutinas, setRutinas] = useState<RutinaResumen[]>([]);

  useFocusEffect(
    useCallback(() => {
      async function cargarRutinas() {
        const datos = await obtenerRutinasConCantidadEjercicios(db);
        setRutinas(datos);
      }

      cargarRutinas();
    }, [db])
  );

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle" style={styles.titulo}>
        Rutinas
      </ThemedText>

      <Pressable
        style={({ pressed }) => [styles.botonNueva, pressed && styles.botonPresionado]}
        onPress={() => router.push('/rutinas/nueva')}>
        <ThemedText style={styles.botonNuevaTexto}>+ Nueva rutina</ThemedText>
      </Pressable>

      <FlatList
        data={rutinas}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <ThemedText themeColor="textSecondary">Todavía no tenés rutinas</ThemedText>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.tarjeta, pressed && styles.tarjetaPresionada]}
            onPress={() => router.push(`/rutinas/${item.id}`)}>
            <ThemedText type="default">
              {item.nombre} · {item.cantidadEjercicios} ejercicios
            </ThemedText>
          </Pressable>
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.six,
  },
  titulo: {
    marginBottom: Spacing.four,
  },
  botonNueva: {
    backgroundColor: Colores.principal,
    minHeight: 48,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.four,
  },
  botonNuevaTexto: {
    color: Colores.fondo,
    fontWeight: '700',
    fontSize: 16,
  },
  botonPresionado: {
    opacity: 0.85,
  },
  lista: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
  tarjeta: {
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.four,
    minHeight: 56,
    justifyContent: 'center',
  },
  tarjetaPresionada: {
    opacity: 0.85,
  },
});
