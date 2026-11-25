import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { useColors } from "@/hooks/use-colors";
import type { ModuloSistema } from "@/src/types/pessoal";

export function QuickModuleCard({ label, description, icon, route, modulo }: { label: string; description: string; icon: keyof typeof Ionicons.glyphMap; route: string; modulo: ModuloSistema }) {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push(route as never)} style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && styles.pressed]}>
      <Text style={[styles.icon, { color: colors.primary }]}><Ionicons name={icon} size={21} color={colors.primary} /></Text>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>
      <Text style={[styles.module, { color: colors.primary }]}>{modulo === "dashboard" ? "Visão geral" : "Abrir módulo"} <Ionicons name="arrow-forward" size={12} color={colors.primary} /></Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: 230, minHeight: 150, borderWidth: 1, borderRadius: 18, padding: 17, gap: 7 },
  pressed: { opacity: 0.76, transform: [{ scale: 0.98 }] },
  icon: { marginBottom: 2 },
  label: { fontSize: 15, fontWeight: "800" },
  description: { fontSize: 12, lineHeight: 18, flex: 1 },
  module: { fontSize: 12, fontWeight: "800", marginTop: 5 },
});
