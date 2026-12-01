const fs = require('fs');
const {
  AttachmentBuilder,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits
} = require('discord.js');
const {
  CBF_IDS,
  TICKET_CATEGORIES,
  BANNER_PATH,
  ICON_PATH,
  buildTicketChannelSlug,
  extractTicketMeta,
  buildTicketPanelContainer,
  buildTicketRoomContainer
} = require('./cbfTicketUi');

const closingChannels = new Set();

function resolveStaffRoleIds(guild, config) {
  const ids = new Set();
  for (const roleId of CBF_IDS.STAFF_ROLE_IDS) {
    if (guild.roles.cache.has(roleId)) ids.add(roleId);
  }
  const customStaffId = config?.modules?.tickets?.staffRoleId;
  if (customStaffId && guild.roles.cache.has(customStaffId)) ids.add(customStaffId);
  return [...ids];
}

function isTicketStaff(member, guild, config) {
  if (!member) return false;
  if (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageChannels) ||
    member.permissions.has(PermissionFlagsBits.ManageMessages)
  ) {
    return true;
  }
  const staffRoles = new Set(resolveStaffRoleIds(guild, config));
  return member.roles.cache.some(role => staffRoles.has(role.id));
}

async function fetchAllChannelMessages(channel, maxTotal = 200) {
  const collected = [];
  let before;
  while (collected.length < maxTotal) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch.size) break;
    collected.push(...batch.values());
    if (batch.size < 100) break;
    before = batch.last().id;
  }
  return collected.reverse();
}

async function buildTranscriptAttachment(channel) {
  const { renderDiscordTranscriptPng } = require('./cbfTicketTranscript');
  const sorted = await fetchAllChannelMessages(channel, 200);
  const meta = extractTicketMeta(channel.topic);
  const categoryLabel = TICKET_CATEGORIES[meta.category]?.label || 'Suporte';
  const pngBuffer = await renderDiscordTranscriptPng({
    channelName: channel.name,
    categoryLabel,
    guild: channel.guild,
    messages: sorted
  });
  return new AttachmentBuilder(pngBuffer, { name: `historico-${channel.name}.png` });
}

async function resolveTicketLogChannel(guild, config, resolveGuildChannel) {
  const targetId = config?.modules?.tickets?.logChannelId || (guild.id === CBF_IDS.GUILD_ID ? CBF_IDS.LOG_CHANNEL_ID : null);
  if (!targetId) return null;
  const cached = guild.channels.cache.get(targetId);
  if (cached?.isTextBased()) return cached;
  if (typeof resolveGuildChannel === 'function') {
    return resolveGuildChannel(guild, targetId).catch(() => null);
  }
  return guild.channels.fetch(targetId).catch(() => null);
}

async function sendCbfTicketPanel(channel) {
  return channel.send({
    flags: MessageFlags.IsComponentsV2,
    components: [buildTicketPanelContainer()],
    allowedMentions: { parse: [] },
    files: [
      { attachment: fs.readFileSync(BANNER_PATH), name: 'banner_pt_support.png' },
      { attachment: fs.readFileSync(ICON_PATH), name: 'cbf_icon.png' }
    ]
  });
}

async function handleCbfTicketSelect(interaction, deps) {
  if (interaction.customId === 'cbf_ticket:actions') {
    const actionMap = { transcript: 'cbf_ticket:transcript', close: 'cbf_ticket:close' };
    const mapped = actionMap[interaction.values?.[0]];
    if (!mapped) return;
    return handleCbfTicketAction(interaction, mapped, deps);
  }

  const { config, UI } = deps;
  const guild = interaction.guild;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const categoryKey = TICKET_CATEGORIES[interaction.values?.[0]] ? interaction.values[0] : 'suporte';
  const expectedName = buildTicketChannelSlug(interaction.user.username, interaction.user.id);
  const parentId =
    (guild.id === CBF_IDS.GUILD_ID && guild.channels.cache.has(CBF_IDS.SUPPORT_CATEGORY_ID) ? CBF_IDS.SUPPORT_CATEGORY_ID : null) ||
    config?.modules?.tickets?.categoryId ||
    interaction.channel?.parentId ||
    null;

  await guild.channels.fetch().catch(() => {});
  const existing = Array.from(guild.channels.cache.values()).find(
    ch => typeof ch.isTextBased === 'function' && ch.isTextBased() && (extractTicketMeta(ch.topic).ownerId === interaction.user.id || ch.name === expectedName)
  );
  if (existing) {
    return interaction.editReply({
      embeds: [UI.warn('Ticket Já Aberto', `Você já possui um atendimento ativo em <#${existing.id}>.`)]
    });
  }

  const staffRoleIds = resolveStaffRoleIds(guild, config);
  const overwrites = [
    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.UseExternalEmojis
      ]
    },
    {
      id: interaction.client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks
      ]
    },
    ...staffRoleIds.map(roleId => ({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.ManageMessages
      ]
    }))
  ];

  const ticketChannel = await guild.channels.create({
    name: expectedName,
    type: ChannelType.GuildText,
    parent: parentId,
    topic: `CBF Ticket | owner:${interaction.user.id} | cat:${categoryKey} | openedAt:${Math.floor(Date.now() / 1000)}`,
    permissionOverwrites: overwrites
  });

  const pingRoleId = guild.roles.cache.has(CBF_IDS.STAFF_PING_ROLE_ID)
    ? CBF_IDS.STAFF_PING_ROLE_ID
    : config?.modules?.tickets?.staffRoleId;
  const staffMention = pingRoleId ? `<@&${pingRoleId}>` : 'Equipe Staff';

  await ticketChannel.send({
    flags: MessageFlags.IsComponentsV2,
    components: [buildTicketRoomContainer({ ownerId: interaction.user.id, categoryKey, staffMention })],
    allowedMentions: {
      users: [interaction.user.id],
      roles: pingRoleId ? [pingRoleId] : []
    }
  });

  return interaction.editReply({
    embeds: [UI.success('Ticket Aberto', `Seu canal privado foi criado em <#${ticketChannel.id}>.`)]
  });
}

