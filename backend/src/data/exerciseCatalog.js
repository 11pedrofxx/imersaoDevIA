/**
 * Catálogo de exercícios (fonte única). É gravado na tabela exercise_catalog no boot do backend
 * (upsert por nome), então novos exercícios entram aqui e aparecem após reiniciar a API.
 *
 * A ordem deste arquivo define a ordem dos grupos e dos exercícios na biblioteca.
 * Os exercícios que já existiam no app antes do catálogo ficam no início do seu subgrupo.
 */
const STRENGTH = 'strength';
const CARDIO = 'cardio';

const SECTIONS = [
  {
    group: 'Peito',
    subgroup: 'Peitoral',
    names: [
      'Supino reto',
      'Supino inclinado',
      'Crucifixo',
      'Supino declinado (barra ou halteres)',
      'Supino reto com halteres',
      'Supino inclinado com halteres',
      'Supino na máquina',
      'Crossover na polia alta',
      'Crossover na polia baixa',
      'Peck Deck / Voador',
      'Paralelas',
      'Flexão de braço',
    ],
  },
  {
    group: 'Costas',
    subgroup: 'Dorsais',
    names: [
      'Puxada frontal',
      'Remada curvada',
      'Remada unilateral',
      'Barra fixa',
      'Puxada triângulo',
      'Puxada supinada',
      'Remada baixa no triângulo',
      'Remada cavalinho',
      'Remada na máquina',
      'Pulldown na polia',
      'Levantamento terra',
    ],
  },
  { group: 'Costas', subgroup: 'Trapézio', names: ['Encolhimento de ombros'] },
  { group: 'Costas', subgroup: 'Lombar', names: ['Extensão lombar'] },
  {
    group: 'Ombros',
    subgroup: 'Deltoides',
    names: [
      'Desenvolvimento',
      'Elevação lateral',
      'Desenvolvimento com halteres',
      'Desenvolvimento Arnold',
      'Elevação lateral na polia',
      'Elevação frontal',
      'Crucifixo inverso na máquina',
      'Crucifixo inverso com halteres',
      'Face Pull na polia',
      'Remada alta',
    ],
  },
  {
    group: 'Braços',
    subgroup: 'Bíceps',
    names: [
      'Rosca direta',
      'Rosca alternada com halteres',
      'Rosca martelo',
      'Rosca Scott',
      'Rosca concentrada',
      'Rosca inclinada com halteres',
      'Rosca na polia baixa',
    ],
  },
  { group: 'Braços', subgroup: 'Antebraço', names: ['Rosca inversa', 'Rosca punho'] },
  {
    group: 'Braços',
    subgroup: 'Tríceps',
    names: [
      'Tríceps corda',
      'Tríceps pulley',
      'Tríceps testa',
      'Tríceps francês',
      'Tríceps coice',
      'Supino fechado',
      'Mergulho no banco',
      'Tríceps na máquina',
    ],
  },
  {
    group: 'Pernas',
    subgroup: 'Quadríceps',
    names: [
      'Agachamento livre',
      'Leg Press 45°',
      'Leg Press horizontal',
      'Cadeira extensora',
      'Agachamento Hack',
      'Agachamento no Smith',
      'Afundo / Passada',
      'Agachamento búlgaro',
      'Agachamento sumô',
    ],
  },
  {
    group: 'Pernas',
    subgroup: 'Posterior',
    names: [
      'Mesa flexora',
      'Cadeira flexora',
      'Flexora vertical / unilateral',
      'Stiff',
      'Levantamento terra romeno (RDL)',
    ],
  },
  {
    group: 'Pernas',
    subgroup: 'Glúteos',
    names: [
      'Elevação pélvica',
      'Glúteo na polia',
      'Cadeira abdutora',
      'Cadeira adutora',
      'Abdução de quadril na polia',
      'Subida no banco (Step-up)',
    ],
  },
  {
    group: 'Pernas',
    subgroup: 'Panturrilha',
    names: [
      'Panturrilha em pé na máquina',
      'Panturrilha sentado',
      'Panturrilha no Leg Press 45°',
      'Panturrilha no Smith',
    ],
  },
  {
    group: 'Core',
    subgroup: 'Abdômen',
    names: [
      'Abdominal supra no solo',
      'Abdominal infra',
      'Abdominal na polia',
      'Abdominal na máquina',
      'Abdominal oblíquo / bicicleta',
      'Prancha isométrica',
      'Roda abdominal',
    ],
  },
  {
    group: 'Cardio',
    subgroup: null,
    type: CARDIO,
    names: ['Esteira', 'Bicicleta ergométrica', 'Elíptico', 'Remo', 'Escada', 'Corrida outdoor', 'HIIT'],
  },
];

/**
 * Lista plana na ordem de exibição.
 * @returns {{name: string, main_group: string, subgroup: string|null, type: string, sort_order: number}[]}
 */
function buildCatalog() {
  const items = [];

  SECTIONS.forEach((section) => {
    section.names.forEach((name) => {
      items.push({
        name,
        main_group: section.group,
        subgroup: section.subgroup,
        type: section.type || STRENGTH,
        sort_order: items.length + 1,
      });
    });
  });

  return items;
}

module.exports = { buildCatalog };
