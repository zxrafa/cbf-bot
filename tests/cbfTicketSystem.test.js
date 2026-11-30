const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { PermissionFlagsBits, ButtonStyle } = require('discord.js');
const {
  CBF_IDS,
  buildTicketChannelSlug,
  extractTicketMeta,
  buildTicketPanelContainer,
  buildTicketRoomContainer
} = require('../src/cbfTicketUi');
const { handleCbfTicketSelect } = require('../src/cbfTicketSystem');
const { renderDiscordTranscriptPng } = require('../src/cbfTicketTranscript');

describe('CBF Ticket System', () => {
  test('formats channel slug strictly as cbf-{username}', () => {
    assert.equal(buildTicketChannelSlug('zxrafa', '338704196180115458'), 'cbf-zxrafa');
    assert.equal(buildTicketChannelSlug('Zx_Rafa.01', '123'), 'cbf-zx-rafa-01');
    assert.equal(buildTicketChannelSlug('João_Silva', '123'), 'cbf-joao-silva');
    assert.equal(buildTicketChannelSlug('***', '999888'), 'cbf-999888');
  });

  test('parses ticket channel topic metadata cleanly', () => {
    const meta = extractTicketMeta('CBF Ticket | owner:338704196180115458 | cat:denuncia | claimedBy:111');
    assert.deepEqual(meta, { ownerId: '338704196180115458', category: 'denuncia', claimedBy: '111' });
  });

  test('builds minimalist panel with 3 categories, silver alert icon and no VAR option', () => {
    const json = buildTicketPanelContainer();
    assert.equal(json.accent_color, CBF_IDS.ACCENT_COLOR);
    const serialized = JSON.stringify(json);
    assert.ok(!serialized.includes('Arbitragem'));
    assert.ok(!serialized.includes('cbf_scan_gold'));
    assert.ok(serialized.includes('cbf_alert'));

    const actionRow = json.components.find(c => c.type === 1);
    assert.ok(actionRow);
    const select = actionRow.components[0];
    assert.equal(select.custom_id, 'cbf_ticket:menu');
    assert.deepEqual(select.options.map(o => o.value), ['suporte', 'denuncia', 'mercado']);
  });

  test('builds clean ticket room card with 3 gray buttons and gold emojis', () => {
    const room = buildTicketRoomContainer({ ownerId: '338704196180115458', categoryKey: 'denuncia' });
    const text = JSON.stringify(room);
    assert.ok(!text.includes('nick do Roblox'));
    const rows = room.components.filter(c => c.type === 1);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0].components.map(b => b.custom_id), ['cbf_ticket:claim', 'cbf_ticket:transcript', 'cbf_ticket:close']);
    assert.deepEqual(rows[0].components.map(b => b.label), ['Assumir', 'Exportar', 'Encerrar']);
    assert.ok(rows[0].components.every(b => b.style === ButtonStyle.Secondary));
    assert.deepEqual(
      rows[0].components.map(b => b.emoji.name),
      ['cbf_claim_gold', 'cbf_export_gold', 'cbf_close_gold']
    );
  });

  test('renders a Discord-styled PNG transcript with bundled fonts and visible text pixels', async () => {
    const { GlobalFonts, createCanvas, loadImage } = require('@napi-rs/canvas');
    assert.ok(GlobalFonts.has('CBFRegular'));
    assert.ok(GlobalFonts.has('CBFSemiBold'));
    assert.ok(GlobalFonts.has('CBFBold'));

    const buf = await renderDiscordTranscriptPng({
      channelName: 'cbf-zxrafa',
      categoryLabel: 'Suporte Geral',
      messages: [
        { author: { id: '1', username: 'Comunidade Brasileira de Futebol', bot: true }, createdAt: new Date(), content: 'Atendimento aberto.' },
        { author: { id: '2', username: 'zxrafa' }, createdAt: new Date(), content: 'Preciso de ajuda.' }
      ]
    });
    assert.ok(Buffer.isBuffer(buf));
    assert.equal(buf.subarray(0, 4).toString('hex'), '89504e47');

    const img = await loadImage(buf);
    const c = createCanvas(img.width, img.height);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const headerSlice = ctx.getImageData(95, 22, 130, 24).data;
    let brightPixels = 0;
    for (let i = 0; i < headerSlice.length; i += 4) {
      if (headerSlice[i] > 200 && headerSlice[i + 1] > 200 && headerSlice[i + 2] > 200) brightPixels++;
    }
    assert.ok(brightPixels > 40, `Expected visible header text pixels, got ${brightPixels}`);
  });

  test('creates cbf-{username} channel under CBF support category and mentions CBF | Staff', async () => {
    const createdChannels = [];
    const roleMap = new Map([[CBF_IDS.STAFF_PING_ROLE_ID, { id: CBF_IDS.STAFF_PING_ROLE_ID }], ['1576663673647276044', { id: '1576663673647276044' }]]);
    const channelMap = new Map([[CBF_IDS.SUPPORT_CATEGORY_ID, { id: CBF_IDS.SUPPORT_CATEGORY_ID }]]);

    const fakeGuild = {
      id: CBF_IDS.GUILD_ID,
      roles: { cache: roleMap },
      channels: {
        cache: channelMap,
        fetch: async () => channelMap,
        create: async opts => {
          const ch = {
            id: '9990001',
            ...opts,
            isTextBased: () => true,
            send: async payload => createdChannels.push({ channel: opts, payload })
          };
          channelMap.set(ch.id, ch);
          return ch;
        }
      }
    };

    const replies = [];
    const UI = {
      warn: (t, d) => ({ title: t, description: d }),
      success: (t, d) => ({ title: t, description: d })
    };

    const interaction = {
      guild: fakeGuild,
      user: { id: '338704196180115458', username: 'zxrafa' },
      client: { user: { id: '1568470541038260346' } },
      channel: { parentId: '111' },
      values: ['suporte'],
      deferReply: async () => {},
      editReply: async payload => replies.push(payload)
    };

    await handleCbfTicketSelect(interaction, { config: { modules: { tickets: {} } }, UI });
    assert.equal(createdChannels.length, 1);
    assert.equal(createdChannels[0].channel.name, 'cbf-zxrafa');
    assert.equal(createdChannels[0].channel.parent, CBF_IDS.SUPPORT_CATEGORY_ID);
    assert.deepEqual(createdChannels[0].payload.allowedMentions.roles, [CBF_IDS.STAFF_PING_ROLE_ID]);
    const adminOverwrite = createdChannels[0].channel.permissionOverwrites.find(o => o.id === '1576663673647276044');
    assert.ok(adminOverwrite.allow.includes(PermissionFlagsBits.ViewChannel));
    assert.match(replies[0].embeds[0].description, /<#9990001>/);

    // Second attempt must be blocked
    await handleCbfTicketSelect(interaction, { config: { modules: { tickets: {} } }, UI });
    assert.equal(createdChannels.length, 1);
    assert.equal(replies[1].embeds[0].title, 'Ticket Já Aberto');
  });
});
