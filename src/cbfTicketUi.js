const path = require('path');
const {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  SeparatorSpacingSize
} = require('discord.js');

const CBF_IDS = {
  GUILD_ID: '1576663673542283284',
  SUPPORT_CATEGORY_ID: '1576663674557435942',
  STAFF_CHAT_CHANNEL_ID: '1576663674158850049',
  SUPPORT_PANEL_CHANNEL_ID: '1576668497394532514',
  LOG_CHANNEL_ID: '1576771323689046166',
  ACCENT_COLOR: 0xFACC15,
  STAFF_PING_ROLE_ID: '1577087698680942703', // CBF | Staff
  STAFF_ROLE_IDS: [
    '1577087698680942703', // CBF | Staff
    '1576663673647276048', // CBF | Fundadores
    '1576686665894854816', // CBF | CO-Fundadores
    '1576663673647276046', // CBF | Presidente
    '1576663673647276045', // CBF | Vice-Presidente
    '1576663673647276044', // CBF | Administrador
    '1576663673647276043', // CBF | Diretor Geral
    '1576663673647276042', // CBF | Vice-Diretor General
    '1576663673605460139', // CBF | Ajudante
    '1576693266659680439'  // CBF | Referee
  ]
};

const CBF_EMOJIS = {
  headsetGold: { id: '1577082559504851018', name: 'cbf_headset_gold', tag: '<:cbf_headset_gold:1577082559504851018>' },
  claimGold: { id: '1577087687926751272', name: 'cbf_claim_gold', tag: '<:cbf_claim_gold:1577087687926751272>' },
  exportGold: { id: '1577087691529396326', name: 'cbf_export_gold', tag: '<:cbf_export_gold:1577087691529396326>' },
  closeGold: { id: '1577087694746550385', name: 'cbf_close_gold', tag: '<:cbf_close_gold:1577087694746550385>' },
  ticket: { id: '1577082562998837379', name: 'cbf_ticket', tag: '<:cbf_ticket:1577082562998837379>' },
  alert: { id: '1577084590437437523', name: 'cbf_alert', tag: '<:cbf_alert:1577084590437437523>' },
  handshake: { id: '1576751806942290065', name: 'cbf_handshake', tag: '<:cbf_handshake:1576751806942290065>' },
  clipboard: { id: '1577082567318831217', name: 'cbf_clipboard', tag: '<:cbf_clipboard:1577082567318831217>' },
  lock: { id: '1576704160215207976', name: 'cbf_lock', tag: '<:cbf_lock:1576704160215207976>' },
  logo: { id: '1576704116133204008', name: 'cbf_logo', tag: '<:cbf_logo:1576704116133204008>' }
};

const TICKET_CATEGORIES = {
  suporte: {
    label: 'Suporte Geral',
    description: 'Dúvidas gerais, cargos, verificação e conta Roblox',
    emoji: CBF_EMOJIS.ticket
  },
  denuncia: {
    label: 'Denúncias & GC',
    description: 'Cheats, alts, exploits e quebra de conduta',
    emoji: CBF_EMOJIS.alert
  },
  mercado: {
    label: 'Mercado & Parcerias',
    description: 'Clubes, elencos, VIP e alianças (200+)',
    emoji: CBF_EMOJIS.handshake
  }
};

const BRANDING_DIR = path.join(__dirname, '..', 'branding-cbf');
const BANNER_PATH = path.join(BRANDING_DIR, 'banner_pt_support.png');
const ICON_PATH = path.join(BRANDING_DIR, 'cbf_icon.png');

