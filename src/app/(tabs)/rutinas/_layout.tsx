import { Stack } from 'expo-router';

import { Colores } from '@/constants/colors';

export default function RutinasLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colores.fondo },
      }}
    />
  );
}
