-- =====================================================================
-- ERP Fliperamada TI  |  01_schema_ddl.sql
-- SGBD: PostgreSQL 15+  |  Normalização: 3FN
-- Regras: RN-06 (exclusão lógica), RN-07 (saída p/ manutenção),
--         RNF-05 (auditoria: carimbo de data/hora + colaborador)
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. perfis_acesso
-- ---------------------------------------------------------------------
CREATE TABLE perfis_acesso (
    id        INT GENERATED ALWAYS AS IDENTITY,
    nome      VARCHAR(30)  NOT NULL,
    descricao VARCHAR(255) NOT NULL,
    CONSTRAINT pk_perfis_acesso PRIMARY KEY (id),
    CONSTRAINT uq_perfis_acesso_nome UNIQUE (nome),
    CONSTRAINT ck_perfis_acesso_nome
        CHECK (nome IN ('Administrador', 'Gerente', 'Operador de Caixa', 'Técnico'))
);

-- ---------------------------------------------------------------------
-- 2. colaboradores
-- ---------------------------------------------------------------------
CREATE TABLE colaboradores (
    id             INT GENERATED ALWAYS AS IDENTITY,
    nome_completo  VARCHAR(120) NOT NULL,
    cpf            CHAR(11)     NOT NULL,           -- somente dígitos
    cargo          VARCHAR(60)  NOT NULL,
    telefone       VARCHAR(20),
    email          VARCHAR(120),
    data_admissao  DATE         NOT NULL,
    salario_base   NUMERIC(10,2) NOT NULL DEFAULT 0,
    login          VARCHAR(40)  NOT NULL,
    senha_hash     VARCHAR(72)  NOT NULL,           -- BCrypt (60 chars)
    perfil_id      INT          NOT NULL,
    ativo          BOOLEAN      NOT NULL DEFAULT TRUE,
    ultimo_acesso  TIMESTAMP,
    CONSTRAINT pk_colaboradores PRIMARY KEY (id),
    CONSTRAINT uq_colaboradores_cpf   UNIQUE (cpf),
    CONSTRAINT uq_colaboradores_login UNIQUE (login),
    CONSTRAINT fk_colaboradores_perfil FOREIGN KEY (perfil_id)
        REFERENCES perfis_acesso (id) ON DELETE RESTRICT,
    CONSTRAINT ck_colaboradores_cpf     CHECK (cpf ~ '^[0-9]{11}$'),
    CONSTRAINT ck_colaboradores_salario CHECK (salario_base >= 0),
    CONSTRAINT ck_colaboradores_senha_bcrypt
        CHECK (senha_hash ~ '^\$2[abxy]\$[0-9]{2}\$[./A-Za-z0-9]{53}$')
);

