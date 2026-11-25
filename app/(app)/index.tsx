import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { ActionButton, Screen, SectionHeader, StatCard } from "@/src/components/AppUI";
import { QuickModuleCard } from "@/src/components/QuickModuleCard";
import { useAuth } from "@/src/contexts/AuthContext";

const cards = [
  { label: "PDV / Vendas", description: "Atendimento e itens do balcão.", icon: "cart-outline" as const, route: "/pdv", modulo: "pdv" as const },
  { label: "Caixa", description: "Abertura, sangria e fechamento.", icon: "cash-outline" as const, route: "/caixa", modulo: "caixa" as const },
  { label: "Estoque", description: "Entradas e níveis mínimos.", icon: "cube-outline" as const, route: "/estoque", modulo: "estoque" as const },
  { label: "Máquinas Arcade", description: "Status operacional e manutenção.", icon: "game-controller-outline" as const, route: "/maquinas", modulo: "maquinas" as const },
  { label: "Financeiro", description: "Contas a pagar e receber.", icon: "trending-up-outline" as const, route: "/financeiro", modulo: "financeiro" as const },
  { label: "Colaboradores", description: "Equipe, perfis e acessos.", icon: "people-outline" as const, route: "/colaboradores", modulo: "colaboradores" as const },
];

export default function DashboardScreen() {
  const colors = useColors();
  const { usuario, podeAcessar } = useAuth();
  if (!usuario) return null;
  const visibleCards = cards.filter((card) => podeAcessar(card.modulo));
  return <Screen>
    <View style={styles.topLine}><SectionHeader eyebrow="Visão geral" title={`Olá, ${usuario.nome_completo.split(" ")[0]}.`} description="Tudo pronto para o próximo atendimento." /><View style={[styles.livePill, { backgroundColor: `${colors.success}16` }]}><View style={[styles.liveDot, { backgroundColor: colors.success }]} /><Text style={[styles.liveText, { color: colors.success }]}>SESSÃO ATIVA</Text></View></View>
    <View style={styles.stats}><StatCard label="Perfil atual" value={usuario.perfil_nome} helper={usuario.cargo} icon="shield-checkmark-outline" /><StatCard label="Módulos liberados" value={String(visibleCards.length)} helper="conforme sua alçada" icon="apps-outline" tone="success" /><StatCard label="Dia 2" value="Operação" helper="base de pessoal pronta" icon="flash-outline" tone="warning" /></View>
    <View style={styles.sectionTitle}><Text style={[styles.subTitle, { color: colors.foreground }]}>Acesso rápido</Text><Text style={[styles.subText, { color: colors.muted }]}>Abra uma área para continuar o fluxo de trabalho.</Text></View>
    <View style={styles.cards}>{visibleCards.map((card) => <QuickModuleCard key={card.route} {...card} />)}</View>
    <View style={[styles.info, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.infoIcon, { backgroundColor: `${colors.primary}18` }]}><Ionicons name="sparkles-outline" size={19} color={colors.primary} /></View><View style={styles.infoCopy}><Text style={[styles.infoTitle, { color: colors.foreground }]}>Base de segurança ativa</Text><Text style={[styles.infoText, { color: colors.muted }]}>Login, permissões de perfil e gestão de colaboradores são validados no servidor via RPC SECURITY DEFINER. Nenhuma exclusão física é usada.</Text></View></View>
  </Screen>;
}

const styles = StyleSheet.create({
  topLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 16 },
  livePill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 7, flexDirection: "row", alignItems: "center", gap: 7, marginTop: 3 },
  liveDot: { width: 7, height: 7, borderRadius: 99 },
  liveText: { fontSize: 10, fontWeight: "900", letterSpacing: 1 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 13 },
  sectionTitle: { gap: 4, marginTop: 4 },
  subTitle: { fontSize: 18, fontWeight: "900" },
  subText: { fontSize: 13 },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 13 },
  info: { borderWidth: 1, borderRadius: 18, padding: 16, flexDirection: "row", alignItems: "flex-start", gap: 12, maxWidth: 780 },
  infoIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  infoCopy: { flex: 1, gap: 4 },
  infoTitle: { fontWeight: "800", fontSize: 14 },
  infoText: { fontSize: 12, lineHeight: 18 },
});