function buildTicketChannelSlug(username, userId) {
  const clean = String(username || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `cbf-${clean || String(userId || 'membro').replace(/[^a-z0-9]/gi, '').slice(0, 20)}`;
}

function extractTicketMeta(topic = '') {
  const meta = { ownerId: null, category: null, claimedBy: null };
  for (const part of String(topic || '').split('|')) {
    const trimmed = part.trim();
    if (trimmed.startsWith('owner:')) meta.ownerId = trimmed.slice(6).trim();
    if (trimmed.startsWith('cat:')) meta.category = trimmed.slice(4).trim();
    if (trimmed.startsWith('claimedBy:')) meta.claimedBy = trimmed.slice(10).trim();
  }
  return meta;
}

function buildTicketPanelContainer() {
  const c = new ContainerBuilder()
    .setAccentColor(CBF_IDS.ACCENT_COLOR)
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL('attachment://banner_pt_support.png'))
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${CBF_EMOJIS.headsetGold.tag} Central de Suporte • CBF`,
              'Precisa de atendimento da Staff? Selecione o departamento no menu abaixo para abrir seu ticket privado.'
            ].join('\n')
          )
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL('attachment://cbf_icon.png'))
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${CBF_EMOJIS.ticket.tag} **Suporte Geral** — Dúvidas, verificação e acesso`,
          `${CBF_EMOJIS.alert.tag} **Denúncias & GC** — Cheats, alts e quebra de conduta`,
          `${CBF_EMOJIS.handshake.tag} **Mercado & Parcerias** — Clubes, elencos, VIP e alianças`,
          '',
          '-# Máximo de **1 ticket** aberto por vez • Atendimento por ordem de chegada.'
        ].join('\n')
      )
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('cbf_ticket:menu')
          .setPlaceholder('Selecione uma categoria para abrir ticket...')
          .setMinValues(1)
          .setMaxValues(1)
          .addOptions(
            Object.entries(TICKET_CATEGORIES).map(([value, cat]) =>
              new StringSelectMenuOptionBuilder()
                .setLabel(cat.label)
                .setDescription(cat.description)
                .setValue(value)
                .setEmoji({ id: cat.emoji.id, name: cat.emoji.name })
            )
          )
      )
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# ${CBF_EMOJIS.logo.tag} CBF • Comunidade Brasileira de Futebol • Atendimento por ordem de chegada`
      )
    );

  return c.toJSON();
}

function buildTicketRoomContainer({ ownerId, categoryKey, staffMention = '', claimedBy = null }) {
  const cat = TICKET_CATEGORIES[categoryKey] || TICKET_CATEGORIES.suporte;
  const statusLine = claimedBy
    ? `-# Responsável: <@${claimedBy}>`
    : (staffMention ? `-# Equipe notificada: ${staffMention}` : '-# Aguardando atendimento da Staff');

  return new ContainerBuilder()
    .setAccentColor(CBF_IDS.ACCENT_COLOR)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `## ${CBF_EMOJIS.headsetGold.tag} ${cat.label}`,
          '',
          `Olá <@${ownerId}>, descreva sua solicitação abaixo para que nossa equipe possa ajudar.`,
          '',
          statusLine
        ].join('\n')
      )
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cbf_ticket:claim')
          .setLabel(claimedBy ? 'Assumido' : 'Assumir')
          .setEmoji({ id: CBF_EMOJIS.claimGold.id, name: CBF_EMOJIS.claimGold.name })
          .setDisabled(Boolean(claimedBy))
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('cbf_ticket:transcript')
          .setLabel('Exportar')
          .setEmoji({ id: CBF_EMOJIS.exportGold.id, name: CBF_EMOJIS.exportGold.name })
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('cbf_ticket:close')
          .setLabel('Encerrar')
          .setEmoji({ id: CBF_EMOJIS.closeGold.id, name: CBF_EMOJIS.closeGold.name })
          .setStyle(ButtonStyle.Secondary)
      )
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# ${CBF_EMOJIS.logo.tag} CBF • Suporte Oficial`)
    )
    .toJSON();
}

module.exports = {
  CBF_IDS,
  CBF_EMOJIS,
  TICKET_CATEGORIES,
  BANNER_PATH,
  ICON_PATH,
  buildTicketChannelSlug,
  extractTicketMeta,
  buildTicketPanelContainer,
  buildTicketRoomContainer
};