-- ---------------------------------------------------------------------
-- 3. escalas_turnos
-- ---------------------------------------------------------------------
CREATE TABLE escalas_turnos (
    id                    INT GENERATED ALWAYS AS IDENTITY,
    colaborador_id        INT         NOT NULL,
    turno                 VARCHAR(25) NOT NULL,
    data_escala           DATE        NOT NULL,     -- dia da semana é derivável da data
    hora_inicio_prevista  TIME        NOT NULL,
    hora_fim_prevista     TIME        NOT NULL,
    CONSTRAINT pk_escalas_turnos PRIMARY KEY (id),
    CONSTRAINT uq_escalas_turnos UNIQUE (colaborador_id, data_escala, turno),
    CONSTRAINT fk_escalas_colaborador FOREIGN KEY (colaborador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_escalas_turno
        CHECK (turno IN ('Manhã', 'Tarde', 'Noite/Fim de Semana')),
    CONSTRAINT ck_escalas_horarios CHECK (hora_fim_prevista <> hora_inicio_prevista)
);

-- ---------------------------------------------------------------------
-- 4. registros_ponto
-- ---------------------------------------------------------------------
CREATE TABLE registros_ponto (
    id              INT GENERATED ALWAYS AS IDENTITY,
    colaborador_id  INT       NOT NULL,
    inicio_expediente TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fim_expediente    TIMESTAMP,
    CONSTRAINT pk_registros_ponto PRIMARY KEY (id),
    CONSTRAINT fk_ponto_colaborador FOREIGN KEY (colaborador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_ponto_intervalo
        CHECK (fim_expediente IS NULL OR fim_expediente > inicio_expediente)
);
-- no máximo um expediente em aberto por colaborador
CREATE UNIQUE INDEX uq_ponto_aberto_por_colaborador
    ON registros_ponto (colaborador_id) WHERE fim_expediente IS NULL;

-- ---------------------------------------------------------------------
-- 5. fornecedores
-- ---------------------------------------------------------------------
CREATE TABLE fornecedores (
    id                     INT GENERATED ALWAYS AS IDENTITY,
    razao_social           VARCHAR(150) NOT NULL,
    documento              VARCHAR(14)  NOT NULL,   -- CNPJ (14) ou CPF (11), só dígitos
    nome_contato           VARCHAR(100),
    telefone               VARCHAR(20),
    email                  VARCHAR(120),
    categoria_fornecimento VARCHAR(60)  NOT NULL,
    ativo                  BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_fornecedores PRIMARY KEY (id),
    CONSTRAINT uq_fornecedores_documento UNIQUE (documento),
    CONSTRAINT ck_fornecedores_documento
        CHECK (documento ~ '^([0-9]{11}|[0-9]{14})$')
);

-- ---------------------------------------------------------------------
-- 6. produtos
-- ---------------------------------------------------------------------
CREATE TABLE produtos (
    id              INT GENERATED ALWAYS AS IDENTITY,
    codigo_interno  VARCHAR(30)  NOT NULL,
    nome            VARCHAR(120) NOT NULL,
    categoria       VARCHAR(30)  NOT NULL,
    unidade_medida  VARCHAR(10)  NOT NULL DEFAULT 'UN',
    preco_custo     NUMERIC(10,2) NOT NULL DEFAULT 0,
    preco_venda     NUMERIC(10,2) NOT NULL DEFAULT 0,
    estoque_atual   INT          NOT NULL DEFAULT 0,  -- mantido por trigger (ver abaixo)
    estoque_minimo  INT          NOT NULL DEFAULT 0,
    ativo           BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_produtos PRIMARY KEY (id),
    CONSTRAINT uq_produtos_codigo UNIQUE (codigo_interno),
    CONSTRAINT ck_produtos_categoria
        CHECK (categoria IN ('Fichas/Créditos', 'Bebidas', 'Snacks', 'Peças de Manutenção')),
    CONSTRAINT ck_produtos_preco_custo    CHECK (preco_custo    >= 0),
    CONSTRAINT ck_produtos_preco_venda    CHECK (preco_venda    >= 0),
    CONSTRAINT ck_produtos_estoque_atual  CHECK (estoque_atual  >= 0),
    CONSTRAINT ck_produtos_estoque_minimo CHECK (estoque_minimo >= 0)
);

-- ---------------------------------------------------------------------
-- 7. maquinas_arcade
-- ---------------------------------------------------------------------
CREATE TABLE maquinas_arcade (
    id                 INT GENERATED ALWAYS AS IDENTITY,
    nome_jogo          VARCHAR(120) NOT NULL,
    numero_patrimonio  VARCHAR(30)  NOT NULL,
    data_aquisicao     DATE         NOT NULL,
    status_operacional VARCHAR(20)  NOT NULL DEFAULT 'Ativa',
    CONSTRAINT pk_maquinas_arcade PRIMARY KEY (id),
    CONSTRAINT uq_maquinas_patrimonio UNIQUE (numero_patrimonio),
    CONSTRAINT ck_maquinas_status
        CHECK (status_operacional IN ('Ativa', 'Em Manutenção', 'Inativa'))
);

-- ---------------------------------------------------------------------
-- 9. caixas  (criada antes de vendas e movimentacoes_estoque, que a referenciam)
-- ---------------------------------------------------------------------
CREATE TABLE caixas (
    id                         INT GENERATED ALWAYS AS IDENTITY,
    colaborador_id             INT          NOT NULL,   -- quem abriu
    data_abertura              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    valor_inicial              NUMERIC(10,2) NOT NULL DEFAULT 0,
    data_fechamento            TIMESTAMP,
    fechado_por_id             INT,                     -- quem fechou (auditoria)
    valor_esperado_sistema     NUMERIC(10,2),
    valor_conferido_informado  NUMERIC(10,2),
    diferenca_quebra           NUMERIC(10,2),           -- snapshot do fechamento
    justificativa_quebra       VARCHAR(255),
    status                     VARCHAR(10)  NOT NULL DEFAULT 'ABERTO',
    CONSTRAINT pk_caixas PRIMARY KEY (id),
    CONSTRAINT fk_caixas_colaborador FOREIGN KEY (colaborador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT fk_caixas_fechado_por FOREIGN KEY (fechado_por_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_caixas_status        CHECK (status IN ('ABERTO', 'FECHADO')),
    CONSTRAINT ck_caixas_valor_inicial CHECK (valor_inicial >= 0),
    CONSTRAINT ck_caixas_valores_fech
        CHECK (   (valor_esperado_sistema    IS NULL OR valor_esperado_sistema    >= 0)
              AND (valor_conferido_informado IS NULL OR valor_conferido_informado >= 0)),
    CONSTRAINT ck_caixas_ciclo CHECK (
        (status = 'ABERTO'
            AND data_fechamento IS NULL AND fechado_por_id IS NULL
            AND valor_esperado_sistema IS NULL AND valor_conferido_informado IS NULL
            AND diferenca_quebra IS NULL)
        OR
        (status = 'FECHADO'
            AND data_fechamento IS NOT NULL AND fechado_por_id IS NOT NULL
            AND valor_esperado_sistema IS NOT NULL AND valor_conferido_informado IS NOT NULL
            AND diferenca_quebra IS NOT NULL
            AND data_fechamento >= data_abertura)
    ),
    CONSTRAINT ck_caixas_diferenca CHECK (
        diferenca_quebra IS NULL
        OR diferenca_quebra = valor_conferido_informado - valor_esperado_sistema),
    CONSTRAINT ck_caixas_justificativa_quebra CHECK (
        diferenca_quebra IS NULL OR diferenca_quebra = 0
        OR (justificativa_quebra IS NOT NULL AND btrim(justificativa_quebra) <> ''))
);
-- um colaborador só pode ter um caixa aberto por vez
CREATE UNIQUE INDEX uq_caixa_aberto_por_colaborador
    ON caixas (colaborador_id) WHERE status = 'ABERTO';

-- ---------------------------------------------------------------------
-- 11. vendas
-- ---------------------------------------------------------------------
CREATE TABLE vendas (
    id                           INT GENERATED ALWAYS AS IDENTITY,
    caixa_id                     INT          NOT NULL,
    operador_id                  INT          NOT NULL,
    data_hora                    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal                     NUMERIC(10,2) NOT NULL DEFAULT 0,
    desconto                     NUMERIC(10,2) NOT NULL DEFAULT 0,
    valor_total                  NUMERIC(10,2) NOT NULL DEFAULT 0,
    status                       VARCHAR(10)  NOT NULL DEFAULT 'CONCLUIDA',
    motivo_cancelamento          VARCHAR(255),
    autorizador_cancelamento_id  INT,
    CONSTRAINT pk_vendas PRIMARY KEY (id),
    CONSTRAINT fk_vendas_caixa FOREIGN KEY (caixa_id)
        REFERENCES caixas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_vendas_operador FOREIGN KEY (operador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT fk_vendas_autorizador FOREIGN KEY (autorizador_cancelamento_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_vendas_status    CHECK (status IN ('CONCLUIDA', 'CANCELADA')),
    CONSTRAINT ck_vendas_subtotal  CHECK (subtotal >= 0),
    CONSTRAINT ck_vendas_desconto  CHECK (desconto >= 0 AND desconto <= subtotal),
    CONSTRAINT ck_vendas_total     CHECK (valor_total >= 0 AND valor_total = subtotal - desconto),
    CONSTRAINT ck_vendas_cancelamento CHECK (
        status <> 'CANCELADA'
        OR (motivo_cancelamento IS NOT NULL AND btrim(motivo_cancelamento) <> ''
            AND autorizador_cancelamento_id IS NOT NULL))
);

-- ---------------------------------------------------------------------
-- 8. movimentacoes_estoque
-- ---------------------------------------------------------------------
CREATE TABLE movimentacoes_estoque (
    id                   INT GENERATED ALWAYS AS IDENTITY,
    produto_id           INT          NOT NULL,
    tipo                 VARCHAR(20)  NOT NULL,
    quantidade           INT          NOT NULL,
    custo_unitario       NUMERIC(10,2) NOT NULL DEFAULT 0,
    motivo_justificativa VARCHAR(255),
    data_hora            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    colaborador_id       INT          NOT NULL,
    fornecedor_id        INT,
    maquina_id           INT,
    venda_id             INT,
    CONSTRAINT pk_movimentacoes_estoque PRIMARY KEY (id),
    CONSTRAINT fk_movest_produto FOREIGN KEY (produto_id)
        REFERENCES produtos (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movest_colaborador FOREIGN KEY (colaborador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movest_fornecedor FOREIGN KEY (fornecedor_id)
        REFERENCES fornecedores (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movest_maquina FOREIGN KEY (maquina_id)
        REFERENCES maquinas_arcade (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movest_venda FOREIGN KEY (venda_id)
        REFERENCES vendas (id) ON DELETE RESTRICT,
    CONSTRAINT ck_movest_tipo CHECK (tipo IN (
        'ENTRADA_COMPRA', 'SAIDA_VENDA', 'SAIDA_MANUTENCAO',
        'SAIDA_PERDA_AVARIA', 'ESTORNO_ENTRADA', 'ESTORNO_SAIDA')),
    CONSTRAINT ck_movest_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_movest_custo      CHECK (custo_unitario >= 0),
    CONSTRAINT ck_movest_motivo_nao_vazio
        CHECK (motivo_justificativa IS NULL OR btrim(motivo_justificativa) <> ''),
    -- RN-07: saída para manutenção exige máquina e justificativa
    CONSTRAINT ck_movest_rn07 CHECK (
        tipo <> 'SAIDA_MANUTENCAO'
        OR (maquina_id IS NOT NULL AND motivo_justificativa IS NOT NULL)),
    -- coerência adicional: venda vinculada à saída por venda; motivo em perdas/estornos
    CONSTRAINT ck_movest_saida_venda CHECK (tipo <> 'SAIDA_VENDA' OR venda_id IS NOT NULL),
    CONSTRAINT ck_movest_motivo_perda_estorno CHECK (
        tipo NOT IN ('SAIDA_PERDA_AVARIA', 'ESTORNO_ENTRADA', 'ESTORNO_SAIDA')
        OR motivo_justificativa IS NOT NULL)
);

-- ---------------------------------------------------------------------
-- 12. itens_venda
-- ---------------------------------------------------------------------
CREATE TABLE itens_venda (
    id                        INT GENERATED ALWAYS AS IDENTITY,
    venda_id                  INT          NOT NULL,
    produto_id                INT          NOT NULL,
    quantidade                INT          NOT NULL,
    preco_unitario_praticado  NUMERIC(10,2) NOT NULL,
    subtotal_item             NUMERIC(10,2) NOT NULL,
    CONSTRAINT pk_itens_venda PRIMARY KEY (id),
    CONSTRAINT uq_itens_venda_produto UNIQUE (venda_id, produto_id),
    CONSTRAINT fk_itens_venda_venda FOREIGN KEY (venda_id)
        REFERENCES vendas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_itens_venda_produto FOREIGN KEY (produto_id)
        REFERENCES produtos (id) ON DELETE RESTRICT,
    CONSTRAINT ck_itens_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_itens_preco      CHECK (preco_unitario_praticado >= 0),
    CONSTRAINT ck_itens_subtotal   CHECK (subtotal_item = quantidade * preco_unitario_praticado)
);

-- ---------------------------------------------------------------------
-- 13. pagamentos_venda  (pagamento combinado: N formas por venda)
-- ---------------------------------------------------------------------
CREATE TABLE pagamentos_venda (
    id               INT GENERATED ALWAYS AS IDENTITY,
    venda_id         INT          NOT NULL,
    forma_pagamento  VARCHAR(10)  NOT NULL,
    valor_pago       NUMERIC(10,2) NOT NULL,
    CONSTRAINT pk_pagamentos_venda PRIMARY KEY (id),
    CONSTRAINT fk_pagvenda_venda FOREIGN KEY (venda_id)
        REFERENCES vendas (id) ON DELETE RESTRICT,
    CONSTRAINT ck_pagvenda_forma CHECK (forma_pagamento IN ('DINHEIRO', 'PIX', 'DEBITO', 'CREDITO')),
    CONSTRAINT ck_pagvenda_valor CHECK (valor_pago > 0)
);

-- ---------------------------------------------------------------------
-- 10. movimentacoes_caixa
-- ---------------------------------------------------------------------
CREATE TABLE movimentacoes_caixa (
    id               INT GENERATED ALWAYS AS IDENTITY,
    caixa_id         INT          NOT NULL,
    venda_id         INT,                       -- obrigatório p/ recebimento/estorno de venda
    tipo             VARCHAR(20)  NOT NULL,
    forma_pagamento  VARCHAR(10)  NOT NULL,
    valor            NUMERIC(10,2) NOT NULL,
    justificativa    VARCHAR(255),
    data_hora        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    operador_id      INT          NOT NULL,
    autorizador_id   INT,                       -- alçada Gerente/Admin
    CONSTRAINT pk_movimentacoes_caixa PRIMARY KEY (id),
    CONSTRAINT fk_movcx_caixa FOREIGN KEY (caixa_id)
        REFERENCES caixas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movcx_venda FOREIGN KEY (venda_id)
        REFERENCES vendas (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movcx_operador FOREIGN KEY (operador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movcx_autorizador FOREIGN KEY (autorizador_id)
        REFERENCES colaboradores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_movcx_tipo CHECK (tipo IN (
        'SUPRIMENTO', 'SANGRIA', 'RECEBIMENTO_VENDA', 'ESTORNO_VENDA')),
    CONSTRAINT ck_movcx_forma  CHECK (forma_pagamento IN ('DINHEIRO', 'PIX', 'DEBITO', 'CREDITO')),
    CONSTRAINT ck_movcx_valor  CHECK (valor > 0),
    -- justificativa obrigatória para sangria/suprimento
    CONSTRAINT ck_movcx_justificativa CHECK (
        tipo NOT IN ('SUPRIMENTO', 'SANGRIA')
        OR (justificativa IS NOT NULL AND btrim(justificativa) <> '')),
    -- sangria/suprimento movimentam somente dinheiro em espécie
    CONSTRAINT ck_movcx_dinheiro CHECK (
        tipo NOT IN ('SUPRIMENTO', 'SANGRIA') OR forma_pagamento = 'DINHEIRO'),
    CONSTRAINT ck_movcx_venda CHECK (
        tipo NOT IN ('RECEBIMENTO_VENDA', 'ESTORNO_VENDA') OR venda_id IS NOT NULL),
    CONSTRAINT ck_movcx_autorizador_distinto CHECK (
        autorizador_id IS NULL OR autorizador_id <> operador_id)
);

-- ---------------------------------------------------------------------
-- 14. contas_financeiras
-- ---------------------------------------------------------------------
CREATE TABLE contas_financeiras (
    id                    INT GENERATED ALWAYS AS IDENTITY,
    tipo                  VARCHAR(10)  NOT NULL,
    descricao             VARCHAR(200) NOT NULL,
    categoria_financeira  VARCHAR(40)  NOT NULL,   -- aluguel, energia, internet, fornecedores, folha...
    fornecedor_id         INT,
    valor                 NUMERIC(10,2) NOT NULL,
    data_vencimento       DATE         NOT NULL,
    data_pagamento        DATE,
    status                VARCHAR(10)  NOT NULL DEFAULT 'PENDENTE',
    CONSTRAINT pk_contas_financeiras PRIMARY KEY (id),
    CONSTRAINT fk_contas_fornecedor FOREIGN KEY (fornecedor_id)
        REFERENCES fornecedores (id) ON DELETE RESTRICT,
    CONSTRAINT ck_contas_tipo   CHECK (tipo IN ('PAGAR', 'RECEBER')),
    CONSTRAINT ck_contas_valor  CHECK (valor > 0),
    CONSTRAINT ck_contas_status CHECK (status IN ('PENDENTE', 'PAGO', 'ATRASADO')),
    CONSTRAINT ck_contas_pagamento CHECK (
        (status = 'PAGO' AND data_pagamento IS NOT NULL)
        OR (status <> 'PAGO' AND data_pagamento IS NULL))
);

-- =====================================================================
-- ÍNDICES (chaves estrangeiras, datas e status)
-- =====================================================================
CREATE INDEX ix_colaboradores_perfil        ON colaboradores (perfil_id);
CREATE INDEX ix_colaboradores_ativo         ON colaboradores (ativo);
CREATE INDEX ix_escalas_data                ON escalas_turnos (data_escala);
CREATE INDEX ix_ponto_colab_inicio          ON registros_ponto (colaborador_id, inicio_expediente);
CREATE INDEX ix_fornecedores_ativo          ON fornecedores (ativo);
CREATE INDEX ix_produtos_categoria          ON produtos (categoria);
CREATE INDEX ix_produtos_ativo              ON produtos (ativo);
CREATE INDEX ix_produtos_estoque_baixo      ON produtos (id) WHERE estoque_atual <= estoque_minimo;
CREATE INDEX ix_maquinas_status             ON maquinas_arcade (status_operacional);
CREATE INDEX ix_movest_produto_data         ON movimentacoes_estoque (produto_id, data_hora);
CREATE INDEX ix_movest_data                 ON movimentacoes_estoque (data_hora);
CREATE INDEX ix_movest_tipo                 ON movimentacoes_estoque (tipo);
CREATE INDEX ix_movest_colaborador          ON movimentacoes_estoque (colaborador_id);
CREATE INDEX ix_movest_fornecedor           ON movimentacoes_estoque (fornecedor_id);
CREATE INDEX ix_movest_maquina              ON movimentacoes_estoque (maquina_id);
CREATE INDEX ix_movest_venda                ON movimentacoes_estoque (venda_id);
CREATE INDEX ix_caixas_colaborador          ON caixas (colaborador_id);
CREATE INDEX ix_caixas_abertura             ON caixas (data_abertura);
CREATE INDEX ix_caixas_status               ON caixas (status);
CREATE INDEX ix_movcx_caixa_data            ON movimentacoes_caixa (caixa_id, data_hora);
CREATE INDEX ix_movcx_venda                 ON movimentacoes_caixa (venda_id);
CREATE INDEX ix_movcx_operador              ON movimentacoes_caixa (operador_id);
CREATE INDEX ix_movcx_tipo                  ON movimentacoes_caixa (tipo);
CREATE INDEX ix_vendas_caixa                ON vendas (caixa_id);
CREATE INDEX ix_vendas_operador             ON vendas (operador_id);
CREATE INDEX ix_vendas_data                 ON vendas (data_hora);
CREATE INDEX ix_vendas_status               ON vendas (status);
CREATE INDEX ix_itens_venda_produto         ON itens_venda (produto_id);
CREATE INDEX ix_pagvenda_venda              ON pagamentos_venda (venda_id);
CREATE INDEX ix_contas_fornecedor           ON contas_financeiras (fornecedor_id);
CREATE INDEX ix_contas_vencimento_status    ON contas_financeiras (data_vencimento, status);

-- =====================================================================
-- TRIGGERS DE INTEGRIDADE
-- =====================================================================

-- (a) Mantém produtos.estoque_atual a partir das movimentações.
--     Saída maior que o saldo viola ck_produtos_estoque_atual e aborta a operação.
CREATE OR REPLACE FUNCTION fn_aplica_movimentacao_estoque() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE produtos
       SET estoque_atual = estoque_atual +
           CASE WHEN NEW.tipo IN ('ENTRADA_COMPRA', 'ESTORNO_SAIDA')
                THEN NEW.quantidade ELSE -NEW.quantidade END
     WHERE id = NEW.produto_id;
    RETURN NEW;
END $$;

CREATE TRIGGER trg_movest_aplica_estoque
    AFTER INSERT ON movimentacoes_estoque
    FOR EACH ROW EXECUTE FUNCTION fn_aplica_movimentacao_estoque();

-- (b) RN-06: proíbe exclusão física nas tabelas com histórico.
CREATE OR REPLACE FUNCTION fn_bloqueia_exclusao_fisica() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'RN-06: exclusão física proibida em "%". Use exclusão lógica (ativo/status).', TG_TABLE_NAME;
    RETURN NULL;
END $$;

-- (c) RNF-05: lançamentos de estoque e caixa são imutáveis (correção só por estorno).
CREATE OR REPLACE FUNCTION fn_bloqueia_alteracao_lancamento() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'RNF-05: lançamento imutável em "%". Registre um estorno.', TG_TABLE_NAME;
    RETURN NULL;
END $$;

DO $$
DECLARE t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'perfis_acesso', 'colaboradores', 'escalas_turnos', 'registros_ponto',
        'fornecedores', 'produtos', 'maquinas_arcade', 'movimentacoes_estoque',
        'caixas', 'movimentacoes_caixa', 'vendas', 'itens_venda',
        'pagamentos_venda', 'contas_financeiras']
    LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%s_sem_delete BEFORE DELETE ON %I
             FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_exclusao_fisica()', t, t);
    END LOOP;
END $$;

CREATE TRIGGER trg_movest_imutavel
    BEFORE UPDATE ON movimentacoes_estoque
    FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_alteracao_lancamento();
CREATE TRIGGER trg_movcx_imutavel
    BEFORE UPDATE ON movimentacoes_caixa
    FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_alteracao_lancamento();

COMMIT;
