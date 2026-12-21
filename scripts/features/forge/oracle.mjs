// Interpretação local em português. O único destino é um rascunho da Forja.
import { forge, roles, ranks, species, types, levels, options, bosses, spellList } from './rules.mjs';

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
  beast: /\b(fera|lob[oa]|urs[oa]|tigre|pantera|raposa|aguia|tubarao|javali|serpente)/,
  monster: /\b(monstro|dragao|hidra|quimera|abominacao)/,
  humanoid: /\b(humano|cavaleir|soldado|bandido|goblin|elf[oa]|pirata|guerreir|feiticeir|brux|arqueir|mag[oa]\b)/,
};
const jobs = {
  support: /\b(suporte|cura\b|curandeir|sacerdot|curar|cura os|medic[oa])/,
  saboteur: /\b(sabot|envenena|imita|atrai|engan|ilusion|atrapalh|confund)/,
  mage: /\b(mag[oa]\b|brux|feiticeir|conjurador|necromante|lanca feiticos)/,
  sentinel: /\b(sentinela|guardia|guarda\b|protege|proteger|defensor|tanque|cavaleir|escudo)/,
  hunter: /\b(cacador|assassin|arqueir|emboscada|persegue|rastread|predador|atirador|lob[ao])/,
  brute: /\b(brut|gigante|esmag|furios|berserk|devastador)/,
};
const element = {
  ice: /\b(gelo|gelad|geada|frio|congel|neve|invern|glacial|nevasca)/,
  fire: /\b(fogo|chama|incendi|lava|vulcan)/,
  bolt: /\b(raio|eletric|trovao|relampago)/,
  poison: /\b(venen|envenena|toxic)/,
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
  const explicit = match(s, { champion: /\b(campeao|campea\b|chefe|boss)\b/, elite: /\belite\b/, soldier: /\bsoldado\b/ });
  const job = match(s, jobs),
    kind = match(s, kinds);
  const dmg = match(s.match(/(?:ataques?|dano|golpes?) (?:de |com )?(\w+)/)?.[1] ?? '', element) ?? match(s, element);
  if (!job && !kind && !dmg && !explicit) throw Error('Não reconheci o perfil. Tente incluir espécie, função ou elemento.');
  const d = {
    ...defaults,
    ...cleanContext(seed),
    role: job ?? 'brute',
    species: kind ?? 'monster',
    rank: explicit ?? 'soldier',
    damage: dmg ?? 'physical',
  };
  for (const k of ['role', 'species', 'rank'])
    if (locks.has(k)) {
      d[k] = seed[k];
      if (k === 'rank') d.x = seed.x;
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
  d.villain = match(s, { minor: /\bvilao menor/, major: /\bvilao maior/, supreme: /\bvilao supremo/ }) ?? '';
  const summon = /\b(invoc|convoc|reforcos)/.test(s);
  if (summon && (d.rank !== 'champion' || !d.villain))
    notices.push(
      'Invocação não aplicada. Reforços exige Campeão com Pontos Ultima. Especifique a categoria de Vilão se for o caso.',
    );
  if (d.rank === 'champion') {
    d.boss =
      summon && d.villain
        ? 'summon'
        : /\bcrise/.test(s)
          ? 'crisis'
          : /\b(adapt|assimila)/.test(s)
            ? 'adapt'
            : /\bfogo e gelo|gelo e fogo/.test(s)
              ? 'binary'
              : 'life';
    notices.push('Habilidade de chefe sugerida · ' + bosses[d.boss][0] + '.');
  }
  d.ranged = /\b(arqueir|flecha|distancia|disparo|rifle|atirador)/.test(s);
  const noun =
    match(s, {
      Lobo: /\blobo\b/,
      Cavaleiro: /\bcavaleiro\b/,
      Gigante: /\bgigante\b/,
      Dragão: /\bdragao\b/,
      Bruxa: /\bbruxa\b/,
      Golem: /\bgolem\b/,
    }) ?? names[d.species];
  const title = dmg ? titles[dmg] : (themes[d.theme] ?? titles.physical);
  d.name = quoted ?? noun + ' ' + title;
  d.traits = [
    style[d.role],
    /\besquec/.test(s) ? 'esquecido' : 'reservado',
    /\bantig|seculos/.test(s) ? 'ancestral' : 'persistente',
    /\bimita/.test(s) ? 'imitador' : 'territorial',
  ].join(', ');
  d.attack = (d.ranged ? 'Disparo' : noun === 'Lobo' ? 'Mordida' : 'Golpe') + ' ' + title;
  d.strong = 'Impacto ' + title;
  d.strongDamage = d.damage;
  const caster = ['mage', 'support'].includes(d.role),
    strong = ['brute', 'sentinel'].includes(d.role);
  if (caster) d.spell = d.role === 'support' ? 'Curar' : (magic[d.damage] ?? 'Glacies');
  if (d.role === 'mage' && !magic[d.damage]) notices.push('Confira a magia sugerida. O catálogo da Forja é parcial.');
  d.sequence = caster ? 'M N G' : strong ? 'N F G' : 'N G';
  if (/\bcrise/.test(s)) d.crisisMove = strong ? 'F' : caster ? 'M' : 'N';
  const wanted = [];
  if (/\b(multi|varios alvos|area)\b/.test(s) && d.role !== 'brute') wanted.push('multi');
  if (/\bresistent/.test(s) && !['brute', 'sentinel', 'support'].includes(d.role)) wanted.push('resist');
  if (/\bemboscada/.test(s)) wanted.push('ambush');
  for (const k of new Set([...wanted, ...options[d.role]])) {
    const trial = { ...d, skills: [...d.skills, k] };
    if (!forge(trial).errors.length) d.skills.push(k);
    else if (wanted.includes(k)) notices.push('Pedido sem opção compatível nesta ficha · ' + k + '.');
  }
  if (/\b(imita|atrai|transform|regenera|invisiv|ressuscita)/.test(s))
    notices.push('Confira os efeitos narrativos. Nenhum efeito especial é criado a partir de texto livre.');
  if (!job || !kind)
    notices.push(
      'Sugestão para dados ausentes · ' + [!job && roles[d.role], !kind && species[d.species]].filter(Boolean).join(' • '),
    );
  const read = [
    kind && species[kind],
    job && roles[job],
    explicit && ranks[explicit],
    dmg && titles[dmg],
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
  const d = { ...defaults, ...cleanContext(seed), ...o, traits: o.traits.join(', '), strongDamage: o.damage };
  return requireValid(d);
}
