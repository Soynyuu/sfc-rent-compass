import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { SFC_CAMPUS } from '../data/sfcAreas';
import type { ComputedAreaResult, FilterState } from '../types/housing';
import { bikeMinutesToRadiusMeters, getRentColor } from '../utils/rentCalculator';

interface RentMapProps {
  results: ComputedAreaResult[];
  filters: FilterState;
  selectedAreaId: string;
  onSelectArea: (areaId: string) => void;
}

export function RentMap({ results, filters, selectedAreaId, onSelectArea }: RentMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const bikeCircleRef = useRef<L.Circle | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [35.377, 139.454],
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    // Clean, modern CartoDB Voyager basemap
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 18,
      minZoom: 10,
    }).addTo(map);

    // SFC Campus permanent marker
    const sfcIcon = L.divIcon({
      className: 'sfc-campus-marker',
      html: `
        <div style="
          transform: translate(-50%, -50%);
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #0f172a;
          color: #ffffff;
          padding: 5px 10px;
          border-radius: 9999px;
          border: 2.5px solid #38bdf8;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.35);
          white-space: nowrap;
          font-weight: 800;
          font-size: 12px;
          letter-spacing: 0.02em;
        ">
          <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:#38bdf8;"></span>
          慶應 SFC
        </div>
      `,
      iconSize: [0, 0],
    });

    L.marker([SFC_CAMPUS.lat, SFC_CAMPUS.lng], {
      icon: sfcIcon,
      zIndexOffset: 1000,
      interactive: false,
    }).addTo(map);

    // Bike range circle
    const initialRadius = bikeMinutesToRadiusMeters(filters.maxBikeMinutes, filters.useEBike);
    const circle = L.circle([SFC_CAMPUS.lat, SFC_CAMPUS.lng], {
      radius: initialRadius,
      color: '#0d9488',
      weight: 2,
      dashArray: '6 6',
      fillColor: '#14b8a6',
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(map);

    bikeCircleRef.current = circle;
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      bikeCircleRef.current = null;
      routeLineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update bike circle when bike slider or e-bike toggle changes
  useEffect(() => {
    if (!bikeCircleRef.current) return;
    const radius = bikeMinutesToRadiusMeters(filters.maxBikeMinutes, filters.useEBike);
    bikeCircleRef.current.setRadius(radius);
    bikeCircleRef.current.setStyle({
      color: filters.useEBike ? '#0284c7' : '#0d9488',
      fillColor: filters.useEBike ? '#0ea5e9' : '#14b8a6',
      fillOpacity: filters.commuteMode === 'bike' ? 0.13 : 0.07,
    });
  }, [filters.maxBikeMinutes, filters.useEBike, filters.commuteMode]);

  // Render area rent markers & selected connector line
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    const selected = results.find((r) => r.area.id === selectedAreaId);
    if (selected) {
      routeLineRef.current = L.polyline(
        [
          [SFC_CAMPUS.lat, SFC_CAMPUS.lng],
          [selected.area.lat, selected.area.lng],
        ],
        {
          color: '#0284c7',
          weight: 2.5,
          dashArray: '4 6',
          opacity: 0.75,
        }
      ).addTo(map);
    }

    for (const item of results) {
      const isSelected = item.area.id === selectedAreaId;
      const isMuted = !item.isRecommendedMatch;
      const color = getRentColor(item.displayCost, isMuted, item.area.housingKind);

      const scale = isSelected ? 'scale(1.12)' : 'scale(1)';
      const ringShadow = isSelected
        ? `0 0 0 3px rgba(2, 132, 199, 0.35), 0 8px 20px rgba(15, 23, 42, 0.22)`
        : `0 4px 12px rgba(15, 23, 42, 0.14)`;

      const dormTag =
        item.area.housingKind === 'official_dorm'
          ? `<span style="background:#7c3aed;color:#fff;font-size:8px;font-weight:800;padding:1px 4px;border-radius:4px;margin-bottom:2px;">公式寮</span>`
          : item.area.housingKind === 'recommended_dorm'
            ? `<span style="background:#4f46e5;color:#fff;font-size:8px;font-weight:800;padding:1px 4px;border-radius:4px;margin-bottom:2px;">推薦寮</span>`
            : '';

      const badgeHtml = `
        <div style="
          transform: translate(-50%, -50%) ${scale};
          transition: transform 0.18s ease, box-shadow 0.18s ease;
          cursor: pointer;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          background: ${isSelected ? '#ffffff' : color.bg};
          border: 2px solid ${isSelected ? '#0284c7' : color.border};
          border-radius: 12px;
          padding: 4px 8px;
          box-shadow: ${ringShadow};
          opacity: ${isMuted && !isSelected ? '0.68' : '1'};
          white-space: nowrap;
        ">
          ${dormTag}
          <div style="
            font-size: 10px;
            font-weight: 700;
            color: ${isMuted && !isSelected ? '#64748b' : '#1e293b'};
            line-height: 1.15;
          ">${item.area.name}</div>
          <div style="
            font-size: 13px;
            font-weight: 800;
            color: ${color.text};
            font-variant-numeric: tabular-nums;
            line-height: 1.2;
          ">${item.displayCost.toFixed(1)}<span style="font-size:9px;font-weight:600;">万</span></div>
        </div>
      `;

      const icon = L.divIcon({
        className: 'sfc-area-marker',
        html: badgeHtml,
        iconSize: [0, 0],
      });

      const marker = L.marker([item.area.lat, item.area.lng], {
        icon,
        zIndexOffset: isSelected ? 900 : item.isRecommendedMatch ? 500 : 100,
      });

      marker.on('click', () => {
        onSelectArea(item.area.id);
      });

      marker.addTo(layerGroup);
    }
  }, [results, selectedAreaId, onSelectArea]);

  return (
    <div className="relative h-[430px] w-full overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm lg:h-[520px]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-left floating badge */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2">
        <div className="rounded-xl border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
          表示中：
          <span className="ml-1 font-bold text-sky-700">
            {filters.includeCommuteCost ? '実質月額（家賃＋定期代）' : '推定家賃相場（月額）'}
          </span>
        </div>
        <div className="rounded-xl border border-teal-200/80 bg-teal-50/90 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 shadow-sm backdrop-blur">
          点線リング：{filters.useEBike ? '電動自転車' : '自転車'} {filters.maxBikeMinutes}分圏内
        </div>
      </div>

      {/* Bottom-left Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-xl border border-white/80 bg-white/92 px-3 py-2 shadow-sm backdrop-blur">
        <div className="mb-1 text-[10px] font-bold text-slate-500">
          {filters.includeCommuteCost ? '実質月額カラー目安' : '家賃相場カラー目安'}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-slate-700">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            〜5.8万
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            5.9〜6.8万
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            6.9〜7.8万
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            7.9万〜
          </span>
          {filters.showDorms && (
            <span className="flex items-center gap-1 text-violet-700">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
              公式寮・推薦寮
            </span>
          )}
          <span className="flex items-center gap-1 text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            条件外
          </span>
        </div>
      </div>
    </div>
  );
}
