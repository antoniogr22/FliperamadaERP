import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/src/contexts/AuthContext";

export default function LoginScreen() {
  const colors = useColors();
  const router = useRouter();
  const { signIn, erro } = useAuth();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function handleSubmit() {
    setErroLocal(null);
    setEnviando(true);
    try {
      await signIn(login, senha);
      router.replace("/");
    } catch (error) {
      setErroLocal(error instanceof Error ? error.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  const mensagemErro = erroLocal ?? erro;
  return (
    <KeyboardAvoidingView style={[styles.page, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandRow}><View style={[styles.brandMark, { backgroundColor: colors.primary }]}><Text style={styles.brandMarkText}>F</Text></View><View><Text style={[styles.brand, { color: colors.foreground }]}>FLIPERAMADA</Text><Text style={[styles.brandCaption, { color: colors.muted }]}>ERP · OPERAÇÃO</Text></View></View>
        <View style={styles.content}>
          <View style={styles.intro}><Text style={[styles.eyebrow, { color: colors.primary }]}>DIA 2 · ACESSO DA EQUIPE</Text><Text style={[styles.title, { color: colors.foreground }]}>Bom te ver por aqui.</Text><Text style={[styles.subtitle, { color: colors.muted }]}>Entre com seu login de colaborador para abrir o cockpit da operação.</Text></View>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {mensagemErro ? <View style={[styles.errorBox, { backgroundColor: `${colors.error}14`, borderColor: `${colors.error}40` }]}><Ionicons name="alert-circle-outline" size={18} color={colors.error} /><Text style={[styles.errorText, { color: colors.error }]}>{mensagemErro}</Text></View> : null}
            <View style={styles.field}><Text style={[styles.label, { color: colors.foreground }]}>Login</Text><View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}><Ionicons name="person-outline" size={18} color={colors.muted} /><TextInput value={login} onChangeText={setLogin} placeholder="ex.: operador.balcao" placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} style={[styles.input, { color: colors.foreground }]} returnKeyType="next" /></View></View>
            <View style={styles.field}><Text style={[styles.label, { color: colors.foreground }]}>Senha</Text><View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}><Ionicons name="lock-closed-outline" size={18} color={colors.muted} /><TextInput value={senha} onChangeText={setSenha} placeholder="Digite sua senha" placeholderTextColor={colors.muted} secureTextEntry={!mostrarSenha} autoCapitalize="none" style={[styles.input, { color: colors.foreground }]} onSubmitEditing={handleSubmit} returnKeyType="go" /><Pressable onPress={() => setMostrarSenha((value) => !value)} hitSlop={10}><Ionicons name={mostrarSenha ? "eye-off-outline" : "eye-outline"} size={18} color={colors.muted} /></Pressable></View></View>
            <Pressable onPress={handleSubmit} disabled={enviando} style={({ pressed }) => [styles.submit, { backgroundColor: colors.primary }, pressed && styles.pressed, enviando && styles.disabled]}>{enviando ? <ActivityIndicator color="#11161B" /> : <><Text style={styles.submitText}>Entrar no sistema</Text><Ionicons name="arrow-forward" size={18} color="#11161B" /></>}</Pressable>
            <Text style={[styles.helper, { color: colors.muted }]}>Acesso protegido por RPC no Supabase e políticas de perfil.</Text>
          </View>
        </View>
        <Text style={[styles.footer, { color: colors.muted }]}>FLIPERAMADA TI · Gestão ágil no balcão</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { minHeight: "100%", padding: 28, justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#11161B", fontSize: 26, fontWeight: "900" },
  brand: { fontSize: 15, fontWeight: "900", letterSpacing: 1.2 },
  brandCaption: { fontSize: 9, fontWeight: "800", letterSpacing: 1.4, marginTop: 2 },
  content: { width: "100%", maxWidth: 470, alignSelf: "center", gap: 26, paddingVertical: 48 },
  intro: { gap: 8 },
  eyebrow: { fontSize: 11, fontWeight: "900", letterSpacing: 1.6 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: "900", letterSpacing: -1 },
  subtitle: { fontSize: 15, lineHeight: 22 },
  card: { borderWidth: 1, borderRadius: 24, padding: 22, gap: 19 },
  errorBox: { borderWidth: 1, borderRadius: 13, padding: 12, flexDirection: "row", gap: 9, alignItems: "flex-start" },
  errorText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: "700" },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: "800" },
  inputWrap: { minHeight: 50, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  input: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 12 },
  submit: { minHeight: 52, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 3 },
  submitText: { color: "#11161B", fontWeight: "900", fontSize: 14 },
  helper: { textAlign: "center", fontSize: 11, lineHeight: 17 },
  footer: { fontSize: 11, textAlign: "center" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.6 },
});
