const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
} = require('discord.js');
const { getConfig } = require('./config');
const { LANGUAGES, IDIOMA_PADRAO, getUI, getPerguntaTexto } = require('./languages');

const sessions = new Map();
const canalAbertoPorUsuario = new Map();

async function handleIniciarButton(interaction) {
  const { guild, user } = interaction;
  const cfg = getConfig(guild.id);

  if (!cfg.ativo) {
    return interaction.reply({ content: 'O formulario nao esta ativo neste servidor no momento. / The form is not active right now.', ephemeral: true });
  }
  if (cfg.perguntas.length === 0) {
    return interaction.reply({ content: 'Nao ha perguntas configuradas ainda.', ephemeral: true });
  }

  const chaveUsuario = `${guild.id}:${user.id}`;
  const canalExistenteId = canalAbertoPorUsuario.get(chaveUsuario);
  if (canalExistenteId) {
    const canalExistente = guild.channels.cache.get(canalExistenteId);
    if (canalExistente) {
      return interaction.reply({ content: getUI(IDIOMA_PADRAO).jaEmAndamento(canalExistente), ephemeral: true });
    }
    canalAbertoPorUsuario.delete(chaveUsuario);
  }

  if (cfg.idiomasAtivos.length <= 1) {
    await interaction.deferReply({ ephemeral: true });
    return criarFormulario(interaction, cfg, cfg.idiomasAtivos[0] || IDIOMA_PADRAO);
  }

  const row = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('formulario_idioma_select')
      .setPlaceholder('🌐 Language / Idioma')
      .addOptions(cfg.idiomasAtivos.map(codigo => ({
        label: LANGUAGES[codigo].nome,
        value: codigo,
        emoji: LANGUAGES[codigo].bandeira,
      })))
  );

  await interaction.reply({
    content: getUI(IDIOMA_PADRAO).escolherIdioma,
    components: [row],
    ephemeral: true,
  });
}

async function handleIdiomaSelect(interaction) {
  const { guild } = interaction;
  const idioma = interaction.values[0];
  const cfg = getConfig(guild.id);
  await interaction.deferUpdate();
  return criarFormulario(interaction, cfg, idioma, true);
}

async function criarFormulario(interaction, cfg, idioma, editarResposta = false) {
  const { guild, user } = interaction;
  const chaveUsuario = `${guild.id}:${user.id}`;
  const ui = getUI(idioma);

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
    idioma,
    indice: 0,
    respostas: [],
    respondida: false,
  });

  await canal.send({ content: `${user} ${ui.boasVindas(cfg.perguntas.length)}` });
  await enviarProximaPergunta(canal, cfg);

  const payload = { content: ui.formularioCriado(canal) };
  if (editarResposta) {
    return interaction.editReply({ ...payload, components: [] });
  }
  return interaction.editReply(payload);
}

async function enviarProximaPergunta(canal, cfg) {
  const session = sessions.get(canal.id);
  if (!session) return;
  const pergunta = cfg.perguntas[session.indice];
  const ui = getUI(session.idioma);
  const texto = getPerguntaTexto(pergunta, session.idioma);
  session.respondida = false;
  await canal.send(`**${ui.pergunta(session.indice + 1, cfg.perguntas.length)}** ${texto}`);
}

async function handleMessage(message) {
  if (message.author.bot) return;
  const session = sessions.get(message.channel.id);
  if (!session) return;
  if (message.author.id !== session.userId) return;

  if (session.respondida) {
    message.delete().catch(() => {});
    return;
  }

  session.respondida = true;

  const cfg = getConfig(session.guildId);
  const pergunta = cfg.perguntas[session.indice];
  session.respostas.push({
    pergunta: getPerguntaTexto(pergunta, session.idioma),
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
  const ui = getUI(session.idioma);

  const embed = new EmbedBuilder()
    .setTitle('Novo formulario recebido')
    .setColor(0x57F287)
    .setTimestamp()
    .setFooter({ text: `ID do usuario: ${session.userId} | Idioma: ${LANGUAGES[session.idioma].bandeira} ${LANGUAGES[session.idioma].nome}` });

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

  await canal.send(ui.formularioEnviado);

  const chaveUsuario = `${session.guildId}:${session.userId}`;
  canalAbertoPorUsuario.delete(chaveUsuario);
  sessions.delete(canal.id);

  setTimeout(() => {
    canal.delete().catch(() => {});
  }, 10_000);
}

module.exports = { handleIniciarButton, handleIdiomaSelect, handleMessage };
