const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
} = require('discord.js');
const { getConfig } = require('./config');

// sessoes em memoria: chave = channelId, valor = { userId, guildId, indice, respostas, respondida }
const sessions = new Map();
// controle de canal aberto por usuario: chave = `${guildId}:${userId}` -> channelId
const canalAbertoPorUsuario = new Map();

async function handleIniciarButton(interaction) {
  const { guild, user } = interaction;
  const cfg = getConfig(guild.id);

  if (!cfg.ativo) {
    return interaction.reply({ content: 'O formulario nao esta ativo neste servidor no momento.', ephemeral: true });
  }
  if (cfg.perguntas.length === 0) {
    return interaction.reply({ content: 'Nao ha perguntas configuradas ainda.', ephemeral: true });
  }

  const chaveUsuario = `${guild.id}:${user.id}`;
  const canalExistenteId = canalAbertoPorUsuario.get(chaveUsuario);
  if (canalExistenteId) {
    const canalExistente = guild.channels.cache.get(canalExistenteId);
    if (canalExistente) {
      return interaction.reply({ content: `Voce ja tem um formulario em andamento: ${canalExistente}`, ephemeral: true });
    }
    canalAbertoPorUsuario.delete(chaveUsuario);
  }

  await interaction.deferReply({ ephemeral: true });

  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: interaction.client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
      ],
    },
  ];

  const nomeCanal = `formulario-${user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 90);

  const canal = await guild.channels.create({
    name: nomeCanal,
    type: ChannelType.GuildText,
    parent: cfg.categoria || undefined,
    permissionOverwrites: overwrites,
    topic: `Formulario de ${user.tag} (${user.id})`,
  });

  canalAbertoPorUsuario.set(chaveUsuario, canal.id);
  sessions.set(canal.id, {
    userId: user.id,
    guildId: guild.id,
    indice: 0,
    respostas: [],
    respondida: false,
  });

  await canal.send({
    content: `${user} bem-vindo! Vou te fazer ${cfg.perguntas.length} pergunta(s). Responda uma de cada vez.\n(Obs: se voce mandar varias mensagens seguidas, so a primeira de cada pergunta conta.)`,
  });
  await enviarProximaPergunta(canal, cfg);

  return interaction.editReply({ content: `Formulario criado: ${canal}` });
}

async function enviarProximaPergunta(canal, cfg) {
  const session = sessions.get(canal.id);
  if (!session) return;
  const pergunta = cfg.perguntas[session.indice];
  session.respondida = false;
  await canal.send(`**Pergunta ${session.indice + 1}/${cfg.perguntas.length}:** ${pergunta}`);
}

async function handleMessage(message) {
  if (message.author.bot) return;
  const session = sessions.get(message.channel.id);
  if (!session) return;
  if (message.author.id !== session.userId) return;

  // Anti-spam: se a pergunta atual ja foi respondida, ignora (e apaga) qualquer mensagem extra
  if (session.respondida) {
    message.delete().catch(() => {});
    return;
  }

  // Marca como respondida ANTES de qualquer await para evitar corrida entre mensagens quase simultaneas
  session.respondida = true;

  const cfg = getConfig(session.guildId);
  session.respostas.push({
    pergunta: cfg.perguntas[session.indice],
    resposta: message.content.slice(0, 1000),
  });

  await message.react('✅').catch(() => {});

  session.indice += 1;
  if (session.indice < cfg.perguntas.length) {
    await enviarProximaPergunta(message.channel, cfg);
  } else {
    await finalizarFormulario(message.channel, cfg, session);
  }
}

async function finalizarFormulario(canal, cfg, session) {
  const guild = canal.guild;
  const usuario = await guild.members.fetch(session.userId).catch(() => null);

  const embed = new EmbedBuilder()
    .setTitle('Novo formulario recebido')
    .setColor(0x57F287)
    .setTimestamp()
    .setFooter({ text: `ID do usuario: ${session.userId}` });

  if (usuario) {
    embed.setAuthor({ name: usuario.user.tag, iconURL: usuario.user.displayAvatarURL() });
  }

  for (const r of session.respostas) {
    embed.addFields({ name: r.pergunta.slice(0, 256), value: r.resposta || '(sem resposta)' });
  }

  if (cfg.canalResultados) {
    const canalResultados = guild.channels.cache.get(cfg.canalResultados);
    if (canalResultados) {
      await canalResultados.send({ embeds: [embed] }).catch(() => {});
    }
  }

  await canal.send('Formulario enviado! Obrigado. Este canal sera removido em alguns segundos.');

  const chaveUsuario = `${session.guildId}:${session.userId}`;
  canalAbertoPorUsuario.delete(chaveUsuario);
  sessions.delete(canal.id);

  setTimeout(() => {
    canal.delete().catch(() => {});
  }, 10_000);
}

module.exports = { handleIniciarButton, handleMessage };
