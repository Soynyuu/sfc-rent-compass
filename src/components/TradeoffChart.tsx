import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { ComputedAreaResult, FilterState } from '../types/housing';

interface TradeoffChartProps {
  results: ComputedAreaResult[];
  filters: FilterState;
  selectedAreaId: string;
  onSelectArea: (areaId: string) => void;
}

const CATEGORY_COLORS: Record<ComputedAreaResult['area']['category'], string> = {
  campus_bike: '#10b981', // emerald
  bus_hub: '#0284c7', // sky
  train_commute: '#64748b', // slate
  dorm: '#7c3aed', // violet
};

const CATEGORY_LABELS: Record<ComputedAreaResult['area']['category'], string> = {
  campus_bike: '自転車・徒歩圏',
  bus_hub: 'バス直通ハブ',
  train_commute: '電車＋バス通学',
  dorm: 'SFC公式寮・推薦寮',
};

interface ScatterPoint {
  id: string;
  name: string;
  commute: number;
  cost: number;
  rent: number;
  transit: number;
  category: ComputedAreaResult['area']['category'];
  isMatch: boolean;
  commuteLabel: string;
}

export function TradeoffChart({
  results,
  filters,
  selectedAreaId,
  onSelectArea,
}: TradeoffChartProps) {
  const scatterData: ScatterPoint[] = results.map((r) => ({
    id: r.area.id,
    name: r.area.name,
    commute: r.activeCommuteMinutes,
    cost: r.displayCost,
    rent: r.estimatedRent,
    transit: r.monthlyCommuteCost,
    category: r.area.category,
    isMatch: r.isRecommendedMatch,
    commuteLabel: r.activeCommuteLabel,
  }));

  const barData = [...results]
    .sort((a, b) => a.effectiveMonthlyCost - b.effectiveMonthlyCost)
    .map((r) => ({
      id: r.area.id,
      name: r.area.name,
      家賃相場: r.estimatedRent,
      通学定期代: r.monthlyCommuteCost,
      total: r.effectiveMonthlyCost,
      isMatch: r.isRecommendedMatch,
    }));

  const costLabel = filters.includeCommuteCost ? '実質月額（家賃＋定期代）' : '推定家賃相場';

  return (
    <div className="space-y-5">
      {/* Scatter Plot: Commute vs Cost */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              通学時間 × {costLabel} トレードオフ分析
            </h3>
            <p className="text-xs text-slate-500">
              左下にあるほど「近くて安い」優秀なエリア。点をクリックすると詳細を確認できます。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            {(Object.keys(CATEGORY_COLORS) as ComputedAreaResult['area']['category'][]).map((cat) => (
              <span key={cat} className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
                {CATEGORY_LABELS[cat]}
              </span>
            ))}
          </div>
        </div>

        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 18, right: 28, bottom: 20, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="commute"
                name="通学時間"
                unit="分"
                domain={[0, 45]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                label={{
                  value: 'SFCまでの所要時間（分）',
                  position: 'insideBottom',
                  offset: -10,
                  style: { fontSize: 11, fill: '#475569', fontWeight: 600 },
                }}
              />
              <YAxis
                type="number"
                dataKey="cost"
                name={costLabel}
                unit="万"
                domain={[4, 'auto']}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <ZAxis range={[120, 120]} />
              <ReferenceLine
                y={filters.maxBudgetManYen}
                stroke="#f43f5e"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                label={{
                  value: `予算上限 ${filters.maxBudgetManYen.toFixed(1)}万`,
                  position: 'insideTopRight',
                  fill: '#e11d48',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
              <ReferenceLine
                x={
                  filters.commuteMode === 'bike'
                    ? filters.maxBikeMinutes
                    : filters.maxCommuteMinutes
                }
                stroke="#0d9488"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                label={{
                  value: `通学上限 ${
                    filters.commuteMode === 'bike'
                      ? filters.maxBikeMinutes
                      : filters.maxCommuteMinutes
                  }分`,
                  position: 'insideTopLeft',
                  fill: '#0f766e',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0].payload as ScatterPoint;
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur">
                      <div className="font-extrabold text-slate-900">{p.name}</div>
                      <div className="mt-1 space-y-0.5 text-slate-600">
                        <div>通学：{p.commuteLabel}</div>
                        <div className="tabular-nums font-semibold text-sky-700">
                          推定家賃：{p.rent.toFixed(1)}万円
                        </div>
                        <div className="tabular-nums text-amber-700">
                          定期代目安：{p.transit === 0 ? '0円' : `+${p.transit.toFixed(2)}万円`}
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Scatter
                data={scatterData}
                onClick={(entry) => {
                  const payload = entry?.payload as ScatterPoint | undefined;
                  if (payload?.id) {
                    onSelectArea(payload.id);
                  }
                }}
                className="cursor-pointer"
              >
                {scatterData.map((entry) => {
                  const isSelected = entry.id === selectedAreaId;
                  return (
                    <Cell
                      key={entry.id}
                      fill={CATEGORY_COLORS[entry.category]}
                      fillOpacity={entry.isMatch || isSelected ? 0.92 : 0.35}
                      stroke={isSelected ? '#0f172a' : '#ffffff'}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                  );
                })}
                <LabelList
                  dataKey="name"
                  position="top"
                  offset={8}
                  style={{ fontSize: 10, fontWeight: 700, fill: '#334155' }}
                />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stacked Bar Chart: Rent + Transit Pass */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-extrabold text-slate-900">
            家賃 ＋ 通学定期代（実質月額）のエリア別比較
          </h3>
          <p className="text-xs text-slate-500">
            SFCはバス・電車定期代が毎月かかるため、交通費込みで見ると自転車圏内や隣駅のコスパが際立ちます。
          </p>
        </div>

        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              layout="vertical"
              margin={{ top: 5, right: 32, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis
                type="number"
                unit="万"
                domain={[0, 'auto']}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={105}
                tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}
              />
              <Tooltip
                formatter={(value, name) => [`${Number(value).toFixed(2)}万円`, name]}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                x={filters.maxBudgetManYen}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Bar
                dataKey="家賃相場"
                stackId="a"
                fill="#0284c7"
                radius={[0, 0, 0, 0]}
                onClick={(entry) => {
                  const id = (entry?.payload as { id?: string } | undefined)?.id;
                  if (id) onSelectArea(id);
                }}
                className="cursor-pointer"
              />
              <Bar
                dataKey="通学定期代"
                stackId="a"
                fill="#f59e0b"
                radius={[0, 6, 6, 0]}
                onClick={(entry) => {
                  const id = (entry?.payload as { id?: string } | undefined)?.id;
                  if (id) onSelectArea(id);
                }}
                className="cursor-pointer"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
