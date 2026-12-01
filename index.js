require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const {
  Client,
  GatewayIntentBits,
  MessageFlags,
  Options,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder
} = require('discord.js');
const {
  sendCbfTicketPanel,
  handleCbfTicketSelect,
  handleCbfTicketButton
} = require('./src/cbfTicketSystem');
const { createApiApp } = require('./src/webApi.cjs');

const UI = {
  clean: (title, description) => ({ color: 0xFACC15, title, description }),
  success: (title, description) => ({ color: 0x2ECC71, title, description }),
  warn: (title, description) => ({ color: 0xF59E0B, title, description }),
  error: (title, description) => ({ color: 0xE74C3C, title, description })
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  makeCache: Options.cacheWithLimits({
    MessageManager: 0,
    PresenceManager: 0,
    ReactionManager: 0,
    ReactionUserManager: 0,
    GuildBanManager: 0,
    GuildEmojiManager: 0,
    GuildStickerManager: 0,
    GuildInviteManager: 0,
    GuildScheduledEventManager: 0,
    StageInstanceManager: 0,
    VoiceStateManager: 0,
    ThreadMemberManager: 0,
    AutoModerationRuleManager: 0,
    GuildMemberManager: 10,
    UserManager: 25
  })
});

function startWebServer() {
  const port = Number(process.env.PORT) || 3000;
  const app = createApiApp();
  const distDir = path.join(__dirname, 'web', 'dist');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', bot: client.user?.tag || 'starting' });
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path === '/health') return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app.listen(port, '0.0.0.0', () => {
    console.log(`[CBF Web + Bot] Portal e healthcheck ativos na porta ${port}`);
  });
}

client.once('ready', async () => {
  console.log(`[CBF Ticket Bot] Online como ${client.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  const commands = [
    new SlashCommandBuilder()
      .setName('ticket-painel')
      .setDescription('Envia o painel oficial de Ticket & Suporte da CBF neste canal.')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .toJSON()
  ];
  await rest.put(Routes.applicationCommands(client.user.id), { body: commands }).catch(err => {
    console.error('[Slash Error]', err.message);
  });
});

client.on('interactionCreate', async interaction => {
  try {
    if (!interaction.guild) return;

    if (interaction.isChatInputCommand() && interaction.commandName === 'ticket-painel') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await sendCbfTicketPanel(interaction.channel);
      return interaction.editReply({ embeds: [UI.success('Painel Enviado', `Painel de suporte publicado em <#${interaction.channel.id}>.`)] });
    }

    const deps = { config: { modules: { tickets: {} } }, UI };
    if (interaction.isStringSelectMenu() && (interaction.customId === 'cbf_ticket:menu' || interaction.customId === 'cbf_ticket:actions')) {
      return await handleCbfTicketSelect(interaction, deps);
    }

    if (interaction.isButton() && interaction.customId.startsWith('cbf_ticket:')) {
      return await handleCbfTicketButton(interaction, deps);
    }
  } catch (err) {
    console.error('[Interaction Error]', err);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: 'Erro ao processar solicitação.', flags: MessageFlags.Ephemeral }).catch(() => {});
    }
  }
});

if (!process.env.NODE_TEST_CONTEXT) {
  process.on('unhandledRejection', err => console.error('[Unhandled Rejection]', err));
  if (!process.env.DISCORD_TOKEN) {
    console.error('Defina DISCORD_TOKEN no arquivo .env');
    process.exit(1);
  }
  startWebServer();
  client.login(process.env.DISCORD_TOKEN);
}

module.exports = { client, UI, startWebServer, startHealthServer: startWebServer };
