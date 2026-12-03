import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Atom,
  BookOpen,
  Flame,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Shuffle,
} from 'lucide-react';
import {
  CATEGORY_META,
  ELEMENTS,
  ElementData,
  ELEMENT_BY_SYMBOL,
  PHASE_LABEL,
  getPhaseAtTemp,
} from './data/elements';
import { REACTIONS, ReactionRecipe, findReaction } from './data/reactions';
import {
  AtomModelMode,
  LabViewMode,
  ParticleCanvas,
} from './components/ParticleCanvas';
import { PeriodicMatrix } from './components/PeriodicMatrix';
import { ReactionPanel } from './components/ReactionPanel';
import { ElementInspector } from './components/ElementInspector';
import { CodexView } from './components/CodexView';
import {
  playElementSpectrumChord,
  playReactionCollisionSound,
} from './utils/spectralAudio';

const CODEX_STORAGE_KEY = 'element_particle_lab_codex_v1';

const FEATURED_RANDOM_SYMBOLS = [
  'Cu', 'Au', 'U', 'Ga', 'Bi', 'Sr', 'Ne', 'Hg', 'W', 'Fe', 'Xe', 'Na', 'C', 'Eu', 'Og',
];

export default function App() {
  const [mode, setMode] = useState<LabViewMode>('matrix');
  const [atomModel, setAtomModel] = useState<AtomModelMode>('quantum');
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [selectedElement, setSelectedElement] = useState<ElementData>(
    () => ELEMENT_BY_SYMBOL.get('Cu') ?? ELEMENTS[28]
  );
  const [temperatureK, setTemperatureK] = useState<number>(298);
  const [magneticField, setMagneticField] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hoverCoords, setHoverCoords] = useState<{
    x: number;
    y: number;
    color: string;
  } | null>(null);

  const [reactantA, setReactantA] = useState<ElementData>(
    () => ELEMENT_BY_SYMBOL.get('Na') ?? ELEMENTS[10]
  );
  const [reactantB, setReactantB] = useState<ElementData>(
    () => ELEMENT_BY_SYMBOL.get('Cl') ?? ELEMENTS[16]
  );
  const [activeReaction, setActiveReaction] = useState<ReactionRecipe | null>(
    () => REACTIONS[0]
  );
  const [reactionTriggerId, setReactionTriggerId] = useState<number>(0);

  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(CODEX_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {
      // Ignore storage read issues
    }
    return new Set<string>();
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(CODEX_STORAGE_KEY, JSON.stringify([...unlockedIds]));
    } catch {
      // Ignore storage write issues
    }
  }, [unlockedIds]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen restrictions in embedded previews
    }
  }, []);

  const handleSelectElement = useCallback(
    (el: ElementData) => {
      setSelectedElement(el);
      setInspectorOpen(true);
      playElementSpectrumChord(el, soundEnabled);
    },
    [soundEnabled]
  );

  const handleEnterAtomView = useCallback(
    (el: ElementData) => {
      setSelectedElement(el);
      setMode('atom');
      playElementSpectrumChord(el, soundEnabled);
    },
    [soundEnabled]
  );

  const handleRandomExplore = useCallback(() => {
    const pool =
      Math.random() < 0.6
        ? FEATURED_RANDOM_SYMBOLS.map((s) => ELEMENT_BY_SYMBOL.get(s)).filter(
            (e): e is ElementData => Boolean(e)
          )
        : ELEMENTS;
    const candidates = pool.filter((e) => e.number !== selectedElement.number);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? ELEMENTS[0];
    setSelectedElement(pick);
    setMode('atom');
    playElementSpectrumChord(pick, soundEnabled);
  }, [selectedElement.number, soundEnabled]);

  const triggerCollision = useCallback(
    (recipeOverride?: ReactionRecipe | null, aOverride?: ElementData, bOverride?: ElementData) => {
      const a = aOverride ?? reactantA;
      const b = bOverride ?? reactantB;
      const matched = recipeOverride !== undefined ? recipeOverride : findReaction(a.symbol, b.symbol);
      setActiveReaction(matched);
      setReactionTriggerId((n) => n + 1);
      playReactionCollisionSound(matched?.style ?? 'exothermic-burst', soundEnabled);

      if (matched) {
        setTimeout(() => {
          setUnlockedIds((prev) => {
            if (prev.has(matched.id)) return prev;
            const next = new Set(prev);
            next.add(matched.id);
            return next;
          });
        }, 850);
      }
    },
    [reactantA, reactantB, soundEnabled]
  );

  const handleSelectPreset = useCallback(
    (recipe: ReactionRecipe) => {
      const elA = ELEMENT_BY_SYMBOL.get(recipe.reactants[0]) ?? ELEMENTS[0];
      const elB = ELEMENT_BY_SYMBOL.get(recipe.reactants[1]) ?? ELEMENTS[1];
      setReactantA(elA);
      setReactantB(elB);
      setActiveReaction(recipe);
      setMode('reaction');
      triggerCollision(recipe, elA, elB);
    },
    [triggerCollision]
  );

  const handleSendToReaction = useCallback(
    (el: ElementData) => {
      setReactantA(el);
      const matched = findReaction(el.symbol, reactantB.symbol);
      setActiveReaction(matched);
      setMode('reaction');
    },
    [reactantB.symbol]
  );

  const phase = getPhaseAtTemp(selectedElement, temperatureK);
  const phaseInfo = PHASE_LABEL[phase];
  const catMeta = CATEGORY_META[selectedElement.category];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#07090E] text-slate-100">
      {/* Top Navigation Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-8 border-b border-slate-800/80 bg-[#07090E]/95 px-5">
        <button
          type="button"
          onClick={() => setMode('matrix')}
          title="返回元素周期表"
          className="liquid-spectrum-text font-display text-base sm:text-lg font-bold tracking-wider whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded px-0.5"
        >
          元素周期表
        </button>

        <nav
          aria-label="实验模块导航"
          className="flex items-center gap-6"
        >
          {(
            [
              { id: 'matrix', label: '周期矩阵', icon: LayoutGrid },
              { id: 'atom', label: '原子云场', icon: Atom },
              { id: 'reaction', label: '对撞反应', icon: Flame },
              { id: 'codex', label: '图鉴收录', icon: BookOpen },
            ] as const
          ).map((nav) => {
            const Icon = nav.icon;
            const active = mode === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setMode(nav.id)}
                title={nav.label}
                aria-label={nav.label}
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded transition-colors duration-150 ${
                  active
                    ? 'text-cyan-300'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {active && (
                  <span className="absolute inset-x-1 -bottom-[7px] h-[1.5px] bg-cyan-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRandomExplore}
            title="随机探索元素"
            aria-label="随机探索元素"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-cyan-500/40 bg-cyan-500/12 text-cyan-200 transition-colors hover:bg-cyan-500/25"
          >
            <Shuffle className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? '退出全屏' : '全屏显示'}
            aria-label={isFullscreen ? '退出全屏' : '全屏显示'}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-700/80 bg-slate-900/70 text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-200"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3 w-3" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )}
          </button>
        </div>
      </header>

      {/* Main Split Laboratory Stage */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left / Center Particle Simulation Stage */}
        <section
          data-stage-root
          className="relative min-h-[420px] flex-1 overflow-hidden bg-[#07090E]"
        >
          <ParticleCanvas
            mode={mode}
            atomModel={atomModel}
            selectedElement={selectedElement}
            temperatureK={temperatureK}
            magneticField={magneticField}
            activeReaction={activeReaction}
            reactionReactants={[reactantA, reactantB]}
            reactionTriggerId={reactionTriggerId}
            hoverCoords={hoverCoords}
          />

          {mode === 'matrix' && (
            <PeriodicMatrix
              selectedElement={selectedElement}
              temperatureK={temperatureK}
              onSelectElement={handleSelectElement}
              onEnterAtomView={handleEnterAtomView}
              onHoverCoords={setHoverCoords}
            />
          )}

          {mode === 'atom' && (
            <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="pointer-events-auto rounded border border-slate-800/80 bg-[#0A0E16]/75 px-3 py-2 backdrop-blur-md">
                  <div className="flex items-center gap-1.5 text-[0.52rem] text-slate-400">
                    <span className="font-mono-tabular">Z = {selectedElement.number}</span>
                    <span aria-hidden="true">·</span>
                    <span className={catMeta.text}>{catMeta.labelZh}</span>
                    <span aria-hidden="true">·</span>
                    <span className={phaseInfo.colorClass}>
                      {phaseInfo.symbol} {phaseInfo.zh}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <h1 className="font-display text-[0.62rem] font-bold tracking-wide text-white">
                      {selectedElement.symbol} · {selectedElement.nameZh}
                    </h1>
                    <span className="font-mono-tabular text-[0.52rem] text-slate-400">
                      {selectedElement.electronConfig}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMode('matrix')}
                  title="返回周期表"
                  aria-label="返回周期表"
                  className="pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-700/80 bg-[#0A0E16]/80 px-2.5 py-1 text-[0.56rem] font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-500 hover:text-white"
                >
                  <ArrowLeft className="h-2.5 w-2.5" />
                  <span>返回周期表</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[0.54rem] text-slate-400">
                <span>拖动旋转 3D 原子 · 滚轮缩放 · 点击激发电磁冲击波</span>
                <span className="font-mono-tabular text-slate-300">
                  质子 {selectedElement.number} · 电子层 {selectedElement.shells.join('-')}
                </span>
              </div>
            </div>
          )}

          {mode === 'reaction' && (
            <ReactionPanel
              reactantA={reactantA}
              reactantB={reactantB}
              activeReaction={activeReaction}
              unlockedIds={unlockedIds}
              onChangeReactantA={(el) => {
                setReactantA(el);
                setActiveReaction(findReaction(el.symbol, reactantB.symbol));
              }}
              onChangeReactantB={(el) => {
                setReactantB(el);
                setActiveReaction(findReaction(reactantA.symbol, el.symbol));
              }}
              onSelectPreset={handleSelectPreset}
              onTriggerCollision={() => triggerCollision()}
            />
          )}

          {mode === 'codex' && (
            <CodexView
              unlockedIds={unlockedIds}
              onLaunchRecipe={handleSelectPreset}
            />
          )}
        </section>

        {/* Collapsible Right Telemetry & Control Inspector (collapsed by default) */}
        <ElementInspector
          isOpen={inspectorOpen}
          onToggleOpen={() => setInspectorOpen((prev) => !prev)}
          element={selectedElement}
          mode={mode}
          atomModel={atomModel}
          temperatureK={temperatureK}
          magneticField={magneticField}
          soundEnabled={soundEnabled}
          onChangeMode={setMode}
          onChangeAtomModel={setAtomModel}
          onChangeTemperature={setTemperatureK}
          onToggleMagnetic={() => setMagneticField((m) => !m)}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onPlaySpectrum={() => playElementSpectrumChord(selectedElement, true)}
          onSendToReaction={handleSendToReaction}
        />
      </main>
    </div>
  );
}
