# Bot de Formulários (multi-servidor)

Bot de Discord para criar formulários configuráveis por servidor: perguntas, canal de resultados, categoria dos canais privados e um painel com botão para os usuários preencherem.

## Como funciona

1. Um admin configura o formulário com `/formulario` (perguntas, canal de resultados, categoria opcional) e ativa com `/formulario ativar`.
2. O admin manda o painel num canal com `/formulario painel`.
3. Quando um usuário clica em **"Preencher formulário"**, o bot cria um **canal privado** só pra ele (e staff com permissão de Administrador) e faz as perguntas uma por uma.
4. **Anti-spam**: só a primeira mensagem de cada pergunta conta como resposta. Se o usuário mandar várias mensagens em sequência (spam), as extras são apagadas e ignoradas.
5. No final, o bot posta um embed com todas as respostas no canal de resultados e apaga o canal privado depois de 10 segundos.

Tudo é isolado por servidor (`data/<guildId>.json`) — cada Discord onde o bot estiver pode ter suas próprias perguntas e canais configurados de forma independente.

## Idiomas

O bot suporta 5 idiomas prontos: 🇧🇷 Português (padrão, sempre ativo), 🇺🇸 English, 🇪🇸 Español, 🇫🇷 Français e 🇩🇪 Deutsch.

- Se só o português estiver ativo, o usuário vai direto pro formulário.
- Se você ativar mais de um idioma, aparece um menu pro usuário escolher antes de começar — todas as mensagens do bot (boas-vindas, perguntas, confirmação) saem no idioma escolhido.
- Cada pergunta é cadastrada primeiro em português com `pergunta-add`, e depois traduzida pra cada idioma ativo com `pergunta-traduzir`. Se uma pergunta não tiver tradução pro idioma escolhido, ela aparece em português como fallback — então o formulário nunca quebra, só fica parcialmente traduzido até você completar.

## Comandos

Todos exigem permissão **Gerenciar Servidor**, exceto o clique no botão do painel (esse é livre pra qualquer membro que puder ver o canal).

| Comando | O que faz |
|---|---|
| `/formulario resultados canal:#canal` | Define o canal onde as respostas finais são postadas |
| `/formulario categoria categoria:Nome` | (Opcional) Define em qual categoria os canais privados de preenchimento são criados |
| `/formulario idioma-ativar codigo:` | Ativa um idioma (en, es, fr, de) pra aparecer na escolha dos usuários |
| `/formulario idioma-desativar codigo:` | Desativa um idioma (o português não pode ser desativado) |
| `/formulario idioma-listar` | Lista os idiomas ativos |
| `/formulario pergunta-add texto:"..."` | Adiciona uma pergunta nova (em português) |
| `/formulario pergunta-traduzir indice:N idioma: texto:"..."` | Adiciona/atualiza a tradução de uma pergunta existente |
| `/formulario pergunta-remover indice:N` | Remove a pergunta N (veja os índices com `pergunta-listar`) |
| `/formulario pergunta-listar` | Lista as perguntas e mostra quais idiomas já têm tradução |
| `/formulario ativar` | Ativa o formulário (precisa ter ao menos 1 pergunta e canal de resultados definido) |
| `/formulario desativar` | Desativa o formulário |
| `/formulario painel canal:#canal` | Envia o painel com o botão de "Preencher formulário" |

## Como rodar

### 1. Criar a aplicação no Discord

1. Vá em https://discord.com/developers/applications e crie uma aplicação.
2. Em **Bot**, crie o bot e copie o **Token**.
3. Ainda em **Bot**, ative o intent **MESSAGE CONTENT INTENT**.
4. Em **OAuth2 > URL Generator**, marque `bot` e `applications.commands`, e nas permissões marque pelo menos: Manage Channels, Send Messages, View Channels, Read Message History, Embed Links. Use o link gerado para convidar o bot pros servidores.
5. Copie o **Application ID** (é o `CLIENT_ID`).

### 2. Configurar o projeto

```bash
git clone <este-repositorio>
cd bot-formularios
npm install
cp .env.example .env
```

Edite o `.env`:
```
DISCORD_TOKEN=seu_token_aqui
CLIENT_ID=id_da_aplicacao_aqui
```

### 3. Registrar os comandos slash e ligar o bot

```bash
npm run deploy   # registra os comandos (só precisa rodar de novo se mudar os comandos)
npm start        # liga o bot
```

## Estrutura

```
index.js               -> ponto de entrada, liga tudo
deploy-commands.js      -> registra os comandos slash na API do Discord
src/config.js            -> le/salva a config de cada servidor em data/<guildId>.json
src/languages.js         -> textos da interface e idiomas suportados
src/formHandler.js       -> logica do canal privado, escolha de idioma, perguntas e anti-spam
src/commands/formulario.js -> definicao e execucao do comando /formulario
data/                     -> um arquivo .json por servidor (gerado automaticamente, ignorado no git)
```

## Hospedagem

Funciona em qualquer lugar que rode Node.js 18+ com um processo persistente (Railway, Render, VPS, Discloud, etc.) — só precisa das variáveis de ambiente do `.env`.
