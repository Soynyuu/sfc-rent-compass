import {
  ArrowUpDown,
  BarChart3,
  Bike,
  Building2,
  Bus,
  Compass,
  Map as MapIcon,
  Scale,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AreaDetailDrawer } from './components/AreaDetailDrawer';
import { CompareAndImpact } from './components/CompareAndImpact';
import { FilterSidebar } from './components/FilterSidebar';
import { RentMap } from './components/RentMap';
import { TradeoffChart } from './components/TradeoffChart';
import {
  AMENITY_OPTIONS,
  BUILDING_AGE_CONFIG,
  DEFAULT_FILTERS,
  FILTER_PRESETS,
  LAYOUT_CONFIG,
  SFC_AREAS,
  STATION_WALK_CONFIG,
} from './data/sfcAreas';
import { SFC_DORMS } from './data/sfcDorms';
import type { FilterState, SortKey, ViewTab } from './types/housing';
import { computeAreaResult, getRentColor, sortResults } from './utils/rentCalculator';

export function App() {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string>('shonandai');
  const [pinnedAreaIds, setPinnedAreaIds] = useState<string[]>([
    'shonandai',
    'dorm-sfc-international',
    'dorm-shonan-fujisawa',
  ]);
  const [activeTab, setActiveTab] = useState<ViewTab>('map');
  const [sortKey, setSortKey] = useState<SortKey>('recommended');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeItems = useMemo(
    () => (filters.showDorms ? [...SFC_AREAS, ...SFC_DORMS] : SFC_AREAS),
    [filters.showDorms]
  );

  const computedResults = useMemo(
    () => activeItems.map((area) => computeAreaResult(area, filters)),
    [activeItems, filters]
  );

  const sortedResults = useMemo(
    () => sortResults(computedResults, sortKey),
    [computedResults, sortKey]
  );

  const selectedResult = useMemo(
    () => computedResults.find((r) => r.area.id === selectedAreaId) ?? computedResults[0],
    [computedResults, selectedAreaId]
  );

  // KPI metrics
  const matchedResults = useMemo(
    () => computedResults.filter((r) => r.isRecommendedMatch),
    [computedResults]
  );

  const cheapestMatch = useMemo(() => {
    const pool = matchedResults.length > 0 ? matchedResults : computedResults;
    return [...pool].sort((a, b) => a.displayCost - b.displayCost)[0];
  }, [matchedResults, computedResults]);

  const avgCost = useMemo(() => {
    const pool = matchedResults.length > 0 ? matchedResults : computedResults;
    const sum = pool.reduce((acc, r) => acc + r.displayCost, 0);
    return sum / pool.length;
  }, [matchedResults, computedResults]);

  const conditionDelta = useMemo(() => {
    const amenitySum = AMENITY_OPTIONS.reduce(
      (sum, opt) => (filters.amenities[opt.key] ? sum + opt.deltaManYen : sum),
      0
    );
    return (
      LAYOUT_CONFIG[filters.layout].deltaManYen +
      BUILDING_AGE_CONFIG[filters.buildingAge].deltaManYen +
      STATION_WALK_CONFIG[filters.stationWalk].deltaManYen +
      amenitySum
    );
  }, [filters]);

  const handleFiltersChange = (next: FilterState) => {
    setFilters(next);
    setActivePresetId(null);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = FILTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setFilters({
      ...DEFAULT_FILTERS,
      ...preset.patch,
      amenities: {
        ...DEFAULT_FILTERS.amenities,
        ...(preset.patch.amenities ?? {}),
      },
    });
    setActivePresetId(presetId);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setActivePresetId(null);
  };

  const handleTogglePin = (areaId: string) => {
    setPinnedAreaIds((prev) => {
      if (prev.includes(areaId)) {
        return prev.filter((id) => id !== areaId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), areaId];
      }
      return [...prev, areaId];
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  SFC Rent Compass
                </h1>
                <span className="hidden rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 border border-sky-200 sm:inline-block">
                  慶應SFC 一人暮らし家賃マップ
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                条件・自転車圏内・電車通学から、SFC周辺のリアルな家賃相場をひと目で比較
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 lg:hidden"
          >
            {mobileFilterOpen ? <X className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />}
            条件フィルタ
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-5 lg:px-6">
        {/* KPI Summary Row */}
        <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500">条件にマッチするエリア</div>
            <div className="tabular-nums mt-1 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-sky-700">{matchedResults.length}</span>
              <span className="text-xs font-semibold text-slate-400">
                / {activeItems.length} {filters.showDorms ? '候補（寮含む）' : 'エリア'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500">
              {matchedResults.length > 0 ? '条件内で最安のエリア' : '全エリア中最安'}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-1">
              <span className="truncate text-sm font-extrabold text-slate-900">
                {cheapestMatch.area.name}
              </span>
              <span className="tabular-nums shrink-0 text-lg font-extrabold text-emerald-600">
                {cheapestMatch.displayCost.toFixed(1)}万
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500">
              {filters.includeCommuteCost ? '実質月額の平均' : '推定家賃の平均'}
            </div>
            <div className="tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
              {avgCost.toFixed(1)}
              <span className="ml-0.5 text-xs font-semibold text-slate-500">万円</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-slate-500">こだわり条件の加算額</div>
            <div className="tabular-nums mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-amber-600">
                {conditionDelta >= 0 ? '+' : ''}
                {conditionDelta.toFixed(2)}
              </span>
              <span className="text-xs font-semibold text-slate-500">万円</span>
            </div>
          </div>
        </section>

        {/* Main 2-Column Layout */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* Left Sidebar (Filters) */}
          <div
            className={`${
              mobileFilterOpen ? 'block' : 'hidden'
            } w-full shrink-0 lg:sticky lg:top-20 lg:block lg:w-[340px] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1`}
          >
            <FilterSidebar
              filters={filters}
              onChange={handleFiltersChange}
              onReset={handleReset}
              activePresetId={activePresetId}
              onApplyPreset={handleApplyPreset}
            />
          </div>

          {/* Right Main Content */}
          <div className="min-w-0 flex-1 space-y-5">
            {/* View Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs">
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'map'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  マップ ＆ エリア一覧
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('charts')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'charts'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  トレードオフ分析
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('compare')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeTab === 'compare'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Scale className="h-3.5 w-3.5" />
                  エリア比較 ＆ 条件内訳
                  {pinnedAreaIds.length > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                        activeTab === 'compare'
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {pinnedAreaIds.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'map' && (
                <div className="flex items-center gap-1.5 px-2 text-xs">
                  <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={sortKey}
                    onChange={(e) => setSortKey(e.target.value as SortKey)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="recommended">おすすめ順</option>
                    <option value="rent">家賃が安い順</option>
                    <option value="effectiveRent">実質月額（交通費込）が安い順</option>
                    <option value="commute">通学時間が短い順</option>
                  </select>
                </div>
              )}
            </div>

            {/* Tab 1: Map & Area Grid + Detail */}
            {activeTab === 'map' && (
              <>
                <RentMap
                  results={computedResults}
                  filters={filters}
                  selectedAreaId={selectedAreaId}
                  onSelectArea={setSelectedAreaId}
                />

                {/* Selected Area Detail */}
                <AreaDetailDrawer
                  result={selectedResult}
                  filters={filters}
                  isPinned={pinnedAreaIds.includes(selectedResult.area.id)}
                  onTogglePin={handleTogglePin}
                />

                {/* All Areas Compact Ranking Grid */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      全{activeItems.length}候補 相場一覧（{filters.showDorms ? '一般賃貸＋SFC公式寮・推薦寮' : '一般賃貸'}）
                    </h2>
                    <span className="text-[11px] text-slate-500">
                      {filters.includeCommuteCost ? '※交通費込み実質月額' : '※推定家賃 / 寮費（月額）'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                    {sortedResults.map((item) => {
                      const isSelected = item.area.id === selectedAreaId;
                      const color = getRentColor(
                        item.displayCost,
                        !item.isRecommendedMatch,
                        item.area.housingKind
                      );
                      const CategoryIcon =
                        item.area.category === 'dorm'
                          ? Building2
                          : item.area.category === 'campus_bike'
                            ? Bike
                            : item.area.category === 'bus_hub'
                              ? Bus
                              : TrainFront;

                      return (
                        <button
                          key={item.area.id}
                          type="button"
                          onClick={() => setSelectedAreaId(item.area.id)}
                          className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                            isSelected
                              ? 'border-sky-600 bg-sky-50/50 ring-2 ring-sky-500/20'
                              : item.isRecommendedMatch
                                ? item.isDorm
                                  ? 'border-violet-200 bg-violet-50/20 hover:border-violet-400 hover:shadow-xs'
                                  : 'border-slate-200 bg-white hover:border-sky-300 hover:shadow-xs'
                                : 'border-slate-200/70 bg-slate-50/70 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <CategoryIcon
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    item.isDorm ? 'text-violet-600' : 'text-slate-400'
                                  }`}
                                />
                                <span className="truncate text-sm font-extrabold text-slate-900">
                                  {item.area.name}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                {item.activeCommuteLabel}
                              </div>
                            </div>

                            <div className="text-right">
                              <div
                                className="tabular-nums text-lg font-extrabold leading-none"
                                style={{ color: color.text }}
                              >
                                {item.displayCost.toFixed(1)}
                                <span className="text-[10px] font-bold">万</span>
                              </div>
                              {item.monthlyCommuteCost > 0 && !filters.includeCommuteCost && (
                                <div className="tabular-nums mt-0.5 text-[10px] text-amber-700">
                                  定期+{item.monthlyCommuteCost.toFixed(2)}万
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
                            <div className="flex flex-wrap gap-1">
                              {item.area.tags.slice(0, 2).map((tag) => (
                                <span
                                  key={tag}
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.isDorm
                                      ? 'bg-violet-100/80 text-violet-800'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                            {item.isRecommendedMatch && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600">
                                <Sparkles className="h-3 w-3" />
                                おすすめ度 {item.recommendedScore}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {/* Tab 2: Charts */}
            {activeTab === 'charts' && (
              <>
                <TradeoffChart
                  results={computedResults}
                  filters={filters}
                  selectedAreaId={selectedAreaId}
                  onSelectArea={setSelectedAreaId}
                />
                <AreaDetailDrawer
                  result={selectedResult}
                  filters={filters}
                  isPinned={pinnedAreaIds.includes(selectedResult.area.id)}
                  onTogglePin={handleTogglePin}
                />
              </>
            )}

            {/* Tab 3: Compare & Condition Impact */}
            {activeTab === 'compare' && (
              <CompareAndImpact
                results={computedResults}
                filters={filters}
                pinnedAreaIds={pinnedAreaIds}
                onTogglePin={handleTogglePin}
                onChangeFilters={handleFiltersChange}
              />
            )}
          </div>
        </div>

        {/* Footer Note */}
        <footer className="mt-8 border-t border-slate-200/80 pt-4 pb-8 text-[11px] leading-relaxed text-slate-500">
          <p>
            ※ 表示される家賃相場は、2025〜2026年のSFC周辺（藤沢市・横浜市泉区・茅ヶ崎市）の賃貸市場データおよび設備別相場差をもとに算出したシミュレーション値です。実際の募集物件は管理費・共益費・物件ごとの状態・繁忙期（2〜3月）の需給により変動します。
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;
