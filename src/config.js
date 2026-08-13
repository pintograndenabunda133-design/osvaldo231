const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function filePath(guildId) {
  return path.join(DATA_DIR, `${guildId}.json`);
}

function defaultConfig() {
  return {
    perguntas: [],       // array de strings
    canalResultados: null, // id do canal onde o resultado final e postado
    categoria: null,      // id da categoria onde os canais privados sao criados (opcional)
    ativo: false,
    respostasAtivas: {}   // userId -> { canalId, indice, respostas: [] }  (estado em memoria/persistido)
  };
}

function getConfig(guildId) {
  const fp = filePath(guildId);
  if (!fs.existsSync(fp)) {
    const cfg = defaultConfig();
    fs.writeFileSync(fp, JSON.stringify(cfg, null, 2));
    return cfg;
  }
  const raw = fs.readFileSync(fp, 'utf8');
  try {
    return { ...defaultConfig(), ...JSON.parse(raw) };
  } catch (e) {
    const cfg = defaultConfig();
    fs.writeFileSync(fp, JSON.stringify(cfg, null, 2));
    return cfg;
  }
}

function saveConfig(guildId, cfg) {
  fs.writeFileSync(filePath(guildId), JSON.stringify(cfg, null, 2));
}

module.exports = { getConfig, saveConfig, DATA_DIR };
