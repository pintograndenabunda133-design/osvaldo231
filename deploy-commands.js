require('dotenv').config();
const { REST, Routes } = require('discord.js');
const formularioCommand = require('./src/commands/formulario');

const commands = [formularioCommand.data.toJSON()];

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('Registrando comandos slash (global)...');
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands },
    );
    console.log('Comandos registrados com sucesso! (pode levar ate 1h para aparecer em todos os servidores)');
  } catch (err) {
    console.error(err);
  }
})();
