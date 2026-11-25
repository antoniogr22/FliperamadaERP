-- =====================================================================
-- ERP Fliperamada TI  |  02_seed_dml.sql
-- Executar APÓS 01_schema_ddl.sql. Dados fictícios para desenvolvimento.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Perfis de acesso
-- ---------------------------------------------------------------------
INSERT INTO perfis_acesso (nome, descricao) VALUES
 ('Administrador',     'Acesso total ao sistema, incluindo configurações, usuários e relatórios financeiros.'),
 ('Gerente',           'Gestão operacional: estoque, escalas, financeiro e autorização de sangrias/cancelamentos.'),
 ('Operador de Caixa', 'Abertura/fechamento de caixa, vendas e recebimentos no balcão.'),
 ('Técnico',           'Manutenção das máquinas de arcade e consumo de peças de manutenção.');

-- ---------------------------------------------------------------------
-- 2. Colaboradores (hashes BCrypt, custo 12)
--    SENHAS EM TEXTO PLANO (documentar no README; trocar no 1º acesso):
--      admin   -> Admin@123
--      gerente -> Gerente@123
--      caixa   -> Caixa@123
--      tecnico -> Tecnico@123
--    CPFs fictícios (somente formato).
-- ---------------------------------------------------------------------
INSERT INTO colaboradores
    (nome_completo, cpf, cargo, telefone, email, data_admissao, salario_base, login, senha_hash, perfil_id)
VALUES
 ('Carlos Eduardo Menezes', '52998224725', 'Administrador Geral', '(55) 99100-0001', 'carlos.menezes@fliperamada.com.br',
  DATE '2024-01-15', 6500.00, 'admin',
  '$2b$12$GWmbUgZIs9DMdFQiLvuSMOMe.K39Yp50lVJeCg8SaNbDCUTKR2Ow6',
  (SELECT id FROM perfis_acesso WHERE nome = 'Administrador')),
 ('Fernanda Lopes Ribeiro', '11144477735', 'Gerente de Operações', '(55) 99100-0002', 'fernanda.ribeiro@fliperamada.com.br',
  DATE '2024-03-01', 4200.00, 'gerente',
  '$2b$12$b5ltIJ5w18S1gYi1aLrR0uG6ozbW.pprllDzmwtF0SQ3Lk4lo27wm',
  (SELECT id FROM perfis_acesso WHERE nome = 'Gerente')),
 ('João Pedro Almeida', '12345678909', 'Operador de Caixa', '(55) 99100-0003', 'joao.almeida@fliperamada.com.br',
  DATE '2024-06-10', 2100.00, 'caixa',
  '$2b$12$XMfUqiDa9BYhTFCtrWHVduUbJ8PpNQ6wh/vCNXhivP8WSmx.FZf5y',
  (SELECT id FROM perfis_acesso WHERE nome = 'Operador de Caixa')),
 ('Marcos Vinícius Teixeira', '39053344705', 'Técnico de Manutenção', '(55) 99100-0004', 'marcos.teixeira@fliperamada.com.br',
  DATE '2024-08-20', 3000.00, 'tecnico',
  '$2b$12$7b4Y/68aCVVbdoY3tKekS.iYe3CPyL7wSLxFtrvkegdjndoXekOQK',
  (SELECT id FROM perfis_acesso WHERE nome = 'Técnico'));

-- ---------------------------------------------------------------------
-- 3. Fornecedores (CNPJs fictícios)
-- ---------------------------------------------------------------------
INSERT INTO fornecedores
    (razao_social, documento, nome_contato, telefone, email, categoria_fornecimento)
VALUES
 ('Distribuidora Sul Bebidas e Snacks Ltda', '11222333000181', 'Ricardo Souza',  '(55) 3312-1001', 'vendas@sulbebidas.com.br',  'Bebidas e Snacks'),
 ('FichaMax Cartões e Créditos Eireli',      '11444777000161', 'Patrícia Gomes', '(51) 3222-2002', 'comercial@fichamax.com.br',  'Fichas e Cartões'),
 ('Arcade Parts Eletrônica Ltda',            '00000000000191', 'Eduardo Prado',  '(11) 4004-3003', 'suporte@arcadeparts.com.br', 'Peças Eletrônicas');

-- ---------------------------------------------------------------------
-- 4. Produtos (estoque_atual inicia em 0; saldo vem das entradas abaixo)
-- ---------------------------------------------------------------------
INSERT INTO produtos
    (codigo_interno, nome, categoria, unidade_medida, preco_custo, preco_venda, estoque_minimo)
