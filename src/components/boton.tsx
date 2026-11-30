import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

type BotonPressableProps = Omit<PressableProps, 'style' | 'children'>;

import { ThemedText } from '@/components/themed-text';
import { Colores } from '@/constants/colors';

export type VarianteBoton = 'primario' | 'secundario' | 'peligro';

export type BotonProps = BotonPressableProps & {
  texto: string;
  variante?: VarianteBoton;
  estilo?: StyleProp<ViewStyle>;
  tamanoTexto?: number;
  pesoTexto?: TextStyle['fontWeight'];
  icono?: ReactNode;
};

export function Boton({
  texto,
  variante = 'primario',
  estilo,
  tamanoTexto = 16,
  pesoTexto = '700',
  icono,
  disabled,
  ...props
}: BotonProps) {
  const estilosExternos = [estilo];

  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variante],
        pressed && !disabled ? styles.presionado : null,
        disabled ? styles.deshabilitado : null,
        ...estilosExternos,
      ]}>
      <View style={styles.contenido}>
        {icono ? <View style={styles.icono}>{icono}</View> : null}
        <ThemedText
          style={[
            styles.texto,
            styles[`texto_${variante}`],
            { fontSize: tamanoTexto, fontWeight: pesoTexto },
          ]}>
          {texto}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  primario: {
    backgroundColor: Colores.principal,
    borderColor: Colores.principal,
  },
  secundario: {
    backgroundColor: 'transparent',
    borderColor: '#2F3544',
  },
  peligro: {
    backgroundColor: 'transparent',
    borderColor: '#FF6B6B',
  },
  presionado: {
    opacity: 0.7,
  },
  deshabilitado: {
    opacity: 0.4,
  },
  contenido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  icono: {
    marginRight: 0,
  },
  texto: {
    textAlign: 'center',
  },
  texto_primario: {
    color: '#0B1F10',
  },
  texto_secundario: {
    color: Colores.texto,
  },
  texto_peligro: {
    color: '#FF6B6B',
  },
});
