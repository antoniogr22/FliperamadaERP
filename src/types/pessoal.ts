export interface PerfilAcesso {
  id: number;
  nome: string;
  descricao?: string;
}

export interface Colaborador {
  id: number;
  nome_completo: string;
  cpf: string;
  cargo: string;
  telefone: string | null;
  email: string | null;
  data_admissao: string;
  salario_base: number;
  login: string;
  perfil_id: number;
  perfil_nome: string;
  ativo: boolean;
  ultimo_acesso: string | null;
}

export interface UsuarioSessao {
  id: number;
  nome_completo: string;
  login: string;
  cargo: string;
  perfil_id: number;
  perfil_nome: string;
  sessao_token: string;
  sessao_expira_em: number;
}

export interface ColaboradorInput {
  id?: number;
  nome_completo: string;
  cpf: string;
  cargo: string;
  telefone: string;
  email: string;
  data_admissao: string;
  salario_base: number | string;
  login: string;
  senha: string;
  perfil_id: number;
  ativo: boolean;
}

export type ModuloSistema =
  | "dashboard"
  | "pdv"
  | "caixa"
  | "estoque"
  | "maquinas"
  | "financeiro"
  | "colaboradores";