VALUES
 ('FIC-001', 'Ficha Avulsa',                    'Fichas/Créditos',     'UN',  0.50,  1.00, 200),
 ('FIC-002', 'Cartão Recarregável',             'Fichas/Créditos',     'UN',  3.00, 10.00,  20),
 ('BEB-001', 'Refrigerante Lata 350ml',         'Bebidas',             'UN',  2.20,  5.00,  24),
 ('BEB-002', 'Água Mineral 500ml',              'Bebidas',             'UN',  0.90,  3.00,  24),
 ('BEB-003', 'Energético 269ml',                'Bebidas',             'UN',  4.50,  9.00,  12),
 ('SNK-001', 'Barra de Chocolate 90g',          'Snacks',              'UN',  2.50,  6.00,  15),
 ('SNK-002', 'Salgadinho de Milho 60g',         'Snacks',              'UN',  2.80,  6.50,  15),
 ('PEC-001', 'Joystick Arcade 8 Direções',      'Peças de Manutenção', 'UN', 18.00,  0.00,   4),
 ('PEC-002', 'Botão Arcade Iluminado 30mm',     'Peças de Manutenção', 'UN',  4.00,  0.00,  10),
 ('PEC-003', 'Fonte Chaveada 12V 20A',          'Peças de Manutenção', 'UN', 65.00,  0.00,   2);

-- ---------------------------------------------------------------------
-- 5. Carga inicial de estoque via ENTRADA_COMPRA (o trigger atualiza estoque_atual)
--    BEB-003 (8 <= 12) e PEC-001 (3 <= 4) ficam em alerta de estoque mínimo.
-- ---------------------------------------------------------------------
INSERT INTO movimentacoes_estoque
    (produto_id, tipo, quantidade, custo_unitario, motivo_justificativa, colaborador_id, fornecedor_id)
SELECT p.id, 'ENTRADA_COMPRA', v.qtd, p.preco_custo, 'Carga inicial de estoque',
       (SELECT id FROM colaboradores WHERE login = 'gerente'),
       (SELECT id FROM fornecedores  WHERE documento = v.doc_fornecedor)
FROM (VALUES
    ('FIC-001', 1000, '11444777000161'),
    ('FIC-002',   60, '11444777000161'),
    ('BEB-001',   96, '11222333000181'),
    ('BEB-002',   72, '11222333000181'),
    ('BEB-003',    8, '11222333000181'),   -- alerta
    ('SNK-001',   40, '11222333000181'),
    ('SNK-002',   45, '11222333000181'),
    ('PEC-001',    3, '00000000000191'),   -- alerta
    ('PEC-002',   30, '00000000000191'),
    ('PEC-003',    5, '00000000000191')
) AS v(codigo, qtd, doc_fornecedor)
JOIN produtos p ON p.codigo_interno = v.codigo;

-- ---------------------------------------------------------------------
-- 6. Máquinas de arcade
-- ---------------------------------------------------------------------
INSERT INTO maquinas_arcade (nome_jogo, numero_patrimonio, data_aquisicao, status_operacional) VALUES
 ('Street Fighter II Champion Edition', 'PAT-0001', DATE '2023-05-10', 'Ativa'),
 ('Pac-Man Cabinet',                    'PAT-0002', DATE '2023-05-10', 'Ativa'),
 ('Dance Dance Revolution',             'PAT-0003', DATE '2024-02-20', 'Em Manutenção'),
 ('Mortal Kombat II',                   'PAT-0004', DATE '2022-11-05', 'Inativa');

-- ---------------------------------------------------------------------
-- 7. Escalas de turno iniciais (semana corrente, a partir da segunda-feira)
-- ---------------------------------------------------------------------
INSERT INTO escalas_turnos (colaborador_id, turno, data_escala, hora_inicio_prevista, hora_fim_prevista)
SELECT c.id, v.turno, (date_trunc('week', CURRENT_DATE)::date + v.dia), v.ini, v.fim
FROM (VALUES
    ('gerente', 'Manhã',               0, TIME '08:00', TIME '14:00'),
    ('caixa',   'Manhã',               0, TIME '08:00', TIME '14:00'),
    ('tecnico', 'Tarde',               0, TIME '14:00', TIME '20:00'),
    ('gerente', 'Tarde',               1, TIME '14:00', TIME '20:00'),
    ('caixa',   'Tarde',               1, TIME '14:00', TIME '20:00'),
    ('tecnico', 'Manhã',               2, TIME '08:00', TIME '14:00'),
    ('caixa',   'Noite/Fim de Semana', 5, TIME '18:00', TIME '23:00'),
    ('gerente', 'Noite/Fim de Semana', 5, TIME '18:00', TIME '23:00')
) AS v(login, turno, dia, ini, fim)
JOIN colaboradores c ON c.login = v.login;

-- ---------------------------------------------------------------------
-- 8. Contas financeiras: Pendente, Pago e Atrasado
-- ---------------------------------------------------------------------
INSERT INTO contas_financeiras
    (tipo, descricao, categoria_financeira, fornecedor_id, valor, data_vencimento, data_pagamento, status)
VALUES
 ('PAGAR', 'Aluguel do ponto comercial', 'aluguel', NULL,
  3800.00, CURRENT_DATE + 10, NULL, 'PENDENTE'),
 ('PAGAR', 'Conta de energia elétrica', 'energia', NULL,
  1250.75, CURRENT_DATE - 5, CURRENT_DATE - 6, 'PAGO'),
 ('PAGAR', 'Reposição de bebidas e snacks', 'fornecedores',
  (SELECT id FROM fornecedores WHERE documento = '11222333000181'),
  980.40, CURRENT_DATE - 3, NULL, 'ATRASADO');

COMMIT;
