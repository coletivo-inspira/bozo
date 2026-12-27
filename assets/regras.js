/* =====================================================================
   CONFIGURAÇÃO OFICIAL DAS 10 JOGADAS DO BOZÓ
   ===================================================================== */
const BOZO_CELLS = [
  // Linha 1: Ás | Full | Quadra
  {
    key: 'as', name: 'Ás (1)', guide: 'Ás', tip: 'Soma dos dados com face 1',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '1', value: '1' }, { label: '2', value: '2' },
      { label: '3', value: '3' }, { label: '4', value: '4' }, { label: '5', value: '5' }
    ]
  },
  {
    key: 'fula', name: 'Full', guide: 'Full', tip: 'Trinca + par (Full House)',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '10', value: '10' },
      { label: '15', value: '15', sub: 'de boca' }
    ]
  },
  {
    key: 'quadra4', name: 'Quadra (4)', guide: 'Quadra', tip: 'Soma dos dados com face 4',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '4', value: '4' }, { label: '8', value: '8' },
      { label: '12', value: '12' }, { label: '16', value: '16' }, { label: '20', value: '20' }
    ]
  },
  // Linha 2: Duque | Seguida | Quina
  {
    key: 'duque', name: 'Duque (2)', guide: 'Duque', tip: 'Soma dos dados com face 2',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '2', value: '2' }, { label: '4', value: '4' },
      { label: '6', value: '6' }, { label: '8', value: '8' }, { label: '10', value: '10' }
    ]
  },
  {
    key: 'seguida', name: 'Seguida', guide: 'Seguida', tip: 'Sequência 1-2-3-4-5 ou 2-3-4-5-6',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '20', value: '20' },
      { label: '25', value: '25', sub: 'de boca' }
    ]
  },
  {
    key: 'quina5', name: 'Quina (5)', guide: 'Quina', tip: 'Soma dos dados com face 5',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '5', value: '5' }, { label: '10', value: '10' },
      { label: '15', value: '15' }, { label: '20', value: '20' }, { label: '25', value: '25' }
    ]
  },
  // Linha 3: Terno | Quadrada | Sena
  {
    key: 'terno', name: 'Terno (3)', guide: 'Terno', tip: 'Soma dos dados com face 3',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '3', value: '3' }, { label: '6', value: '6' },
      { label: '9', value: '9' }, { label: '12', value: '12' }, { label: '15', value: '15' }
    ]
  },
  {
    key: 'quadrada', name: 'Quadrada', guide: 'Quadrada', tip: 'Quatro dados iguais',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '30', value: '30' },
      { label: '35', value: '35', sub: 'de boca' }
    ]
  },
  {
    key: 'sena6', name: 'Sena (6)', guide: 'Sena', tip: 'Soma dos dados com face 6',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '6', value: '6' }, { label: '12', value: '12' },
      { label: '18', value: '18' }, { label: '24', value: '24' }, { label: '30', value: '30' }
    ]
  },
  // 10ª Casa: General
  {
    key: 'general', name: 'General', guide: 'General', tip: 'Cinco dados iguais!',
    options: [
      { label: 'X', value: 'X', isCross: true },
      { label: '40', value: '40' },
      { label: '50', value: '50', sub: 'de boca' }
    ]
  }
];


// Apenas dados de jogo. IDs de interface e fotos nunca entram na versão.
function gameSnapshot(sheet) {
  if (!Array.isArray(sheet?.players) || sheet.players.length > 100) throw Error('Jogadores inválidos');
  const players = sheet.players.map(({name, partner = "", scores, members, ink, font}) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 14 ||
        !scores || typeof scores !== 'object' || Array.isArray(scores)) throw Error('Perfil inválido');
    const clean = {};
    for (const [key,value] of Object.entries(scores)) {
      const cell = BOZO_CELLS.find(c => c.key === key);
      if (!cell?.options.some(o => o.value === value)) throw Error('Jogada inválida');
      clean[key] = value;
    }
    if (typeof partner !== 'string' || partner.length > 14) throw Error('Dupla inválida');
    const people = members ?? [name,...(partner.trim()?[partner.trim()]:[])].map(name=>({name}));
    if (!Array.isArray(people) || !people.length || people.length>32) throw Error('Equipe inválida');
    const group = people.map(person=>{
      if(typeof person.name!=='string'||!person.name.trim()||person.name.length>14) throw Error('Nome inválido');
      return {name:person.name.trim(),font:fontOf(person.font),ink:inkOf(person.ink)};
    });
    return {name:group[0].name,partner:group[1]?.name||'',members:group,scores:clean,font:fontOf(font),ink:inkOf(ink)};
  });
  return {players, turn:Number.isInteger(sheet.turn)&&sheet.turn>=0&&sheet.turn<players.length?sheet.turn:0,
    round:Number.isSafeInteger(sheet.round)&&sheet.round>0?sheet.round:1, penColor:['blue','red','black','green','graphite'].includes(sheet.penColor) ? sheet.penColor : 'blue',
    showGuide:sheet.showGuide !== false};
}
if (typeof module !== 'undefined') module.exports = { gameSnapshot, BOZO_CELLS };
globalThis.bozoSnapshot = gameSnapshot;

function tableName(p) { return p.members?.map(m=>m.name).join(' & ') || (p.partner ? p.name+' & '+p.partner : p.name); }
function inkOf(value){return ['blue','red','black','green','graphite'].includes(value)?value:''}
function fontOf(value){return ['Marck Script','Caveat','Inter'].includes(value)?value:'Marck Script'}
