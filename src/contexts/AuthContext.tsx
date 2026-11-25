import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { rpcValidarSessao } from "@/src/repositories/pessoalRepository";
import { entrar } from "@/src/services/pessoalService";
import type { ModuloSistema, UsuarioSessao } from "@/src/types/pessoal";

const SESSION_KEY = "fliperamada.usuario.v1";

type AuthContextValue = {
  usuario: UsuarioSessao | null;
  carregando: boolean;
  erro: string | null;
  signIn: (login: string, senha: string) => Promise<UsuarioSessao>;
  signOut: () => Promise<void>;
  podeAcessar: (modulo: ModuloSistema) => boolean;
};

const permissoes: Record<string, ModuloSistema[]> = {
  Administrador: ["dashboard", "pdv", "caixa", "estoque", "maquinas", "financeiro", "colaboradores"],
  Gerente: ["dashboard", "pdv", "caixa", "estoque", "financeiro", "colaboradores"],
  "Operador de Caixa": ["dashboard", "pdv", "caixa"],
  Técnico: ["dashboard", "maquinas"],
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY)
      .then((saved) => {
        if (!saved) return;
        const session = JSON.parse(saved) as UsuarioSessao;
        return rpcValidarSessao(session.id, session.sessao_token)
          .then((validSession) => setUsuario(validSession))
          .catch(() => AsyncStorage.removeItem(SESSION_KEY));
      })
      .catch(() => AsyncStorage.removeItem(SESSION_KEY))
      .finally(() => setCarregando(false));
  }, []);

  const signIn = useCallback(async (login: string, senha: string) => {
    setErro(null);
    try {
      const session = await entrar(login, senha);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
      setUsuario(session);
      return session;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível entrar.";
      setErro(message);
      throw new Error(message);
    }
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUsuario(null);
    setErro(null);
  }, []);

  const podeAcessar = useCallback(
    (modulo: ModuloSistema) => Boolean(usuario && permissoes[usuario.perfil_nome]?.includes(modulo)),
    [usuario],
  );

  const value = useMemo(
    () => ({ usuario, carregando, erro, signIn, signOut, podeAcessar }),
    [usuario, carregando, erro, signIn, signOut, podeAcessar],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
