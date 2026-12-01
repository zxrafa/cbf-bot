# CBF Ticket Bot & Portal Oficial

Bot dedicado ao sistema de Ticket & Suporte da **Comunidade Brasileira de Futebol (CBF)** + **Portal Web oficial na porta `3000`** (`http://localhost:3000`).

## Funcionalidades

### Bot de Ticket (Discord Components V2)
- Painel minimalista (`banner_pt_support.png` + `cbf_icon.png`) com menu (`Suporte Geral`, `Denúncias & GC`, `Mercado & Parcerias`).
- Canais privados `cbf-{username}`, cargo unificado `CBF | Staff` e botões `Assumir`, `Exportar`, `Encerrar`.
- Transcrição visual em PNG estilo Discord (`src/cbfTicketTranscript.js`) com fontes `NotoSans` embutidas.

### Portal Web CBF (Porta 3000)
- Tema oficial brasileiro (Obsidian Navy `#060A12`, Ouro Canarinho `#FACC15`, Verde Seleção `#10B981`).
- Shader WebGL temático do estádio + brasão CBF 3D interativo + notícias, estatísticas, artilharia, clubes e painel admin (`/admin`).
- Endpoints `/api/*` e healthcheck `/health` servidos junto com o build estático `web/dist` sem necessidade de Vite em produção.

## Instalação e Uso

```bash
npm install
cp .env.example .env
# Preencha DISCORD_TOKEN (e opcionalmente MONGODB_URI / MONGODB_DB=WFCL)
npm start
```

Para editar e recompilar o frontend (`web/`):
```bash
npm --prefix web install
npm --prefix web run build
```

## Testes

```bash
npm test
```
