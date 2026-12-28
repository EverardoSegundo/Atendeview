# AtendeView — CRM da Ianny Imóveis

CRM imobiliário em português (pt-BR): clientes, funis de negociação, tarefas de retorno, usuários com permissões por perfil e painel de gestão. Baseado na proposta comercial AV-IANNY-20261211 (JW SoftView).

> **Estado:** MVP em desenvolvimento. Roda apenas em `localhost`. Veja o que já existe e o que falta mais abaixo.

## Tecnologias
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 17 (Docker) · Prisma 6 · Zod · Argon2id.

## Requisitos
- [Node.js](https://nodejs.org) (versão LTS)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (aberto, com "Engine running")
- [Git](https://git-scm.com/download/win)

## Instalação (Windows, Prompt de Comando)
Dentro da pasta do projeto:

    copy .env.example .env
    notepad .env
    docker compose up -d
    npm install
    npx prisma generate
    npm run db:migrate -- --name init
    npx tsx --env-file=.env prisma/seed.ts
    npm run dev

Abra **http://localhost:3000**.

No `.env`, defina `SEED_PASSWORD` com 12 caracteres ou mais. Essa é a senha dos usuários de teste.

## Uso diário

    docker compose up -d
    npm run dev

Para parar: `Ctrl+C` e `docker compose stop`. Os dados ficam no volume do Docker e não se perdem.

Depois de atualizar o código com mudanças no banco: `npm run db:migrate -- --name <nome>` e `npx prisma generate`.

## Variáveis de ambiente (`.env`)
| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL. A porta precisa ser a mesma do `docker-compose.yml` (padrão 5432). |
| `SEED_PASSWORD` | Senha dos usuários de teste (12+ caracteres). Rodar o seed de novo redefine a senha e desbloqueia as contas. |
| `FOLLOWUP_DAYS` | (opcional) Dias sem atividade até gerar tarefa de retorno. Padrão: 3. |

O `.env` nunca vai para o GitHub (está no `.gitignore`).

## Usuários de teste
`master@demo.local`, `manager@demo.local`, `agent@demo.local` e `administrative@demo.local`, todos com a senha do `SEED_PASSWORD`.

## Perfis de acesso
| Perfil | Acesso |
|---|---|
| Master | Tudo: painel, usuários, todos os clientes e funis. Único que exclui clientes. |
| Gestor | Painel, clientes e negócios da própria equipe. |
| Corretor | Os próprios clientes, negócios e tarefas. |
| Administrativo | Inquilinos e proprietários, sem acesso aos funis. |

As permissões são conferidas no servidor a cada ação. Usuário revogado perde o acesso na hora.

## Estrutura
    app/            páginas e ações do servidor (login, painel, clientes, funis, tarefas, usuarios, privacidade)
    components/     Nav, SubmitButton, Board (Kanban com arrastar e soltar)
    lib/            auth (sessões), rbac (filtros por perfil), pipelines (etapas dos funis), db
    prisma/         schema.prisma, migrations, seed.ts

## Funis e etapas
- **Locação:** Novo contato → Qualificação → Visita agendada → Visitou → Ficha e documentos → Análise do cadastro → Contrato → Chaves entregues (ou Perdido)
- **Venda de imóveis:** Novo contato → Qualificação → Visita agendada → Visitou → Proposta → Negociação → Documentação e financiamento → Escritura / contrato (ou Perdido)
- **Venda de lotes:** Novo contato → Atendimento → Visita ao loteamento → Reserva → Proposta → Contrato (ou Perdido)
- **Captação:** Contato do proprietário → Avaliação → Documentação do imóvel → Autorização assinada → Imóvel na carteira (ou Não captado)

## Segurança
Senhas com Argon2id · sessões no banco (cookie httpOnly) · bloqueio de 15 min após 5 erros · validação com Zod no servidor · proteção de formulários do Next.js · cabeçalhos de segurança · registro de auditoria no banco.

## Pronto
- [x] Login e saída, permissões por perfil, usuários e equipes (com revogação imediata)
- [x] Clientes: cadastro, edição, busca, filtro por papel, histórico de telefones, exclusão pelo master
- [x] Painel básico (clientes, canais de chegada, equipe)
- [x] Página de privacidade (modelo, precisa de revisão jurídica)
- [x] Funis com Kanban, histórico de etapas, motivo de perda e tarefas de retorno (**implementado, ainda não testado na prática**)

## O que falta implementar

### Módulos principais
- [ ] **Imóveis:** cadastro, fotos, proprietário vinculado, situação, busca e filtros, e atualização junto com o funil
- [ ] **Visitas:** agenda do corretor e da gestão, lembrete ao cliente, registro do retorno
- [ ] **Fichas e documentos:** link privado para cliente e fiador, checklist por garantia, aprovação ou devolução com motivo, arquivos privados com download temporário
- [ ] **WhatsApp oficial (Meta):** menu, rodízio, histórico, transferência entre equipes, mensagem fora do horário, lembretes. Exige credenciais da Meta; sem elas, modo DEMO que avisa que nada foi enviado
- [ ] **Tela de Atendimento:** fila de conversas da equipe
- [ ] **Mala direta e repescagem** (opcional na proposta)

### Complementos
- [ ] Ficha completa do cliente (linha do tempo, imóveis de interesse, visitas, documentos)
- [ ] Telefone protegido após o fechamento do negócio e aviso à gestão a cada número novo
- [ ] Tela "Meu dia" do corretor e portal do cliente
- [ ] Painel completo (visitas, fechados e perdidos com motivos, tempo de resposta, conversão, imóveis)
- [ ] Funis configuráveis pela tela (etapas e prazo de retorno)
- [ ] Avisos no celular, instalação como aplicativo, links e QR Code por corretor ou campanha
- [ ] Importação das planilhas de clientes e imóveis

### LGPD e segurança
- [ ] Tela de pedidos dos titulares (acesso, correção, eliminação) e registro de consentimento
- [ ] Regras de retenção, anonimização e exclusão
- [ ] Registro das atividades de tratamento e plano de resposta a incidentes
- [ ] Revisão jurídica de `/privacidade`; preencher CNPJ e contato do encarregado (DPO)
- [ ] Troca e recuperação de senha; limite de tentativas por endereço de acesso
- [ ] Tela do registro de auditoria

### Qualidade e entrega
- [ ] Mais testes automatizados (hoje são 2: `npm test`)
- [ ] Documentação da API
- [ ] Hospedagem, HTTPS e rotina de backup e recuperação do banco

## Fora do escopo da proposta
Cobrança de aluguéis, repasse a proprietários, IPTU e condomínio, integração com ZAP/Viva Real/OLX, site da imobiliária e assinatura digital de contratos.

## Problemas comuns
- **`'next' não é reconhecido`:** rode `npm install`.
- **`@prisma/client did not initialize`:** rode `npx prisma generate`.
- **`Can't reach database server`:** abra o Docker Desktop, rode `docker compose up -d` e confira se a porta do `DATABASE_URL` é a mesma do `docker-compose.yml`.
- **Login não entra:** rode `npx tsx --env-file=.env prisma/seed.ts` com a senha desejada no `.env`.
