import React from 'react';
import {
  Atom,
  Flame,
  Magnet,
  PanelRightClose,
  PanelRightOpen,
  Radiation,
  Thermometer,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  CATEGORY_META,
  ElementData,
  PHASE_LABEL,
  getPhaseAtTemp,
} from '../data/elements';
import { AtomModelMode, LabViewMode } from './ParticleCanvas';

interface ElementInspectorProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  element: ElementData;
  mode: LabViewMode;
  atomModel: AtomModelMode;
  temperatureK: number;
  magneticField: boolean;
  soundEnabled: boolean;
  onChangeMode: (mode: LabViewMode) => void;
  onChangeAtomModel: (model: AtomModelMode) => void;
  onChangeTemperature: (k: number) => void;
  onToggleMagnetic: () => void;
  onToggleSound: () => void;
  onPlaySpectrum: () => void;
  onSendToReaction: (el: ElementData) => void;
}

const TEMP_PRESETS = [
  { label: '0 K', k: 0 },
  { label: '298 K', k: 298 },
  { label: '1800 K', k: 1800 },
  { label: '5800 K', k: 5800 },
];

export const ElementInspector: React.FC<ElementInspectorProps> = ({
  isOpen,
  onToggleOpen,
  element,
  mode,
  atomModel,
  temperatureK,
  magneticField,
  soundEnabled,
  onChangeMode,
  onChangeAtomModel,
  onChangeTemperature,
  onToggleMagnetic,
  onToggleSound,
  onPlaySpectrum,
  onSendToReaction,
}) => {
  const meta = CATEGORY_META[element.category];
  const phase = getPhaseAtTemp(element, temperatureK);
  const phaseInfo = PHASE_LABEL[phase];
  const tempC = Math.round(temperatureK - 273.15);

  if (!isOpen) {
    return (
      <aside
        aria-label="元素检测仪折叠栏"
        className="flex shrink-0 items-center justify-between border-t border-slate-800/80 bg-[#090D15]/95 px-3 py-1.5 lg:h-full lg:w-9 lg:flex-col lg:border-l lg:border-t-0 lg:px-0 lg:py-3"
      >
        <div className="flex items-center gap-2 lg:flex-col">
          <button
            type="button"
            onClick={onToggleOpen}
            title="展开参数检测面板"
            aria-label="展开参数检测面板"
            className="flex h-6 w-6 items-center justify-center rounded border border-slate-800 bg-slate-900/80 text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleOpen}
            title={`${element.number} ${element.nameZh} (${element.symbol}) · 点击展开详情`}
            aria-label={`查看 ${element.nameZh} 详情`}
            className="flex h-6 w-6 flex-col items-center justify-center rounded border bg-slate-900/90 transition-transform hover:scale-105"
            style={{ borderColor: meta.color }}
          >
            <span
              className="font-display text-[0.55rem] font-bold leading-none"
              style={{ color: meta.color }}
            >
              {element.symbol}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 lg:flex-col">
          <button
            type="button"
            onClick={onToggleMagnetic}
            title={magneticField ? '强磁场: 开启' : '强磁场: 关闭'}
            aria-label={magneticField ? '关闭强磁场' : '开启强磁场'}
            className={`flex h-6 w-6 items-center justify-center rounded border transition-colors ${
              magneticField
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800/90 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Magnet className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? '光谱音效: 开启' : '光谱音效: 关闭'}
            aria-label={soundEnabled ? '关闭光谱音效' : '开启光谱音效'}
            className={`flex h-6 w-6 items-center justify-center rounded border transition-colors ${
              soundEnabled
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800/90 bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3 w-3" />
            ) : (
              <VolumeX className="h-3 w-3" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSendToReaction(element)}
            title={`将 ${element.symbol} 送入对撞反应舱`}
            aria-label={`将 ${element.symbol} 送入对撞反应舱`}
            className="flex h-6 w-6 items-center justify-center rounded border border-slate-800/90 bg-slate-900/60 text-slate-300 transition-colors hover:border-amber-400/50 hover:text-amber-300"
          >
            <Flame className="h-3 w-3" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="元素参数检测面板"
      className="flex w-full shrink-0 flex-col justify-between border-t border-slate-800/80 bg-[#0A0E16]/95 lg:h-full lg:w-[272px] lg:border-l lg:border-t-0 overflow-y-auto"
    >
      <div className="divide-y divide-slate-800/70">
        {/* Selected Element Micro Telemetry + Collapse Action */}
        <section className="p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded border bg-slate-900/90"
                style={{
                  borderColor: element.flameColor || meta.color,
                  boxShadow: `0 0 14px ${meta.glow}`,
                }}
              >
                <span className="font-mono-tabular text-[0.5rem] leading-none text-slate-400">
                  {element.number}
                </span>
                <span
                  className="font-display text-[0.62rem] font-bold leading-tight"
                  style={{ color: meta.color }}
                >
                  {element.symbol}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <h2 className="font-display text-[0.62rem] font-bold tracking-wide text-slate-100">
                    {element.nameZh}
                  </h2>
                  <span className="truncate text-[0.54rem] text-slate-400">{element.nameEn}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[0.54rem] text-slate-400">
                  <span className={meta.text}>{meta.labelZh}</span>
                  <span aria-hidden="true">·</span>
                  <span className={phaseInfo.colorClass}>
                    {phaseInfo.symbol} {phaseInfo.zh}
                  </span>
                  {element.radioactive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Radiation className="h-2.5 w-2.5" />
                        放射性
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleOpen}
              title="折叠面板"
              aria-label="折叠面板"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-800 bg-slate-900/70 text-slate-400 transition-colors hover:border-slate-600 hover:text-slate-100"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Spectral Emission Strip & Audio Chime */}
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-[0.54rem] text-slate-400">
              <span>原子发射光谱</span>
              <button
                type="button"
                onClick={onPlaySpectrum}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.54rem] font-medium text-cyan-300 transition-colors hover:bg-cyan-500/15"
              >
                <Volume2 className="h-2.5 w-2.5" />
                <span>光谱和弦</span>
              </button>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded border border-slate-800/90 bg-[#05070B]">
              {element.spectralHues.map((hue, idx) => (
                <span
                  key={idx}
                  className="absolute inset-y-0 w-1 blur-[0.5px]"
                  style={{
                    left: `${12 + ((hue * (idx + 1)) % 76)}%`,
                    backgroundColor: `hsl(${hue}, 95%, 65%)`,
                    boxShadow: `0 0 8px hsl(${hue}, 95%, 65%)`,
                  }}
                />
              ))}
            </div>
          </div>

          <p className="mt-2.5 text-[0.58rem] leading-relaxed text-slate-300">{element.factZh}</p>
        </section>

        {/* Particle Model & Field Controls */}
        <section className="space-y-3 p-3.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[0.54rem] text-slate-400">
              <span>三维粒子形态</span>
              {mode !== 'atom' && (
                <button
                  type="button"
                  onClick={() => onChangeMode('atom')}
                  className="text-[0.54rem] text-cyan-300 hover:underline"
                >
                  进入原子云
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-0.5 rounded border border-slate-800/90 bg-slate-900/60 p-0.5">
              {(
                [
                  { id: 'quantum', label: '量子云', icon: Waves },
                  { id: 'bohr', label: '玻尔壳', icon: Atom },
                  { id: 'phase', label: '晶格相', icon: Flame },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = atomModel === item.id && mode === 'atom';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChangeAtomModel(item.id);
                      if (mode !== 'atom') onChangeMode('atom');
                    }}
                    className={`flex items-center justify-center gap-1 whitespace-nowrap rounded px-1.5 py-1 text-[0.56rem] font-medium transition-colors ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-2.5 w-2.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Thermal Field Slider */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="temperature-slider"
                className="flex items-center gap-1 text-[0.54rem] text-slate-300"
              >
                <Thermometer className="h-2.5 w-2.5 text-amber-400" />
                <span>温度场调控</span>
              </label>
              <div className="font-mono-tabular text-[0.56rem]">
                <span className="font-semibold text-slate-100">{temperatureK} K</span>
                <span className="ml-1 text-[0.5rem] text-slate-400">({tempC} °C)</span>
              </div>
            </div>
            <input
              id="temperature-slider"
              type="range"
              min={0}
              max={6000}
              step={10}
              value={temperatureK}
              onChange={(e) => onChangeTemperature(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {TEMP_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeTemperature(preset.k)}
                  className={`rounded border py-0.5 text-center font-mono-tabular text-[0.52rem] transition-colors ${
                    temperatureK === preset.k
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Magnetic & Audio Switches */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onToggleMagnetic}
              className={`flex items-center justify-center gap-1 rounded border px-2 py-1 text-[0.56rem] font-medium transition-colors ${
                magneticField
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Magnet className="h-2.5 w-2.5" />
              <span>{magneticField ? '强磁场: 开' : '强磁场: 关'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className={`flex items-center justify-center gap-1 rounded border px-2 py-1 text-[0.56rem] font-medium transition-colors ${
                soundEnabled
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Volume2 className="h-2.5 w-2.5" />
              <span>{soundEnabled ? '音效: 开' : '音效: 关'}</span>
            </button>
          </div>
        </section>

        {/* Precision Atomic Metrics */}
        <section className="p-3.5">
          <div className="mb-2 flex items-center justify-between text-[0.54rem] text-slate-400">
            <span>电子排布</span>
            <span className="font-mono-tabular text-[0.56rem] text-slate-200">
              {element.electronConfig}
            </span>
          </div>

          {/* Shell Distribution Strip */}
          <div className="mb-3 flex items-center gap-1">
            {element.shells.map((count, idx) => (
              <div
                key={idx}
                className="flex flex-1 flex-col items-center rounded border border-slate-800/80 bg-slate-900/70 py-0.5"
              >
                <span className="text-[0.5rem] leading-tight text-slate-500">
                  {['K', 'L', 'M', 'N', 'O', 'P', 'Q'][idx]}
                </span>
                <span className="font-mono-tabular text-[0.58rem] font-semibold leading-tight text-cyan-300">
                  {count}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[0.56rem]">
            <div className="flex justify-between border-b border-slate-800/60 pb-1">
              <span className="text-slate-400">原子质量</span>
              <span className="font-mono-tabular text-slate-100">{element.mass} u</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1">
              <span className="text-slate-400">电负性</span>
              <span className="font-mono-tabular text-slate-100">
                {element.electronegativity ?? '—'}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1">
              <span className="text-slate-400">熔点</span>
              <span className="font-mono-tabular text-slate-100">
                {element.melt ? `${element.melt} K` : '—'}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1">
              <span className="text-slate-400">沸点</span>
              <span className="font-mono-tabular text-slate-100">
                {element.boil ? `${element.boil} K` : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">密度</span>
              <span className="font-mono-tabular text-slate-100">
                {element.density ? `${element.density} g/cm³` : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">周期 / 族</span>
              <span className="font-mono-tabular text-slate-100">
                {element.period} / {element.group}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Primary Bottom Lab Action */}
      <div className="border-t border-slate-800/80 p-3">
        <button
          type="button"
          onClick={() => onSendToReaction(element)}
          className="flex w-full items-center justify-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-[0.6rem] font-medium text-cyan-100 transition-colors hover:bg-cyan-500/25"
        >
          <Flame className="h-3 w-3 text-cyan-300" />
          <span>将 {element.symbol} 送入对撞反应舱</span>
        </button>
      </div>
    </aside>
  );
};
