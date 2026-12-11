// FALAS PRONTAS DA LUMI — editáveis pela turma.
// São ditas na hora (sem esperar a IA). {n} vira o número de pessoas detectadas.

export const FALAS = {
  // Uma pessoa parou na frente da câmera
  umaPessoa: [
    'Ei, você! Sim, você! Meus sensores detectaram alguém muito curioso. Quer conhecer a sala Mundo da IA?',
    'Oi! Eu ia te dar um abraço, mas meus braços ainda estão em atualização. Entra aí na sala do terceiro B!',
    'Olá, humano! Meu radar de gente legal apitou bem alto agora. Vem ver a sala Mundo da IA!',
    'Opa! Detectei um rosto simpático. Já pensou em conhecer onde as máquinas aprendem? É logo ali, na sala Mundo da IA!',
    'Psiu! Quer saber um segredo? A sala do terceiro B está cheia de inteligência artificial. Só não conta pros outros robôs!',
    'Oi! Eu sou a Lumi. Prometo que não sou um vírus, sou só muito animada! Bora conhecer a sala Mundo da IA?',
  ],
  // Grupo ({n} = quantidade)
  grupo: [
    'Uau, detectei {n} pessoas! Isso é quase uma rede neural! Venham conhecer a sala Mundo da IA!',
    'Pessoal, por que o robô foi ao médico? Porque estava com vírus! Agora que vocês riram, entrem na sala do terceiro B!',
    'Olha só, um grupo de {n}! Meu processador até esquentou de alegria. A sala Mundo da IA espera por vocês!',
    'Atenção, turma de {n} visitantes! Missão do dia: entrar na sala Mundo da IA e sair de lá sabendo mais que eu!',
    'Oi, pessoal! Qual é o lanche favorito de um robô? Micro-chips! Agora venham conhecer a sala do terceiro B!',
    'Detectei {n} rostos e zero tédio! Venham ver o que o terceiro B preparou na sala Mundo da IA!',
  ],
  // Chegou mais gente enquanto já havia alguém na frente
  chegouMais: [
    'Opa, chegou mais gente! Oi, oi! Quanto mais, melhor!',
    'Olha quem chegou! Bem-vindo à roda! Já estávamos falando de inteligência artificial.',
    'Mais um visitante! Meu contador de gente legal subiu de novo!',
    'Oi pra você que chegou agora! Fica à vontade, pode perguntar também.',
    'Chegou reforço! Agora a conversa ficou mais inteligente.',
  ],
  // Saudações curtas: usadas quando muita gente chega em sequência (para não ficar repetitivo)
  curtaUma: [
    'Oi! Seja bem-vindo!',
    'Olá! Bora conhecer a sala Mundo da IA?',
    'Oi, oi! Pergunta o que quiser pra mim.',
    'E aí! Que bom te ver por aqui!',
    'Opa! Mais um curioso! Adoro.',
    '{saudacao}! Já conhece a sala do terceiro B?',
  ],
  curtaGrupo: [
    'Oi, pessoal! Sejam bem-vindos!',
    'Olá, turma! A sala Mundo da IA é logo ali!',
    'Uau, {n} visitantes! Bem-vindos!',
    'E aí, galera! Bora conhecer a sala?',
  ],
  // Convite complementar: a pessoa ficou e se aproximou (está prestando atenção)
  conviteUma: [
    'Que bom que você ficou! Deixa eu te contar: a sala Mundo da IA, do terceiro ano B, é dividida em quatro temas: imagens, vídeos, áudios e jogos, tudo gerado por inteligência artificial. Nos jogos usamos o Claude e o Muse, nas músicas o Suno, nas imagens o Gemini e nos vídeos o Muse. Você vai adorar a feira! E se quiser me perguntar algo, toque numa pergunta do menu ao lado ou aperte o botão do microfone e fale comigo.',
    'Chegou pertinho, hein? Então lá vai a novidade: o terceiro ano B montou a sala Mundo da IA com quatro temas: imagens, vídeos, áudios e jogos, todos criados por inteligência artificial. Teve Claude e Muse nos jogos, Suno nas músicas, Gemini nas imagens e Muse nos vídeos. Quem visita adora a feira! Para conversar comigo, escolha uma pergunta no menu da tela ou toque no microfone e pergunte direto.',
  ],
  conviteGrupo: [
    'Que bom que vocês ficaram! Deixa eu contar: a sala Mundo da IA, do terceiro ano B, é dividida em quatro temas: imagens, vídeos, áudios e jogos, tudo gerado por inteligência artificial. Nos jogos usamos o Claude e o Muse, nas músicas o Suno, nas imagens o Gemini e nos vídeos o Muse. Vocês vão adorar a feira! E se quiserem me perguntar algo, toquem numa pergunta do menu ao lado ou apertem o botão do microfone e falem comigo.',
  ],
  // Ninguém por perto há um tempo (chamar atenção de quem passa)
  chamada: [
    'Alguém aí? Tô aqui sozinha processando piadas...',
    'Ei, você que está passando! Tem inteligência artificial logo ali na sala do terceiro B!',
    'Atenção, atenção: uma robô muito simpática procura visitantes curiosos!',
    'Sabia que eu sei contar piadas de robô? Chega mais perto que eu te conto uma!',
  ],
  // Todos saíram depois de uma conversa
  tchau: [
    'Tchau! Não esqueçam de passar na sala Mundo da IA!',
    'Até mais! Se gostarem da sala, me deem cinco estrelas... digo, um sorriso!',
    'Foi um prazer! Meus circuitos já estão com saudade.',
  ],
};

// Botões fixos da lista à direita: [texto na tela, o que é enviado para a Lumi]
export const PERGUNTAS_FIXAS = [
  ['😂 Me conta uma piada', 'Me conta uma piada de robô!'],
  ['🎮 Vamos jogar?', 'Vamos jogar um jogo rápido?'],
  ['🤖 O que é inteligência artificial?', 'O que é inteligência artificial?'],
  ['🏫 O que tem na sala Mundo da IA?', 'O que tem na sala Mundo da IA?'],
  ['👀 Como você me viu?', 'Como você me viu pela câmera?'],
  ['⚙️ Como você funciona?', 'Como você funciona?'],
];

// Ajustes de comportamento
export const AJUSTES = {
  presencaMs: 1500,        // tempo que uma pessoa nova precisa ficar na frente antes de ser saudada
  intervaloSaudacaoMs: 8000, // intervalo mínimo entre duas saudações (evita falar sem parar)
  frasesCurtasMs: 90000,   // se saudou há menos que isso, usa as saudações curtas
  esperaMaxMs: 20000,      // quem chegou enquanto a Lumi conversava e esperou mais que isso não é saudado atrasado
  perdaRostoMs: 2500,      // rosto some por menos que isso (virou a cabeça) = mesma pessoa
  atencaoMs: 3000,         // depois da saudação, tempo que a pessoa precisa continuar na frente para o convite complementar
  aproximacao: 1.15,       // rosto precisa ficar ao menos 15% maior que na saudação (a pessoa chegou mais perto)
  conviteRepetirMs: 60000, // intervalo mínimo entre dois convites complementares
  saidaMs: 15000,          // tempo sem ninguém para encerrar a visita
  chamadaMs: 120000,       // fala de chamada quando ninguém aparece (0 = desligado)
  rostoMinimo: 0.07,       // tamanho mínimo do rosto (fração da largura) — ignora quem está longe
  confiancaMin: 0.6,       // confiança mínima do detector
};
