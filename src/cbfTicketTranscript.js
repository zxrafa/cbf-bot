const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { ICON_PATH } = require('./cbfTicketUi');

const FONTS_DIR = path.join(__dirname, '..', 'branding-cbf', 'fonts');
GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'NotoSans-Regular.ttf'), 'CBFRegular');
GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'NotoSans-SemiBold.ttf'), 'CBFSemiBold');
GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'NotoSans-Bold.ttf'), 'CBFBold');

const FONT_REG = (size) => `${size}px "CBFRegular", "Segoe UI", Arial, sans-serif`;
const FONT_SEMI = (size) => `${size}px "CBFSemiBold", "Segoe UI", Arial, sans-serif`;
const FONT_BOLD = (size) => `${size}px "CBFBold", "Segoe UI", Arial, sans-serif`;

const WIDTH = 920;
const PAD_X = 24;
const TEXT_X = 80;
const MAX_TEXT_W = WIDTH - TEXT_X - 28;
const HEADER_H = 82;
const FOOTER_H = 44;

function resolveMentions(text, guild, userMap) {
  return String(text || '')
    .replace(/<@!?(\d+)>/g, (_, id) => {
      const m = guild?.members?.cache?.get(id);
      return `@${m?.displayName || m?.user?.username || userMap?.get(id) || id}`;
    })
    .replace(/<@&(\d+)>/g, (_, id) => {
      const r = guild?.roles?.cache?.get(id);
      return `@${r?.name || id}`;
    })
    .replace(/<#(\d+)>/g, (_, id) => {
      const c = guild?.channels?.cache?.get(id);
      return `#${c?.name || id}`;
    })
    .replace(/<a?:([a-zA-Z0-9_]+):\d+>/g, ':$1:');
}

