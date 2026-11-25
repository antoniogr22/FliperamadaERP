import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/src/contexts/AuthContext";
import type { ModuloSistema } from "@/src/types/pessoal";
import { AcessoNegado, ActionButton, Screen, SectionHeader, StatusBadge } from "@/src/components/AppUI";

type Props = {
  modulo: ModuloSistema;
  titulo: string;
  descricao: string;
  icon: keyof typeof Ionicons.glyphMap;
  proximasEntregas: string[];
  accent?: string;
};

export function ModuloPlaceholder({ modulo, titulo, descricao, icon, proximasEntregas, accent }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { podeAcessar } = useAuth();
  if (!podeAcessar(modulo)) return <AcessoNegado modulo={modulo} />;
  const color = accent ?? colors.primary;
  return (
    <Screen>
      <SectionHeader eyebrow="Módulo ERP" title={titulo} description={descricao} />
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: `${color}18` }]}><Ionicons name={icon} size={28} color={color} /></View>
        <View style={styles.heroCopy}>
          <StatusBadge label="Estrutura pronta" tone="success" />
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>Operação em preparação</Text>
          <Text style={[styles.heroText, { color: colors.muted }]}>A navegação e as permissões já estão conectadas. As transações deste módulo serão habilitadas com RPCs próprios nas próximas etapas do ERP.</Text>
        </View>
      </View>
      <View style={styles.columns}>
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.panelTitle, { color: colors.foreground }]}>Próximas entregas</Text>
          {proximasEntregas.map((item) => (
            <View key={item} style={styles.listItem}><Ionicons name="radio-button-on-outline" size={15} color={color} /><Text style={[styles.listText, { color: colors.muted }]}>{item}</Text></View>
          ))}
        </View>
        <View style={[styles.panel, styles.helpPanel, { backgroundColor: `${color}0D`, borderColor: `${color}40` }]}>
          <Ionicons name="shield-checkmark-outline" size={22} color={color} />
          <Text style={[styles.panelTitle, { color: colors.foreground }]}>Permissão ativa</Text>
          <Text style={[styles.listText, { color: colors.muted }]}>Seu perfil tem acesso a esta área. A autorização também será validada no servidor por RPC.</Text>
          <Pressable onPress={() => router.replace("/")} style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}><Text style={[styles.backButtonText, { color }]}>Voltar ao dashboard</Text></Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderWidth: 1, borderRadius: 22, padding: 22, flexDirection: "row", gap: 18, alignItems: "flex-start" },
  heroIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  heroCopy: { flex: 1, gap: 9 },
  heroTitle: { fontSize: 20, fontWeight: "800" },
  heroText: { lineHeight: 21, maxWidth: 680 },
  columns: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  panel: { flex: 1, minWidth: 250, borderWidth: 1, borderRadius: 18, padding: 18, gap: 13 },
  helpPanel: { minWidth: 230 },
  panelTitle: { fontSize: 16, fontWeight: "800" },
  listItem: { flexDirection: "row", gap: 9, alignItems: "flex-start" },
  listText: { flex: 1, lineHeight: 20, fontSize: 13 },
  backButton: { alignSelf: "flex-start", marginTop: 4 },
  backButtonText: { fontSize: 13, fontWeight: "800" },
});
