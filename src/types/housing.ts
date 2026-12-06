export type CommuteMode = 'all' | 'bike' | 'bus_direct' | 'train_ok';

export type LayoutType = '1R' | '1K' | '1DK_1LDK';

export type BuildingAge = 'any' | 'under20' | 'under10' | 'under5';

export type StationWalk = 'any' | 'under15' | 'under10' | 'under5';

export type AmenityKey =
  | 'bathToiletSeparate'
  | 'kitchen2Burner'
  | 'independentWashbasin'
  | 'autoLockOr2F'
  | 'indoorLaundry'
  | 'deliveryBox'
  | 'freeInternet';

export type SortKey = 'effectiveRent' | 'rent' | 'commute' | 'recommended';

export type ViewTab = 'map' | 'charts' | 'compare';

export type HousingKind = 'rental' | 'official_dorm' | 'recommended_dorm';

export type DormMealPlan = 'without_meal' | 'with_meal';

export interface AmenityOption {
  key: AmenityKey;
  label: string;
  shortLabel: string;
  category: 'bath' | 'kitchen' | 'security' | 'convenience';
  deltaManYen: number; // 万円単位の相場加算
  description: string;
  savingNote?: string;
}

export interface DormMeta {
  kind: 'official_dorm' | 'recommended_dorm';
  operator: string;
  // 月額寮費・館費（食事別ベース、万円）
  monthlyBaseFeeManYen: number;
  // 管理費（月額換算、万円）
  monthlyManagementFeeManYen: number;
  // 朝夕2食付きプランにした場合の追加月額（万円、選択不可なら0）
  mealPlanDeltaManYen: number;
  hasMealPlanOption: boolean;
  mealNote: string;
  // 水道光熱費・ネットの扱い
  utilitiesNote: string;
  // 初期費用目安（入寮費・保証金等、家具家電付き、万円）
  initialCostManYen: number;
  // 部屋タイプ・設備
  roomSpec: string;
  bathToiletType: string;
  kitchenType: string;
  genderRestriction?: string;
  furnitureIncluded: boolean;
}

export interface AreaData {
  id: string;
  name: string;
  subLabel: string;
  lat: number;
  lng: number;
  housingKind: HousingKind;
  category: 'campus_bike' | 'bus_hub' | 'train_commute' | 'dorm';
  lines: string[];
  // ベース1K家賃（一般賃貸のみ使用。寮の場合は dormMeta を使用）
  baseRent1K: number;
  // エリア固有のばらつき幅（±万円）
  rentSpread: number;
  // SFCまでの直線・実走距離（km）
  distanceToSfcKm: number;
  // 自転車での所要時間（分、通常自転車）
  bikeMinutes: number;
  // 電動アシスト自転車での所要時間（分）
  eBikeMinutes: number;
  // 坂道レベル（1: 平坦〜緩やか, 2: 中程度の上り坂あり, 3: 帰り/行きに長めの坂あり）
  hillLevel: 1 | 2 | 3;
  hillNote: string;
  // 公共交通機関（バス・電車）での通学時間（分、ドアツードア目安）
  transitMinutes: number;
  // バス1本でSFCに行けるか
  hasDirectBus: boolean;
  // 電車を使うエリアか
  isTrainArea: boolean;
  // 主な通学ルート説明
  commuteSummary: string;
  // 公共交通機関を使った場合の月間通学定期代目安（万円）
  monthlyTransitPassManYen: number;
  // 環境スコア（1〜5）
  scores: {
    shopping: number; // スーパー・買い物
    dining: number; // 飲食店・カフェ
    cityAccess: number; // 横浜・都心アクセス
    quietness: number; // 静かさ・治安
    sfcCommunity: number; // SFC生の多さ
  };
  tags: string[];
  pros: string[];
  cons: string[];
  sfcTip: string;
  searchKeyword: string;
  dormMeta?: DormMeta;
}

export interface FilterState {
  commuteMode: CommuteMode;
  maxBikeMinutes: number;
  useEBike: boolean;
  maxCommuteMinutes: number;
  layout: LayoutType;
  amenities: Record<AmenityKey, boolean>;
  buildingAge: BuildingAge;
  stationWalk: StationWalk;
  maxBudgetManYen: number;
  includeCommuteCost: boolean;
  showDorms: boolean;
  dormMealPlan: DormMealPlan;
}

export interface CostBreakdownItem {
  label: string;
  amount: number;
  type: 'base' | 'layout' | 'amenity' | 'age' | 'walk' | 'transit' | 'dorm_mgmt' | 'dorm_meal';
}

export interface ComputedAreaResult {
  area: AreaData;
  isDorm: boolean;
  estimatedRent: number; // 推定家賃中央値（寮の場合は寮費＋管理費＋食事プラン、万円）
  minRent: number; // 推定下限（万円）
  maxRent: number; // 推定上限（万円）
  monthlyCommuteCost: number; // 選択モードに応じた月間交通費（万円）
  effectiveMonthlyCost: number; // 家賃 + 交通費（万円）
  displayCost: number; // includeCommuteCost に応じた表示用月額（万円）
  initialCostEstimate: number; // 初期費用目安（一般賃貸：家賃×4.5ヶ月 / 寮：入寮費+保証金）
  activeCommuteMinutes: number; // 選択した通学モードでの所要時間
  activeCommuteLabel: string;
  isWithinBikeRange: boolean;
  isWithinCommuteLimit: boolean;
  isWithinBudget: boolean;
  matchesCommuteMode: boolean;
  isRecommendedMatch: boolean;
  recommendedScore: number; // 0-100
  breakdown: CostBreakdownItem[];
}
