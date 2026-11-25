import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { AcessoNegado, ActionButton, Screen, SectionHeader, StatusBadge } from "@/src/components/AppUI";
import { useAuth } from "@/src/contexts/AuthContext";
import { alternarStatusColaborador, listarColaboradores, listarPerfis, salvarColaborador } from "@/src/services/pessoalService";
import type { Colaborador, ColaboradorInput, PerfilAcesso } from "@/src/types/pessoal";

const hoje = new Date().toISOString().slice(0, 10);
const vazio: ColaboradorInput = { nome_completo: "", cpf: "", cargo: "", telefone: "", email: "", data_admissao: hoje, salario_base: "0", login: "", senha: "", perfil_id: 0, ativo: true };

type StatusFiltro = "Todos" | "Ativos" | "Inativos";

function confirmar(titulo: string, mensagem: string): Promise<boolean> {
  if (Platform.OS === "web" && typeof window !== "undefined") return Promise.resolve(window.confirm(`${titulo}\n\n${mensagem}`));
  return new Promise((resolve) => Alert.alert(titulo, mensagem, [{ text: "Cancelar", style: "cancel", onPress: () => resolve(false) }, { text: "Confirmar", style: "destructive", onPress: () => resolve(true) }]));
}

function formatarCpf(value: string) { const digits = value.replace(/\D/g, "").slice(0, 11); return digits.length > 9 ? `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}` : digits.length > 6 ? `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}` : digits.length > 3 ? `${digits.slice(0, 3)}.${digits.slice(3)}` : digits; }
function dataBr(value: string) { if (!value) return "—"; const [year, month, day] = value.slice(0, 10).split("-"); return `${day}/${month}/${year}`; }

