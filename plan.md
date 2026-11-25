# ERP Fliperamada TI — Dia 2

## Abordagem de implementação

O projeto usa o starter fixo de Expo Router/React Native/TypeScript e substitui o fluxo OAuth demonstrativo por uma sessão própria baseada em Supabase. O front-end é organizado em camadas (`src/types`, `src/repositories`, `src/services`, `src/contexts`, `src/lib`) e as operações de pessoal chamam exclusivamente RPCs `SECURITY DEFINER`; nenhuma tela acessa tabelas diretamente. Depois do BCrypt, o banco entrega um token de sessão assinado com segredo privado e cada RPC administrativa valida esse token, o ID, o perfil e o status ativo. O schema entregue pelo usuário é preservado em `database/01_schema_ddl.sql` e as funções de autenticação/autorização ficam em `database/03_rpc_pessoal.sql`.

A sessão persistida usa AsyncStorage em Web e mobile, mas é revalidada no servidor na restauração; token expirado ou colaborador inativado volta ao login. O `AuthContext` controla carregamento, login, logout e a matriz de permissões. A raiz protege rotas: usuário não autenticado vai para `/login`, e usuário autenticado acessa o shell `(app)`. A tela de colaboradores aplica validação local de formulário, busca/filtro, tabela com rolagem horizontal no mobile e confirmação compatível com Web e nativo, enquanto o servidor valida perfil, BCrypt, unicidade e exclusão lógica.

O Dia 2 entrega integralmente RF-11, RF-12, RF-13, RN-06, RN-08, RNF-03 e RNF-06. Dashboard, PDV/Vendas, Caixa, Estoque & Entradas, Máquinas Arcade e Financeiro possuem rotas navegáveis e placeholders contextualizados ao perfil, sem simular operações em tabelas que ainda não possuem RPCs neste escopo.

## Estrutura do projeto

- `app/_layout.tsx`: providers globais e proteção de rota.
- `app/login.tsx`: autenticação por login e senha.
- `app/(app)/_layout.tsx`: shell autenticado, menu responsivo e sessão.
- `app/(app)/index.tsx`: dashboard resumido por perfil.
- `app/(app)/colaboradores.tsx`: gestão completa de colaboradores.
- `app/(app)/*.tsx`: rotas placeholder dos módulos do ERP.
- `src/lib/supabase.ts`: cliente Supabase com persistência segura.
- `src/types/pessoal.ts`: contratos de domínio.
- `src/repositories/pessoalRepository.ts`: chamadas RPC isoladas.
- `src/services/pessoalService.ts`: validação e tratamento de negócio.
- `src/contexts/AuthContext.tsx`: sessão e autorização no cliente.
- `database/01_schema_ddl.sql`: schema fornecido pelo usuário.
- `database/03_rpc_pessoal.sql`: extensão BCrypt, RPCs e grants.
- `public/manus-routes.json`: inventário de rotas do Preview.

## Design

### Direções consideradas

- **Arcade control room** — 0,08: painel operacional escuro, acentos âmbar e ciano, tipografia compacta.
- **Neon balcão** — 0,06: brilho magenta/ciano, cartões translúcidos e linguagem mais promocional.
- **Industrial estoque** — 0,04: cinza grafite, verde de status e superfícies utilitárias.

### Direção escolhida: Arcade control room

- **Movimento:** dashboards operacionais de salas de controle, com contraste de terminal e detalhes de gabinete arcade.
- **Princípios:** leitura imediata, hierarquia por status, densidade sem poluição e ações sempre próximas do contexto.
- **Filosofia de cor:** base grafite reduz fadiga no balcão; âmbar marca a marca e ações primárias; ciano sinaliza navegação e informação; verde, amarelo e vermelho ficam reservados para estados.
- **Paradigma de layout:** rail lateral fixo em desktop, cabeçalho compacto e cartões de tarefa; no mobile, a navegação vira uma faixa horizontal rolável.
- **Elementos assinatura:** marca FLIPERAMADA com monograma em pixels, linha de acento âmbar no topo e badges de status em cápsula.
- **Interação:** feedback imediato, estados de carregamento discretos e confirmações explícitas para inativação/reativação.
- **Animação:** entrada suave dos cartões e feedback de toque; sem loops decorativos que distraiam a operação.
- **Tipografia:** system-ui para legibilidade em balcão, títulos fortes e números tabulares/monoespaçados quando representarem valores.
- **Essência:** o cockpit de operação da casa de fliperama — rápido para o caixa, claro para a gestão e seguro para o negócio. Prático, atento, confiável.
- **Voz:** direta, operacional e cordial. Exemplos: “Tudo pronto para o próximo atendimento.” e “Revise os dados antes de salvar.”
- **Wordmark:** “FLIPERAMADA” em caixa alta com o A centralizado como botão/controle de arcade.
- **Cor proprietária:** âmbar arcade `#F7B955`.
