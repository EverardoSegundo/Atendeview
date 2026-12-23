# AtendeView (base do MVP)

## Requisitos
Node.js LTS e Docker Desktop (aberto).

## Primeira vez (Prompt de Comando, dentro da pasta do projeto)
    copy .env.example .env
    notepad .env                      (SEED_PASSWORD com 12+ caracteres)
    docker compose up -d
    npm install
    npx prisma generate
    npm run db:migrate -- --name init
    npx tsx --env-file=.env prisma/seed.ts
    npm run dev
Acesse http://localhost:3000. Logins: master@demo.local, manager@demo.local, agent@demo.local, administrative@demo.local (senha do .env).

## Próximas vezes
    docker compose up -d
    npm run dev
Parar: Ctrl+C e `docker compose stop`. Os dados ficam salvos no volume do Docker.

## Funciona
Login/saída, clientes (buscar, filtrar por papel, cadastrar, editar, adicionar telefone mantendo o histórico, excluir só o master), permissões por perfil no servidor, auditoria.

## Falta
Gestão de usuários, funis, imóveis, visitas, tarefas, documentos, painel, WhatsApp, páginas de privacidade/LGPD.
