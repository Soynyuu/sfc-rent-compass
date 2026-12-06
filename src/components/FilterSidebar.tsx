import {
  Bath,
  Bike,
  Building2,
  Bus,
  ChefHat,
  Clock,
  Home,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  AMENITY_OPTIONS,
  BUILDING_AGE_CONFIG,
  FILTER_PRESETS,
  LAYOUT_CONFIG,
  STATION_WALK_CONFIG,
} from '../data/sfcAreas';
import type {
  AmenityKey,
  BuildingAge,
  CommuteMode,
  FilterState,
  LayoutType,
  StationWalk,
} from '../types/housing';
import { bikeMinutesToRadiusMeters } from '../utils/rentCalculator';

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  activePresetId: string | null;
  onApplyPreset: (presetId: string) => void;
}

const COMMUTE_MODES: { id: CommuteMode; label: string; sub: string; icon: typeof Bike }[] = [
  { id: 'all', label: 'すべて', sub: '全エリア比較', icon: Home },
  { id: 'bike', label: '自転車圏内', sub: '定期代0円', icon: Bike },
  { id: 'bus_direct', label: 'バス1本', sub: '乗換なし', icon: Bus },
  { id: 'train_ok', label: '電車OK', sub: '駅チカ重視', icon: TrainFront },
];

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  activePresetId,
  onApplyPreset,
}: FilterSidebarProps) {
  const toggleAmenity = (key: AmenityKey) => {
    onChange({
      ...filters,
      amenities: {
        ...filters.amenities,
        [key]: !filters.amenities[key],
      },
    });
  };

  const bikeRadiusKm = (bikeMinutesToRadiusMeters(filters.maxBikeMinutes, filters.useEBike) / 1000).toFixed(1);

  return (
    <aside className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:p-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">希望条件シミュレーター</h2>
          <p className="text-xs text-slate-500">条件を変えると全エリアの相場が即座に更新</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          title="条件を初期状態に戻す"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          リセット
        </button>
      </div>

      {/* Quick Presets */}
      <section>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Sparkles className="h-3.5 w-3.5 text-sky-600" />
          <span>SFC生タイプ別プリセット</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FILTER_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`rounded-xl border p-2 text-left transition ${
                  isActive
                    ? 'border-sky-500 bg-sky-50/80 ring-1 ring-sky-500/30'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-100/70'
                }`}
              >
                <span
                  className={`inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    isActive ? 'bg-sky-600 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {preset.badge}
                </span>
                <div className="mt-1 text-xs font-bold leading-tight text-slate-800">{preset.name}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Commute Mode */}
      <section className="space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Bike className="h-3.5 w-3.5 text-teal-600" />
          <span>通学スタイル</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {COMMUTE_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = filters.commuteMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChange({ ...filters, commuteMode: mode.id })}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-teal-600 bg-teal-50/80 text-teal-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">{mode.label}</div>
                  <div className="text-[10px] text-slate-500">{mode.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bike range slider (always visible so user can preview bike circle on map!) */}
        <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-teal-900">自転車通学の許容範囲</span>
            <span className="tabular-nums font-bold text-teal-700">
              {filters.maxBikeMinutes}分以内（約{bikeRadiusKm}km）
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={35}
            step={1}
            value={filters.maxBikeMinutes}
            onChange={(e) => onChange({ ...filters, maxBikeMinutes: Number(e.target.value) })}
            className="mt-2 h-1.5 w-full cursor-pointer rounded-lg bg-teal-200"
          />
          <div className="mt-1 flex justify-between text-[10px] text-teal-700/70">
            <span>5分 (徒歩圏)</span>
            <span>15分 (ライフタウン)</span>
            <span>25分 (湘南台)</span>
            <span>35分</span>
          </div>

          <label className="mt-2.5 flex cursor-pointer items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5 text-xs border border-teal-100">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              電動アシスト自転車を使う
            </span>
            <input
              type="checkbox"
              checked={filters.useEBike}
              onChange={(e) => onChange({ ...filters, useEBike: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
          </label>
          <p className="mt-1 text-[10px] leading-relaxed text-teal-800/80">
            地図上の点線リングが自転車圏内です。SFCは高台のため電動アシストだと行動範囲が大きく広がります。
          </p>
        </div>

        {/* Max Transit Commute Time */}
        {filters.commuteMode !== 'bike' && (
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1 font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                通学時間の上限（ドアツードア）
              </span>
              <span className="tabular-nums font-bold text-sky-700">{filters.maxCommuteMinutes}分以内</span>
            </div>
            <input
              type="range"
              min={15}
              max={50}
              step={5}
              value={filters.maxCommuteMinutes}
              onChange={(e) => onChange({ ...filters, maxCommuteMinutes: Number(e.target.value) })}
              className="mt-1.5 h-1.5 w-full cursor-pointer rounded-lg bg-slate-200"
            />
            <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
              <span>15分</span>
              <span>30分</span>
              <span>45分+</span>
            </div>
          </div>
        )}
      </section>

      {/* Budget & Transit Cost Toggle */}
      <section className="space-y-3 border-t border-slate-100 pt-4">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Wallet className="h-3.5 w-3.5 text-sky-600" />
              月額予算の上限
            </span>
            <span className="tabular-nums text-sm font-extrabold text-sky-700">
              {filters.maxBudgetManYen.toFixed(1)}万円
            </span>
          </div>
          <input
            type="range"
            min={4.5}
            max={13.5}
            step={0.1}
            value={filters.maxBudgetManYen}
            onChange={(e) => onChange({ ...filters, maxBudgetManYen: Number(e.target.value) })}
            className="mt-1.5 h-1.5 w-full cursor-pointer rounded-lg bg-slate-200"
          />
          <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
            <span>4.5万</span>
            <span>7.5万</span>
            <span>10.5万</span>
            <span>13.5万</span>
          </div>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-2.5">
          <div>
            <div className="text-xs font-bold text-amber-950">交通費込みの「実質月額」で比較</div>
            <div className="text-[10px] leading-snug text-amber-800/80">
              バス・電車定期代（月0.5〜1.3万円）を家賃に上乗せしてリアルな負担額を表示
            </div>
          </div>
          <input
            type="checkbox"
            checked={filters.includeCommuteCost}
            onChange={(e) => onChange({ ...filters, includeCommuteCost: e.target.checked })}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-300 text-amber-600"
          />
        </label>

        {/* SFC Dorms & Recommended Dorms */}
        <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-3 space-y-2.5">
          <label className="flex cursor-pointer items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
              <div>
                <div className="text-xs font-bold text-violet-950">SFC公式寮・推薦寮を比較に含める</div>
                <div className="text-[10px] leading-snug text-violet-800/80">
                  湘南藤沢国際学生寮・ドーミー（湘南台/湘南藤沢）を地図・グラフ・比較表に表示
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={filters.showDorms}
              onChange={(e) => onChange({ ...filters, showDorms: e.target.checked })}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-violet-300 text-violet-600"
            />
          </label>

          {filters.showDorms && (
            <div className="border-t border-violet-200/60 pt-2">
              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-violet-900">
                <Utensils className="h-3 w-3 text-violet-600" />
                推薦寮（ドーミー）の食事プラン
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, dormMealPlan: 'without_meal' })}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                    filters.dormMealPlan === 'without_meal'
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-violet-200 bg-white text-violet-800 hover:bg-violet-50'
                  }`}
                >
                  食事別（住居費）
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, dormMealPlan: 'with_meal' })}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                    filters.dormMealPlan === 'with_meal'
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-violet-200 bg-white text-violet-800 hover:bg-violet-50'
                  }`}
                >
                  朝夕2食付き (+約2.2万)
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Layout */}
      <section className="space-y-2 border-t border-slate-100 pt-4">
        <div className="text-xs font-semibold text-slate-700">間取り</div>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(LAYOUT_CONFIG) as LayoutType[]).map((key) => {
            const cfg = LAYOUT_CONFIG[key];
            const active = filters.layout === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ ...filters, layout: key })}
                className={`rounded-xl border px-2 py-2 text-center transition ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">{cfg.label}</div>
                <div
                  className={`tabular-nums text-[10px] ${
                    active ? 'text-sky-100' : 'text-slate-400'
                  }`}
                >
                  {cfg.deltaManYen === 0
                    ? '基準'
                    : cfg.deltaManYen > 0
                      ? `+${cfg.deltaManYen.toFixed(1)}万~`
                      : `${cfg.deltaManYen.toFixed(2)}万`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Amenities (Bath, Kitchen, Security, etc.) */}
      <section className="space-y-2.5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Bath className="h-3.5 w-3.5 text-sky-600" />
            <span>こだわり条件（風呂・キッチン・設備）</span>
          </span>
        </div>
        <div className="space-y-1.5">
          {AMENITY_OPTIONS.map((opt) => {
            const checked = filters.amenities[opt.key];
            const CategoryIcon =
              opt.category === 'bath'
                ? Bath
                : opt.category === 'kitchen'
                  ? ChefHat
                  : opt.category === 'security'
                    ? ShieldCheck
                    : Home;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleAmenity(opt.key)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                  checked
                    ? 'border-sky-500 bg-sky-50/70 text-slate-900'
                    : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
                title={opt.description}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      checked ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CategoryIcon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{opt.label}</div>
                    {opt.savingNote && (
                      <div className="text-[10px] font-medium text-emerald-600">{opt.savingNote}</div>
                    )}
                  </div>
                </div>
                <span
                  className={`tabular-nums shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                    checked ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  +{opt.deltaManYen.toFixed(2)}万
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Building Age & Station Walk */}
      <section className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">築年数</label>
          <select
            value={filters.buildingAge}
            onChange={(e) => onChange({ ...filters, buildingAge: e.target.value as BuildingAge })}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {(Object.keys(BUILDING_AGE_CONFIG) as BuildingAge[]).map((key) => (
              <option key={key} value={key}>
                {BUILDING_AGE_CONFIG[key].label}
                {BUILDING_AGE_CONFIG[key].deltaManYen > 0
                  ? ` (+${BUILDING_AGE_CONFIG[key].deltaManYen.toFixed(1)}万)`
                  : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">駅徒歩（駅エリア）</label>
          <select
            value={filters.stationWalk}
            onChange={(e) => onChange({ ...filters, stationWalk: e.target.value as StationWalk })}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
          >
            {(Object.keys(STATION_WALK_CONFIG) as StationWalk[]).map((key) => (
              <option key={key} value={key}>
                {STATION_WALK_CONFIG[key].label}
                {STATION_WALK_CONFIG[key].deltaManYen > 0
                  ? ` (+${STATION_WALK_CONFIG[key].deltaManYen.toFixed(2)}万)`
                  : ''}
              </option>
            ))}
          </select>
        </div>
      </section>
    </aside>
  );
}
