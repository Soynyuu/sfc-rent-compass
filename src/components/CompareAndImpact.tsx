import { ArrowDownRight, Check, Scale, SlidersHorizontal, X } from 'lucide-react';
import {
  AMENITY_OPTIONS,
  BUILDING_AGE_CONFIG,
  LAYOUT_CONFIG,
  STATION_WALK_CONFIG,
} from '../data/sfcAreas';
import type { AmenityKey, ComputedAreaResult, FilterState } from '../types/housing';

interface CompareAndImpactProps {
  results: ComputedAreaResult[];
  filters: FilterState;
  pinnedAreaIds: string[];
  onTogglePin: (areaId: string) => void;
  onChangeFilters: (next: FilterState) => void;
}

export function CompareAndImpact({
  results,
  filters,
  pinnedAreaIds,
  onTogglePin,
  onChangeFilters,
}: CompareAndImpactProps) {
  const pinnedResults = pinnedAreaIds
    .map((id) => results.find((r) => r.area.id === id))
    .filter((r): r is ComputedAreaResult => Boolean(r));

  const toggleAmenity = (key: AmenityKey) => {
    onChangeFilters({
      ...filters,
      amenities: {
        ...filters.amenities,
        [key]: !filters.amenities[key],
      },
    });
  };

  const activeAmenities = AMENITY_OPTIONS.filter((opt) => filters.amenities[opt.key]);
  const layoutDelta = LAYOUT_CONFIG[filters.layout].deltaManYen;
  const ageDelta = BUILDING_AGE_CONFIG[filters.buildingAge].deltaManYen;
  const walkDelta = STATION_WALK_CONFIG[filters.stationWalk].deltaManYen;
  const totalConditionDelta =
    layoutDelta +
    ageDelta +
    walkDelta +
    activeAmenities.reduce((sum, opt) => sum + opt.deltaManYen, 0);

  return (
    <div className="space-y-5">
      {/* Condition Cost Impact Simulator */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-sky-600" />
              <h3 className="text-base font-extrabold text-slate-900">
                あなたのこだわり条件が家賃に与えるインパクト
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              「予算をあと5,000円下げたい！」という時に、どの条件を譲歩すると効くかがひと目でわかります。クリックで即ON/OFF可能。
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 px-3.5 py-2 text-right border border-sky-100">
            <div className="text-[10px] font-semibold text-sky-700">標準1Kからの条件加算合計</div>
            <div className="tabular-nums text-lg font-extrabold text-sky-900">
              {totalConditionDelta >= 0 ? '+' : ''}
              {totalConditionDelta.toFixed(2)}万円/月
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {AMENITY_OPTIONS.map((opt) => {
            const active = filters.amenities[opt.key];
            const barWidth = Math.min(100, (opt.deltaManYen / 0.6) * 100);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleAmenity(opt.key)}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-sky-500 bg-sky-50/50 shadow-xs'
                    : 'border-slate-200 bg-slate-50/40 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full ${
                          active ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-400'
                        }`}
                      >
                        {active ? <Check className="h-2.5 w-2.5" /> : null}
                      </span>
                      {opt.label}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500">{opt.description}</p>
                  </div>
                  <span
                    className={`tabular-nums shrink-0 rounded-md px-1.5 py-0.5 text-xs font-extrabold ${
                      active ? 'bg-sky-100 text-sky-800' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    +{opt.deltaManYen.toFixed(2)}万
                  </span>
                </div>

                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full ${active ? 'bg-sky-500' : 'bg-slate-400'}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  {active && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                      <ArrowDownRight className="h-3 w-3" />
                      外すと年間 約{(opt.deltaManYen * 12).toFixed(1)}万円の節約
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Side-by-side Area Comparison */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-teal-600" />
              <h3 className="text-base font-extrabold text-slate-900">
                気になるエリア横並び比較（最大3エリア）
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              下のチップから比較したいエリアを自由に切り替えられます。
            </p>
          </div>
        </div>

        {/* Area selector chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {results.map((r) => {
            const isPinned = pinnedAreaIds.includes(r.area.id);
            return (
              <button
                key={r.area.id}
                type="button"
                onClick={() => onTogglePin(r.area.id)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  isPinned
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {r.area.name}
                {isPinned && <X className="h-3 w-3" />}
              </button>
            );
          })}
        </div>

        {/* Comparison Table */}
        {pinnedResults.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
            上のエリアボタンから比較したいエリアを選択してください（最大3件）。
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="w-36 p-3 font-bold text-slate-600">比較項目</th>
                  {pinnedResults.map((r) => (
                    <th key={r.area.id} className="p-3 font-extrabold text-slate-900">
                      <div className="text-sm">{r.area.name}</div>
                      <div className="text-[10px] font-medium text-slate-500">{r.area.subLabel}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-semibold text-slate-600">住まい種別</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="p-3">
                      {r.area.housingKind === 'official_dorm' ? (
                        <span className="inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-800">
                          慶應公式寮
                        </span>
                      ) : r.area.housingKind === 'recommended_dorm' ? (
                        <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                          慶應推薦寮
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                          一般賃貸
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">月額住居費 / 寮費</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="tabular-nums p-3 text-base font-extrabold text-sky-700">
                      {r.estimatedRent.toFixed(1)}万円
                      <div className="text-[10px] font-normal text-slate-400">
                        {r.isDorm
                          ? r.area.dormMeta?.hasMealPlanOption && filters.dormMealPlan === 'with_meal'
                            ? '管理費・朝夕2食込'
                            : '管理費込み'
                          : `(${r.minRent.toFixed(1)}〜${r.maxRent.toFixed(1)}万)`}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr className="bg-amber-50/30">
                  <td className="p-3 font-semibold text-slate-600">通学定期代（月額）</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="tabular-nums p-3 font-bold text-amber-800">
                      {r.monthlyCommuteCost === 0 ? '0円（自転車/徒歩）' : `+${r.monthlyCommuteCost.toFixed(2)}万円`}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/50">
                  <td className="p-3 font-bold text-slate-800">実質月額（家賃＋定期）</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="tabular-nums p-3 text-base font-extrabold text-slate-900">
                      {r.effectiveMonthlyCost.toFixed(1)}万円
                      <div className="text-[10px] font-medium text-slate-500">
                        年間 約{(r.effectiveMonthlyCost * 12).toFixed(0)}万円
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">初期費用目安</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="tabular-nums p-3 font-bold text-slate-700">
                      約{r.initialCostEstimate.toFixed(0)}万円
                      <div className="text-[10px] font-normal text-slate-400">
                        {r.isDorm ? '家具家電付き（敷礼不要）' : '別途 家具家電約15万円'}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">設備・食事の特徴</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="p-3 text-slate-700">
                      {r.isDorm && r.area.dormMeta ? (
                        <div className="space-y-0.5 text-[11px]">
                          <div className="font-semibold text-violet-900">{r.area.dormMeta.bathToiletType}</div>
                          <div className="text-slate-500">{r.area.dormMeta.mealNote}</div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500">
                          指定条件（{LAYOUT_CONFIG[filters.layout].label}
                          {filters.amenities.bathToiletSeparate ? '・バストイレ別' : ''}
                          {filters.amenities.kitchen2Burner ? '・2口キッチン' : ''}）で算出
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">SFC通学アクセス</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="p-3 text-slate-700">
                      <div className="font-bold text-slate-900">{r.activeCommuteLabel}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        距離 {r.area.distanceToSfcKm}km / 坂道Lv.{r.area.hillLevel}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">買い物 / 飲食 / 都心</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="tabular-nums p-3 text-slate-700">
                      買 {r.area.scores.shopping}.0 / 飲 {r.area.scores.dining}.0 / 都心{' '}
                      {r.area.scores.cityAccess}.0
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-600">SFC生アドバイス</td>
                  {pinnedResults.map((r) => (
                    <td key={r.area.id} className="p-3 leading-relaxed text-slate-600">
                      {r.area.sfcTip}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
