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
const { LANGUAGES, IDIOMA_PADRAO, getPerguntaTexto } = require('../languages');

const IDIOMA_CHOICES = Object.entries(LANGUAGES).map(([codigo, info]) => ({
  name: `${info.bandeira} ${info.nome}`,
  value: codigo,
}));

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
    sub.setName('idioma-ativar')
      .setDescription('Ativa um idioma para os usuarios poderem escolher')
      .addStringOption(opt =>
        opt.setName('codigo').setDescription('Idioma').setRequired(true).addChoices(...IDIOMA_CHOICES)))
  .addSubcommand(sub =>
    sub.setName('idioma-desativar')
      .setDescription('Desativa um idioma (o idioma padrao nao pode ser desativado)')
      .addStringOption(opt =>
        opt.setName('codigo').setDescription('Idioma').setRequired(true).addChoices(...IDIOMA_CHOICES)))
  .addSubcommand(sub =>
    sub.setName('idioma-listar')
      .setDescription('Lista os idiomas ativos neste servidor'))
  .addSubcommand(sub =>
    sub.setName('pergunta-add')
      .setDescription(`Adiciona uma pergunta nova (no idioma padrao: ${LANGUAGES[IDIOMA_PADRAO].nome})`)
      .addStringOption(opt =>
        opt.setName('texto').setDescription('Texto da pergunta').setRequired(true).setMaxLength(300)))
  .addSubcommand(sub =>
    sub.setName('pergunta-traduzir')
      .setDescription('Adiciona ou atualiza a traducao de uma pergunta existente')
      .addIntegerOption(opt =>
        opt.setName('indice').setDescription('Indice da pergunta (veja pergunta-listar)').setRequired(true).setMinValue(1))
      .addStringOption(opt =>
        opt.setName('idioma').setDescription('Idioma da traducao').setRequired(true).addChoices(...IDIOMA_CHOICES))
      .addStringOption(opt =>
        opt.setName('texto').setDescription('Texto traduzido').setRequired(true).setMaxLength(300)))
  .addSubcommand(sub =>
    sub.setName('pergunta-remover')
      .setDescription('Remove uma pergunta pelo indice (veja pergunta-listar)')
      .addIntegerOption(opt =>
        opt.setName('indice').setDescription('Indice da pergunta (comeca em 1)').setRequired(true).setMinValue(1)))
  .addSubcommand(sub =>
    sub.setName('pergunta-listar')
      .setDescription('Lista as perguntas configuradas e suas traducoes'))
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

  if (sub === 'idioma-ativar') {
    const codigo = interaction.options.getString('codigo');
    if (!cfg.idiomasAtivos.includes(codigo)) {
      cfg.idiomasAtivos.push(codigo);
      saveConfig(guild.id, cfg);
    }
    return interaction.reply({ content: `Idioma ${LANGUAGES[codigo].bandeira} ${LANGUAGES[codigo].nome} ativado. Lembre-se de traduzir as perguntas com /formulario pergunta-traduzir.`, ephemeral: true });
  }

  if (sub === 'idioma-desativar') {
    const codigo = interaction.options.getString('codigo');
    if (codigo === IDIOMA_PADRAO) {
      return interaction.reply({ content: `O idioma padrao (${LANGUAGES[IDIOMA_PADRAO].nome}) nao pode ser desativado.`, ephemeral: true });
    }
    cfg.idiomasAtivos = cfg.idiomasAtivos.filter(c => c !== codigo);
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Idioma ${LANGUAGES[codigo].nome} desativado.`, ephemeral: true });
  }

  if (sub === 'idioma-listar') {
    const lista = cfg.idiomasAtivos.map(c => `${LANGUAGES[c].bandeira} ${LANGUAGES[c].nome}`).join('\n');
    return interaction.reply({ content: `**Idiomas ativos:**\n${lista}`, ephemeral: true });
  }

  if (sub === 'pergunta-add') {
    const texto = interaction.options.getString('texto');
    cfg.perguntas.push({ translations: { [IDIOMA_PADRAO]: texto } });
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Pergunta adicionada (#${cfg.perguntas.length}) em ${LANGUAGES[IDIOMA_PADRAO].nome}: "${texto}"\nSe tiver outros idiomas ativos, traduza com /formulario pergunta-traduzir.`, ephemeral: true });
  }

  if (sub === 'pergunta-traduzir') {
    const indice = interaction.options.getInteger('indice');
    const idioma = interaction.options.getString('idioma');
    const texto = interaction.options.getString('texto');
    if (indice < 1 || indice > cfg.perguntas.length) {
      return interaction.reply({ content: 'Indice invalido. Use /formulario pergunta-listar para ver os indices validos.', ephemeral: true });
    }
    if (!cfg.idiomasAtivos.includes(idioma)) {
      return interaction.reply({ content: `O idioma ${LANGUAGES[idioma].nome} nao esta ativo. Ative com /formulario idioma-ativar primeiro.`, ephemeral: true });
    }
    cfg.perguntas[indice - 1].translations[idioma] = texto;
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Traducao (${LANGUAGES[idioma].bandeira} ${LANGUAGES[idioma].nome}) da pergunta #${indice} salva: "${texto}"`, ephemeral: true });
  }

  if (sub === 'pergunta-remover') {
    const indice = interaction.options.getInteger('indice');
    if (indice < 1 || indice > cfg.perguntas.length) {
      return interaction.reply({ content: 'Indice invalido. Use /formulario pergunta-listar para ver os indices validos.', ephemeral: true });
    }
    const removida = cfg.perguntas.splice(indice - 1, 1)[0];
    saveConfig(guild.id, cfg);
    return interaction.reply({ content: `Pergunta removida: "${getPerguntaTexto(removida, IDIOMA_PADRAO)}"`, ephemeral: true });
  }

  if (sub === 'pergunta-listar') {
    if (cfg.perguntas.length === 0) {
      return interaction.reply({ content: 'Nenhuma pergunta configurada ainda. Use /formulario pergunta-add.', ephemeral: true });
    }
    const linhas = cfg.perguntas.map((p, i) => {
      const traduzidos = cfg.idiomasAtivos.map(c => (p.translations[c] ? LANGUAGES[c].bandeira : `~~${LANGUAGES[c].bandeira}~~`)).join(' ');
      return `**${i + 1}.** ${getPerguntaTexto(p, IDIOMA_PADRAO)}\n   traduções: ${traduzidos}`;
    });
    return interaction.reply({ content: linhas.join('\n'), ephemeral: true });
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
    const descricao = interaction.options.getString('descricao') || 'Clique no botao abaixo para preencher o formulario.';

    const embed = new EmbedBuilder()
      .setTitle(titulo)
      .setDescription(descricao)
      .setColor(0x5865F2);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('formulario_iniciar')
        .setLabel('Preencher formulario / Fill form')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📝')
    );

    await canal.send({ embeds: [embed], components: [row] });
    return interaction.reply({ content: `Painel enviado em ${canal}.`, ephemeral: true });
  }
}

module.exports = { data, execute };
