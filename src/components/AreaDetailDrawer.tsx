import {
  AlertCircle,
  Bike,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  MapPin,
  Mountain,
  Plus,
  TrainFront,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import type { ComputedAreaResult, FilterState } from '../types/housing';
import { getEffectiveBikeMinutes } from '../utils/rentCalculator';

interface AreaDetailDrawerProps {
  result: ComputedAreaResult;
  filters: FilterState;
  isPinned: boolean;
  onTogglePin: (areaId: string) => void;
}

const SCORE_LABELS: { key: keyof ComputedAreaResult['area']['scores']; label: string }[] = [
  { key: 'shopping', label: 'スーパー・買い物' },
  { key: 'dining', label: '飲食店・カフェ' },
  { key: 'cityAccess', label: '横浜・都心アクセス' },
  { key: 'quietness', label: '静かさ・治安' },
  { key: 'sfcCommunity', label: 'SFC生の多さ' },
];

export function AreaDetailDrawer({
  result,
  filters,
  isPinned,
  onTogglePin,
}: AreaDetailDrawerProps) {
  const [copied, setCopied] = useState(false);
  const { area } = result;
  const bikeMin = getEffectiveBikeMinutes(area, filters.useEBike);

  const handleCopyKeyword = () => {
    navigator.clipboard?.writeText(area.searchKeyword);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {area.housingKind === 'official_dorm' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <Building2 className="h-3 w-3" />
                慶應公式寮
              </span>
            )}
            {area.housingKind === 'recommended_dorm' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <Building2 className="h-3 w-3" />
                慶應推薦寮
              </span>
            )}
            <h3 className="text-lg font-extrabold text-slate-900">{area.name}</h3>
            {result.isRecommendedMatch ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                条件にマッチ
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {!result.isWithinBudget
                  ? '予算オーバー'
                  : !result.matchesCommuteMode
                    ? '通学スタイル外'
                    : '通学時間オーバー'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{area.subLabel}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {area.lines.map((line) => (
              <span
                key={line}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                <TrainFront className="h-3 w-3 text-slate-400" />
                {line}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTogglePin(area.id)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
            isPinned
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-700'
          }`}
        >
          {isPinned ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {isPinned ? '比較リストに追加済' : 'エリア比較に追加'}
        </button>
      </div>

      {/* Price KPI cards */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3">
          <div className="text-[11px] font-semibold text-sky-800">
            {result.isDorm
              ? filters.dormMealPlan === 'with_meal' && area.dormMeta?.hasMealPlanOption
                ? '月額合計（管理費・2食込）'
                : '月額合計（寮費＋管理費）'
              : '条件反映・推定家賃相場'}
          </div>
          <div className="tabular-nums mt-1 text-2xl font-extrabold text-sky-950">
            {result.estimatedRent.toFixed(1)}
            <span className="ml-0.5 text-xs font-bold">万円/月</span>
          </div>
          <div className="tabular-nums mt-0.5 text-[11px] text-sky-700/80">
            {result.isDorm
              ? area.dormMeta?.furnitureIncluded
                ? '家具家電付き（購入費節約）'
                : '寮規定料金ベース'
              : `相場レンジ：${result.minRent.toFixed(1)}〜${result.maxRent.toFixed(1)}万円`}
          </div>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
          <div className="text-[11px] font-semibold text-amber-900">交通費込み 実質月額</div>
          <div className="tabular-nums mt-1 text-2xl font-extrabold text-amber-950">
            {result.effectiveMonthlyCost.toFixed(1)}
            <span className="ml-0.5 text-xs font-bold">万円/月</span>
          </div>
          <div className="tabular-nums mt-0.5 text-[11px] text-amber-800/80">
            定期代目安：{result.monthlyCommuteCost === 0 ? '0円（徒歩/自転車）' : `+${result.monthlyCommuteCost.toFixed(2)}万円`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="text-[11px] font-semibold text-slate-600">初期費用の目安</div>
          <div className="tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
            約{result.initialCostEstimate.toFixed(0)}
            <span className="ml-0.5 text-xs font-bold">万円</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {result.isDorm
              ? '入寮費・保証金（家具家電付・敷礼不要）'
              : '家賃約4.5ヶ月分（別途 家具家電購入費）'}
          </div>
        </div>
      </div>

      {/* Dorm-specific specs */}
      {result.isDorm && area.dormMeta && (
        <div className="mt-4 rounded-xl border border-violet-200/80 bg-violet-50/40 p-3.5 text-xs">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-violet-950">
              <Utensils className="h-3.5 w-3.5 text-violet-600" />
              寮・推薦寮スペック詳細（{area.dormMeta.operator}）
            </span>
            {area.dormMeta.genderRestriction && (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                {area.dormMeta.genderRestriction}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-white/80 p-2 border border-violet-100">
              <span className="font-semibold text-slate-500">居室・水回り：</span>
              <span className="font-medium text-slate-800">
                {area.dormMeta.roomSpec} / {area.dormMeta.bathToiletType}
              </span>
            </div>
            <div className="rounded-lg bg-white/80 p-2 border border-violet-100">
              <span className="font-semibold text-slate-500">キッチン・食事：</span>
              <span className="font-medium text-slate-800">{area.dormMeta.mealNote}</span>
            </div>
            <div className="rounded-lg bg-white/80 p-2 border border-violet-100 sm:col-span-2">
              <span className="font-semibold text-slate-500">光熱費・ネット：</span>
              <span className="font-medium text-slate-800">{area.dormMeta.utilitiesNote}</span>
            </div>
          </div>
        </div>
      )}

      {/* Commute & Hill info */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <MapPin className="h-3.5 w-3.5 text-sky-600" />
            通学アクセス詳細（SFCまで {area.distanceToSfcKm}km）
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{area.commuteSummary}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-semibold text-teal-800 border border-teal-200/80">
              <Bike className="h-3.5 w-3.5 text-teal-600" />
              {filters.useEBike ? '電動自転車' : '自転車'}：約{bikeMin}分
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-semibold text-slate-700 border border-slate-200">
              <Mountain className="h-3.5 w-3.5 text-amber-600" />
              坂道：
              {area.hillLevel === 1 ? '緩やか' : area.hillLevel === 2 ? 'ややあり' : 'しっかり上り坂'}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{area.hillNote}</p>
        </div>

        {/* Breakdown */}
        <div className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5">
          <div className="text-xs font-bold text-slate-800">選択条件による家賃の内訳</div>
          <div className="mt-2 space-y-1.5">
            {result.breakdown.map((item, idx) => (
              <div key={`${item.label}-${idx}`} className="flex items-center justify-between text-xs">
                <span className="text-slate-600">{item.label}</span>
                <span
                  className={`tabular-nums font-bold ${
                    item.type === 'base'
                      ? 'text-slate-800'
                      : item.amount < 0
                        ? 'text-emerald-600'
                        : item.type === 'transit'
                          ? 'text-amber-700'
                          : 'text-sky-700'
                  }`}
                >
                  {item.type === 'base'
                    ? `${item.amount.toFixed(2)}万`
                    : item.amount > 0
                      ? `+${item.amount.toFixed(2)}万`
                      : `${item.amount.toFixed(2)}万`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Environment Scores + Pros/Cons */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-bold text-slate-800">生活環境スコア</div>
          <div className="space-y-2">
            {SCORE_LABELS.map(({ key, label }) => {
              const score = area.scores[key];
              return (
                <div key={key} className="flex items-center gap-2 text-xs">
                  <span className="w-28 shrink-0 text-slate-600">{label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-400"
                      style={{ width: `${(score / 5) * 100}%` }}
                    />
                  </div>
                  <span className="tabular-nums w-7 text-right font-bold text-slate-700">
                    {score}.0
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <div>
            <div className="font-bold text-emerald-800">メリット</div>
            <ul className="mt-1 space-y-1 text-slate-700">
              {area.pros.map((pro) => (
                <li key={pro} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-bold text-rose-800">注意点</div>
            <ul className="mt-1 space-y-1 text-slate-600">
              {area.cons.map((con) => (
                <li key={con} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* SFC Student Tip & Search Keyword */}
      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-sky-200/70 bg-gradient-to-r from-sky-50 to-teal-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <div className="text-xs leading-relaxed text-slate-800">
            <span className="font-bold text-sky-900">SFC生アドバイス：</span>
            {area.sfcTip}
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyKeyword}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-[11px] font-bold text-sky-800 transition hover:bg-sky-50"
          title={`「${area.searchKeyword}」をコピー`}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'コピーしました' : '物件検索ワードをコピー'}
        </button>
      </div>
    </div>
  );
}
