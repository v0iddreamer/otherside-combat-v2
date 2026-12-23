// O conceito orienta a apresentação e as escolhas permitidas, sem criar efeitos gratuitos.
export function domainsOf(s) {
  const cosmic = /\b(cosmic[oa]|astral|estelar|sideral|estrelas?|galaxias?|constelacoes|constelacao|nebulosas?|cosmos)\b/.test(s);
  const time = /\b(cronomanc\w*|cronist[ao] do tempo|temporal|tempo e espaco|espaco e tempo|(?:controla|dobra|manipula|para|congela|reverte|magia d[eo]|mag[oa] do) (?:o )?tempo)\b/.test(s);
  const space = /\b(espaco[ -]tempo|espaco e tempo|tempo e espaco|espacial|dimensional|gravidade|portais|(?:controla|dobra|manipula) (?:o )?espaco)\b/.test(s);
  return { cosmic, time, space };
}

export function prepareMage(d, s, domains, damages, magic, seed, quoted, choose, notices) {
  const {cosmic,time,space}=domains;
  const themed=cosmic||time||space;
  const high=d.level>=30;
  const advanced={ice:'Iceberg',fire:'Flare',bolt:'Thunderbolt',earth:'Boulder',air:'Vortex'};
  const element=magic[d.damage];
  const other=damages.map(k=>magic[k]).find(k=>k && k!==element);
  d.spell=element || 'Omega';
  d.spell2=other || (themed && !element && cosmic ? 'Lux' :
    high && advanced[d.damage] ? advanced[d.damage] :
    themed && element ? 'Omega' : high ? (element ? 'Omega' : 'Umbra') : '');
  d.extraSpell='Drain Spirit';
  d.extraSpell2='';
  if(!element && !themed) notices.push('Sem feitiço do mesmo tipo no catálogo. Sugestão editável de perda de PV · Omega.');
  if(!themed) return;
  const names=time && space ? ['O Vigia do Instante Imóvel','A Testemunha do Último Segundo','O Cartógrafo das Horas'] :
    time ? ['O Guardião da Hora Morta','O Tecelão dos Segundos'] :
    space ? ['O Arquiteto das Distâncias','O Geômetra do Vazio'] :
    ['O Peregrino das Constelações','O Oráculo das Estrelas Mortas'];
  d.name=quoted??choose(names,seed.name);
  d.attack=choose(space?['Dobra Gravitacional','Fratura do Horizonte']:time?['Segundo Perdido','Pulso de Entropia']:['Lança Estelar','Chuva de Meteoros'],seed.attack);
  d.traits=[cosmic && 'estelar',time && 'atemporal',space && 'dimensional','ancestral','enigmático','sereno'].filter(Boolean).slice(0,4).join(', ');
  d.routine=[
    cosmic && 'As estrelas do corpo se rearranjam como galáxias a cada ação.',
    time && 'Para atrasar um adversário, use Impedimento em vez do ataque. Teste ND 10, Lento no sucesso (Básico, p. 71, manual).',
    space && 'Descreva '+d.attack+' como dois pontos distantes que se tocam por um instante.',
    [d.spell,d.spell2].includes('Omega') && 'Reserve Omega para o oponente de maior nível.',
  ].filter(Boolean).join(' ');
  if(time && space) {
    d.clock='Fechar a fenda no espaço-tempo';
    d.segments=({minor:6,major:8,supreme:10})[d.villain]??6;
    d.manual='Objetivo opcional · os heróis podem fechar a fenda antes que as duas linhas do tempo se fundam. O mestre conduz o relógio e decide as consequências.';
  }
}
