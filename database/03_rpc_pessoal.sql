-- =====================================================================
-- ERP Fliperamada TI | RPCs de pessoal e autenticação
-- Executar depois de database/01_schema_ddl.sql no SQL Editor do Supabase.
--
-- O login é próprio (login/senha) e não usa senha_hash no cliente. Depois
-- do BCrypt, o banco cria um token assinado com segredo privado no schema
-- private. Toda RPC administrativa exige esse token e também revalida que
-- o colaborador continua ativo e possui o perfil necessário.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE IF NOT EXISTS private.rpc_security_config (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE,
    session_secret TEXT NOT NULL
);
INSERT INTO private.rpc_security_config (id, session_secret)
VALUES (TRUE, encode(gen_random_bytes(32), 'hex'))
ON CONFLICT (id) DO NOTHING;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON private.rpc_security_config FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.fn_criar_sessao(p_colaborador_id INT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_payload TEXT;
    v_secret TEXT;
BEGIN
    SELECT session_secret INTO v_secret FROM private.rpc_security_config WHERE id = TRUE;
    v_payload := p_colaborador_id::TEXT || ':' || floor(extract(epoch FROM (NOW() + INTERVAL '8 hours')))::BIGINT::TEXT;
    RETURN v_payload || ':' || encode(hmac(v_payload, v_secret, 'sha256'), 'hex');
END;
$$;

CREATE OR REPLACE FUNCTION private.fn_validar_sessao(p_token TEXT, p_colaborador_id INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_payload TEXT;
    v_secret TEXT;
    v_expira BIGINT;
BEGIN
    IF p_token IS NULL OR btrim(p_token) = '' OR p_colaborador_id IS NULL THEN
        RETURN FALSE;
    END IF;

    v_payload := split_part(p_token, ':', 1) || ':' || split_part(p_token, ':', 2);
    IF split_part(v_payload, ':', 1) <> p_colaborador_id::TEXT THEN
        RETURN FALSE;
    END IF;

    v_expira := split_part(v_payload, ':', 2)::BIGINT;
    IF v_expira <= floor(extract(epoch FROM NOW()))::BIGINT THEN
        RETURN FALSE;
    END IF;

    SELECT session_secret INTO v_secret FROM private.rpc_security_config WHERE id = TRUE;
    RETURN split_part(p_token, ':', 3) = encode(hmac(v_payload, v_secret, 'sha256'), 'hex');
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION private.fn_perfil_autorizado(
    p_token TEXT,
    p_colaborador_id INT,
    p_perfis TEXT[]
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, private
AS $$
    SELECT private.fn_validar_sessao(p_token, p_colaborador_id)
       AND EXISTS (
           SELECT 1
             FROM colaboradores c
             JOIN perfis_acesso p ON p.id = c.perfil_id
            WHERE c.id = p_colaborador_id
              AND c.ativo = TRUE
              AND p.nome = ANY(p_perfis)
       );
$$;

-- Remove assinaturas anteriores sem token, evitando deixar uma rota insegura
-- ativa caso este script seja aplicado sobre uma instalação do Dia 2 anterior.
DROP FUNCTION IF EXISTS public.rpc_listar_colaboradores(INT);
DROP FUNCTION IF EXISTS public.rpc_listar_perfis_acesso(INT);
DROP FUNCTION IF EXISTS public.rpc_salvar_colaborador(INT, INT, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, NUMERIC, TEXT, TEXT, INT, BOOLEAN);
DROP FUNCTION IF EXISTS public.rpc_alternar_status_colaborador(INT, INT, BOOLEAN);

CREATE OR REPLACE FUNCTION public.rpc_login(p_login TEXT, p_senha TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_colaborador colaboradores%ROWTYPE;
    v_perfil_nome TEXT;
    v_sessao_token TEXT;
    v_expira BIGINT;
BEGIN
    SELECT c.*
      INTO v_colaborador
      FROM colaboradores c
     WHERE c.login = btrim(p_login)
     LIMIT 1;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Login ou senha inválidos.' USING ERRCODE = 'P0001';
    END IF;

    IF v_colaborador.ativo IS NOT TRUE THEN
        RAISE EXCEPTION 'Colaborador inativo. Procure um administrador.' USING ERRCODE = 'P0001';
    END IF;

    IF p_senha IS NULL OR crypt(p_senha, v_colaborador.senha_hash) <> v_colaborador.senha_hash THEN
        RAISE EXCEPTION 'Login ou senha inválidos.' USING ERRCODE = 'P0001';
    END IF;

    SELECT p.nome INTO v_perfil_nome FROM perfis_acesso p WHERE p.id = v_colaborador.perfil_id;
    UPDATE colaboradores SET ultimo_acesso = NOW() WHERE id = v_colaborador.id;
    v_sessao_token := private.fn_criar_sessao(v_colaborador.id);
    v_expira := split_part(v_sessao_token, ':', 2)::BIGINT;

    RETURN jsonb_build_object(
        'id', v_colaborador.id,
        'nome_completo', v_colaborador.nome_completo,
        'login', v_colaborador.login,
        'cargo', v_colaborador.cargo,
        'perfil_id', v_colaborador.perfil_id,
        'perfil_nome', v_perfil_nome,
        'sessao_token', v_sessao_token,
        'sessao_expira_em', v_expira
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_validar_sessao(
    p_solicitante_id INT,
    p_sessao TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF NOT private.fn_validar_sessao(p_sessao, p_solicitante_id) THEN
        RAISE EXCEPTION 'Sessão expirada. Entre novamente.' USING ERRCODE = 'P0001';
    END IF;

    SELECT jsonb_build_object(
        'id', c.id,
        'nome_completo', c.nome_completo,
        'login', c.login,
        'cargo', c.cargo,
        'perfil_id', c.perfil_id,
        'perfil_nome', p.nome,
        'sessao_token', p_sessao,
        'sessao_expira_em', split_part(p_sessao, ':', 2)::BIGINT
    )
      INTO v_result
      FROM colaboradores c
      JOIN perfis_acesso p ON p.id = c.perfil_id
     WHERE c.id = p_solicitante_id
       AND c.ativo = TRUE;

    IF v_result IS NULL THEN
        RAISE EXCEPTION 'Colaborador inativo ou não encontrado. Entre novamente.' USING ERRCODE = 'P0001';
    END IF;
    RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_listar_colaboradores(
    p_solicitante_id INT,
    p_sessao TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
    IF NOT private.fn_perfil_autorizado(p_sessao, p_solicitante_id, ARRAY['Administrador', 'Gerente']) THEN
        RAISE EXCEPTION 'Apenas Administrador ou Gerente podem listar colaboradores.' USING ERRCODE = '42501';
    END IF;

    RETURN COALESCE((
        SELECT jsonb_agg(to_jsonb(item) ORDER BY item.nome_completo)
          FROM (
              SELECT c.id, c.nome_completo, c.cpf, c.cargo, c.telefone, c.email,
                     c.data_admissao, c.salario_base, c.login, c.perfil_id,
                     p.nome AS perfil_nome, c.ativo, c.ultimo_acesso
                FROM colaboradores c
                JOIN perfis_acesso p ON p.id = c.perfil_id
               ORDER BY c.nome_completo
          ) item
    ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_listar_perfis_acesso(
    p_solicitante_id INT,
    p_sessao TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
BEGIN
    IF NOT private.fn_perfil_autorizado(p_sessao, p_solicitante_id, ARRAY['Administrador', 'Gerente']) THEN
        RAISE EXCEPTION 'Sem permissão para listar perfis de acesso.' USING ERRCODE = '42501';
    END IF;

    RETURN COALESCE((
        SELECT jsonb_agg(to_jsonb(item) ORDER BY item.id)
          FROM (
              SELECT id, nome, descricao
                FROM perfis_acesso
               ORDER BY id
          ) item
    ), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_salvar_colaborador(
    p_solicitante_id INT,
    p_sessao TEXT,
    p_colaborador_id INT,
    p_nome_completo TEXT,
    p_cpf TEXT,
    p_cargo TEXT,
    p_telefone TEXT,
    p_email TEXT,
    p_data_admissao DATE,
    p_salario_base NUMERIC,
    p_login TEXT,
    p_senha TEXT,
    p_perfil_id INT,
    p_ativo BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_id INT;
    v_constraint TEXT;
BEGIN
    IF NOT private.fn_perfil_autorizado(p_sessao, p_solicitante_id, ARRAY['Administrador']) THEN
        RAISE EXCEPTION 'Apenas Administrador pode cadastrar ou editar colaboradores.' USING ERRCODE = '42501';
    END IF;
    IF p_nome_completo IS NULL OR btrim(p_nome_completo) = ''
       OR p_cpf IS NULL OR p_cargo IS NULL OR btrim(p_cargo) = ''
       OR p_data_admissao IS NULL OR p_login IS NULL OR btrim(p_login) = ''
       OR p_perfil_id IS NULL THEN
        RAISE EXCEPTION 'Preencha todos os campos obrigatórios.' USING ERRCODE = '22023';
    END IF;
    IF p_cpf !~ '^[0-9]{11}$' THEN
        RAISE EXCEPTION 'O CPF deve conter 11 dígitos.' USING ERRCODE = '22023';
    END IF;
    IF p_salario_base IS NULL OR p_salario_base < 0 THEN
        RAISE EXCEPTION 'O salário base deve ser maior ou igual a zero.' USING ERRCODE = '22023';
    END IF;
    IF p_senha IS NOT NULL AND btrim(p_senha) <> '' AND char_length(p_senha) < 8 THEN
        RAISE EXCEPTION 'A senha precisa ter pelo menos 8 caracteres.' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM perfis_acesso WHERE id = p_perfil_id) THEN
        RAISE EXCEPTION 'Perfil de acesso não encontrado.' USING ERRCODE = '22023';
    END IF;

    IF p_colaborador_id IS NULL THEN
        IF p_senha IS NULL OR char_length(p_senha) < 8 THEN
            RAISE EXCEPTION 'A senha precisa ter pelo menos 8 caracteres no cadastro.' USING ERRCODE = '22023';
        END IF;
        INSERT INTO colaboradores (
            nome_completo, cpf, cargo, telefone, email, data_admissao,
            salario_base, login, senha_hash, perfil_id, ativo
        ) VALUES (
            btrim(p_nome_completo), p_cpf, btrim(p_cargo), NULLIF(btrim(p_telefone), ''),
            NULLIF(lower(btrim(p_email)), ''), p_data_admissao, p_salario_base,
            btrim(p_login), crypt(p_senha, gen_salt('bf', 12)), p_perfil_id,
            COALESCE(p_ativo, TRUE)
        ) RETURNING id INTO v_id;
    ELSE
        IF NOT EXISTS (SELECT 1 FROM colaboradores WHERE id = p_colaborador_id) THEN
            RAISE EXCEPTION 'Colaborador não encontrado.' USING ERRCODE = 'P0001';
        END IF;
        IF p_colaborador_id = p_solicitante_id AND p_ativo IS FALSE THEN
            RAISE EXCEPTION 'Você não pode inativar a própria conta.' USING ERRCODE = '42501';
        END IF;
        UPDATE colaboradores
           SET nome_completo = btrim(p_nome_completo), cpf = p_cpf,
               cargo = btrim(p_cargo), telefone = NULLIF(btrim(p_telefone), ''),
               email = NULLIF(lower(btrim(p_email)), ''), data_admissao = p_data_admissao,
               salario_base = p_salario_base, login = btrim(p_login),
               senha_hash = CASE WHEN p_senha IS NOT NULL AND btrim(p_senha) <> ''
                   THEN crypt(p_senha, gen_salt('bf', 12)) ELSE senha_hash END,
               perfil_id = p_perfil_id, ativo = COALESCE(p_ativo, ativo)
         WHERE id = p_colaborador_id
         RETURNING id INTO v_id;
    END IF;

    RETURN (SELECT to_jsonb(item) FROM (
        SELECT c.id, c.nome_completo, c.cpf, c.cargo, c.telefone, c.email,
               c.data_admissao, c.salario_base, c.login, c.perfil_id,
               p.nome AS perfil_nome, c.ativo, c.ultimo_acesso
          FROM colaboradores c JOIN perfis_acesso p ON p.id = c.perfil_id
         WHERE c.id = v_id
    ) item);
EXCEPTION
    WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;
        IF v_constraint ILIKE '%cpf%' THEN
            RAISE EXCEPTION 'Este CPF já está cadastrado.' USING ERRCODE = '23505';
        ELSIF v_constraint ILIKE '%login%' THEN
            RAISE EXCEPTION 'Este login já está em uso.' USING ERRCODE = '23505';
        ELSE
            RAISE EXCEPTION 'Já existe um colaborador com estes dados.' USING ERRCODE = '23505';
        END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_alternar_status_colaborador(
    p_solicitante_id INT,
    p_sessao TEXT,
    p_colaborador_id INT,
    p_ativo BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private
AS $$
DECLARE
    v_id INT;
BEGIN
    IF NOT private.fn_perfil_autorizado(p_sessao, p_solicitante_id, ARRAY['Administrador']) THEN
        RAISE EXCEPTION 'Apenas Administrador pode alterar o status de colaboradores.' USING ERRCODE = '42501';
    END IF;
    IF p_solicitante_id = p_colaborador_id AND p_ativo IS FALSE THEN
        RAISE EXCEPTION 'Você não pode inativar a própria conta.' USING ERRCODE = '42501';
    END IF;
    UPDATE colaboradores SET ativo = p_ativo WHERE id = p_colaborador_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN
        RAISE EXCEPTION 'Colaborador não encontrado.' USING ERRCODE = 'P0001';
    END IF;
    RETURN (SELECT to_jsonb(item) FROM (
        SELECT c.id, c.nome_completo, c.cpf, c.cargo, c.telefone, c.email,
               c.data_admissao, c.salario_base, c.login, c.perfil_id,
               p.nome AS perfil_nome, c.ativo, c.ultimo_acesso
          FROM colaboradores c JOIN perfis_acesso p ON p.id = c.perfil_id
         WHERE c.id = v_id
    ) item);
END;
$$;

GRANT EXECUTE ON FUNCTION public.rpc_login(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_validar_sessao(INT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_listar_colaboradores(INT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_listar_perfis_acesso(INT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_salvar_colaborador(INT, TEXT, INT, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, NUMERIC, TEXT, TEXT, INT, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_alternar_status_colaborador(INT, TEXT, INT, BOOLEAN) TO anon, authenticated;
