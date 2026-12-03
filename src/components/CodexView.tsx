import React from 'react';
import { CheckCircle2, Lock, Play } from 'lucide-react';
import { REACTIONS, ReactionRecipe } from '../data/reactions';

interface CodexViewProps {
  unlockedIds: Set<string>;
  onLaunchRecipe: (recipe: ReactionRecipe) => void;
}

export const CodexView: React.FC<CodexViewProps> = ({ unlockedIds, onLaunchRecipe }) => {
  const unlockedCount = REACTIONS.filter((r) => unlockedIds.has(r.id)).length;

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-y-auto p-5">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h2 className="font-display text-[0.62rem] font-bold tracking-wide text-slate-100">
              反应产物与焰色图鉴
            </h2>
            <p className="mt-1 text-[0.55rem] text-slate-400">
              在对撞反应舱触发对应元素对撞即可永久点亮图鉴，也可直接点击卡片重现粒子实验。
            </p>
          </div>
          <div className="font-mono-tabular text-[0.58rem] text-slate-300">
            已点亮 <span className="font-semibold text-cyan-300">{unlockedCount}</span> /{' '}
            {REACTIONS.length}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {REACTIONS.map((recipe) => {
            const unlocked = unlockedIds.has(recipe.id);
            return (
              <div
                key={recipe.id}
                className={`flex flex-col justify-between rounded-md border p-3.5 transition-colors ${
                  unlocked
                    ? 'border-slate-700/80 bg-[#0B101A]/85'
                    : 'border-slate-800/60 bg-[#090D15]/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[0.52rem] text-slate-400">
                    <span>{recipe.categoryZh}</span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular">
                      {unlocked ? (
                        <>
                          <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />
                          <span className="text-emerald-300">已收录</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5 text-slate-500" />
                          <span className="text-slate-500">待触发</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-[0.62rem] font-semibold text-slate-100">
                      {recipe.productNameZh}
                    </h3>
                    <span
                      className="font-mono-tabular text-[0.56rem] font-semibold"
                      style={{ color: recipe.primaryColor }}
                    >
                      {recipe.productFormula}
                    </span>
                  </div>

                  <div className="mt-0.5 font-mono-tabular text-[0.54rem] text-cyan-300/90">
                    {recipe.formula}
                  </div>

                  <p className="mt-2 text-[0.54rem] leading-relaxed text-slate-400">
                    {recipe.descriptionZh}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/70 pt-2">
                  <span className="font-mono-tabular text-[0.5rem] text-slate-500">
                    {recipe.energyLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLaunchRecipe(recipe)}
                    className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-[0.54rem] font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
                  >
                    <Play className="h-2.5 w-2.5" />
                    <span>{unlocked ? '重现实验' : '前往点火'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
