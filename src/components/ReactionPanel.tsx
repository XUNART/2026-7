import React from 'react';
import { ArrowLeftRight, Flame, Sparkles, Zap } from 'lucide-react';
import { ELEMENTS, ElementData } from '../data/elements';
import { REACTIONS, ReactionRecipe, findReaction } from '../data/reactions';

interface ReactionPanelProps {
  reactantA: ElementData;
  reactantB: ElementData;
  activeReaction: ReactionRecipe | null;
  unlockedIds: Set<string>;
  onChangeReactantA: (el: ElementData) => void;
  onChangeReactantB: (el: ElementData) => void;
  onSelectPreset: (recipe: ReactionRecipe) => void;
  onTriggerCollision: () => void;
}

const QUICK_REACTANT_SYMBOLS = [
  'H', 'He', 'C', 'O', 'Na', 'Mg', 'Si', 'Cl', 'K', 'Fe', 'Cu', 'Sr', 'Ba', 'Au', 'Hg', 'U',
];

function evaluatePairOutcome(a: ElementData, b: ElementData, preset: ReactionRecipe | null) {
  if (preset) {
    return {
      title: preset.titleZh,
      formula: preset.formula,
      product: preset.productNameZh,
      energy: preset.energyLabel,
      summary: preset.descriptionZh,
      isPreset: true,
    };
  }

  if (a.category === 'noble' || b.category === 'noble') {
    return {
      title: `${a.nameZh}与${b.nameZh}惰性散射`,
      formula: `${a.symbol} + ${b.symbol} → ${a.symbol} + ${b.symbol}`,
      product: '弹性粒子散射态',
      energy: '闭壳层稳定',
      summary: '惰性气体拥有饱和的外层八隅体电子结构，碰撞后粒子弹性反弹并产生弱辉光激发。',
      isPreset: false,
    };
  }

  const enDiff =
    a.electronegativity != null && b.electronegativity != null
      ? Math.abs(a.electronegativity - b.electronegativity)
      : 0.5;

  if (enDiff >= 1.7) {
    return {
      title: `${a.nameZh}—${b.nameZh} 离子键电荷转移`,
      formula: `${a.symbol} + ${b.symbol} → [${a.symbol}]⁺[${b.symbol}]⁻`,
      product: '离子型二元化合物晶格',
      energy: `Δχ = ${enDiff.toFixed(2)}`,
      summary: `两者电负性差高达 ${enDiff.toFixed(2)}，对撞瞬间发生剧烈电子转移并形成库仑吸引晶格。`,
      isPreset: false,
    };
  }

  if (
    (a.category === 'transition' || a.category === 'alkali' || a.category === 'alkaline') &&
    (b.category === 'transition' || b.category === 'alkali' || b.category === 'alkaline')
  ) {
    return {
      title: `${a.nameZh}—${b.nameZh} 金属合金共融`,
      formula: `${a.symbol} + ${b.symbol} → ${a.symbol}${b.symbol}ₓ`,
      product: '自由电子海金属合金',
      energy: '金属键互融',
      summary: '两团金属原子核在碰撞核心共享离域自由电子云，融合为高密度双金属粒子团。',
      isPreset: false,
    };
  }

  return {
    title: `${a.nameZh}—${b.nameZh} 共价电子云杂化`,
    formula: `${a.symbol} + ${b.symbol} → ${a.symbol}·${b.symbol}`,
    product: '共价共享轨道簇',
    energy: `Δχ = ${enDiff.toFixed(2)}`,
    summary: '双方外层价电子轨道在中心发生波函数重叠与电子对共享，激发双色光谱脉冲。',
    isPreset: false,
  };
}

