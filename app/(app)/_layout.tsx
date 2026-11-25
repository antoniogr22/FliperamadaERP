import { Ionicons } from "@expo/vector-icons";
import { Stack, usePathname, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/src/contexts/AuthContext";
import type { ModuloSistema } from "@/src/types/pessoal";

const menu: Array<{ label: string; route: string; modulo: ModuloSistema; icon: keyof typeof Ionicons.glyphMap }> = [
  { label: "Dashboard", route: "/", modulo: "dashboard", icon: "grid-outline" },
  { label: "PDV / Vendas", route: "/pdv", modulo: "pdv", icon: "cart-outline" },
  { label: "Caixa", route: "/caixa", modulo: "caixa", icon: "cash-outline" },
  { label: "Estoque & Entradas", route: "/estoque", modulo: "estoque", icon: "cube-outline" },
  { label: "Máquinas Arcade", route: "/maquinas", modulo: "maquinas", icon: "game-controller-outline" },
  { label: "Financeiro", route: "/financeiro", modulo: "financeiro", icon: "trending-up-outline" },
  { label: "Colaboradores", route: "/colaboradores", modulo: "colaboradores", icon: "people-outline" },
];

function Brand() {
  const colors = useColors();
  return <View style={styles.brandRow}><View style={[styles.brandMark, { backgroundColor: colors.primary }]}><Text style={styles.brandMarkText}>F</Text></View><View><Text style={[styles.brand, { color: colors.foreground }]}>FLIPERAMADA</Text><Text style={[styles.brandCaption, { color: colors.muted }]}>COCKPIT DE OPERAÇÃO</Text></View></View>;
}

function Profile({ compact = false }: { compact?: boolean }) {
  const colors = useColors();
  const { usuario, signOut } = useAuth();
  const router = useRouter();
  if (!usuario) return null;
  return <View style={[styles.profile, compact && styles.profileCompact, { borderColor: colors.border }]}><View style={[styles.avatar, { backgroundColor: `${colors.primary}24` }]}><Text style={[styles.avatarText, { color: colors.primary }]}>{usuario.nome_completo.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</Text></View><View style={styles.profileCopy}><Text numberOfLines={1} style={[styles.profileName, { color: colors.foreground }]}>{usuario.nome_completo}</Text><Text numberOfLines={1} style={[styles.profileRole, { color: colors.muted }]}>{usuario.cargo} · {usuario.perfil_nome}</Text></View><Pressable accessibilityLabel="Sair" onPress={async () => { await signOut(); router.replace("/login"); }} hitSlop={10} style={({ pressed }) => [styles.logout, pressed && { opacity: 0.65 }]}><Ionicons name="log-out-outline" size={19} color={colors.muted} /></Pressable></View>;
}

export default function AppLayout() {
  const colors = useColors();
  const { usuario, podeAcessar } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const visibleMenu = menu.filter((item) => podeAcessar(item.modulo));

  function navigate(route: string) { router.push(route as never); }
  function isActive(route: string) { return route === "/" ? pathname === "/" : pathname.startsWith(route); }

  if (!usuario) return null;
  return <View style={[styles.root, { backgroundColor: colors.background }]}>
    {desktop ? <View style={[styles.rail, { backgroundColor: colors.surface, borderRightColor: colors.border }]}><Brand /><View style={styles.menuLabel}><Text style={[styles.menuLabelText, { color: colors.muted }]}>NAVEGAÇÃO</Text></View><View style={styles.desktopMenu}>{visibleMenu.map((item) => <Pressable key={item.route} onPress={() => navigate(item.route)} style={({ pressed }) => [styles.menuItem, isActive(item.route) && { backgroundColor: `${colors.primary}18` }, pressed && { opacity: 0.72 }]}><Ionicons name={item.icon} size={18} color={isActive(item.route) ? colors.primary : colors.muted} /><Text style={[styles.menuText, { color: isActive(item.route) ? colors.primary : colors.muted }]}>{item.label}</Text>{isActive(item.route) ? <View style={[styles.activeDot, { backgroundColor: colors.primary }]} /> : null}</Pressable>)}</View><View style={styles.railBottom}><Profile /></View></View> : null}
    <View style={styles.main}>
      {!desktop ? <View style={[styles.mobileHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}><Brand /><Profile compact /></View> : null}
      {!desktop ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mobileMenu}>{visibleMenu.map((item) => <Pressable key={item.route} onPress={() => navigate(item.route)} style={({ pressed }) => [styles.mobileMenuItem, isActive(item.route) && { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}55` }, pressed && { opacity: 0.7 }]}><Ionicons name={item.icon} size={15} color={isActive(item.route) ? colors.primary : colors.muted} /><Text style={[styles.mobileMenuText, { color: isActive(item.route) ? colors.primary : colors.muted }]}>{item.label}</Text></Pressable>)}</ScrollView> : null}
      <Stack screenOptions={{ headerShown: false }} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: "row" },
  rail: { width: 252, borderRightWidth: 1, padding: 18, paddingTop: 26 },
  main: { flex: 1, minWidth: 0 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 32 },
  brandMark: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#11161B", fontSize: 21, fontWeight: "900" },
  brand: { fontSize: 13, fontWeight: "900", letterSpacing: 1 },
  brandCaption: { fontSize: 8, fontWeight: "800", letterSpacing: 1, marginTop: 2 },
  menuLabel: { paddingHorizontal: 11, marginBottom: 9 },
  menuLabelText: { fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  desktopMenu: { gap: 4 },
  menuItem: { minHeight: 45, borderRadius: 12, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 11, position: "relative" },
  menuText: { fontSize: 12, fontWeight: "800", flex: 1 },
  activeDot: { width: 4, height: 18, borderRadius: 2 },
  railBottom: { marginTop: "auto" },
  profile: { borderTopWidth: 1, paddingTop: 15, flexDirection: "row", alignItems: "center", gap: 9 },
  profileCompact: { borderTopWidth: 0, paddingTop: 0, marginLeft: "auto", maxWidth: 180 },
  avatar: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 12, fontWeight: "900" },
  profileCopy: { flex: 1, minWidth: 0 },
  profileName: { fontSize: 12, fontWeight: "800" },
  profileRole: { fontSize: 10, marginTop: 2 },
  logout: { padding: 4 },
  mobileHeader: { minHeight: 70, paddingHorizontal: 17, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, flexDirection: "row", alignItems: "center" },
  mobileHeaderBrand: { flex: 1 },
  mobileMenu: { paddingHorizontal: 13, paddingVertical: 11, gap: 8 },
  mobileMenuItem: { borderWidth: 1, borderColor: "transparent", borderRadius: 99, paddingHorizontal: 12, minHeight: 34, flexDirection: "row", alignItems: "center", gap: 6 },
  mobileMenuText: { fontSize: 11, fontWeight: "800" },
});
