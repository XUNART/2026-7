export type ReactionStyle =
  | 'exothermic-burst'
  | 'flame-fountain'
  | 'ionic-lattice'
  | 'covalent-bond'
  | 'nuclear-fission'
  | 'nuclear-fusion'
  | 'crystal-press';

export interface ReactionRecipe {
  id: string;
  titleZh: string;
  formula: string;
  reactants: [string, string]; // Element symbols (can match same element for flame/phase/crystal reactions)
  productFormula: string;
  productNameZh: string;
  categoryZh: string;
  style: ReactionStyle;
  primaryColor: string;
  secondaryColor: string;
  energyLabel: string;
  descriptionZh: string;
}

export const REACTIONS: ReactionRecipe[] = [
  {
    id: 'na-cl',
    titleZh: '钠氯离子键剧烈合成',
    formula: '2Na + Cl₂ → 2NaCl',
    reactants: ['Na', 'Cl'],
    productFormula: 'NaCl',
    productNameZh: '氯化钠 · 食盐晶体',
    categoryZh: '离子合成',
    style: 'ionic-lattice',
    primaryColor: '#FACC15',
    secondaryColor: '#34D399',
    energyLabel: '-411 kJ/mol',
    descriptionZh: '钠失去 3s¹ 电子跃迁为 Na⁺，氯捕获电子形成 Cl⁻，释放耀眼金黄光芒后自发排布为立方岩盐晶格。',
  },
  {
    id: 'h-o',
    titleZh: '氢氧爆鸣合水反应',
    formula: '2H₂ + O₂ → 2H₂O',
    reactants: ['H', 'O'],
    productFormula: 'H₂O',
    productNameZh: '水分子 · 极性共价态',
    categoryZh: '剧烈氧化',
    style: 'exothermic-burst',
    primaryColor: '#38BDF8',
    secondaryColor: '#F43F5E',
    energyLabel: '-286 kJ/mol',
    descriptionZh: '氢原子与氧原子高速对撞并共享电子对，引发蓝色热冲击波后凝结出 104.5° 键角的水分子流体粒子团。',
  },
  {
    id: 'na-h',
    titleZh: '钠与质子冲击焰色爆燃',
    formula: '2Na + 2H⁺ → 2Na⁺ + H₂↑',
    reactants: ['Na', 'H'],
    productFormula: 'Na⁺ + H₂',
    productNameZh: '金黄钠等离子焰流',
    categoryZh: '强放热爆燃',
    style: 'exothermic-burst',
    primaryColor: '#FACC15',
    secondaryColor: '#FB923C',
    energyLabel: '-184 kJ/mol',
    descriptionZh: '碱金属钠与氢激波碰撞，瞬间释放高能火花并激发出特征性的 589 nm 钠双线金黄焰火。',
  },
  {
    id: 'cu-flame',
    titleZh: '铜离子翠绿焰色喷泉',
    formula: 'Cu²⁺ + hν → Cu* (510 nm)',
    reactants: ['Cu', 'O'],
    productFormula: 'Cu* 激发态',
    productNameZh: '翡翠绿焰色量子束',
    categoryZh: '焰色跃迁',
    style: 'flame-fountain',
    primaryColor: '#10B981',
    secondaryColor: '#38BDF8',
    energyLabel: '2.43 eV',
    descriptionZh: '铜原子外层电子受热激发跃迁回落，在反应舱中喷射出高纯度翡翠绿与海蓝交织的光子喷泉。',
  },
  {
    id: 'sr-flame',
    titleZh: '锶盐洋红庆典烟花束',
    formula: 'Sr²⁺ + hν → Sr* (650 nm)',
    reactants: ['Sr', 'Cl'],
    productFormula: 'SrCl₂ 激发焰',
    productNameZh: '洋红焰色烟花簇',
    categoryZh: '焰色跃迁',
    style: 'flame-fountain',
    primaryColor: '#F43F5E',
    secondaryColor: '#FB7185',
    energyLabel: '1.91 eV',
    descriptionZh: '锶离子在高温对撞下释放浓郁的深红与洋红色发射光谱，是夜空红光烟花的物理来源。',
  },
  {
    id: 'k-flame',
    titleZh: '钾元素紫罗兰电离焰',
    formula: 'K + Cl → K⁺Cl⁻ + hν (766 nm)',
    reactants: ['K', 'Cl'],
    productFormula: 'KCl 紫焰态',
    productNameZh: '紫罗兰离子火花',
    categoryZh: '碱金属卤化',
    style: 'flame-fountain',
    primaryColor: '#C084FC',
    secondaryColor: '#818CF8',
    energyLabel: '-436 kJ/mol',
    descriptionZh: '钾以更低的第一电离能迅速失去 4s¹ 电子，碰撞瞬间绽放出如梦幻紫罗兰般的等离子火焰。',
  },
  {
    id: 'ba-flame',
    titleZh: '钡离子苹果绿光子瀑',
    formula: 'Ba²⁺ + hν → Ba* (524 nm)',
    reactants: ['Ba', 'O'],
    productFormula: 'BaO* 激发态',
    productNameZh: '霓虹黄绿光焰',
    categoryZh: '焰色跃迁',
    style: 'flame-fountain',
    primaryColor: '#84CC16',
    secondaryColor: '#FACC15',
    energyLabel: '2.36 eV',
    descriptionZh: '重碱土金属钡在氧化高温场中发射 524 nm 黄绿色谱线，在粒子场中形成向上翻涌的荧光光瀑。',
  },
  {
    id: 'fe-o',
    titleZh: '纯氧铁丝火星四射反应',
    formula: '3Fe + 2O₂ → Fe₃O₄',
    reactants: ['Fe', 'O'],
    productFormula: 'Fe₃O₄',
    productNameZh: '四氧化三铁 · 炽热星火',
    categoryZh: '炽热氧化',
    style: 'exothermic-burst',
    primaryColor: '#F59E0B',
    secondaryColor: '#EF4444',
    energyLabel: '-1118 kJ/mol',
    descriptionZh: '铁粒子在富氧粒子流中剧烈燃烧，四周迸射出数十道拖曳长尾的炽白金色熔融火星。',
  },
  {
    id: 'mg-o',
    titleZh: '镁条超亮紫外耀斑燃烧',
    formula: '2Mg + O₂ → 2MgO',
    reactants: ['Mg', 'O'],
    productFormula: 'MgO',
    productNameZh: '氧化镁 · 耀斑脉冲',
    categoryZh: '强光氧化',
    style: 'exothermic-burst',
    primaryColor: '#F8FAFC',
    secondaryColor: '#38BDF8',
    energyLabel: '-1203 kJ/mol',
    descriptionZh: '镁与氧剧烈结合释放出堪比小型恒星闪光的高能白蓝脉冲冲击波。',
  },
  {
    id: 'c-diamond',
    titleZh: '高压碳晶格重构金刚石',
    formula: 'C (石墨) → C (金刚石)',
    reactants: ['C', 'C'],
    productFormula: 'C · sp³ 四面体',
    productNameZh: '人工金刚石超硬晶格',
    categoryZh: '高压相变',
    style: 'crystal-press',
    primaryColor: '#38BDF8',
    secondaryColor: '#E2E8F0',
    energyLabel: '+1.9 kJ/mol · 5 GPa',
    descriptionZh: '两组碳原子团在中央超高压区对撞压缩，无序粒子瞬间锁定成闪耀折射蓝光的金刚石四面体网格。',
  },
  {
    id: 'u-fission',
    titleZh: '铀-235 链式核裂变雪崩',
    formula: '²³⁵U + n → ¹⁴¹Ba + ⁹²Kr + 3n',
    reactants: ['U', 'Ba'],
    productFormula: 'Ba + Kr + 3n',
    productNameZh: '链式裂变能量潮汐',
    categoryZh: '核裂变',
    style: 'nuclear-fission',
    primaryColor: '#34D399',
    secondaryColor: '#22D3EE',
    energyLabel: '200 MeV / 核',
    descriptionZh: '重原子核铀在碰撞下分裂为钡与氪子核，并一变三激发出级联增殖的契伦科夫蓝绿高能粒子链。',
  },
  {
    id: 'h-he-fusion',
    titleZh: '氢氦恒星内核聚变闪光',
    formula: '²H + ³H → ⁴He + n + 17.6 MeV',
    reactants: ['H', 'He'],
    productFormula: '⁴He + γ',
    productNameZh: '聚变氦核 · 恒星等离子',
    categoryZh: '核聚变',
    style: 'nuclear-fusion',
    primaryColor: '#F472B6',
    secondaryColor: '#FACC15',
    energyLabel: '17.6 MeV / 核',
    descriptionZh: '轻核突破库仑势垒发生坍缩聚变，爆发出模仿太阳核心的耀眼金粉脉冲与螺旋高温日珥粒子。',
  },
  {
    id: 'si-o',
    titleZh: '硅氧石英光子晶格凝结',
    formula: 'Si + O₂ → SiO₂',
    reactants: ['Si', 'O'],
    productFormula: 'SiO₂',
    productNameZh: '二氧化硅 · 水晶网络',
    categoryZh: '共价网络',
    style: 'crystal-press',
    primaryColor: '#2DD4BF',
    secondaryColor: '#A78BFA',
    energyLabel: '-910 kJ/mol',
    descriptionZh: '硅与氧在反应炉中牵手编织出坚固的共价三维晶格网络，散发出通透的青紫色水晶光泽。',
  },
  {
    id: 'au-hg',
    titleZh: '金汞齐液态金属吞噬融合',
    formula: 'Au + Hg → AuHgₓ (金汞齐)',
    reactants: ['Au', 'Hg'],
    productFormula: 'AuHgₓ 液态合金',
    productNameZh: '液态金银流体漩涡',
    categoryZh: '金属互溶',
    style: 'covalent-bond',
    primaryColor: '#FBBF24',
    secondaryColor: '#94A3B8',
    energyLabel: '金属键合金化',
    descriptionZh: '室温液态汞迅速浸润并溶解黄金粒子，在中心形成璀璨旋转的液态金银双色流体涡旋。',
  },
];

export function findReaction(symA: string, symB: string): ReactionRecipe | null {
  return (
    REACTIONS.find(
      (r) =>
        (r.reactants[0] === symA && r.reactants[1] === symB) ||
        (r.reactants[0] === symB && r.reactants[1] === symA)
    ) ?? null
  );
}