export const ReactionPanel: React.FC<ReactionPanelProps> = ({
  reactantA,
  reactantB,
  activeReaction,
  unlockedIds,
  onChangeReactantA,
  onChangeReactantB,
  onSelectPreset,
  onTriggerCollision,
}) => {
  const matchedPreset = activeReaction ?? findReaction(reactantA.symbol, reactantB.symbol);
  const outcome = evaluatePairOutcome(reactantA, reactantB, matchedPreset);
  const quickElements = QUICK_REACTANT_SYMBOLS.map(
    (sym) => ELEMENTS.find((e) => e.symbol === sym) ?? ELEMENTS[0]
  );

  return (
    <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-between p-4 lg:p-5">
      {/* Top Floating Experiment Micro HUD */}
      <div className="pointer-events-auto flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-md rounded-md border border-slate-800/80 bg-[#0A0E16]/80 px-3 py-2 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[0.52rem] text-slate-400">
            <Flame className="h-2.5 w-2.5 text-amber-400" />
            <span>{matchedPreset ? matchedPreset.categoryZh : '自定义粒子对撞'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-cyan-300">{outcome.energy}</span>
            {outcome.isPreset && matchedPreset && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-300">
                  {unlockedIds.has(matchedPreset.id) ? '已收录图鉴' : '可解锁图鉴'}
                </span>
              </>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <h2 className="font-display text-[0.62rem] font-semibold text-slate-50">
              {outcome.title}
            </h2>
            <span className="font-mono-tabular text-[0.58rem] text-cyan-300">
              {outcome.formula}
            </span>
          </div>
          <p className="mt-1 text-[0.54rem] leading-relaxed text-slate-300">{outcome.summary}</p>
        </div>

        <button
          type="button"
          onClick={onTriggerCollision}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-cyan-400/50 bg-cyan-500/20 px-3.5 py-1.5 text-[0.62rem] font-semibold text-cyan-100 shadow-[0_0_20px_rgba(6,182,212,0.22)] transition-all hover:bg-cyan-500/30 active:scale-[0.98]"
        >
          <Zap className="h-3 w-3 text-cyan-300" />
          <span>点火对撞</span>
        </button>
      </div>

      {/* Bottom Compact Control & Preset Deck */}
      <div className="pointer-events-auto space-y-2 rounded-md border border-slate-800/85 bg-[#0A0E16]/88 p-2.5 backdrop-blur-md">
        {/* Dual Reactant Selectors */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="text-[0.54rem] text-slate-400" htmlFor="reactant-a-select">
              粒子束 A
            </label>
            <select
              id="reactant-a-select"
              value={reactantA.symbol}
              onChange={(e) => {
                const found = ELEMENTS.find((el) => el.symbol === e.target.value);
                if (found) onChangeReactantA(found);
              }}
              className="rounded border border-slate-700/80 bg-slate-900 px-2 py-1 font-mono-tabular text-[0.56rem] text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {ELEMENTS.map((el) => (
                <option key={el.number} value={el.symbol}>
                  {el.number}. {el.symbol} · {el.nameZh}
                </option>
              ))}
            </select>

            <ArrowLeftRight className="h-2.5 w-2.5 text-slate-500" />

            <label className="text-[0.54rem] text-slate-400" htmlFor="reactant-b-select">
              粒子束 B
            </label>
            <select
              id="reactant-b-select"
              value={reactantB.symbol}
              onChange={(e) => {
                const found = ELEMENTS.find((el) => el.symbol === e.target.value);
                if (found) onChangeReactantB(found);
              }}
              className="rounded border border-slate-700/80 bg-slate-900 px-2 py-1 font-mono-tabular text-[0.56rem] text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {ELEMENTS.map((el) => (
                <option key={el.number} value={el.symbol}>
                  {el.number}. {el.symbol} · {el.nameZh}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {quickElements.slice(0, 10).map((el) => (
              <button
                key={el.symbol}
                type="button"
                onClick={() => onChangeReactantA(el)}
                title={`将 ${el.nameZh} (${el.symbol}) 设为粒子束 A`}
                className={`rounded border px-1.5 py-0.5 font-mono-tabular text-[0.52rem] transition-colors ${
                  reactantA.symbol === el.symbol
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {el.symbol}
              </button>
            ))}
          </div>
        </div>

        {/* Curated Spectacle Presets */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[0.54rem] text-slate-400 pr-1">
            <Sparkles className="h-2.5 w-2.5 text-cyan-400" />
            经典实验:
          </span>
          {REACTIONS.map((recipe) => {
            const active = matchedPreset?.id === recipe.id;
            const unlocked = unlockedIds.has(recipe.id);
            return (
              <button
                key={recipe.id}
                type="button"
                onClick={() => onSelectPreset(recipe)}
                style={active ? { borderColor: recipe.primaryColor } : undefined}
                className={`whitespace-nowrap shrink-0 rounded border px-2 py-0.5 text-[0.54rem] transition-colors ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-100'
                    : unlocked
                      ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200 hover:border-emerald-400/60'
                      : 'border-slate-800 bg-slate-900/75 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {recipe.reactants[0]} + {recipe.reactants[1]} · {recipe.productFormula}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
