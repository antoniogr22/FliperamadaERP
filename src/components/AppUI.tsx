import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/src/contexts/AuthContext";
import type { ModuloSistema } from "@/src/types/pessoal";

export function formatarMoeda(value: number | string): string {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function abreviarNome(nome: string): string {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const colors = useColors();
  const content = scroll ? (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fill}>{children}</View>
  );
  return <View style={[styles.screen, { backgroundColor: colors.background }]}>{content}</View>;
}

export function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  const colors = useColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>{eyebrow.toUpperCase()}</Text>
      <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: colors.muted }]}>{description}</Text> : null}
    </View>
  );
}

export function StatusBadge({ label, tone = "neutral" }: { label: string; tone?: "success" | "warning" | "danger" | "neutral" }) {
  const colors = useColors();
  const toneMap = {
    success: { backgroundColor: `${colors.success}22`, color: colors.success },
    warning: { backgroundColor: `${colors.warning}22`, color: colors.warning },
    danger: { backgroundColor: `${colors.error}22`, color: colors.error },
    neutral: { backgroundColor: `${colors.muted}20`, color: colors.muted },
  } as const;
  const current = toneMap[tone];
  return <Text style={[styles.badge, current]}>{label}</Text>;
}

export function ActionButton({ label, icon, onPress, variant = "primary", disabled = false }: { label: string; icon?: keyof typeof Ionicons.glyphMap; onPress: () => void; variant?: "primary" | "ghost" | "danger"; disabled?: boolean }) {
  const colors = useColors();
  const palette = variant === "primary"
    ? { backgroundColor: colors.primary, color: "#11161B" }
    : variant === "danger"
      ? { backgroundColor: `${colors.error}20`, color: colors.error }
      : { backgroundColor: `${colors.muted}16`, color: colors.foreground };
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, palette, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {icon ? <Ionicons name={icon} size={17} color={palette.color} /> : null}
      <Text style={[styles.actionLabel, { color: palette.color }]}>{label}</Text>
    </Pressable>
  );
}

export function StatCard({ label, value, helper, icon, tone = "primary" }: { label: string; value: string; helper: string; icon: keyof typeof Ionicons.glyphMap; tone?: "primary" | "success" | "warning" }) {
  const colors = useColors();
  const iconColor = tone === "success" ? colors.success : tone === "warning" ? colors.warning : colors.primary;
  return (
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.iconSquare, { backgroundColor: `${iconColor}18` }]}><Ionicons name={icon} color={iconColor} size={20} /></View>
      <Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statHelper, { color: colors.muted }]}>{helper}</Text>
    </View>
  );
}

export function AcessoNegado({ modulo }: { modulo: ModuloSistema }) {
  const colors = useColors();
  const router = useRouter();
  const { usuario } = useAuth();
  return (
    <Screen>
      <View style={styles.deniedWrap}>
        <View style={[styles.deniedIcon, { backgroundColor: `${colors.error}18` }]}><Ionicons name="lock-closed-outline" size={28} color={colors.error} /></View>
        <Text style={[styles.deniedTitle, { color: colors.foreground }]}>Acesso restrito</Text>
        <Text style={[styles.deniedText, { color: colors.muted }]}>O perfil {usuario?.perfil_nome} não possui permissão para o módulo {modulo}.</Text>
        <ActionButton label="Voltar ao dashboard" icon="arrow-back-outline" onPress={() => router.replace("/")} variant="ghost" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 48, gap: 24 },
  sectionHeader: { gap: 6 },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: "800", letterSpacing: -0.5 },
  description: { fontSize: 15, lineHeight: 22, maxWidth: 760 },
  badge: { alignSelf: "flex-start", borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: "800", overflow: "hidden" },
  actionButton: { minHeight: 42, borderRadius: 12, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  actionLabel: { fontSize: 13, fontWeight: "800" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.45 },
  statCard: { flex: 1, minWidth: 160, borderWidth: 1, borderRadius: 18, padding: 17, gap: 8 },
  iconSquare: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  statLabel: { fontSize: 12, fontWeight: "700" },
  statValue: { fontSize: 23, fontWeight: "800" },
  statHelper: { fontSize: 12 },
  deniedWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  deniedIcon: { width: 66, height: 66, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  deniedTitle: { fontSize: 24, fontWeight: "800" },
  deniedText: { maxWidth: 440, textAlign: "center", lineHeight: 21 },
});
