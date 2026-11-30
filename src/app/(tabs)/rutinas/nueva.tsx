import { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colores } from '@/constants/colors';
import { Spacing } from '@/constants/theme';
import {
  actualizarRutina,
  crearRutina,
  existeRutinaConNombre,
  obtenerRutinaPorId,
} from '@/db/rutinas';

export default function RutinaFormularioScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { rutinaId } = useLocalSearchParams<{ rutinaId?: string }>();
  const rutinaIdNumero = rutinaId ? Number(rutinaId) : null;
  const esEdicion = rutinaIdNumero !== null && !Number.isNaN(rutinaIdNumero);

  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarRutina() {
      if (!esEdicion || rutinaIdNumero === null) {
        return;
      }

      const rutina = await obtenerRutinaPorId(db, rutinaIdNumero);
      if (rutina) {
        setNombre(rutina.nombre);
      }
    }

    cargarRutina();
  }, [db, esEdicion, rutinaIdNumero]);

  async function guardarRutina() {
    Keyboard.dismiss();
    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      setError('El nombre no puede estar vacío.');
      return;
    }

    const yaExiste = await existeRutinaConNombre(
      db,
      nombreLimpio,
      esEdicion && rutinaIdNumero !== null ? rutinaIdNumero : undefined
    );
    if (yaExiste) {
      setError('Ya existe una rutina con ese nombre.');
      return;
    }

    setError('');

    if (esEdicion && rutinaIdNumero !== null) {
      await actualizarRutina(db, rutinaIdNumero, nombreLimpio);
      router.back();
      return;
    }

    const nuevoId = await crearRutina(db, nombreLimpio);
    router.replace(`/rutinas/${nuevoId}`);
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Pressable
            style={styles.botonVolver}
            onPress={() => {
              Keyboard.dismiss();
              router.back();
            }}>
            <ThemedText style={styles.botonVolverTexto}>Volver</ThemedText>
          </Pressable>

          <ThemedText type="subtitle" style={styles.titulo}>
            {esEdicion ? 'Editar nombre' : 'Nueva rutina'}
          </ThemedText>

          <View style={styles.campo}>
            <ThemedText style={styles.etiqueta}>Nombre de la rutina</ThemedText>
            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                if (error) setError('');
              }}
              placeholder="Ej: Piernas"
              placeholderTextColor={Colores.textoSecundario}
              selectionColor={Colores.principal}
            />
            {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
          </View>

          <Pressable
            style={({ pressed }) => [styles.botonGuardar, pressed && styles.botonPresionado]}
            onPress={guardarRutina}>
            <ThemedText style={styles.botonGuardarTexto}>Guardar</ThemedText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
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
  titulo: {
    color: Colores.texto,
  },
  campo: {
    gap: Spacing.two,
  },
  etiqueta: {
    color: Colores.texto,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    color: Colores.texto,
    fontSize: 16,
    minHeight: 48,
  },
  error: {
    color: '#FF6B6B',
    fontSize: 14,
  },
  botonGuardar: {
    backgroundColor: Colores.principal,
    minHeight: 56,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  botonGuardarTexto: {
    color: Colores.fondo,
    fontSize: 18,
    fontWeight: '700',
  },
  botonPresionado: {
    opacity: 0.85,
  },
});
