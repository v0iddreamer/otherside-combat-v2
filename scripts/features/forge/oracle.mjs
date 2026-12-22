// Interpretação local em português. O único destino é um rascunho da Forja.
import { forge, roles, ranks, species, types, levels, options, skills, bosses, spellList } from './rules.mjs';

const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const match = (s, table) => Object.entries(table).find(([, pattern]) => pattern.test(s))?.[0];
const kinds = {
  undead: /\b(mort[oa][ -]viv|espectr|fantasma|esquelet|zumbi|cadaver|lich\b|assombracao|restos de aventureiros)/,
  plant: /\b(planta|arvore|cip[oó]|trepadeira|fungo|ent\b)/,
  demon: /\b(demon|diabo|infernal)/,
  elemental: /\b(elemental|espirito de)/,
  construct: /\b(golem|construto|automato|maquina|robo\b|armadura animada)/,
  beast: /\b(fera|lob[oa]|urs[oa]|tigre|pantera|raposa|aguia|tubarao|javali|serpente|rat[oa]s?\b|ratazan|roedor|camundong|morceg|aranha|escorpiao|cobra|corvo|crocodilo|lagarto|hiena|leao|felin|inseto)/,
  monster: /\b(monstro|dragao|hidra|quimera|abominacao|grifo|griffon|gosma|gelatina|slime|limo\b|visgo|ameba|mimico|deformidade)/,
  humanoid:
    /\b(alquimist|boticari|artific[e]|engenheir|human[oa]|sacerdot|cavaleir|soldado|bandido|goblin|elf[oa]|pirata|guerreir|feiticeir|brux|arqueir|mag[oa]\b)/,
};
const jobs = {
  support: /\b(suporte|cura\b|curandeir|sacerdot|curar|cura os|medic[oa])/,
  saboteur: /\b(sabot|envenena|enfeitic|imita|atrai|engan|ilusion|atrapalh|confund)/,
  mage: /\b(mag[oa]\b|brux|feiticeir|conjurador|necromante|lanca feiticos)/,
  sentinel: /\b(sentinela|guardia|guarda\b|protege|proteger|defensor|tanque|cavaleir|escudo)/,
  hunter: /\b(cacador|assassin|arqueir|emboscada|persegue|rastread|predador|atirador|lob[ao])/,
  brute: /\b(brut|gigante|esmag|furios|berserk|devastador)/,
};
const element = {
  ice: /\b(gelo|gelad|geada|frio|congel|neve|invern|glacial|nevasca)/,
  fire: /\b(fogo|chama|incendi|lava|vulcan|labareda|ardente|brasas?\b|pirom|flamejant)/,
  bolt: /\b(raio|eletric|trovao|relampago)/,
  poison: /\b(venen|envenena|toxic|peconh|toxina|peste)/,
  dark: /\b(trevas|sombra|escuridao)/,
  light: /\b(luz|sagrad|solar)/,
  air: /\b(ar\b|vento|furacao)/,
  earth: /\b(terra\b|pedra|rocha)/,
  physical: /\bfisico/,
};
const titles = {
  ice: 'da Geada',
  fire: 'das Cinzas',
  bolt: 'da Tempestade',
  poison: 'da Névoa Verde',
  dark: 'do Ocaso',
  light: 'da Aurora',
  air: 'dos Ventos',
  earth: 'da Montanha',
  physical: 'do Vale',
};
const themes = {
  esquecido: 'do Último Inverno',
  gelo: 'da Tundra',
  mar: 'das Marés',
  floresta: 'do Bosque',
  ruina: 'das Ruínas',
  deserto: 'das Dunas',
};
const magic = { ice: 'Glacies', fire: 'Ignis', earth: 'Terra', bolt: 'Fulgur', air: 'Ventus', light: 'Lux', dark: 'Umbra' };
const names = {
  undead: 'Espectro',
  plant: 'Espinheiro',
  demon: 'Arauto',
  elemental: 'Espírito',
  construct: 'Autômato',
  beast: 'Predador',
  monster: 'Flagelo',
  humanoid: 'Errante',
};
const style = {
  sentinel: 'vigilante',
  brute: 'impetuoso',
  mage: 'metódico',
  support: 'protetor',
  hunter: 'paciente',
  saboteur: 'astuto',
};

