import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SET_TYPE_COLOR, setLabels } from '@/constants/set-types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useExerciseHistoryQuery } from '@/hooks/use-workouts';
import type { ExerciseHistoryEntry } from '@/types';
import { formatDate, formatRelativeDay, formatSet } from '@/utils/format';

type Props = {
  /** El ejercicio a mostrar; null = cerrado. */
  exerciseName: string | null;
  onClose: () => void;
  /** Abrir el gráfico de progreso (opcional). */
  onOpenProgress?: (name: string) => void;
};

/**
 * Hoja que muestra las últimas veces que hiciste un ejercicio, con todas sus series.
 * Se abre al tocar el nombre de un ejercicio durante el entrenamiento, sin salir de él.
 */
export function ExerciseHistorySheet({ exerciseName, onClose, onOpenProgress }: Props) {
  const theme = useTheme();
  const visible = exerciseName !== null;
  // Solo pide los datos cuando el modal está abierto
  const { data, isPending, error, refetch } = useExerciseHistoryQuery(exerciseName ?? '', visible);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.container} edges={['bottom']}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8}>
              <ThemedText themeColor="primary">Cerrar</ThemedText>
            </Pressable>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.headerTitle}>
              {exerciseName}
            </ThemedText>
            <View style={styles.headerSpacer} />
          </View>

          {isPending ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
                {error.message}
              </ThemedText>
              <Button title="Reintentar" variant="secondary" compact onPress={() => refetch()} />
            </View>
          ) : data.length === 0 ? (
            <View style={styles.center}>
              <ThemedText themeColor="textSecondary" style={styles.centerText}>
                Todavía no has hecho este ejercicio. ¡Hoy es la primera vez!
              </ThemedText>
            </View>
          ) : (
            <FlatList
              data={data}
              keyExtractor={(item) => item.workoutId}
              contentContainerStyle={styles.list}
              ListHeaderComponent={
                onOpenProgress && exerciseName ? (
                  <Button
                    title="Ver gráfico de progreso"
                    variant="secondary"
                    compact
                    onPress={() => onOpenProgress(exerciseName)}
                  />
                ) : undefined
              }
              renderItem={({ item }) => <SessionCard entry={item} />}
            />
          )}
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

/** Una sesión: fecha, rutina y la lista de series. */
function SessionCard({ entry }: { entry: ExerciseHistoryEntry }) {
  const theme = useTheme();
  const labels = setLabels(entry.sets.map((set) => set.type));

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.cardHeader}>
        <ThemedText type="smallBold">{formatDate(entry.finishedAt)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {formatRelativeDay(entry.finishedAt)}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {entry.routineName}
      </ThemedText>

      {entry.sets.map((set, index) => {
        const colorKey = SET_TYPE_COLOR[set.type ?? 'NORMAL'];
        const color = colorKey ? theme[colorKey] : theme.textSecondary;
        return (
          <View key={index} style={styles.setRow}>
            <View style={[styles.badge, { backgroundColor: color + '26' }]}>
              <ThemedText type="smallBold" style={{ color }}>
                {labels[index]}
              </ThemedText>
            </View>
            <ThemedText>{formatSet(set)}</ThemedText>
            {set.weight > 0 && (
              <ThemedText type="small" themeColor="textSecondary">
                kg
              </ThemedText>
            )}
          </View>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  // Mismo ancho que "Cerrar", para que el título quede centrado
  headerSpacer: {
    width: 52,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  list: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderRadius: 16,
    gap: Spacing.one,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.half,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
