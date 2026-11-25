import {
  rpcAlternarStatusColaborador,
  rpcListarColaboradores,
  rpcListarPerfis,
  rpcLogin,
  rpcSalvarColaboradorAutorizado,
} from "@/src/repositories/pessoalRepository";
import { supabaseConfigurado } from "@/src/lib/supabase";
import type { ColaboradorInput } from "@/src/types/pessoal";

export function normalizarErro(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();

  if (normalized.includes("inativ") || normalized.includes("desativ")) {
    return new Error("Este colaborador está inativo e não pode acessar o sistema.");
  }
  if (normalized.includes("credencial") || normalized.includes("senha") || normalized.includes("login")) {
    if (normalized.includes("duplicate") || normalized.includes("duplicad") || normalized.includes("unique")) {
      return new Error("Este login já está em uso. Escolha outro.");
    }
    return new Error("Login ou senha inválidos.");
  }
  if (normalized.includes("cpf") && (normalized.includes("duplicate") || normalized.includes("duplicad") || normalized.includes("unique"))) {
    return new Error("Este CPF já está cadastrado.");
  }
  if (normalized.includes("permiss") || normalized.includes("autoriz")) {
    return new Error("Seu perfil não possui permissão para esta operação.");
  }
  if (normalized.includes("própria") || normalized.includes("propria")) {
    return new Error("Você não pode inativar a própria conta.");
  }
  return new Error(message || "Não foi possível concluir a operação.");
}

function somenteDigitos(value: string): string {
  return value.replace(/\D/g, "");
}

export function validarColaboradorInput(input: ColaboradorInput, emEdicao: boolean): ColaboradorInput {
  const nome = input.nome_completo.trim();
  const cpf = somenteDigitos(input.cpf);
  const cargo = input.cargo.trim();
  const login = input.login.trim();
  const data = input.data_admissao.trim();
  const salario = Number(input.salario_base);
  const senha = input.senha.trim();

  if (!nome || !cpf || !cargo || !login || !data || !input.perfil_id) {
    throw new Error("Preencha todos os campos obrigatórios.");
  }
  if (cpf.length !== 11) {
    throw new Error("O CPF deve conter 11 dígitos.");
  }
  if (!Number.isFinite(salario) || salario < 0) {
    throw new Error("O salário base deve ser um número maior ou igual a zero.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new Error("A data de admissão deve estar no formato AAAA-MM-DD.");
  }
  if (!emEdicao && senha.length < 8) {
    throw new Error("A senha precisa ter pelo menos 8 caracteres no cadastro.");
  }
  if (emEdicao && senha && senha.length < 8) {
    throw new Error("A nova senha precisa ter pelo menos 8 caracteres.");
  }

  return {
    ...input,
    nome_completo: nome,
    cpf,
    cargo,
    login,
    data_admissao: data,
    salario_base: salario,
    senha,
    telefone: input.telefone.trim(),
    email: input.email.trim().toLowerCase(),
  };
}

export async function entrar(login: string, senha: string) {
  if (!login.trim() || !senha) throw new Error("Informe seu login e sua senha.");
  if (!supabaseConfigurado()) {
    throw new Error("Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY antes de entrar.");
  }
  try {
    return await rpcLogin(login.trim(), senha);
  } catch (error) {
    throw normalizarErro(error);
  }
}

export async function listarColaboradores(solicitanteId: number, sessao: string) {
  try {
    return await rpcListarColaboradores(solicitanteId, sessao);
  } catch (error) {
    throw normalizarErro(error);
  }
}

export async function listarPerfis(solicitanteId: number, sessao: string) {
  try {
    return await rpcListarPerfis(solicitanteId, sessao);
  } catch (error) {
    throw normalizarErro(error);
  }
}

export async function salvarColaborador(
  solicitanteId: number,
  sessao: string,
  input: ColaboradorInput,
) {
  try {
    const normalized = validarColaboradorInput(input, Boolean(input.id));
    return await rpcSalvarColaboradorAutorizado(solicitanteId, sessao, normalized);
  } catch (error) {
    throw normalizarErro(error);
  }
}

export async function alternarStatusColaborador(
  solicitanteId: number,
  sessao: string,
  colaboradorId: number,
  ativo: boolean,
) {
  try {
    return await rpcAlternarStatusColaborador(solicitanteId, sessao, colaboradorId, ativo);
  } catch (error) {
    throw normalizarErro(error);
  }
}
