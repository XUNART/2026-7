import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Droplets,
  Flame,
  Hexagon,
  LayoutGrid,
  Orbit,
  Radiation,
  Search,
  Sparkles,
  Wind,
  Zap,
} from 'lucide-react';
import {
  CATEGORY_META,
  ELEMENTS,
  ElementCategory,
  ElementData,
  PHASE_LABEL,
  getPhaseAtTemp,
} from '../data/elements';

interface PeriodicMatrixProps {
  selectedElement: ElementData;
  temperatureK: number;
  onSelectElement: (el: ElementData) => void;
  onEnterAtomView: (el: ElementData) => void;
  onHoverCoords: (coords: { x: number; y: number; color: string } | null) => void;
}

const CATEGORY_FILTERS: {
  id: 'all' | ElementCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'all', label: '全部 118 种元素', icon: LayoutGrid },
  { id: 'alkali', label: '碱金属', icon: Flame },
  { id: 'alkaline', label: '碱土金属', icon: Zap },
  { id: 'transition', label: '过渡金属', icon: Hexagon },
  { id: 'lanthanide', label: '镧系元素', icon: Sparkles },
  { id: 'actinide', label: '锕系元素', icon: Radiation },
  { id: 'metalloid', label: '类金属', icon: Cpu },
  { id: 'nonmetal', label: '非金属', icon: Wind },
  { id: 'halogen', label: '卤素', icon: Droplets },
  { id: 'noble', label: '惰性气体', icon: Orbit },
];