async function handleCbfTicketAction(interaction, action, { config, UI, escapeHtml, resolveGuildChannel }) {
  const guild = interaction.guild;
  const meta = extractTicketMeta(interaction.channel?.topic);

  if (action === 'cbf_ticket:claim' || action === 'ticket_claim_btn') {
    if (!isTicketStaff(interaction.member, guild, config)) {
      return interaction.reply({ embeds: [UI.error('Sem Permissão', 'Apenas membros da Staff podem assumir tickets.')], flags: MessageFlags.Ephemeral });
    }
    if (meta.ownerId) {
      await interaction.channel.setTopic(`CBF Ticket | owner:${meta.ownerId} | cat:${meta.category || 'suporte'} | claimedBy:${interaction.user.id}`).catch(() => {});
      await interaction.update({
        flags: MessageFlags.IsComponentsV2,
        components: [buildTicketRoomContainer({ ownerId: meta.ownerId, categoryKey: meta.category || 'suporte', claimedBy: interaction.user.id })],
        allowedMentions: { parse: [] }
      }).catch(() => {});
      return interaction.followUp({ embeds: [UI.clean('Atendimento Assumido', `<@${interaction.user.id}> assumiu este ticket.`)] });
    }
    return interaction.reply({ embeds: [UI.clean('Atendimento Assumido', `<@${interaction.user.id}> assumiu este ticket.`)] });
  }

  if (action === 'cbf_ticket:transcript' || action === 'ticket_transcript_btn') {
    if (!isTicketStaff(interaction.member, guild, config) && meta.ownerId !== interaction.user.id) {
      return interaction.reply({ embeds: [UI.error('Sem Permissão', 'Você não pode exportar o histórico deste ticket.')], flags: MessageFlags.Ephemeral });
    }
    await interaction.deferReply();
    const attachment = await buildTranscriptAttachment(interaction.channel);
    const logCh = await resolveTicketLogChannel(guild, config, resolveGuildChannel);
    if (logCh?.isTextBased()) {
      await logCh.send({ embeds: [UI.clean('Histórico de Ticket', `Canal: **${interaction.channel.name}** • Exportado por: <@${interaction.user.id}>`)], files: [attachment] }).catch(() => {});
    }
    return interaction.editReply({ embeds: [UI.clean('Histórico Exportado', 'Transcrição em imagem gerada abaixo.')], files: [attachment] });
  }

  if (action === 'cbf_ticket:close' || action === 'ticket_close_btn') {
    if (!isTicketStaff(interaction.member, guild, config) && meta.ownerId !== interaction.user.id) {
      return interaction.reply({ embeds: [UI.error('Sem Permissão', 'Apenas o solicitante ou a Staff podem encerrar este ticket.')], flags: MessageFlags.Ephemeral });
    }
    if (closingChannels.has(interaction.channel.id)) {
      return interaction.reply({ embeds: [UI.warn('Em Andamento', 'Este ticket já está sendo encerrado.')], flags: MessageFlags.Ephemeral });
    }
    closingChannels.add(interaction.channel.id);

    await interaction.reply({ embeds: [UI.clean('Encerrando Ticket', `Encerrado por <@${interaction.user.id}>. Salvando histórico e excluindo canal em 5s...`)] });
    const logCh = await resolveTicketLogChannel(guild, config, resolveGuildChannel);
    if (logCh?.isTextBased()) {
      const attachment = await buildTranscriptAttachment(interaction.channel).catch(() => null);
      if (attachment) {
        await logCh.send({
          embeds: [UI.clean('Ticket Encerrado', `Canal: **${interaction.channel.name}** • Fechado por: <@${interaction.user.id}>${meta.ownerId ? ` • Autor: <@${meta.ownerId}>` : ''}`)],
          files: [attachment]
        }).catch(() => {});
      }
    }
    setTimeout(() => {
      closingChannels.delete(interaction.channel.id);
      interaction.channel.delete('Ticket encerrado').catch(() => {});
    }, 5000);
  }
}

async function handleCbfTicketButton(interaction, deps) {
  return handleCbfTicketAction(interaction, interaction.customId, deps);
}

module.exports = {
  resolveStaffRoleIds,
  isTicketStaff,
  sendCbfTicketPanel,
  handleCbfTicketSelect,
  handleCbfTicketButton
};
