export type AtributoKey = "for" | "des" | "con" | "int" | "sab" | "car";
export type RacaKey = "elfo" | "gnomo" | "meioOrc" | "anao";

export interface BonusCondicional {
  alvo: string;
  valor: number;
  tipo: "racial" | "esquiva" | "naoTipado";
  condicao: string;
}

export interface TracoRacial {
  titulo: string;
  texto: string;
}

export type EscolhaRacial =
  | {
      id: string;
      nome: string;
      tipo: "atributo";
      valor: number;
      opcoes: AtributoKey[];
    }
  | {
      id: string;
      nome: string;
      tipo: "periciaOficioOuProfissao";
      valor: number;
      bonusTipo: "racial";
    };

export interface RacaDef {
  nome: string;
  atributos: Partial<Record<AtributoKey, number>>;
  escolhasRaciais?: EscolhaRacial[];
  tamanho: "Pequeno" | "Médio";
  modTamanho?: {
    ca: number;
    ataque: number;
    bmc: number;
    dmc: number;
    furtividade: number;
  };
  deslocamentoMetros: number;
  deslocamentoIgnoraArmaduraECarga?: boolean;
  visaoNoEscuroMetros?: number;
  subtiposContagem?: string[];
  bonusPericias: Record<string, { valor: number; tipo: "racial" }>;
  bonusCondicionais: BonusCondicional[];
  imunidades?: string[];
  habilidadesSimilaresAMagia?: {
    requisitoAtributo: { atributo: AtributoKey; minimo: number };
    usosPorDia: number;
    nivelConjurador: "nivelPersonagem";
    formulaCD: string;
    magias: { nome: string; nivelMagia: number }[];
  };
  proficienciasArmas: string[];
  armasComoMarciaisPalavra: string[];
  idiomasIniciais: string[];
  idiomasAdicionais: string[];
  tracos: TracoRacial[];
}

