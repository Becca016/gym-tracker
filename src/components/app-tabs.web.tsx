import { forwardRef } from 'react';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { Colores } from '@/constants/colors';
import { MaxContentWidth, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href={'/' as never} asChild>
            <TabButton>Hoy</TabButton>
          </TabTrigger>
          <TabTrigger name="rutinas" href="/rutinas" asChild>
            <TabButton>Rutinas</TabButton>
          </TabTrigger>
          <TabTrigger name="progreso" href="/progreso" asChild>
            <TabButton>Progreso</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export const TabButton = forwardRef<View, TabTriggerSlotProps>(function TabButton(
  { children, isFocused, ...props },
  ref
) {
  return (
    <Pressable
      {...props}
      ref={ref as never}
      style={({ pressed }) => [styles.tabButtonBase, pressed && styles.pressed]}>
      <ThemedView
        type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
        style={styles.tabButtonView}>
        <ThemedText
          type="smallBold"
          style={{ color: isFocused ? Colores.principal : Colores.textoSecundario }}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
});

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <ThemedView type="backgroundElement" style={styles.innerContainer}>
        {props.children}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabButtonBase: {
    minHeight: 44,
    justifyContent: 'center',
  },
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    justifyContent: 'center',
    backgroundColor: Colores.tarjetas,
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
});
