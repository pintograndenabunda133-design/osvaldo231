require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const formularioCommand = require('./src/commands/formulario');
const { handleIniciarButton, handleIdiomaSelect, handleMessage } = require('./src/formHandler');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

client.commands = new Collection();
client.commands.set(formularioCommand.data.name, formularioCommand);

client.once('ready', () => {
  console.log(`Bot online como ${client.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      await command.execute(interaction);
      return;
    }

    if (interaction.isButton() && interaction.customId === 'formulario_iniciar') {
      await handleIniciarButton(interaction);
      return;
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'formulario_idioma_select') {
      await handleIdiomaSelect(interaction);
      return;
    }
  } catch (err) {
    console.error(err);
    const payload = { content: 'Ocorreu um erro ao processar isso. Tente novamente.', ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
});

client.on('messageCreate', async (message) => {
  try {
    await handleMessage(message);
  } catch (err) {
    console.error(err);
  }
});

client.login(process.env.DISCORD_TOKEN);