export const RACAS: Record<RacaKey, RacaDef> = {
  elfo: {
    nome: "Elfo",
    atributos: { des: 2, int: 2, con: -2 },
    tamanho: "Médio",
    deslocamentoMetros: 9,
    bonusPericias: {
      percepcao: { valor: 2, tipo: "racial" },
    },
    bonusCondicionais: [
      { alvo: "resistencias", valor: 2, tipo: "racial", condicao: "Contra magias e efeitos de encantamento" },
      { alvo: "nivelConjurador", valor: 2, tipo: "racial", condicao: "Para superar resistência à magia" },
      { alvo: "artesMagicas", valor: 2, tipo: "racial", condicao: "Para identificar as propriedades de itens mágicos" },
    ],
    imunidades: ["Efeitos mágicos de sono"],
    proficienciasArmas: [
      "Arco longo",
      "Arco longo composto",
      "Espada longa",
      "Cimitarra",
      "Arco curto",
      "Arco curto composto",
    ],
    armasComoMarciaisPalavra: ["élfico", "élfica"],
    idiomasIniciais: ["Comum", "Élfico"],
    idiomasAdicionais: ["Celestial", "Dracônico", "Gnoll", "Gnomo", "Orc", "Silvestre"],
    tracos: [
      { titulo: "VISÃO NA PENUMBRA", texto: "ENXERGA DUAS VEZES MAIS LONGE QUE OS HUMANOS EM CONDIÇÕES DE PENUMBRA." },
      { titulo: "IMUNIDADE ÉLFICA", texto: "IMUNE A EFEITOS MÁGICOS DE SONO; +2 RACIAL NOS TESTES DE RESISTÊNCIA CONTRA MAGIAS E EFEITOS DE ENCANTAMENTO." },
      { titulo: "MAGIA ÉLFICA", texto: "+2 RACIAL NOS TESTES DE NÍVEL DE CONJURADOR PARA SUPERAR RESISTÊNCIA À MAGIA; +2 RACIAL EM ARTES MÁGICAS PARA IDENTIFICAR PROPRIEDADES DE ITENS MÁGICOS." },
      { titulo: "SENTIDOS AGUÇADOS", texto: "+2 RACIAL NOS TESTES DE PERCEPÇÃO." },
      { titulo: "FAMILIARIDADE COM ARMAS", texto: "PROFICIENTE COM ARCOS LONGOS (SIMPLES OU COMPOSTOS), ESPADAS LONGAS, CIMITARRAS E ARCOS CURTOS (SIMPLES OU COMPOSTOS); TRATA ARMAS COM \"ÉLFICO(A)\" NO NOME COMO ARMAS MARCIAIS." },
    ],
  },

  gnomo: {
    nome: "Gnomo",
    atributos: { con: 2, car: 2, for: -2 },
    tamanho: "Pequeno",
    modTamanho: { ca: 1, ataque: 1, bmc: -1, dmc: -1, furtividade: 4 },
    deslocamentoMetros: 6,
    bonusPericias: {
      percepcao: { valor: 2, tipo: "racial" },
    },
    escolhasRaciais: [
      { id: "obsessao", nome: "Obsessão", tipo: "periciaOficioOuProfissao", valor: 2, bonusTipo: "racial" },
    ],
    bonusCondicionais: [
      { alvo: "ca", valor: 4, tipo: "esquiva", condicao: "Contra monstros do subtipo gigante" },
      { alvo: "cdMagia", valor: 1, tipo: "naoTipado", condicao: "Magias de Ilusão conjuradas pelo gnomo" },
      { alvo: "ataque", valor: 1, tipo: "naoTipado", condicao: "Contra humanoides do subtipo réptil e goblinoide" },
      { alvo: "resistencias", valor: 2, tipo: "racial", condicao: "Contra magias e efeitos de ilusão" },
    ],
    habilidadesSimilaresAMagia: {
      requisitoAtributo: { atributo: "car", minimo: 11 },
      usosPorDia: 1,
      nivelConjurador: "nivelPersonagem",
      formulaCD: "10 + nivelMagia + modCar",
      magias: [
        { nome: "Falar com Animais", nivelMagia: 1 },
        { nome: "Globos de Luz", nivelMagia: 0 },
        { nome: "Prestidigitação Arcana", nivelMagia: 0 },
        { nome: "Som Fantasma", nivelMagia: 0 },
      ],
    },
    proficienciasArmas: [],
    armasComoMarciaisPalavra: ["gnômico", "gnômica"],
    idiomasIniciais: ["Comum", "Gnomo", "Silvestre"],
    idiomasAdicionais: ["Anão", "Dracônico", "Élfico", "Gigante", "Goblin", "Orc"],
    tracos: [
      { titulo: "TAMANHO PEQUENO", texto: "+1 NA CA, +1 NAS JOGADAS DE ATAQUE, -1 NO BMC E NA DMC E +4 EM FURTIVIDADE." },
      { titulo: "DESLOCAMENTO LENTO", texto: "DESLOCAMENTO BÁSICO DE 6 METROS." },
      { titulo: "VISÃO NA PENUMBRA", texto: "ENXERGA DUAS VEZES MAIS LONGE QUE OS HUMANOS EM CONDIÇÕES DE PENUMBRA." },
      { titulo: "TREINAMENTO DEFENSIVO", texto: "+4 DE ESQUIVA NA CA CONTRA MONSTROS DO SUBTIPO GIGANTE." },
      { titulo: "MAGIA GNÔMICA", texto: "+1 NA CD CONTRA ILUSÕES CONJURADAS. COM CAR 11+, 1/DIA: FALAR COM ANIMAIS, GLOBOS DE LUZ, PRESTIDIGITAÇÃO ARCANA E SOM FANTASMA (NC = NÍVEL; CD 10 + NÍVEL DA MAGIA + CAR)." },
      { titulo: "ÓDIO", texto: "+1 NAS JOGADAS DE ATAQUE CONTRA HUMANOIDES DO SUBTIPO RÉPTIL E GOBLINOIDE." },
      { titulo: "RESISTÊNCIA A ILUSÕES", texto: "+2 RACIAL NOS TESTES DE RESISTÊNCIA CONTRA MAGIAS E EFEITOS DE ILUSÃO." },
      { titulo: "SENTIDOS AGUÇADOS", texto: "+2 RACIAL NOS TESTES DE PERCEPÇÃO." },
      { titulo: "OBSESSÃO", texto: "+2 RACIAL EM UMA PERÍCIA DE OFÍCIOS OU PROFISSÃO À ESCHA." },
      { titulo: "FAMILIARIDADE COM ARMAS", texto: "TRATA QUALQUER ARMA COM \"GNÔMICO(A)\" NO NOME COMO ARMA MARCIAL." },
    ],
  },

  meioOrc: {
    nome: "Meio-orc",
    atributos: {},
    escolhasRaciais: [
      {
        id: "atributoMeioOrc",
        nome: "+2 em um Valor de Atributo",
        tipo: "atributo",
        valor: 2,
        opcoes: ["for", "des", "con", "int", "sab", "car"],
      },
    ],
    tamanho: "Médio",
    deslocamentoMetros: 9,
    visaoNoEscuroMetros: 18,
    subtiposContagem: ["orc", "humano"],
    bonusPericias: {
      intimidacao: { valor: 2, tipo: "racial" },
    },
    bonusCondicionais: [],
    proficienciasArmas: [],
    armasComoMarciaisPalavra: ["orc"],
    idiomasIniciais: ["Comum", "Orc"],
    idiomasAdicionais: ["Abissal", "Dracônico", "Gigante", "Gnoll", "Goblin"],
    tracos: [
      { titulo: "VISÃO NO ESCURO", texto: "ENXERGA ATÉ 18 METROS NO ESCURO." },
      { titulo: "INTIMIDADOR", texto: "+2 RACIAL NOS TESTES DE INTIMIDAÇÃO." },
      { titulo: "SANGUE ORC", texto: "CONSIDERADO COMO ORC E COMO HUMANO PARA EFEITOS RELACIONADOS À RAÇA." },
      { titulo: "FEROCIDADE ORC", texto: "1/DIA: QUANDO LEVADO A MENOS DE 0 PV SEM MORRER, LUTA MAIS 1 RODADA COMO INCAPACITADO. NO FIM DO PRÓXIMO TURNO, SE NÃO VOLTAR A TER MAIS DE 0 PV, FICA INCONSCIENTE E COMEÇA A MORRER." },
      { titulo: "FAMILIARIDADE COM ARMAS", texto: "TRATA QUALQUER ARMA COM \"ORC\" NO NOME COMO ARMA MARCIAL." },
    ],
  },

  anao: {
    nome: "Anão",
    atributos: { con: 2, sab: 2, car: -2 },
    tamanho: "Médio",
    deslocamentoMetros: 6,
    deslocamentoIgnoraArmaduraECarga: true,
    visaoNoEscuroMetros: 18,
    bonusPericias: {},
    bonusCondicionais: [
      { alvo: "ca", valor: 4, tipo: "esquiva", condicao: "Contra monstros do subtipo gigante" },
      { alvo: "avaliacao", valor: 2, tipo: "racial", condicao: "Para determinar o valor de itens não-mágicos que contenham metais ou pedras preciosas" },
      { alvo: "ataque", valor: 1, tipo: "naoTipado", condicao: "Contra criaturas humanoides do subtipo orc e goblinoide" },
      { alvo: "resistencias", valor: 2, tipo: "racial", condicao: "Contra venenos, magias e habilidades similares à magia" },
      { alvo: "dmc", valor: 4, tipo: "racial", condicao: "Contra encontrão ou derrubar enquanto estiver em solo firme" },
      { alvo: "percepcao", valor: 2, tipo: "racial", condicao: "Para identificar trabalhos incomuns de alvenaria (armadilhas e portas escondidas em paredes ou pisos de pedra); testa automaticamente a até 3 m" },
    ],
    proficienciasArmas: ["Machado de batalha", "Picareta pesada", "Martelo de guerra"],
    armasComoMarciaisPalavra: ["anão", "anã"],
    idiomasIniciais: ["Comum", "Anão"],
    idiomasAdicionais: ["Gigante", "Gnomo", "Goblin", "Orc", "Terran", "Subterrâneo"],
    tracos: [
      { titulo: "DEVAGAR E SEMPRE", texto: "DESLOCAMENTO BÁSICO DE 6 METROS, NUNCA MODIFICADO POR ARMADURA OU CARGA." },
      { titulo: "VISÃO NO ESCURO", texto: "ENXERGA ATÉ 18 METROS NO ESCURO." },
      { titulo: "TREINAMENTO DEFENSIVO", texto: "+4 DE ESQUIVA NA CA CONTRA MONSTROS DO SUBTIPO GIGANTE." },
      { titulo: "GANÂNCIA", texto: "+2 RACIAL EM AVALIAÇÃO PARA DETERMINAR O VALOR DE ITENS NÃO-MÁGICOS COM METAIS OU PEDRAS PRECIOSAS." },
      { titulo: "ÓDIO", texto: "+1 NAS JOGADAS DE ATAQUE CONTRA HUMANOIDES DO SUBTIPO ORC E GOBLINOIDE." },
      { titulo: "ROBUSTO", texto: "+2 RACIAL NOS TESTES DE RESISTÊNCIA CONTRA VENENOS, MAGIAS E HABILIDADES SIMILARES À MAGIA." },
      { titulo: "ESTABILIDADE", texto: "+4 RACIAL NA DMC CONTRA ENCONTRÃO OU DERRUBAR ENQUANTO ESTIVER EM SOLO FIRME." },
      { titulo: "LIGAÇÃO COM PEDRAS", texto: "+2 RACIAL EM PERCEPÇÃO PARA TRABALHOS INCOMUNS DE ALVENARIA EM PAREDES OU PISOS DE PEDRA; TESTA AUTOMATICAMENTE A ATÉ 3 METROS." },
      { titulo: "FAMILIARIDADE COM ARMAS", texto: "PROFICIENTE COM MACHADOS DE BATALHA, PICARETAS PESADAS E MARTELOS DE GUERRA; TRATA ARMAS COM \"ANÃO(Ã)\" NO NOME COMO ARMAS MARCIAIS." },
    ],
  },
};