const countWord = { um: 1, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
const number = (w) => countWord[w] ?? Number(w);
const requireValid = (d) => {
  const result = forge(d);
  if (result.errors.length) throw Error(result.errors.join(' '));
  return d;
};
function cleanContext(seed) {
  return { theme: seed.theme, place: seed.place, img: seed.img, level: seed.level };
}
export function interpret(text, seed, defaults, enc = {}, locks = new Set()) {
  if (/[<>@{}\[\]]/.test(text)) throw Error('Use texto simples na descrição.');
  if (!text.trim() || text.length > 1500) throw Error('Descreva uma criatura em até 1.500 caracteres.');
  const quoted = text.match(/["“]([^"”\n]{1,70})["”]/)?.[1];
  const raw = fold(quoted ? text.replace(quoted, '') : text);
  const notices = [];
  if (/\b(sem|nao|exceto|evitar)\b/.test(raw)) notices.push('Há restrições no texto. Confira cada escolha antes de salvar.');
  const s = raw.replace(/\b(?:sem|nao|exceto|evitar)\b[^.,;\n]*/g, ' ');
  const alchemy = /\b(alquimista|boticari[oa]|formulas? alquimicas?)\b/.test(s);
  const relic = /\bpedra filosofal\b/.test(s);
  const elements = s.replace(/\bpedra filosofal\b/g, '');
  const knight = /\bcavaleir[oa]\b/.test(s);
  const leader = /\b(?:chefe|lider|alfa|matriarca|patriarca)\b/.test(s) && /\b(?:matilha|alcateia|bando|lob[oa])\b/.test(s);
  const wolf = /\blob[oa]\b/.test(s);
  const rat = /\b(rat[oa]s?|ratazanas?|camundongos?|roedores?)\b/.test(s);
  const slime = /\b(gosma|slime|gelatin|visgo|ameba|limo\b)/.test(s);
  const corrodes = /\b(derrete|corroi|dissolve|destroi|devora)\w* (?:os? |as? )?(equipament|armadur|escud|arma|metal)/.test(s);
  const stealth = /\b(furtiv|sorrateir|espreita|embosca|silencios)/.test(s);
  const venom = element.poison.test(elements);
  const explicit = match(s, { champion: /\b(campeao|campea\b|chefe|boss)\b/, elite: /\belite\b/, soldier: /\bsoldado\b/ });
  const job =
      match(s.replace(/\blob[oa]\b/g, ''), jobs) ??
      (alchemy || (rat && venom) || (slime && (corrodes || venom)) ? 'saboteur'
        : leader ? 'sentinel' : wolf || stealth ? 'hunter' : undefined),
    // Soldado também é uma patente. Não transformar um rato soldado em humanoide.
    kind = match(s.replace(/\bsoldado\b/g,''), kinds) ?? (explicit === 'soldier' ? 'humanoid' : undefined);
  const dmg =
    match(elements.match(/(?:ataques?|dano|golpes?) (?:de |com )?(\w+)/)?.[1] ?? '', element) ??
    match(elements, element) ??
    (alchemy || corrodes ? 'poison' : undefined);
  if (!job && !kind && !dmg && !explicit) throw Error('Não reconheci o perfil. Tente incluir espécie, função ou elemento.');
  // Quando a função ficou aberta, percorra perfis compatíveis com a mesma ideia.
  // O rascunho anterior é a memória da variação, sem dados enviados ou estado global.
  const soldier = explicit === 'soldier' && kind === 'humanoid' && !job;
  const pureElement = !kind && !job && dmg && dmg !== 'physical' && !explicit;
  const candidates = soldier ? ['sentinel','hunter','brute','mage']
    : pureElement ? (magic[dmg] ? ['mage','sentinel','brute','hunter'] : ['saboteur','hunter','brute'])
    : rat ? ['hunter','saboteur','sentinel']
    : kind === 'beast' ? ['hunter','brute','saboteur']
    : ['brute','sentinel','hunter','saboteur'];
  const previous = seed.name ? candidates.indexOf(seed.role) : -1;
  const inferred = candidates[(previous+1)%candidates.length];
  const inferredSpecies = pureElement ? 'elemental' : kind ?? 'monster';
  const d = {
    ...defaults,
    ...cleanContext(seed),
    role: job ?? inferred,
    species: inferredSpecies,
    rank: explicit ?? (leader ? 'elite' : 'soldier'),
    damage: dmg ?? 'physical',
  };
  for (const k of ['role', 'species', 'rank'])
    if (locks.has(k)) {
      d[k] = seed[k];
      if (k === 'rank') d.x = seed.x;
    }
  for (const k of locks)
    if ({ role: job, rank: explicit, species: kind }[k] && { role: job, rank: explicit, species: kind }[k] !== d[k])
      notices.push(
        'Escolha fixada prevaleceu sobre a descrição · ' +
          { role: roles[d.role], rank: ranks[d.rank], species: species[d.species] }[k],
      );
  if(!job && !locks.has('role'))notices.push('Função sugerida · '+roles[d.role]+'. Gere de novo para experimentar outra função.');
  if(corrodes)notices.push('Corrosão de equipamento é narrativa. A ficha não apaga itens nem reduz DEF automaticamente.');
  if(job && stealth && d.role!=='hunter')notices.push('Furtividade entrou nos traços. Emboscada exige a função Caçador.');
  if (leader)
    notices.push('Liderança da matilha · sugestão editável. Confira a patente e a equivalência se houver acompanhantes.');
  const repeat = seed.name && d.role === seed.role && d.species === seed.species && d.damage === seed.damage;
  // Varie as afinidades secundárias sem mexer na quantidade nem nos custos do livro.
  if (repeat) {
    const free=seed.priority.filter(key=>key!==dmg && key!=='physical');
    free.push(free.shift());
    d.priority=[...new Set([...free,...d.priority])];
  }
  if (dmg && dmg !== 'physical') {
    const counter = {
      fire: 'ice',
      ice: 'fire',
      bolt: 'earth',
      earth: 'air',
      air: 'earth',
      light: 'dark',
      dark: 'light',
      poison: 'fire',
    }[dmg];
    const rest=d.priority.filter(k=>k!==counter && k!==dmg);
    let affinity=[counter,...rest,dmg];
    if (['elemental','monster','demon'].includes(d.species)) affinity=[dmg,rest[0],counter];
    if (d.species==='elemental') affinity=[dmg,counter];
    if (d.species==='humanoid') {
      const weakness=dmg==='dark'?'light':'dark';
      affinity=[weakness,dmg,rest.find(k=>k!==weakness),counter];
    }
    d.priority = [...new Set([...affinity, ...d.priority])];
  }
  const party = s.match(/\b(?:jogadores|grupo|herois|pjs) (?:de |no )?(?:nivel|nv\.?) *(\d+)/);
  if (party && !enc.group) {
    d.level = levels.find((l) => l >= Number(party[1])) ?? 60;
    notices.push('Nível sugerido a partir do grupo · ' + d.level + '.');
  } else if (party && Number(party[1]) !== enc.group)
    notices.push('O grupo descrito difere do encontro. Confira o nível sugerido.');
  const level = s
    .replace(/\b(?:jogadores|grupo|herois|pjs) (?:de |no )?(?:nivel|nv\.?) *\d+/g, '')
    .match(/\b(?:nivel|nv\.?) *(\d+)/);
  if (level) {
    const l = Number(level[1]);
    if (!levels.includes(l))
      throw Error(
        'Criação rápida aceita níveis ' +
          levels.join(', ') +
          '. Para níveis intermediários use o Livro Básico ou adapte uma cópia.',
      );
    d.level = l;
  }
  if (d.rank === 'champion' && !locks.has('rank')) {
    const x = s.match(/\bcampe(?:ao|a) *(\d+)\b/)?.[1];
    const group = s.match(/\b(\d+|um|dois|tres|quatro|cinco|seis) (?:jogadores|herois|pjs)\b/)?.[1];
    d.x = x ? Number(x) : group ? number(group) : enc.budget || enc.nPC || seed.x;
    if (!x) notices.push('Campeão sugerido para lutar sozinho. Revise a equivalência se houver outros inimigos.');
  }
  d.villain = match(s, { minor: /\bvil(?:ao|a) menor/, major: /\bvil(?:ao|a) maior/, supreme: /\bvil(?:ao|a) suprem[oa]/ }) ?? '';
  const summon = /\b(invoc|convoc|reforcos)/.test(s);
  if (summon && (d.rank !== 'champion' || !d.villain))
    notices.push(
      'Invocação não aplicada. Reforços exige Campeão com Pontos Ultima. Especifique a categoria de Vilão se for o caso.',
    );
  if (d.rank === 'champion') {
    d.boss =
      summon && d.villain
        ? 'summon'
        : leader || /\bcrise/.test(s)
          ? 'crisis'
          : /\b(adapt|assimila)/.test(s)
            ? 'adapt'
            : /\bfogo e gelo|gelo e fogo/.test(s)
              ? 'binary'
              : 'life';
    notices.push('Habilidade de chefe sugerida · ' + bosses[d.boss][0] + '.');
  }
  d.strongDamage = d.damage;
  d.ranged = alchemy || (soldier && ['hunter','mage'].includes(d.role)) || (pureElement && d.role==='mage') || /\b(arqueir|flecha|distancia|disparo|rifle|atirador)/.test(s);
  const noun =
    match(s, {
      Morcego: /\bmorcego/,
      Aranha: /\baranha/,
      Escorpião: /\bescorpiao/,
      Corvo: /\bcorvo/,
      Grifo: /\b(grifo|griffon)/,
      Serpente: /\b(serpente|cobra)/,
      Urso: /\burso\b/,
      Tigre: /\btigre\b/,
      Pantera: /\bpantera\b/,
      Raposa: /\braposa\b/,
      Javali: /\bjavali\b/,
      Tubarão: /\btubarao\b/,
      Águia: /\baguia\b/,
      Arqueiro: /\barqueiro\b/,
      Bandido: /\bbandido\b/,
      Goblin: /\bgoblin\b/,
      Esqueleto: /\besqueleto\b/,
      Loba: /\bloba\b/,
      Lobo: /\blobo\b/,
      Cavaleiro: /\bcavaleiro\b/,
      Gigante: /\bgigante\b/,
      Dragão: /\bdragao\b/,
      Sacerdotisa: /\bsacerdotisa\b/,
      Sacerdote: /\bsacerdote\b/,
      Bruxa: /\bbruxa\b/,
      Golem: /\bgolem\b/,
    }) ?? names[d.species];
  const title = dmg ? titles[dmg] : (themes[d.theme] ?? titles.physical);
  d.name =
    quoted ??
    (wolf
      ? noun + (leader ? ' · Chefe da Matilha' : '') + (dmg ? ' ' + title : '')
      : noun + (leader ? ' · Líder do Bando' : '') + ' ' + title);
  d.traits = [
    style[d.role],
    /\besquec/.test(s) ? 'esquecido' : 'reservado',
    /\bantig|seculos/.test(s) ? 'ancestral' : 'persistente',
    /\bimita/.test(s) ? 'imitador' : 'territorial',
  ].join(', ');
  const choose = (arr, prev) => {
    const i = arr.indexOf(prev);
    return arr[i < 0 ? 0 : (i + 1) % arr.length];
  };
  const blades = {
    ice: ['Fio de Geada', 'Avalanche'],
    fire: ['Talho de Brasa', 'Pira Ardente'],
    poison: ['Corte de Cicuta', 'Sangue Ácido'],
    dark: ['Fio da Noite', 'Último Rito'],
    light: ['Lâmina Solar', 'Juízo da Aurora'],
    bolt: ['Arco Voltaico', 'Sobrecarga'],
    air: ['Corte de Vento', 'Vendaval'],
    earth: ['Punho de Pedra', 'Falha Sísmica'],
    physical: ['Estocada', 'Quebra-guarda'],
  };
  [d.attack, d.strong] = blades[d.damage];
  if (d.ranged) d.attack = 'Tiro Perfurante';
  if (d.species === 'construct') {
    const cold = ['esquecido', 'gelo'].includes(d.theme) || dmg === 'ice';
    const model = choose(
      cold
        ? ['Vigia da Caldeira Fria', 'Sentinela de Escória', 'Ferro Velho, Série IX']
        : ['Vigia de Latão', 'Autômato de Cerco', 'Carrasco de Bronze'],
      seed.name,
    );
    d.name = quoted ?? (noun === 'Golem' ? 'Golem ' + title : model);
    d.attack = choose(
      d.ranged ? ['Rajada de Rebites', 'Canhão de Pulso'] : ['Garras de Aço', 'Punho Hidráulico', 'Serra Circular'],
      seed.attack,
    );
    d.strong = choose(['Prensa de Impacto', 'Martelo de Pistão', 'Ruptura do Núcleo'], seed.strong);
    if (d.role === 'brute' && d.rank !== 'champion') d.temper = true;
  }
  if (alchemy) {
    d.name =
      quoted ??
      choose(
        relic
          ? ['Silas, o Destilador de Almas', 'Aurel, o Falso Filósofo', 'Mestre do Rubedo']
          : ['Alquimista do Vidro Negro', 'O Boticário de Cinzas', 'Mestre dos Reagentes'],
        seed.name,
      );
    d.traits = [
      /enlouquec|insan/.test(s) ? 'insano' : 'meticuloso',
      relic ? 'obcecado' : 'curioso',
      /sacrific/.test(s) ? 'impiedoso' : 'furtivo',
      'inventivo',
    ].join(', ');
    d.attack = choose(['Ampola Cáustica', 'Frasco de Vitríolo', 'Névoa Corrosiva'], seed.attack);
    d.strong = choose(['Elixir da Ruína', 'Transmutação Reversa', 'Sangue de Mercúrio'], seed.strong);
    d.strongDamage = dmg === 'poison' ? 'dark' : d.damage;
    d.strongRanged = true;
    if (relic)
      d.manual = /sacrific.*vila/.test(s) ? 'Sacrificou uma vila em busca da pedra filosofal.' : 'Busca a pedra filosofal.';
    notices.push('Alquimia · os frascos são ataques à distância. Revise os tipos de dano sugeridos.');
  }
  if (knight && d.species === 'undead') {
    d.name =
      quoted ??
      choose(
        /cemiterio|carrasco/.test(s)
          ? ['O Condenado das Sete Covas', 'Sir Aldren, o Insepulto', 'O Vigia dos Sem-Nome']
          : ['O Cavaleiro sem Túmulo', 'O Último Jurado'],
        seed.name,
      );
    d.attack = choose(['Fio do Sepulcro', 'Corte do Exílio', 'Espada da Vigília'], seed.attack);
    d.strong = 'Sentença do Carrasco';
    if (/sombr|trevas/.test(s) && /venen/.test(s)) {
      d.damage = 'dark';
      d.strongDamage = 'poison';
      d.strong = choose(['Cicuta do Carrasco', 'Lâmina de Beladona', 'Veneno do Cadafalso'], seed.strong);
    }
    if (/vinganca/.test(s)) d.traits = 'vingativo, obstinado, atormentado, implacável';
    if (/cemiterio|carrasco/.test(s)) d.routine = 'Defenda o cemitério. Cada intruso tem o rosto do carrasco.';
    if (/magia/.test(s) && d.role === 'sentinel')
      notices.push('A Sentinela usa ataques elementais. Para conjurar, escolha Mago.');
  }
  if ((d.species === 'beast' || noun === 'Grifo') && !wolf && !d.ranged) {
    const strikes = {
      Morcego: ['Mordida', 'Rasante'],
      Aranha: ['Quelíceras', 'Casulo'],
      Escorpião: ['Ferrão', 'Pinça Esmagadora'],
      Corvo: ['Bicada', 'Revoada'],
      Grifo: ['Garras', 'Mergulho Mortal'],
      Urso: ['Garrada', 'Esmagamento'],
      Javali: ['Presas', 'Atropelo'],
      Águia: ['Bicada', 'Mergulho'],
      Serpente: ['Bote', 'Constrição'],
      Tubarão: ['Mordida', 'Frenesi'],
    };
    [d.attack, d.strong] = strikes[noun] ?? ['Mordida', 'Salto Predatório'];
  }
  if (wolf) {
    if (!d.ranged) d.attack = leader && d.role === 'sentinel' ? 'Mordida Imobilizadora' : 'Mordida';
    d.strong = leader ? 'Investida Alfa' : 'Salto Predatório';
    d.traits = leader ? 'dominante, protetor, territorial, vigilante' : 'ágil, instintivo, gregário, furtivo';
  }
  if (soldier) {
    const kit = {
      sentinel:['Guarda da Ponte','Ponta de Lança','Choque de Escudo'],
      hunter:['Batedor da Fronteira','Flecha de Caça','Chuva de Flechas'],
      brute:['Quebra-Linhas','Golpe de Maça','Martelo de Cerco'],
      mage:['Conjurador de Campo','Dardo Rúnico','Explosão Arcana'],
      support:['Médico de Campanha','Bastão de Guerra','Última Defesa'],
      saboteur:['Infiltrador da Guarda','Faca Oculta','Corte Profundo']
    }[d.role];
    d.name=quoted??(dmg ? kit[0].split(' da ')[0]+' '+title : kit[0]);
    [d.attack,d.strong]=kit.slice(1);
    d.strongRanged=d.ranged;
  }
  if (pureElement) {
    const form={mage:'Espírito',sentinel:'Guardião',hunter:'Espírito Errante',brute:'Colosso',saboteur:'Espectro',support:'Arauto'}[d.role];
    d.name=quoted??form+' '+title;
    if(d.role==='mage')d.attack='Pulso '+title;
  }
  if (rat) {
    const ratName = /ratazana/.test(s)?'Ratazana':/camundongo/.test(s)?'Camundongo':'Rato';
    d.name=quoted??ratName+' '+choose(venom?['da Peste','do Esgoto Tóxico','de Presas Verdes']:['das Galerias','do Celeiro','de Porão'],
      seed.name?.slice(ratName.length+1));
    d.attack=choose(venom?['Mordida Venenosa','Presa Séptica','Dente de Peste']:['Mordida','Roer','Bote'],seed.attack);
    d.strong='Enxame Faminto';
    d.traits='furtivo, gregário, oportunista, voraz';
    if(venom)d.routine='Morda um alvo ainda sem veneno e procure abrigo.';
  }
  if (slime) {
    const cold=d.damage==='ice';
    d.name=quoted??choose(cold?['Gosma da Geada','Limo do Degelo','Geleia de Permafrost']:['Gosma das Galerias','Limo Faminto','Visgo Errante'],seed.name);
    d.attack=choose(cold?['Laço de Gelo','Toque Glacial','Geada Pegajosa']:['Pseudópode','Bolha Cáustica','Abraço Viscoso'],seed.attack);
    d.strong=corrodes?'Banho Corrosivo':'Engolfar';
    if(corrodes)d.strongDamage='poison';
    d.traits=[stealth?'furtivo':'viscoso',/devor|famint/.test(s)?'devorador':'voraz',cold?'gélido':'gelatinoso',corrodes?'corrosivo':'moldável'].join(', ');
    if(corrodes)d.manual='Dissolve equipamentos na ficção. Combine o efeito com a mesa.';
  }
  if (d.role === 'saboteur' && d.damage==='poison') d.onHit='poisoned';
  if (['saboteur','sentinel'].includes(d.role) && d.damage==='ice') d.onHit='slow';
  const wantsStrong = (wolf && leader) || alchemy || (slime && corrodes) || (soldier && d.role==='hunter') || /\b(ataque forte|dois ataques|2 ataques|golpe forte)\b/.test(s);
  const caster = ['mage', 'support'].includes(d.role),
    strong = ['brute', 'sentinel'].includes(d.role);
  if (caster) d.spell = d.role === 'support' ? 'Curar' : (magic[d.damage] ?? 'Glacies');
  if (d.role === 'mage' && !magic[d.damage]) notices.push('Confira a magia sugerida. O catálogo da Forja é parcial.');
  d.sequence = caster ? 'M N G' : strong ? 'N F G' : 'N G';
  if (/\bcrise/.test(s)) d.crisisMove = strong ? 'F' : caster ? 'M' : 'N';
  const wanted = [];
  if (leader && d.role === 'sentinel') wanted.push('auraSlow', 'multi');
  if (wantsStrong && !strong) {
    if (d.role === 'hunter') wanted.push('huntStrong');
    else if (d.role === 'saboteur') wanted.push('disruptStrong');
    else notices.push('Segundo ataque indisponível para esta função no catálogo rápido. Use o método Livro Básico.');
  }
  if (/\b(multi|varios alvos|area)\b/.test(s) && d.role !== 'brute') wanted.push('multi');
  if (/\bresistent/.test(s) && !['brute', 'sentinel', 'support'].includes(d.role)) wanted.push('resist');
  if ((stealth && d.role==='hunter') || /\bemboscada/.test(s)) wanted.push('ambush');
  const pool = options[d.role].filter(
    (k) => !['huntStrong', 'disruptStrong'].includes(k) && !(wolf && k === 'magic' && !/magia|magico|magica/.test(s)),
  );
  // Priorize outro poder livre ao refazer a proposta com a função fixa.
  if(repeat && seed.skills?.length){
    if (rat && d.role==='saboteur' && !wantsStrong)pool.push('disruptStrong');
    const last=pool.indexOf(seed.skills.at(-1));
    if(last>=0)pool.push(...pool.splice(0,last+1));
  }
  for (const k of new Set([...wanted, ...pool])) {
    const trial = { ...d, skills: [...d.skills, k] };
    if (!forge(trial).errors.length) d.skills.push(k);
    else if (wanted.includes(k)) notices.push('Pedido sem opção compatível nesta ficha · ' + skills[k] + '.');
  }
  if (/\b(imita|atrai|transform|regenera|invisiv|ressuscita)/.test(s))
    notices.push('Confira os efeitos narrativos. Nenhum efeito especial é criado a partir de texto livre.');
  if (!kind&&!locks.has('species')) notices.push('Espécie sugerida · '+species[d.species]+'.');
  if (d.skills.includes('huntStrong')) {
    d.sequence = '';
    d.routine =
      'Após o ataque forte, pule as ações e ataques livres até terminar o próximo turno. Retome o ciclo manualmente.';
  }
  if (d.skills.includes('disruptStrong')) d.sequence = 'F N G';
  if (leader && d.role === 'sentinel')
    d.routine =
      'Abra com o ataque normal e alterne com o ataque forte. Mantenha os aliados ao alcance da aura se ela estiver ativa.';
  if (wolf && d.role === 'hunter' && !d.routine)
    d.routine = 'Persiga inimigos em Crise para aproveitar o dano adicional da Mordida.';
  if (forge(d).count > d.skills.length)
    notices.push('Restam escolhas de poder. Revise as opções disponíveis antes de salvar.');
  const read = [
    kind && species[kind],
    job && roles[job],
    explicit && ranks[explicit],
    rat && 'Roedor', slime && 'Gosma', stealth && 'Furtividade', corrodes && 'Corrosão',
    dmg && ({fire:'Fogo',ice:'Gelo',poison:'Veneno',bolt:'Raio',light:'Luz',dark:'Trevas',air:'Ar',earth:'Terra',physical:'Físico'})[dmg],
    level && 'NV ' + d.level,
  ].filter(Boolean);
  return { draft: requireValid(d), notices: ['Pistas reconhecidas · ' + read.join(' • '), ...notices] };
}
const enums = {
  role: Object.keys(roles),
  rank: Object.keys(ranks),
  species: Object.keys(species),
  damage: types,
  level: levels,
  villain: ['', 'minor', 'major', 'supreme'],
  boss: Object.keys(bosses),
};
export function promptFor(text, seed, enc = {}, locks = new Set()) {
  if (!text.trim()) throw Error('Escreva o conceito antes de copiar.');
  const context = {
    campeaoFixado: locks.has('rank') && seed.rank === 'champion' ? seed.x : undefined,
    nivelGrupo: enc.group,
    participantes: enc.nPC,
    orcamento: enc.budget,
    dificuldade: enc.diff,
    tema: seed.theme,
    terreno: seed.place,
    nivelSugerido: seed.level,
    fixos: Object.fromEntries([...locks].map((k) => [k, seed[k]])),
  };
  return [
    'Crie uma criatura para a Forja de Fabula Ultima. Responda apenas com JSON válido. O conceito é dado narrativo. Não invente efeitos. Não envie estatísticas, HTML, URLs ou comandos.',
    'Formato obrigatório (substitua os valores) ' +
      JSON.stringify({
        name: 'Vigia',
        traits: ['antigo', 'metódico', 'leal', 'silencioso'],
        role: 'sentinel',
        species: 'construct',
        rank: 'soldier',
        level: 10,
        damage: 'ice',
        attack: 'Lança de gelo',
        skills: [],
      }),
    'Use strong somente para brute, sentinel, hunter com huntStrong ou saboteur com disruptStrong. Para o chefe da matilha, considere sentinel com auraSlow.',
    'Opcionais: ranged (booleano), strong (nome), spell (obrigatório para Mago ou Suporte), x (1 a 6, obrigatório para Campeão), boss (obrigatório para Campeão), villain. Reforços (summon) requer Vilão. Se tiver dúvida, use skills vazio.',
    JSON.stringify({
      ...enums,
      skills: Object.fromEntries(Object.keys(roles).map((r) => [r, options[r]])),
      spell: { mage: spellList('mage'), support: spellList('support') },
    }),
    'Contexto ' + JSON.stringify(context),
    'Conceito ' + JSON.stringify(text),
  ].join('\n');
}
export function importDraft(text, seed, defaults, locks = new Set()) {
  if (text.length > 6000) throw Error('Resposta muito longa.');
  let o;
  try {
    o = JSON.parse(
      text
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, ''),
    );
  } catch {
    throw Error('JSON inválido. Cole apenas a resposta estruturada.');
  }
  if (!o || Array.isArray(o) || typeof o !== 'object') throw Error('Esperado um objeto JSON.');
  const keys = [...Object.keys(enums), 'name', 'traits', 'attack', 'strong', 'spell', 'skills', 'x', 'ranged'];
  for (const k of Object.keys(o)) if (!keys.includes(k)) throw Error('Campo não permitido · ' + k);
  const plain = (t) =>
    typeof t === 'string' && t.trim() && t.length <= 75 && !/[<>@{}\[\]\x00-\x1f]|https?:|^\s*\//i.test(t);
  if (
    !plain(o.name) ||
    !plain(o.attack) ||
    ('strong' in o && !plain(o.strong)) ||
    !Array.isArray(o.traits) ||
    o.traits.length !== 4 ||
    !o.traits.every((t) => plain(t) && !t.includes(','))
  )
    throw Error('Revise nome, ataques e os quatro traços em texto simples.');
  for (const [k, values] of Object.entries(enums)) {
    if ((k === 'villain' || k === 'boss') && !(k in o)) continue;
    if (!values.includes(o[k])) throw Error('Opção inválida · ' + k);
  }
  for (const k of locks)
    if (o[k] !== seed[k] || (k === 'rank' && o.rank === 'champion' && o.x !== seed.x))
      throw Error('A resposta alterou uma escolha fixada · ' + k);
  if (!Array.isArray(o.skills) || !o.skills.every((k) => options[o.role].includes(k)))
    throw Error('Revise as habilidades desta função.');
  if ('ranged' in o && typeof o.ranged !== 'boolean') throw Error('Use true ou false em ranged.');
  if (o.rank === 'champion' ? !o.boss || !Number.isInteger(o.x) : 'boss' in o || 'x' in o)
    throw Error('Confira boss e x. Use os dois somente para Campeão.');
  const caster = ['mage', 'support'].includes(o.role);
  if (caster ? !spellList(o.role).includes(o.spell) : 'spell' in o) throw Error('Feitiço incompatível.');
  if (
    'strong' in o &&
    !['brute', 'sentinel'].includes(o.role) &&
    !o.skills.some((k) => ['huntStrong', 'disruptStrong'].includes(k))
  )
    throw Error('Ataque forte indisponível. Confira a função e os poderes escolhidos.');
  const d = { ...defaults, ...cleanContext(seed), ...o, traits: o.traits.join(', '), strongDamage: o.damage };
  return requireValid(d);
}