export default function ColaboradoresScreen() {
  const colors = useColors();
  const { usuario, podeAcessar } = useAuth();
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [perfis, setPerfis] = useState<PerfilAcesso[]>([]);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<StatusFiltro>("Todos");
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState<ColaboradorInput>(vazio);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const podeEditar = usuario?.perfil_nome === "Administrador";

  async function carregar() {
    if (!usuario || !podeAcessar("colaboradores")) return;
    setCarregando(true); setErro(null);
    try {
      const [items, profiles] = await Promise.all([listarColaboradores(usuario.id, usuario.sessao_token), listarPerfis(usuario.id, usuario.sessao_token)]);
      setColaboradores(items); setPerfis(profiles);
    } catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível carregar os colaboradores."); } finally { setCarregando(false); }
  }
  useEffect(() => { carregar(); }, [usuario?.id]);

  const filtrados = useMemo(() => colaboradores.filter((item) => {
    const term = busca.trim().toLowerCase();
    const matchesSearch = !term || item.nome_completo.toLowerCase().includes(term) || item.login.toLowerCase().includes(term);
    const matchesStatus = status === "Todos" || (status === "Ativos" ? item.ativo : !item.ativo);
    return matchesSearch && matchesStatus;
  }), [busca, colaboradores, status]);

  function abrirNovo() { setForm({ ...vazio, data_admissao: hoje, perfil_id: perfis[0]?.id ?? 0 }); setErro(null); setModalVisible(true); }
  function abrirEdicao(item: Colaborador) { setForm({ id: item.id, nome_completo: item.nome_completo, cpf: item.cpf, cargo: item.cargo, telefone: item.telefone ?? "", email: item.email ?? "", data_admissao: item.data_admissao.slice(0, 10), salario_base: String(item.salario_base), login: item.login, senha: "", perfil_id: item.perfil_id, ativo: item.ativo }); setErro(null); setModalVisible(true); }
  function update<K extends keyof ColaboradorInput>(key: K, value: ColaboradorInput[K]) { setForm((current) => ({ ...current, [key]: value })); }

  async function salvar() {
    if (!usuario || !podeEditar) return;
    setSalvando(true); setErro(null);
    try { const saved = await salvarColaborador(usuario.id, usuario.sessao_token, form); setColaboradores((current) => form.id ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved]); setModalVisible(false); } catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível salvar o colaborador."); } finally { setSalvando(false); }
  }

  async function alternar(item: Colaborador) {
    if (!usuario || !podeEditar) return;
    const next = !item.ativo;
    const ok = await confirmar(next ? "Reativar colaborador?" : "Inativar colaborador?", next ? `${item.nome_completo} poderá acessar novamente o sistema.` : `${item.nome_completo} perderá o acesso ao sistema. Nenhum dado será apagado.`);
    if (!ok) return;
    try { const updated = await alternarStatusColaborador(usuario.id, usuario.sessao_token, item.id, next); setColaboradores((current) => current.map((row) => row.id === updated.id ? updated : row)); } catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível alterar o status."); }
  }

  if (!podeAcessar("colaboradores")) return <AcessoNegado modulo="colaboradores" />;
  return <Screen>
    <View style={styles.headerRow}><SectionHeader eyebrow="Pessoas & acesso" title="Colaboradores" description={podeEditar ? "Cadastre a equipe, ajuste perfis e controle o acesso sem apagar históricos." : "Consulta de colaboradores liberada para o seu perfil."} /><View style={styles.headerActions}>{podeEditar ? <ActionButton label="Novo colaborador" icon="add" onPress={abrirNovo} /> : <StatusBadge label="Somente leitura" tone="neutral" />}</View></View>
    <View style={[styles.toolbar, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.search, { borderColor: colors.border, backgroundColor: colors.background }]}><Ionicons name="search-outline" size={18} color={colors.muted} /><TextInput value={busca} onChangeText={setBusca} placeholder="Buscar por nome ou login" placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.foreground }]} /></View><View style={styles.filters}>{(["Todos", "Ativos", "Inativos"] as StatusFiltro[]).map((item) => <Pressable key={item} onPress={() => setStatus(item)} style={[styles.filter, { borderColor: status === item ? `${colors.primary}66` : colors.border, backgroundColor: status === item ? `${colors.primary}18` : "transparent" }]}><Text style={[styles.filterText, { color: status === item ? colors.primary : colors.muted }]}>{item}</Text></Pressable>)}</View></View>
    {erro ? <View style={[styles.errorBox, { backgroundColor: `${colors.error}14`, borderColor: `${colors.error}40` }]}><Ionicons name="alert-circle-outline" size={18} color={colors.error} /><Text style={[styles.errorText, { color: colors.error }]}>{erro}</Text></View> : null}
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={styles.tableScroll}><View style={[styles.table, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.tableHead, { borderBottomColor: colors.border }]}><Text style={[styles.headText, styles.personCol, { color: colors.muted }]}>COLABORADOR</Text><Text style={[styles.headText, styles.roleCol, { color: colors.muted }]}>PERFIL / CARGO</Text><Text style={[styles.headText, styles.dateCol, { color: colors.muted }]}>ADMISSÃO</Text><Text style={[styles.headText, styles.statusCol, { color: colors.muted }]}>STATUS</Text><Text style={[styles.headText, styles.actionsCol, { color: colors.muted }]}>AÇÕES</Text></View><ScrollView refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={colors.primary} />}><View>{!carregando && filtrados.length === 0 ? <View style={styles.empty}><Ionicons name="people-outline" size={28} color={colors.muted} /><Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nenhum colaborador encontrado</Text><Text style={[styles.emptyText, { color: colors.muted }]}>Ajuste a busca ou o filtro de status.</Text></View> : filtrados.map((item) => <View key={item.id} style={[styles.row, { borderBottomColor: colors.border }]}><View style={styles.personCol}><View style={[styles.rowAvatar, { backgroundColor: `${colors.primary}18` }]}><Text style={[styles.rowAvatarText, { color: colors.primary }]}>{item.nome_completo.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</Text></View><View style={styles.personCopy}><Text numberOfLines={1} style={[styles.personName, { color: colors.foreground }]}>{item.nome_completo}</Text><Text numberOfLines={1} style={[styles.personLogin, { color: colors.muted }]}>@{item.login}</Text></View></View><View style={styles.roleCol}><StatusBadge label={item.perfil_nome} tone="neutral" /><Text numberOfLines={1} style={[styles.secondary, { color: colors.muted }]}>{item.cargo}</Text></View><Text style={[styles.dateCol, styles.secondary, { color: colors.muted }]}>{dataBr(item.data_admissao)}</Text><View style={styles.statusCol}><StatusBadge label={item.ativo ? "Ativo" : "Inativo"} tone={item.ativo ? "success" : "danger"} /></View><View style={[styles.actionsCol, styles.actionRow]}>{podeEditar ? <><Pressable onPress={() => abrirEdicao(item)} hitSlop={8} style={({ pressed }) => [styles.iconAction, { backgroundColor: `${colors.muted}14` }, pressed && { opacity: 0.65 }]}><Ionicons name="create-outline" size={17} color={colors.foreground} /></Pressable><Pressable onPress={() => alternar(item)} hitSlop={8} style={({ pressed }) => [styles.iconAction, { backgroundColor: item.ativo ? `${colors.error}14` : `${colors.success}14` }, pressed && { opacity: 0.65 }]}><Ionicons name={item.ativo ? "person-remove-outline" : "person-add-outline"} size={17} color={item.ativo ? colors.error : colors.success} /></Pressable></> : <Text style={[styles.secondary, { color: colors.muted }]}>Consulta</Text>}</View></View>)}</View></ScrollView></View></ScrollView>
    <Modal visible={modalVisible} animationType="fade" transparent onRequestClose={() => setModalVisible(false)}><View style={styles.modalBackdrop}><View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.modalHeader}><View><Text style={[styles.modalEyebrow, { color: colors.primary }]}>{form.id ? "EDITAR ACESSO" : "NOVO ACESSO"}</Text><Text style={[styles.modalTitle, { color: colors.foreground }]}>{form.id ? "Atualizar colaborador" : "Cadastrar colaborador"}</Text></View><Pressable onPress={() => setModalVisible(false)} hitSlop={10}><Ionicons name="close" size={23} color={colors.muted} /></Pressable></View><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}><Field label="Nome completo *" value={form.nome_completo} onChangeText={(v) => update("nome_completo", v)} placeholder="Nome e sobrenome" colors={colors} /><View style={styles.formRow}><View style={styles.formHalf}><Field label="CPF *" value={formatarCpf(form.cpf)} onChangeText={(v) => update("cpf", v.replace(/\D/g, ""))} placeholder="000.000.000-00" keyboardType="numeric" colors={colors} /></View><View style={styles.formHalf}><Field label="Cargo *" value={form.cargo} onChangeText={(v) => update("cargo", v)} placeholder="Ex.: Operador de caixa" colors={colors} /></View></View><View style={styles.formRow}><View style={styles.formHalf}><Field label="Telefone" value={form.telefone} onChangeText={(v) => update("telefone", v)} placeholder="(00) 00000-0000" keyboardType="phone-pad" colors={colors} /></View><View style={styles.formHalf}><Field label="E-mail" value={form.email} onChangeText={(v) => update("email", v)} placeholder="nome@empresa.com" keyboardType="email-address" colors={colors} /></View></View><View style={styles.formRow}><View style={styles.formHalf}><Field label="Data de admissão *" value={form.data_admissao} onChangeText={(v) => update("data_admissao", v)} placeholder="AAAA-MM-DD" colors={colors} /></View><View style={styles.formHalf}><Field label="Salário base *" value={String(form.salario_base)} onChangeText={(v) => update("salario_base", v.replace(/[^\d.,]/g, "").replace(",", "."))} placeholder="0,00" keyboardType="decimal-pad" colors={colors} /></View></View><View style={styles.formRow}><View style={styles.formHalf}><Field label="Login *" value={form.login} onChangeText={(v) => update("login", v)} placeholder="login.operacional" autoCapitalize="none" colors={colors} /></View><View style={styles.formHalf}><Field label={form.id ? "Nova senha" : "Senha *"} value={form.senha} onChangeText={(v) => update("senha", v)} placeholder={form.id ? "Deixe em branco para manter" : "Mínimo de 8 caracteres"} secureTextEntry colors={colors} /></View></View><View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.foreground }]}>Perfil de acesso *</Text><View style={styles.profileOptions}>{perfis.map((profile) => <Pressable key={profile.id} onPress={() => update("perfil_id", profile.id)} style={[styles.profileOption, { borderColor: form.perfil_id === profile.id ? `${colors.primary}77` : colors.border, backgroundColor: form.perfil_id === profile.id ? `${colors.primary}18` : "transparent" }]}><Text style={[styles.profileOptionName, { color: form.perfil_id === profile.id ? colors.primary : colors.foreground }]}>{profile.nome}</Text><Text style={[styles.profileOptionDescription, { color: colors.muted }]}>{profile.descricao}</Text></Pressable>)}</View></View>{erro ? <Text style={[styles.formError, { color: colors.error }]}>{erro}</Text> : null}<View style={styles.modalActions}><ActionButton label="Cancelar" onPress={() => setModalVisible(false)} variant="ghost" /><ActionButton label={salvando ? "Salvando..." : "Salvar colaborador"} icon="checkmark" onPress={salvar} disabled={salvando} /></View></ScrollView></View></View></Modal>
  </Screen>;
}