export const PeriodicMatrix: React.FC<PeriodicMatrixProps> = ({
  selectedElement,
  temperatureK,
  onSelectElement,
  onEnterAtomView,
  onHoverCoords,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | ElementCategory>('all');
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();

  const matchSet = useMemo(() => {
    const set = new Set<number>();
    ELEMENTS.forEach((el) => {
      const catMatch = activeCategory === 'all' || el.category === activeCategory;
      const textMatch =
        !trimmedQuery ||
        el.symbol.toLowerCase().includes(trimmedQuery) ||
        el.nameZh.includes(trimmedQuery) ||
        el.nameEn.toLowerCase().includes(trimmedQuery) ||
        String(el.number) === trimmedQuery;
      if (catMatch && textMatch) {
        set.add(el.number);
      }
    });
    return set;
  }, [activeCategory, trimmedQuery]);

  const handleCellEnter = (e: React.MouseEvent<HTMLButtonElement>, el: ElementData) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const parentRect = e.currentTarget.closest('[data-stage-root]')?.getBoundingClientRect();
    if (!parentRect) return;
    onHoverCoords({
      x: rect.left - parentRect.left + rect.width / 2,
      y: rect.top - parentRect.top + rect.height / 2,
      color: el.flameColor || CATEGORY_META[el.category].color,
    });
  };

  return (
    <div className="relative z-10 flex h-full w-full flex-col justify-between px-4 py-3 lg:px-6 lg:py-4 overflow-y-auto">
      {/* Whisper-quiet Icon-Only Category Filter & Search Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex flex-wrap items-center gap-0.5 rounded-md border border-slate-800/80 bg-[#0A0E17]/80 p-0.5 backdrop-blur-sm">
          {CATEGORY_FILTERS.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            const catColor = cat.id !== 'all' ? CATEGORY_META[cat.id].color : '#38BDF8';
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                title={cat.label}
                aria-label={cat.label}
                style={{
                  color: active ? catColor : undefined,
                  boxShadow: active ? `inset 0 0 0 1px ${catColor}44` : undefined,
                }}
                className={`inline-flex h-6 w-6 items-center justify-center shrink-0 rounded transition-all duration-150 ${
                  active
                    ? 'bg-slate-800/90'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3 w-3" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索符号 / 中文 / 序数"
              className="w-36 rounded border border-slate-800/90 bg-[#0A0E17]/90 py-1 pl-6 pr-2 text-[0.58rem] text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/70 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => onEnterAtomView(selectedElement)}
            className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-cyan-500/40 bg-cyan-500/12 px-2.5 py-1 text-[0.58rem] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25"
          >
            <Sparkles className="h-2.5 w-2.5" />
            <span>观测 {selectedElement.symbol} 原子云</span>
          </button>
        </div>
      </div>

      {/* Hero Focal Point: 18-Column Precision Periodic Table */}
      <div className="my-auto w-full overflow-x-auto py-1">
        <div
          className="mx-auto grid min-w-[820px] max-w-[1180px] gap-1.5"
          style={{
            gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(10, minmax(48px, 1fr))',
          }}
        >
          {ELEMENTS.map((el) => {
            const isSelected = el.number === selectedElement.number;
            const isMatched = matchSet.has(el.number);
            const meta = CATEGORY_META[el.category];
            const symbolColor = meta.color;
            const accentColor = el.flameColor || meta.color;
            const phase = getPhaseAtTemp(el, temperatureK);
            const phaseInfo = PHASE_LABEL[phase];

            return (
              <button
                key={el.number}
                type="button"
                onClick={() => onSelectElement(el)}
                onDoubleClick={() => onEnterAtomView(el)}
                onMouseEnter={(e) => handleCellEnter(e, el)}
                onMouseLeave={() => onHoverCoords(null)}
                style={{
                  gridColumn: el.col,
                  gridRow: el.row,
                  boxShadow: isSelected
                    ? `0 0 22px ${meta.glow}, inset 0 0 0 1px ${accentColor}`
                    : undefined,
                }}
                title={`${el.number} ${el.nameZh} (${el.symbol}) · ${meta.labelZh} · 双击进入3D原子云`}
                className={`group relative flex flex-col justify-between rounded-[4px] border px-1.5 py-1.5 text-left backdrop-blur-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 ${
                  isSelected
                    ? 'z-20 scale-[1.04] border-cyan-300/90 bg-slate-900/95'
                    : isMatched
                      ? 'border-slate-800/85 bg-[#0B101A]/75 hover:z-10 hover:scale-[1.04] hover:border-slate-500/80 hover:bg-slate-900/90'
                      : 'border-slate-900/50 bg-[#080C13]/35 opacity-20 hover:opacity-70'
                }`}
              >
                {/* Razor-thin top hairline phosphor accent */}
                <span
                  className="absolute inset-x-1.5 top-0 h-[1px] opacity-85"
                  style={{ backgroundColor: accentColor }}
                />

                <div className="flex w-full items-center justify-between">
                  <span className="font-mono-tabular text-[9px] leading-none text-slate-400">
                    {el.number}
                  </span>
                  <span
                    className={`text-[9px] leading-none opacity-85 ${phaseInfo.colorClass}`}
                    aria-label={phaseInfo.zh}
                  >
                    {phaseInfo.symbol}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-0.5 pt-1">
                  <span
                    className="font-display text-[15px] font-bold leading-none tracking-tight transition-transform duration-150"
                    style={{
                      color: symbolColor,
                      textShadow: isSelected ? `0 0 10px ${meta.glow}` : undefined,
                    }}
                  >
                    {el.symbol}
                  </span>
                  <span className="truncate text-[10px] font-medium leading-none text-slate-300">
                    {el.nameZh}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Lanthanide & Actinide Bridge Slots in Column 3 */}
          <div
            style={{ gridColumn: 3, gridRow: 6 }}
            className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-pink-500/25 bg-pink-950/10 px-1 text-center"
          >
            <span className="font-mono-tabular text-[8px] text-pink-300/80">57–71</span>
            <span className="text-[9px] text-pink-200/75">镧系</span>
          </div>
          <div
            style={{ gridColumn: 3, gridRow: 7 }}
            className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-fuchsia-500/25 bg-fuchsia-950/10 px-1 text-center"
          >
            <span className="font-mono-tabular text-[8px] text-fuchsia-300/80">89–103</span>
            <span className="text-[9px] text-fuchsia-200/75">锕系</span>
          </div>
        </div>
      </div>

      {/* Whisper-quiet Bottom Micro Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60 pt-2 text-[0.55rem] tracking-wide text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span>◆ 固态</span>
          <span>≈ 液态</span>
          <span>○ 气态</span>
          <span>⚡ 等离子态</span>
        </div>
        <span>单击选中并播放光谱和弦 · 双击进入 3D 量子云</span>
      </div>
    </div>
  );
};
