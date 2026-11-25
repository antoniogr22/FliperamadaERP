# Dia 2 — Resultados

## 1. Base Expo e configuração segura

- [ ] O projeto Expo com TypeScript e Expo Router roda em Web e mobile sem substituir o starter fixo.
- [ ] As dependências necessárias incluem `@supabase/supabase-js`, `@react-native-async-storage/async-storage` e `@expo/vector-icons`, além dos pacotes padrão.
- [ ] `.env.example` contém `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` sem valores secretos.
- [ ] O cliente Supabase usa AsyncStorage e fallback seguro para SSR/Web.

## 2. Banco e RPCs de pessoal

- [ ] `database/03_rpc_pessoal.sql` habilita `pgcrypto` e cria RPCs `SECURITY DEFINER` com `GRANT EXECUTE` para `anon` e `authenticated`.
- [ ] `rpc_login(p_login TEXT, p_senha TEXT)` rejeita colaborador inexistente ou inativo com erro claro, valida BCrypt com `crypt`, atualiza `ultimo_acesso = NOW()` e nunca retorna `senha_hash`.
- [ ] `rpc_listar_colaboradores(p_solicitante_id INT, p_sessao TEXT)` valida token assinado, status ativo e permite somente `Administrador` ou `Gerente`, retornando colaboradores com o nome do perfil.
- [ ] `rpc_salvar_colaborador(...)` exige token assinado e permite somente `Administrador`, cria hash com `crypt(..., gen_salt('bf', 12))`, atualiza senha somente quando informada e trata CPF/login duplicados com mensagem amigável.
- [ ] `rpc_alternar_status_colaborador(...)` exige token assinado e permite somente `Administrador`, impede auto-inativação e aplica apenas `ativo = false/true`.
- [ ] Nenhuma operação de aplicação usa `DELETE` físico.

## 3. Domínio, repositório e serviço

- [ ] Existem interfaces `PerfilAcesso`, `Colaborador`, `UsuarioSessao` e `ColaboradorInput`.
- [ ] O repositório chama exclusivamente `supabase.rpc(...)`.
- [ ] O serviço valida campos obrigatórios, CPF com 11 dígitos, salário maior ou igual a zero, senha mínima no cadastro e normaliza erros para mensagens úteis.

## 4. Sessão, autorização e rotas

- [ ] `AuthContext` persiste a sessão, expõe `signIn`/`signOut` e aplica a matriz dos quatro perfis em `podeAcessar(modulo)`.
- [ ] A raiz protege as rotas e oferece login com feedback para credenciais inválidas e usuário inativo.
- [ ] O shell autenticado exibe somente módulos liberados e mostra nome, cargo e botão de sair.
- [ ] As rotas incluem Dashboard, PDV/Vendas, Caixa, Estoque & Entradas, Máquinas Arcade, Financeiro e Colaboradores.

## 5. Gestão de colaboradores

- [ ] A tela lista, cadastra, edita e inativa/reativa colaboradores com exclusão lógica.
- [ ] A busca filtra por nome/login e o status oferece Todos, Ativos e Inativos.
- [ ] A listagem exibe badges de perfil e status.
- [ ] O formulário contempla nome completo, CPF, cargo, telefone, e-mail, data de admissão, salário base, login, senha, perfil e ativo.
- [ ] Inativação/reativação pede confirmação e bloqueia a inativação da própria conta conforme retorno do servidor.

## 6. Validação e entrega

- [ ] `public/manus-routes.json` declara todas as páginas reais.
- [ ] `npx tsc --noEmit` termina sem erros.
- [ ] O código não tenta conectar ao banco ativo durante a validação local.