function Field({ label, value, onChangeText, placeholder, colors, keyboardType, secureTextEntry, autoCapitalize }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; colors: ReturnType<typeof useColors>; keyboardType?: "default" | "numeric" | "phone-pad" | "email-address" | "decimal-pad"; secureTextEntry?: boolean; autoCapitalize?: "none" | "sentences" | "words" | "characters" }) { return <View style={styles.field}><Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={keyboardType} secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize} style={[styles.fieldInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]} /></View>; }

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 18 },
  headerActions: { marginTop: 2 },
  toolbar: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 11 },
  search: { minHeight: 44, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 10 },
  filters: { flexDirection: "row", gap: 7 },
  filter: { minHeight: 31, paddingHorizontal: 12, borderWidth: 1, borderRadius: 99, justifyContent: "center" },
  filterText: { fontSize: 11, fontWeight: "800" },
  errorBox: { borderWidth: 1, borderRadius: 13, padding: 12, flexDirection: "row", gap: 9, alignItems: "flex-start" },
  errorText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: "700" },
  tableScroll: { minWidth: 740 },
  table: { borderWidth: 1, borderRadius: 18, overflow: "hidden", minHeight: 240, minWidth: 740 },
  tableHead: { minHeight: 42, paddingHorizontal: 15, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  headText: { fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  row: { paddingHorizontal: 15, paddingVertical: 14, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76 },
  personCol: { flex: 2, minWidth: 160, flexDirection: "row", alignItems: "center", gap: 9 },
  roleCol: { flex: 1.5, minWidth: 125, gap: 5 },
  dateCol: { flex: 0.9, minWidth: 82 },
  statusCol: { flex: 0.8, minWidth: 72 },
  actionsCol: { flex: 0.9, minWidth: 72 },
  rowAvatar: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  rowAvatarText: { fontSize: 11, fontWeight: "900" },
  personCopy: { flex: 1, minWidth: 0, gap: 3 },
  personName: { fontSize: 13, fontWeight: "800" },
  personLogin: { fontSize: 11 },
  secondary: { fontSize: 11 },
  actionRow: { flexDirection: "row", gap: 7, alignItems: "center" },
  iconAction: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", justifyContent: "center", minHeight: 210, gap: 7, padding: 22 },
  emptyTitle: { fontSize: 15, fontWeight: "800", marginTop: 3 },
  emptyText: { fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: "#00000099", alignItems: "center", justifyContent: "center", padding: 18 },
  modalCard: { width: "100%", maxWidth: 720, maxHeight: "94%", borderWidth: 1, borderRadius: 23, padding: 21 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", gap: 15, marginBottom: 14 },
  modalEyebrow: { fontSize: 10, fontWeight: "900", letterSpacing: 1.4 },
  modalTitle: { fontSize: 22, fontWeight: "900", marginTop: 4 },
  form: { gap: 13, paddingBottom: 4 },
  formRow: { flexDirection: "row", gap: 12 },
  formHalf: { flex: 1 },
  field: { gap: 6, flex: 1 },
  fieldLabel: { fontSize: 12, fontWeight: "800" },
  fieldInput: { minHeight: 44, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  profileOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  profileOption: { borderWidth: 1, borderRadius: 12, padding: 10, minWidth: 145, flex: 1, gap: 4 },
  profileOptionName: { fontSize: 12, fontWeight: "800" },
  profileOptionDescription: { fontSize: 10, lineHeight: 14 },
  formError: { fontSize: 12, fontWeight: "700", lineHeight: 18 },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 4 },
});
