import { useEffect, useState } from 'react';
import {
  Alert,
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
  actualizarEjercicio,
  crearEjercicio,
  eliminarEjercicio,
  obtenerEjercicioPorId,
  obtenerMayorOrdenEjercicio,
} from '@/db/ejercicios';

type SelectorNumeroProps = {
  etiqueta: string;
  valor: number;
  minimo: number;
  maximo: number;
  paso: number;
  onChange: (valor: number) => void;
  formatearValor?: (valor: number) => string;
};

function SelectorNumero({
  etiqueta,
  valor,
  minimo,
  maximo,
  paso,
  onChange,
  formatearValor,
}: SelectorNumeroProps) {
  function disminuir() {
    const siguiente = Math.max(minimo, +(valor - paso).toFixed(1));
    onChange(siguiente);
  }

  function aumentar() {
    const siguiente = Math.min(maximo, +(valor + paso).toFixed(1));
    onChange(siguiente);
  }

  const textoValor = formatearValor ? formatearValor(valor) : String(valor);

  return (
    <View style={styles.campo}>
      <ThemedText style={styles.etiqueta}>{etiqueta}</ThemedText>
      <View style={styles.selector}>
        <Pressable
          style={({ pressed }) => [styles.botonSelector, pressed && styles.botonPresionado]}
          onPress={disminuir}>
          <ThemedText style={styles.botonSelectorTexto}>−</ThemedText>
        </Pressable>

        <View style={styles.valorSelector}>
          <ThemedText style={styles.valorSelectorTexto}>{textoValor}</ThemedText>
        </View>

        <Pressable
          style={({ pressed }) => [styles.botonSelector, pressed && styles.botonPresionado]}
          onPress={aumentar}>
          <ThemedText style={styles.botonSelectorTexto}>+</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

export default function EjercicioFormularioScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { rutinaId, ejercicioId } = useLocalSearchParams<{
    rutinaId: string;
    ejercicioId?: string;
  }>();

  const rutinaIdNumero = Number(rutinaId);
  const ejercicioIdNumero = ejercicioId ? Number(ejercicioId) : null;
  const esEdicion = ejercicioIdNumero !== null && !Number.isNaN(ejercicioIdNumero);

  const [nombre, setNombre] = useState('');
  const [series, setSeries] = useState(3);
  const [reps, setReps] = useState(10);
  const [peso, setPeso] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    async function cargarEjercicio() {
      if (!esEdicion || ejercicioIdNumero === null) {
        return;
      }

      const ejercicio = await obtenerEjercicioPorId(db, ejercicioIdNumero);
      if (ejercicio) {
        setNombre(ejercicio.nombre);
        setSeries(ejercicio.series);
        setReps(ejercicio.reps);
        setPeso(ejercicio.peso_actual);
      }
    }

    cargarEjercicio();
  }, [db, esEdicion, ejercicioIdNumero]);

  async function guardarEjercicio() {
    Keyboard.dismiss();
    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      setError('El nombre del ejercicio no puede estar vacío.');
      return;
    }

    if (Number.isNaN(rutinaIdNumero)) {
      setError('No se pudo identificar la rutina.');
      return;
    }

    setError('');

    if (esEdicion && ejercicioIdNumero !== null) {
      await actualizarEjercicio(db, ejercicioIdNumero, {
        nombre: nombreLimpio,
        series,
        reps,
        pesoActual: peso,
      });
      router.back();
      return;
    }

    const mayorOrden = await obtenerMayorOrdenEjercicio(db, rutinaIdNumero);
    await crearEjercicio(db, {
      rutinaId: rutinaIdNumero,
      nombre: nombreLimpio,
      series,
      reps,
      pesoActual: peso,
      orden: mayorOrden + 1,
    });

    router.back();
  }

  function confirmarEliminarEjercicio() {
    if (!esEdicion || ejercicioIdNumero === null) {
      return;
    }

    Alert.alert(
      'Eliminar ejercicio',
      '¿Eliminar este ejercicio? También se borrará su historial de series.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await eliminarEjercicio(db, ejercicioIdNumero);
            router.back();
          },
        },
      ]
    );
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
            {esEdicion ? 'Editar ejercicio' : 'Agregar ejercicio'}
          </ThemedText>

          <View style={styles.campo}>
            <ThemedText style={styles.etiqueta}>Nombre del ejercicio</ThemedText>
            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                if (error) setError('');
              }}
              placeholder="Ej: Press banca"
              placeholderTextColor={Colores.textoSecundario}
              selectionColor={Colores.principal}
            />
            {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
          </View>

          <SelectorNumero
            etiqueta="Series"
            valor={series}
            minimo={1}
            maximo={10}
            paso={1}
            onChange={setSeries}
          />

          <SelectorNumero
            etiqueta="Repeticiones"
            valor={reps}
            minimo={1}
            maximo={50}
            paso={1}
            onChange={setReps}
          />

          <SelectorNumero
            etiqueta="Peso (kg)"
            valor={peso}
            minimo={0}
            maximo={300}
            paso={2.5}
            onChange={setPeso}
            formatearValor={(valor) => (valor === 0 ? 'peso corporal' : String(valor))}
          />

          <Pressable
            style={({ pressed }) => [styles.botonGuardar, pressed && styles.botonPresionado]}
            onPress={guardarEjercicio}>
            <ThemedText style={styles.botonGuardarTexto}>Guardar</ThemedText>
          </Pressable>

          {esEdicion ? (
            <Pressable
              style={({ pressed }) => [styles.botonEliminar, pressed && styles.botonPresionado]}
              onPress={confirmarEliminarEjercicio}>
              <ThemedText style={styles.botonEliminarTexto}>Eliminar ejercicio</ThemedText>
            </Pressable>
          ) : null}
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
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  botonSelector: {
    minHeight: 44,
    minWidth: 44,
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonSelectorTexto: {
    color: Colores.texto,
    fontSize: 20,
    fontWeight: '700',
  },
  valorSelector: {
    flex: 1,
    minHeight: 44,
    backgroundColor: Colores.tarjetas,
    borderColor: Colores.bordes,
    borderWidth: 1,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  valorSelectorTexto: {
    color: Colores.texto,
    fontSize: 16,
    fontWeight: '600',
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
  botonEliminar: {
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
  botonEliminarTexto: {
    color: '#FF6B6B',
    fontSize: 16,
    fontWeight: '700',
  },
  botonPresionado: {
    opacity: 0.85,
  },
});
