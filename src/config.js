const fs = require('fs');
const path = require('path');
const { IDIOMA_PADRAO } = require('./languages');

const DATA_DIR = path.join(__dirname, '..', 'data');

function filePath(guildId) {
  return path.join(DATA_DIR, `${guildId}.json`);
}

function defaultConfig() {
  return {
    // cada pergunta: { translations: { pt: '...', en: '...', ... } }
    perguntas: [],
    idiomasAtivos: [IDIOMA_PADRAO], // o idioma padrao esta sempre ativo
    canalResultados: null,
    categoria: null,
    ativo: false,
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
    const cfg = { ...defaultConfig(), ...JSON.parse(raw) };
    if (!cfg.idiomasAtivos.includes(IDIOMA_PADRAO)) cfg.idiomasAtivos.unshift(IDIOMA_PADRAO);
    return cfg;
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
