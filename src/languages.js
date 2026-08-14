// Idiomas suportados pela interface do bot.
// Para adicionar um novo idioma no futuro, basta adicionar uma entrada aqui.
const LANGUAGES = {
  pt: {
    nome: 'Português',
    bandeira: '🇧🇷',
    ui: {
      escolherIdioma: 'Escolha o idioma para preencher o formulário:',
      boasVindas: (n) => `Vou te fazer ${n} pergunta(s). Responda uma de cada vez.\n(Obs: se você mandar várias mensagens seguidas, só a primeira de cada pergunta conta.)`,
      pergunta: (i, n) => `Pergunta ${i}/${n}:`,
      formularioEnviado: 'Formulário enviado! Obrigado. Este canal será removido em alguns segundos.',
      jaEmAndamento: (canal) => `Você já tem um formulário em andamento: ${canal}`,
      formularioCriado: (canal) => `Formulário criado: ${canal}`,
      botaoPreencher: 'Preencher formulário',
    },
  },
  en: {
    nome: 'English',
    bandeira: '🇺🇸',
    ui: {
      escolherIdioma: 'Choose the language to fill out the form:',
      boasVindas: (n) => `I'll ask you ${n} question(s). Answer one at a time.\n(Note: if you send several messages in a row, only the first one for each question counts.)`,
      pergunta: (i, n) => `Question ${i}/${n}:`,
      formularioEnviado: 'Form submitted! Thank you. This channel will be removed in a few seconds.',
      jaEmAndamento: (canal) => `You already have a form in progress: ${canal}`,
      formularioCriado: (canal) => `Form created: ${canal}`,
      botaoPreencher: 'Fill out form',
    },
  },
  es: {
    nome: 'Español',
    bandeira: '🇪🇸',
    ui: {
      escolherIdioma: 'Elige el idioma para completar el formulario:',
      boasVindas: (n) => `Te haré ${n} pregunta(s). Responde una a la vez.\n(Nota: si envías varios mensajes seguidos, solo el primero de cada pregunta cuenta.)`,
      pergunta: (i, n) => `Pregunta ${i}/${n}:`,
      formularioEnviado: '¡Formulario enviado! Gracias. Este canal se eliminará en unos segundos.',
      jaEmAndamento: (canal) => `Ya tienes un formulario en curso: ${canal}`,
      formularioCriado: (canal) => `Formulario creado: ${canal}`,
      botaoPreencher: 'Completar formulario',
    },
  },
  fr: {
    nome: 'Français',
    bandeira: '🇫🇷',
    ui: {
      escolherIdioma: 'Choisissez la langue pour remplir le formulaire :',
      boasVindas: (n) => `Je vais vous poser ${n} question(s). Répondez une à la fois.\n(Remarque : si vous envoyez plusieurs messages d'affilée, seul le premier compte pour chaque question.)`,
      pergunta: (i, n) => `Question ${i}/${n} :`,
      formularioEnviado: 'Formulaire envoyé ! Merci. Ce salon sera supprimé dans quelques secondes.',
      jaEmAndamento: (canal) => `Vous avez déjà un formulaire en cours : ${canal}`,
      formularioCriado: (canal) => `Formulaire créé : ${canal}`,
      botaoPreencher: 'Remplir le formulaire',
    },
  },
  de: {
    nome: 'Deutsch',
    bandeira: '🇩🇪',
    ui: {
      escolherIdioma: 'Wähle die Sprache für das Formular:',
      boasVindas: (n) => `Ich stelle dir ${n} Frage(n). Beantworte sie eine nach der anderen.\n(Hinweis: Wenn du mehrere Nachrichten hintereinander sendest, zählt nur die erste pro Frage.)`,
      pergunta: (i, n) => `Frage ${i}/${n}:`,
      formularioEnviado: 'Formular gesendet! Danke. Dieser Kanal wird in wenigen Sekunden gelöscht.',
      jaEmAndamento: (canal) => `Du hast bereits ein Formular in Bearbeitung: ${canal}`,
      formularioCriado: (canal) => `Formular erstellt: ${canal}`,
      botaoPreencher: 'Formular ausfüllen',
    },
  },
};

const IDIOMA_PADRAO = 'pt';

function getUI(idioma) {
  return (LANGUAGES[idioma] || LANGUAGES[IDIOMA_PADRAO]).ui;
}

// Retorna o texto de uma pergunta no idioma pedido, com fallback pro idioma
// padrao e, por ultimo, pra qualquer traducao que exista.
function getPerguntaTexto(pergunta, idioma) {
  if (pergunta.translations[idioma]) return pergunta.translations[idioma];
  if (pergunta.translations[IDIOMA_PADRAO]) return pergunta.translations[IDIOMA_PADRAO];
  const valores = Object.values(pergunta.translations);
  return valores[0] || '(pergunta sem texto)';
}

module.exports = { LANGUAGES, IDIOMA_PADRAO, getUI, getPerguntaTexto };
