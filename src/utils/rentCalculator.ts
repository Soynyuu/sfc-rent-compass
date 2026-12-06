import {
  AMENITY_OPTIONS,
  BUILDING_AGE_CONFIG,
  LAYOUT_CONFIG,
  STATION_WALK_CONFIG,
} from '../data/sfcAreas';
import type {
  AreaData,
  ComputedAreaResult,
  CostBreakdownItem,
  FilterState,
  SortKey,
} from '../types/housing';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getEffectiveBikeMinutes(area: AreaData, useEBike: boolean): number {
  return useEBike ? area.eBikeMinutes : area.bikeMinutes;
}

/**
 * 自転車の所要時間から地図上に表示する半径(m)を概算
 * 通常自転車: 実走約11km/h（坂・信号込み）→ 直線距離換算 約155m/分
 * 電動アシスト: 実走約14.5km/h → 直線距離換算 約210m/分
 */
export function bikeMinutesToRadiusMeters(minutes: number, useEBike: boolean): number {
  const metersPerMin = useEBike ? 210 : 155;
  return Math.round(minutes * metersPerMin);
}

export function computeAreaResult(area: AreaData, filters: FilterState): ComputedAreaResult {
  const breakdown: CostBreakdownItem[] = [
    { label: 'エリア基本相場 (1K)', amount: area.baseRent1K, type: 'base' },
  ];

  // 間取り補正（駅近の高価格帯ほど1DK/1LDKのプレミアムが少し大きい）
  const layoutBaseDelta = LAYOUT_CONFIG[filters.layout].deltaManYen;
  const areaPriceFactor = area.baseRent1K / 5.8;
  const layoutDelta =
    filters.layout === '1DK_1LDK'
      ? round2(layoutBaseDelta * (0.85 + 0.15 * areaPriceFactor))
      : layoutBaseDelta;

  if (layoutDelta !== 0) {
    breakdown.push({
      label: `間取り (${LAYOUT_CONFIG[filters.layout].label})`,
      amount: layoutDelta,
      type: 'layout',
    });
  }

  // 設備加算
  let amenityTotal = 0;
  for (const option of AMENITY_OPTIONS) {
    if (filters.amenities[option.key]) {
      // 郊外・キャンパス周辺は設備プレミアムが少し控えめ（0.9倍）
      const factor = area.category === 'campus_bike' ? 0.9 : 1.0;
      const delta = round2(option.deltaManYen * factor);
      amenityTotal += delta;
      breakdown.push({
        label: option.shortLabel,
        amount: delta,
        type: 'amenity',
      });
    }
  }

  // 築年数補正
  const ageDelta = BUILDING_AGE_CONFIG[filters.buildingAge].deltaManYen;
  if (ageDelta !== 0) {
    breakdown.push({
      label: `築年数 (${BUILDING_AGE_CONFIG[filters.buildingAge].label})`,
      amount: ageDelta,
      type: 'age',
    });
  }

  // 駅徒歩補正（駅なしエリアには適用しない）
  const walkDelta = area.isTrainArea ? STATION_WALK_CONFIG[filters.stationWalk].deltaManYen : 0;
  if (walkDelta !== 0) {
    breakdown.push({
      label: `駅徒歩 (${STATION_WALK_CONFIG[filters.stationWalk].label})`,
      amount: walkDelta,
      type: 'walk',
    });
  }

  const estimatedRent = round2(Math.max(3.6, area.baseRent1K + layoutDelta + amenityTotal + ageDelta + walkDelta));
  const minRent = round2(Math.max(3.2, estimatedRent - area.rentSpread));
  const maxRent = round2(estimatedRent + area.rentSpread);

  const bikeMin = getEffectiveBikeMinutes(area, filters.useEBike);
  const isWithinBikeRange = bikeMin <= filters.maxBikeMinutes;

  // 通学モードに応じた所要時間と交通費の決定
  let activeCommuteMinutes: number;
  let activeCommuteLabel: string;
  let monthlyCommuteCost: number;
  let matchesCommuteMode = true;

  if (filters.commuteMode === 'bike') {
    activeCommuteMinutes = bikeMin;
    activeCommuteLabel = `${filters.useEBike ? '電動自転車' : '自転車'} ${bikeMin}分`;
    monthlyCommuteCost = 0;
    matchesCommuteMode = isWithinBikeRange;
  } else if (filters.commuteMode === 'bus_direct') {
    matchesCommuteMode = area.hasDirectBus;
    if (area.category === 'campus_bike' && isWithinBikeRange) {
      activeCommuteMinutes = Math.min(bikeMin, area.transitMinutes);
      activeCommuteLabel = `自転車 ${bikeMin}分 / バス ${area.transitMinutes}分`;
      monthlyCommuteCost = 0;
    } else {
      activeCommuteMinutes = area.transitMinutes;
      activeCommuteLabel = `直通バス 約${area.transitMinutes}分`;
      monthlyCommuteCost = area.monthlyTransitPassManYen;
    }
  } else if (filters.commuteMode === 'train_ok') {
    matchesCommuteMode = area.isTrainArea;
    activeCommuteMinutes = area.transitMinutes;
    activeCommuteLabel = area.hasDirectBus
      ? `バス直通 約${area.transitMinutes}分`
      : `電車＋バス 約${area.transitMinutes}分`;
    monthlyCommuteCost = area.monthlyTransitPassManYen;
  } else {
    // 'all': 自転車圏内かつキャンパス近隣なら自転車優先、そうでなければ公共交通
    if (area.category === 'campus_bike') {
      activeCommuteMinutes = bikeMin;
      activeCommuteLabel = `${filters.useEBike ? '電動自転車' : '自転車'} ${bikeMin}分`;
      monthlyCommuteCost = 0;
    } else {
      activeCommuteMinutes = area.transitMinutes;
      activeCommuteLabel = area.hasDirectBus
        ? `バス直通 約${area.transitMinutes}分`
        : `電車＋バス 約${area.transitMinutes}分`;
      monthlyCommuteCost = area.monthlyTransitPassManYen;
    }
  }

  const effectiveMonthlyCost = round2(estimatedRent + monthlyCommuteCost);
  const displayCost = filters.includeCommuteCost ? effectiveMonthlyCost : estimatedRent;

  if (filters.includeCommuteCost && monthlyCommuteCost > 0) {
    breakdown.push({
      label: '通学定期代目安（月額）',
      amount: monthlyCommuteCost,
      type: 'transit',
    });
  }

  // 初期費用目安（敷礼・仲介・前家賃・保証・鍵交換等で家賃約4.5ヶ月分）
  const initialCostEstimate = Math.round(estimatedRent * 4.5 * 10) / 10;

  const isWithinCommuteLimit =
    filters.commuteMode === 'bike'
      ? isWithinBikeRange
      : activeCommuteMinutes <= filters.maxCommuteMinutes;

  const isWithinBudget = displayCost <= filters.maxBudgetManYen;
  const isRecommendedMatch = matchesCommuteMode && isWithinCommuteLimit && isWithinBudget;

  // おすすめスコア（0-100）：予算余裕度 + 通学短さ + 生活利便 + SFC生人気
  const budgetRatio = Math.max(0, Math.min(1, (filters.maxBudgetManYen - displayCost + 1.5) / 3.5));
  const commuteRatio = Math.max(0, Math.min(1, (45 - activeCommuteMinutes) / 38));
  const lifeScore =
    (area.scores.shopping + area.scores.dining + area.scores.sfcCommunity + area.scores.cityAccess) / 20;

  let recommendedScore = Math.round((budgetRatio * 0.42 + commuteRatio * 0.33 + lifeScore * 0.25) * 100);
  if (!matchesCommuteMode) recommendedScore = Math.max(10, recommendedScore - 35);
  if (!isWithinBudget) recommendedScore = Math.max(10, recommendedScore - 20);
  if (!isWithinCommuteLimit) recommendedScore = Math.max(10, recommendedScore - 20);

  return {
    area,
    estimatedRent,
    minRent,
    maxRent,
    monthlyCommuteCost,
    effectiveMonthlyCost,
    displayCost,
    initialCostEstimate,
    activeCommuteMinutes,
    activeCommuteLabel,
    isWithinBikeRange,
    isWithinCommuteLimit,
    isWithinBudget,
    matchesCommuteMode,
    isRecommendedMatch,
    recommendedScore,
    breakdown,
  };
}

