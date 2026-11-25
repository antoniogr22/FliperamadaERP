import { supabase } from "@/src/lib/supabase";
import type {
  Colaborador,
  ColaboradorInput,
  PerfilAcesso,
  UsuarioSessao,
} from "@/src/types/pessoal";

type RpcResult<T> = { data: T | null; error: { message: string } | null };

function unwrap<T>(result: RpcResult<T>): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null || result.data === undefined) {
    throw new Error("O banco não retornou dados para esta operação.");
  }
  return result.data;
}

export async function rpcLogin(login: string, senha: string): Promise<UsuarioSessao> {
  const result = (await supabase.rpc("rpc_login", {
    p_login: login,
    p_senha: senha,
  })) as RpcResult<UsuarioSessao>;
  return unwrap(result);
}

export async function rpcListarColaboradores(
  solicitanteId: number,
  sessao: string,
): Promise<Colaborador[]> {
  const result = (await supabase.rpc("rpc_listar_colaboradores", {
    p_solicitante_id: solicitanteId,
    p_sessao: sessao,
  })) as RpcResult<Colaborador[]>;
  return unwrap(result);
}

export async function rpcListarPerfis(solicitanteId: number, sessao: string): Promise<PerfilAcesso[]> {
  const result = (await supabase.rpc("rpc_listar_perfis_acesso", {
    p_solicitante_id: solicitanteId,
    p_sessao: sessao,
  })) as RpcResult<PerfilAcesso[]>;
  return unwrap(result);
}

export async function rpcAlternarStatusColaborador(
  solicitanteId: number,
  sessao: string,
  colaboradorId: number,
  ativo: boolean,
): Promise<Colaborador> {
  const result = (await supabase.rpc("rpc_alternar_status_colaborador", {
    p_solicitante_id: solicitanteId,
    p_sessao: sessao,
    p_colaborador_id: colaboradorId,
    p_ativo: ativo,
  })) as RpcResult<Colaborador>;
  return unwrap(result);
}

export async function rpcSalvarColaboradorAutorizado(
  solicitanteId: number,
  sessao: string,
  input: ColaboradorInput,
): Promise<Colaborador> {
  const result = (await supabase.rpc("rpc_salvar_colaborador", {
    p_solicitante_id: solicitanteId,
    p_sessao: sessao,
    p_colaborador_id: input.id ?? null,
    p_nome_completo: input.nome_completo,
    p_cpf: input.cpf,
    p_cargo: input.cargo,
    p_telefone: input.telefone || null,
    p_email: input.email || null,
    p_data_admissao: input.data_admissao,
    p_salario_base: Number(input.salario_base),
    p_login: input.login,
    p_senha: input.senha || null,
    p_perfil_id: input.perfil_id,
    p_ativo: input.ativo,
  })) as RpcResult<Colaborador>;
  return unwrap(result);
}

export async function rpcValidarSessao(
  solicitanteId: number,
  sessao: string,
): Promise<UsuarioSessao> {
  const result = (await supabase.rpc("rpc_validar_sessao", {
    p_solicitante_id: solicitanteId,
    p_sessao: sessao,
  })) as RpcResult<UsuarioSessao>;
  return unwrap(result);
}
