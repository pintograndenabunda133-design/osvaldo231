const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const { getConfig, saveConfig } = require('../config');

const data = new SlashCommandBuilder()
  .setName('formulario')
  .setDescription('Configura e gerencia o sistema de formularios do servidor')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(sub =>
    sub.setName('resultados')
      .setDescription('Define o canal onde as respostas finais sao postadas')
      .addChannelOption(opt =>
        opt.setName('canal').setDescription('Canal de resultados').addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(sub =>
    sub.setName('categoria')
      .setDescription('Define a categoria onde os canais privados de preenchimento sao criados')
      .addChannelOption(opt =>
        opt.setName('categoria').setDescription('Categoria').addChannelTypes(ChannelType.GuildCategory).setRequired(true)))
  .addSubcommand(sub =>
    sub.setName('pergunta-add')
      .setDescription('Adiciona uma pergunta ao formulario')
      .addStringOption(opt =>
        opt.setName('texto').setDescription('Texto da pergunta').setRequired(true).setMaxLength(300)))
  .addSubcommand(sub =>
    sub.setName('pergunta-remover')
      .setDescription('Remove uma pergunta pelo indice (veja /formulario pergunta-listar)')
      .addIntegerOption(opt =>
        opt.setName('indice').setDescription('Indice da pergunta (comeca em 1)').setRequired(true).setMinValue(1)))
  .addSubcommand(sub =>
    sub.setName('pergunta-listar')
      .setDescription('Lista as perguntas configuradas'))
  .addSubcommand(sub =>
    sub.setName('ativar')
      .setDescription('Ativa o formulario neste servidor'))
  .addSubcommand(sub =>
    sub.setName('desativar')
      .setDescription('Desativa o formulario neste servidor'))
  .addSubcommand(sub =>
    sub.setName('painel')
      .setDescription('Envia o painel com botao para os usuarios iniciarem o formulario')
      .addChannelOption(opt =>
        opt.setName('canal').setDescription('Canal onde o painel sera enviado').addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption(opt =>
        opt.setName('titulo').setDescription('Titulo do painel').setRequired(false))
      .addStringOption(opt =>
        opt.setName('descricao').setDescription('Descricao do painel').setRequired(false)));

async function execute(interaction) {
  const { guild } = interaction;
  const sub = interaction.options.getSubcommand();
  const cfg = getConfig(guild.id);

  if (sub === 'resultados') {
    const canal = interaction.options.getChannel('canal');
    cfg.canalResultados = canal.id;
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Canal de resultados definido para ${canal}.`, ephemeral: true });
  }

  if (sub === 'categoria') {
    const categoria = interaction.options.getChannel('categoria');
    cfg.categoria = categoria.id;
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Categoria dos canais privados definida para **${categoria.name}**.`, ephemeral: true });
  }

  if (sub === 'pergunta-add') {
    const texto = interaction.options.getString('texto');
    cfg.perguntas.push(texto);
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Pergunta adicionada (#${cfg.perguntas.length}): "${texto}"`, ephemeral: true });
  }

  if (sub === 'pergunta-remover') {
    const indice = interaction.options.getInteger('indice');
    if (indice < 1 || indice > cfg.perguntas.length) {
      return interaction.reply({ content: `Indice invalido. Use /formulario pergunta-listar para ver os indices validos.`, ephemeral: true });
    }
    const removida = cfg.perguntas.splice(indice - 1, 1);
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Pergunta removida: "${removida[0]}"`, ephemeral: true });
  }

  if (sub === 'pergunta-listar') {
    if (cfg.perguntas.length === 0) {
      return interaction.reply({ content: 'Nenhuma pergunta configurada ainda. Use /formulario pergunta-add.', ephemeral: true });
    }
    const lista = cfg.perguntas.map((p, i) => `**${i + 1}.** ${p}`).join('\n');
    return interaction.reply({ content: lista, ephemeral: true });
  }

  if (sub === 'ativar') {
    if (cfg.perguntas.length === 0) {
      return interaction.reply({ content: 'Adicione ao menos uma pergunta antes de ativar (/formulario pergunta-add).', ephemeral: true });
    }
    if (!cfg.canalResultados) {
      return interaction.reply({ content: 'Defina o canal de resultados antes de ativar (/formulario resultados).', ephemeral: true });
    }
    cfg.ativo = true;
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: 'Formulario ativado neste servidor.', ephemeral: true });
  }

  if (sub === 'desativar') {
    cfg.ativo = false;
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: 'Formulario desativado neste servidor.', ephemeral: true });
  }

  if (sub === 'painel') {
    if (!cfg.ativo) {
      return interaction.reply({ content: 'O formulario ainda nao esta ativo. Use /formulario ativar primeiro.', ephemeral: true });
    }
    const canal = interaction.options.getChannel('canal');
    const titulo = interaction.options.getString('titulo') || 'Formulario';
    const descricao = interaction.options.getString('descricao') || 'Clique no botao abaixo para preencher o formulario. Um canal privado sera criado so pra voce.';

    const embed = new EmbedBuilder()
      .setTitle(titulo)
      .setDescription(descricao)
      .setColor(0x5865F2);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('formulario_iniciar')
        .setLabel('Preencher formulario')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📝')
    );

    await canal.send({ embeds: [embed], components: [row] });
    return interaction.reply({ content: `Painel enviado em ${canal}.`, ephemeral: true });
  }
}

module.exports = { data, execute };