export function sortResults(results: ComputedAreaResult[], sortKey: SortKey): ComputedAreaResult[] {
  return [...results].sort((a, b) => {
    // まず条件一致を上に
    if (a.isRecommendedMatch !== b.isRecommendedMatch) {
      return a.isRecommendedMatch ? -1 : 1;
    }
    switch (sortKey) {
      case 'rent':
        return a.estimatedRent - b.estimatedRent;
      case 'effectiveRent':
        return a.effectiveMonthlyCost - b.effectiveMonthlyCost;
      case 'commute':
        return a.activeCommuteMinutes - b.activeCommuteMinutes;
      case 'recommended':
      default:
        return b.recommendedScore - a.recommendedScore;
    }
  });
}

/**
 * 家賃（万円）に応じたヒートマップカラーを返す
 */
export function getRentColor(costManYen: number, isMuted = false): {
  bg: string;
  border: string;
  text: string;
  hex: string;
} {
  if (isMuted) {
    return {
      bg: '#f1f5f9',
      border: '#cbd5e1',
      text: '#64748b',
      hex: '#94a3b8',
    };
  }
  if (costManYen <= 5.8) {
    return { bg: '#ecfdf5', border: '#10b981', text: '#065f46', hex: '#10b981' }; // emerald
  }
  if (costManYen <= 6.8) {
    return { bg: '#f0f9ff', border: '#0284c7', text: '#075985', hex: '#0284c7' }; // sky
  }
  if (costManYen <= 7.8) {
    return { bg: '#fffbeb', border: '#f59e0b', text: '#92400e', hex: '#f59e0b' }; // amber
  }
  return { bg: '#fff1f2', border: '#f43f5e', text: '#9f1239', hex: '#f43f5e' }; // rose
}

export function formatManYen(value: number): string {
  return `${value.toFixed(1)}万円`;
}
