# CBF Ticket Bot

Bot dedicado ao sistema de Ticket & Suporte da **Comunidade Brasileira de Futebol (CBF)** usando **Discord Components V2**, canais `cbf-{username}`, menção automática de `CBF | Staff` e exportação visual de histórico em PNG estilo Discord.

## Funcionalidades

- Painel minimalista em Components V2 (`banner_pt_support.png` + `cbf_icon.png`) com menu de seleção (`Suporte Geral`, `Denúncias & GC`, `Mercado & Parcerias`).
- Criação automática de canais privados `cbf-{username}` na categoria configurada, com bloqueio de duplicidade.
- Controles em 3 botões com ícones dourados (`Assumir`, `Exportar`, `Encerrar`).
- Transcrição renderizada em **PNG estilo Discord** (`src/cbfTicketTranscript.js`) com avatar, nome, cargo, badge `APP`, data e anexos, enviada para `#・logs-ticket`.
- Comando `/ticket-painel` (Administradores) para publicar o painel em qualquer canal.

## Instalação

```bash
npm install
cp .env.example .env
# Preencha DISCORD_TOKEN no .env
npm start
```

## Testes

```bash
npm test
```