function cleanMarkdown(text) {
  return String(text || '')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^-#\s+/gm, '')
    .replace(/<a?:[a-zA-Z0-9_]+:\d+>\s*/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function extractComponentLines(components, out = []) {
  for (const comp of components || []) {
    if (comp?.content) out.push(cleanMarkdown(comp.content));
    if (Array.isArray(comp?.components)) extractComponentLines(comp.components, out);
  }
  return out;
}

function wrapLines(ctx, rawText, maxW) {
  const lines = [];
  for (const para of String(rawText || '').split('\n')) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    let cur = '';
    for (const word of para.split(/\s+/)) {
      const candidate = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW) {
        cur = candidate;
      } else {
        if (cur) lines.push(cur);
        cur = word;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines.slice(0, 14);
}

async function loadAvatarCache(messages) {
  const urls = new Map();
  for (const m of messages) {
    if (!m.author || urls.has(m.author.id)) continue;
    const url = typeof m.author.displayAvatarURL === 'function'
      ? m.author.displayAvatarURL({ extension: 'png', size: 128 })
      : m.author.avatarUrl || null;
    if (url) urls.set(m.author.id, url);
  }
  const cache = new Map();
  await Promise.all(
    Array.from(urls.entries()).map(async ([id, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const img = await loadImage(Buffer.from(await res.arrayBuffer()));
        cache.set(id, img);
      } catch {}
    })
  );
  return cache;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function formatMessageBlocks(mCtx, messages, guild) {
  mCtx.font = FONT_REG(15);
  const userMap = new Map();
  for (const msg of messages) {
    if (msg.author?.id) userMap.set(msg.author.id, msg.member?.displayName || msg.author.globalName || msg.author.username);
    msg.mentions?.users?.forEach?.((u, id) => userMap.set(id, u.globalName || u.username));
  }
  const blocks = [];
  let prevAuthorId = null;
  let prevTs = 0;

  for (const m of messages.slice(-40)) {
    const ts = m.createdAt ? new Date(m.createdAt).getTime() : Date.now();
    const grouped = prevAuthorId === m.author?.id && ts - prevTs < 300000 && !m.embeds?.length && !m.components?.length;
    const rawContent = resolveMentions(m.content || '', guild, userMap).trim();
    const contentLines = rawContent ? wrapLines(mCtx, rawContent, MAX_TEXT_W) : [];

    let cardLines = [];
    if (!rawContent && (m.embeds?.length || m.components?.length)) {
      const embedText = m.embeds?.[0]
        ? [m.embeds[0].title, m.embeds[0].description].filter(Boolean).join('\n')
        : extractComponentLines(m.components).filter(l => !l.startsWith('-#')).join('\n');
      cardLines = wrapLines(mCtx, resolveMentions(embedText, guild, userMap), MAX_TEXT_W - 24).slice(0, 5);
    }

    const attachments = m.attachments?.size
      ? Array.from(m.attachments.values()).map(a => `${a.name} (${Math.max(1, Math.round((a.size || 0) / 1024))} KB)`)
      : [];

    const displayName = m.member?.displayName || m.author?.globalName || m.author?.username || 'Usuário';
    const rawColor = m.member?.displayHexColor;
    const nameColor = rawColor && rawColor !== '#000000' ? rawColor : '#F2F3F5';
    const dateStr = new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    let blockH = grouped ? 6 : 26;
    if (contentLines.length) blockH += contentLines.length * 22 + 4;
    if (cardLines.length) blockH += cardLines.length * 20 + 20;
    if (attachments.length) blockH += attachments.length * 28 + 4;
    blockH = Math.max(blockH, grouped ? 26 : 52);

    blocks.push({ m, grouped, displayName, nameColor, dateStr, contentLines, cardLines, attachments, blockH });
    prevAuthorId = m.author?.id || null;
    prevTs = ts;
  }
  return blocks;
}

async function renderDiscordTranscriptPng({ channelName, categoryLabel, guild, messages }) {
  const mCanvas = createCanvas(10, 10);
  const mCtx = mCanvas.getContext('2d');
  const blocks = formatMessageBlocks(mCtx, messages, guild);
  const avatars = await loadAvatarCache(blocks.map(b => b.m));
  let logoImg = null;
  try { logoImg = await loadImage(fs.readFileSync(ICON_PATH)); } catch {}

  const bodyH = Math.max(120, blocks.reduce((acc, b) => acc + b.blockH + 6, 18));
  const totalH = Math.min(4000, HEADER_H + bodyH + FOOTER_H);

  const canvas = createCanvas(WIDTH, totalH);
  const ctx = canvas.getContext('2d');

  // Discord dark chat canvas
  ctx.fillStyle = '#313338';
  ctx.fillRect(0, 0, WIDTH, totalH);

  // Header
  ctx.fillStyle = '#2B2D31';
  ctx.fillRect(0, 0, WIDTH, HEADER_H);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, HEADER_H - 3, WIDTH, 3);

  if (logoImg) {
    ctx.drawImage(logoImg, PAD_X, 19, 44, 44);
  }
  ctx.fillStyle = '#949BA4';
  ctx.font = FONT_BOLD(20);
  ctx.fillText('#', 80, 40);
  ctx.fillStyle = '#F2F3F5';
  ctx.fillText(String(channelName || 'ticket'), 98, 40);

  ctx.fillStyle = '#B5BAC1';
  ctx.font = FONT_REG(13);
  ctx.fillText(`${categoryLabel || 'Suporte'}  •  ${messages.length} mensagens registradas`, 80, 61);

  const exportedAt = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#949BA4';
  ctx.fillText(exportedAt, WIDTH - PAD_X, 46);
  ctx.textAlign = 'left';

  // Messages
  let y = HEADER_H + 14;
  for (const b of blocks) {
    if (y + b.blockH > totalH - FOOTER_H - 8) break;
    if (!b.grouped) {
      const av = avatars.get(b.m.author?.id);
      ctx.save();
      ctx.beginPath();
      ctx.arc(44, y + 20, 20, 0, Math.PI * 2);
      ctx.clip();
      if (av) {
        ctx.drawImage(av, 24, y, 40, 40);
      } else {
        ctx.fillStyle = '#5865F2';
        ctx.fillRect(24, y, 40, 40);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = FONT_BOLD(16);
        ctx.textAlign = 'center';
        ctx.fillText(b.displayName.charAt(0).toUpperCase(), 44, y + 26);
        ctx.textAlign = 'left';
      }
      ctx.restore();

      ctx.font = FONT_SEMI(15);
      ctx.fillStyle = b.nameColor;
      ctx.fillText(b.displayName, TEXT_X, y + 15);
      let metaX = TEXT_X + ctx.measureText(b.displayName).width + 8;

      if (b.m.author?.bot) {
        drawRoundedRect(ctx, metaX, y + 2, 34, 16, 4);
        ctx.fillStyle = '#5865F2';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = FONT_BOLD(10);
        ctx.fillText('APP', metaX + 6, y + 13);
        metaX += 42;
      }

      ctx.fillStyle = '#949BA4';
      ctx.font = FONT_REG(12);
      ctx.fillText(b.dateStr, metaX, y + 15);
      y += 24;
    }

    ctx.font = FONT_REG(15);
    ctx.fillStyle = '#DBDEE1';
    for (const line of b.contentLines) {
      ctx.fillText(line, TEXT_X, y + 14);
      y += 22;
    }

    if (b.cardLines.length) {
      const cardH = b.cardLines.length * 20 + 14;
      drawRoundedRect(ctx, TEXT_X, y + 2, MAX_TEXT_W - 40, cardH, 6);
      ctx.fillStyle = '#2B2D31';
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(TEXT_X, y + 2, 4, cardH);
      ctx.fillStyle = '#B5BAC1';
      ctx.font = FONT_REG(13);
      b.cardLines.forEach((cl, i) => ctx.fillText(cl, TEXT_X + 14, y + 19 + i * 20));
      y += cardH + 6;
    }

    for (const att of b.attachments) {
      const attLabel = `Anexo: ${att}`;
      ctx.font = FONT_SEMI(12);
      const pillW = Math.min(MAX_TEXT_W - 40, ctx.measureText(attLabel).width + 24);
      drawRoundedRect(ctx, TEXT_X, y + 2, pillW, 24, 5);
      ctx.fillStyle = '#232428';
      ctx.fill();
      ctx.fillStyle = '#00A8FC';
      ctx.fillText(attLabel, TEXT_X + 12, y + 18);
      y += 28;
    }
    y += 10;
  }

  // Footer
  const fy = totalH - FOOTER_H;
  ctx.fillStyle = '#232428';
  ctx.fillRect(0, fy, WIDTH, FOOTER_H);
  if (logoImg) ctx.drawImage(logoImg, PAD_X, fy + 10, 24, 24);
  ctx.fillStyle = '#949BA4';
  ctx.font = FONT_SEMI(12);
  ctx.fillText(`CBF • Comunidade Brasileira de Futebol • Transcrição Oficial (#${channelName})`, 56, fy + 27);

  return canvas.toBuffer('image/png');
}

module.exports = { renderDiscordTranscriptPng, resolveMentions };
