import React, { useMemo, useState, useEffect } from 'react';
import { 
  Plus, 
  AlertTriangle, 
  Clock, 
  ShieldAlert, 
  Search, 
  Filter, 
  Info,
  CalendarCheck,
  UserCheck,
  Moon,
  Printer,
  FileSpreadsheet,
  Download,
  LayoutGrid,
  Activity,
  Flame,
  GripVertical,
  Move,
  Truck,
  ArrowLeftRight,
  Sparkles,
  ChevronDown,
  ChevronUp,
  X,
  History,
  User as UserIcon,
  FileUp,
  MessageSquare,
  CheckCircle2,
  Send
} from 'lucide-react';
import { 
  Driver, 
  DriverCategory, 
  CategoryConfig,
  StatusConfig, 
  DailyScheduleEntry, 
  RuleViolation,
  CatalogRoute,
  FinalizedScheduleRecord,
  DistributionCenter
} from '../types';
import { 
  addDays, 
  formatDateKey, 
  calculateDriverWeekHoursSummary,
  formatDurationHoursMinutes,
  isRouteRequiredStatus
} from '../utils/rulesEngine';
import { formatAuditRelativeTime } from '../utils/auditLogger';
import { exportScheduleToCSV } from '../utils/exportUtils';
import { TimelineGanttView } from './TimelineGanttView';
import { ExportScheduleModal } from './ExportScheduleModal';
import { useTheme } from '../context/ThemeContext';
import { getStatusBadgeTheme } from '../utils/themeTokens';
import { Building2, Building } from 'lucide-react';

interface WeeklyGridProps {
  currentMonday: Date;
  weekNumber: number;
  dateRangeFormatted: string;
  drivers: Driver[];
  catalog?: CatalogRoute[];
  schedule: Record<string, DailyScheduleEntry>;
  statusConfigs: StatusConfig[];
  categoryConfigs?: CategoryConfig[];
  distributionCenters?: DistributionCenter[];
  selectedCd?: string;
  setSelectedCd?: (cd: string) => void;
  violations: RuleViolation[];
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedStatus: string;
  setSelectedStatus: (status: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  showOnlyViolations: boolean;
  setShowOnlyViolations: (val: boolean) => void;
  onOpenCellModal: (dateStr: string, driver: Driver) => void;
  onOpenSlotAuditModal?: (dateStr: string, driver: Driver, entry?: DailyScheduleEntry) => void;
  onReassignScheduleEntry?: (sourceDateKey: string, sourceDriverId: string, targetDateKey: string, targetDriverId: string) => void;
  onAssignCatalogRoute?: (catalogRoute: CatalogRoute, targetDateKey: string, targetDriverId: string) => void;
  isQuickCatalogOpen?: boolean;
  setIsQuickCatalogOpen?: (val: boolean) => void;
  isExportModalOpen?: boolean;
  setIsExportModalOpen?: (val: boolean) => void;
  onOpenPdfImport?: () => void;
  finalizedRecord?: FinalizedScheduleRecord;
  onOpenFinalizeModal?: () => void;
}

const DAY_NAMES = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];

export const WeeklyGrid: React.FC<WeeklyGridProps> = ({
  currentMonday,
  weekNumber,
  dateRangeFormatted,
  drivers,
  catalog = [],
  schedule,
  statusConfigs,
  categoryConfigs = [],
  distributionCenters = [],
  selectedCd = 'ALL',
  setSelectedCd,
  violations,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  searchTerm,
  setSearchTerm,
  showOnlyViolations,
  setShowOnlyViolations,
  onOpenCellModal,
  onOpenSlotAuditModal,
  onReassignScheduleEntry,
  onAssignCatalogRoute,
  isQuickCatalogOpen: externalIsQuickCatalogOpen,
  setIsQuickCatalogOpen: externalSetIsQuickCatalogOpen,
  isExportModalOpen: externalIsExportModalOpen,
  setIsExportModalOpen: externalSetIsExportModalOpen,
  onOpenPdfImport,
  finalizedRecord,
  onOpenFinalizeModal
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Lista dinâmica de categorias ativas para o filtro
  const dynamicCategoryList = useMemo(() => {
    const list: { id: string; label: string }[] = [{ id: 'ALL', label: 'Todos os Veículos' }];
    const safeCats = Array.isArray(categoryConfigs) ? categoryConfigs : [];
    safeCats
      .filter(c => c && c.active !== false)
      .forEach(c => {
        const catId = (c.code || (c as any).key || c.id || '').toString().trim();
        const displayLabel = (c.name || (c as any).label || (c as any).title || c.code || (c as any).key || c.id || '').toString().trim();
        if (catId && displayLabel) {
          list.push({ id: catId, label: displayLabel });
        }
      });
    return list;
  }, [categoryConfigs]);

  // Modo de Visualização: Matriz Semanal ou Linha do Tempo 24h (Gantt)
  const [viewMode, setViewMode] = useState<'matrix' | 'timeline'>('matrix');

  // Modal de Exportação / Impressão
  const [internalIsExportModalOpen, setInternalIsExportModalOpen] = useState(false);
  const isExportModalOpen = externalIsExportModalOpen !== undefined ? externalIsExportModalOpen : internalIsExportModalOpen;
  const setIsExportModalOpen = externalSetIsExportModalOpen || setInternalIsExportModalOpen;

  // Paleta de Rotas Rápida
  const [internalIsQuickCatalogOpen, setInternalIsQuickCatalogOpen] = useState(false);
  const isQuickCatalogOpen = externalIsQuickCatalogOpen !== undefined ? externalIsQuickCatalogOpen : internalIsQuickCatalogOpen;
  const setIsQuickCatalogOpen = externalSetIsQuickCatalogOpen || setInternalIsQuickCatalogOpen;

  // Mapa de configurações de status
  const statusMap = useMemo(() => {
    const map: Record<string, StatusConfig> = {};
    const safeConfigs = Array.isArray(statusConfigs) ? statusConfigs : [];
    safeConfigs.forEach(s => { 
      if (s && s.key) map[s.key] = s; 
    });
    return map;
  }, [statusConfigs]);

  // Lista dinâmica contendo apenas os status ativos / habilitados para os filtros
  const activeStatusConfigs = useMemo(() => {
    const safeConfigs = Array.isArray(statusConfigs) ? statusConfigs : [];
    return safeConfigs.filter(s => s && s.active !== false);
  }, [statusConfigs]);

  // Se o status selecionado atualmente for desabilitado ou removido, reseta o filtro para 'ALL'
  useEffect(() => {
    if (selectedStatus !== 'ALL') {
      const isStillActive = activeStatusConfigs.some(s => s.key === selectedStatus);
      if (!isStillActive) {
        setSelectedStatus('ALL');
      }
    }
  }, [selectedStatus, activeStatusConfigs, setSelectedStatus]);

  // Dias da semana atual (Segunda a Domingo)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(currentMonday, i);
      return {
        date: d,
        dateKey: formatDateKey(d),
        name: DAY_NAMES[i],
        formatted: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        isWeekend: i >= 5,
        index: i
      };
    });
  }, [currentMonday]);

  // Mapa de violações indexado por chave de célula (YYYY-MM-DD_driverId)
  const violationsMap = useMemo(() => {
    const map: Record<string, RuleViolation[]> = {};
    const safeViolations = Array.isArray(violations) ? violations : [];
    safeViolations.forEach(v => {
      if (!v) return;
      const key = `${v.date}_${v.driverId}`;
      if (!map[key]) map[key] = [];
      map[key].push(v);
    });
    return map;
  }, [violations]);

  // IDs de motoristas que possuem alguma violação na semana visível
  const driversWithViolations = useMemo(() => {
    const set = new Set<string>();
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    weekDays.forEach(day => {
      safeDrivers.forEach(d => {
        if (!d || !d.id) return;
        const key = `${day.dateKey}_${d.id}`;
        if (violationsMap[key] && violationsMap[key].length > 0) {
          set.add(d.id);
        }
      });
    });
    return set;
  }, [weekDays, drivers, violationsMap]);

  // Mapa com o Resumo de Carga Horária Semanal de cada motorista (44h, Horas Extras, Noturno)
  const driverHoursMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof calculateDriverWeekHoursSummary>> = {};
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    const weekDates = weekDays.map(w => w.date);
    safeDrivers.forEach(driver => {
      if (driver && driver.id) {
        map[driver.id] = calculateDriverWeekHoursSummary(driver, weekDates, schedule, statusMap);
      }
    });
    return map;
  }, [drivers, weekDays, schedule, statusMap]);

  // Filtro de motoristas
  const filteredDrivers = useMemo(() => {
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    return safeDrivers.filter(driver => {
      if (!driver) return false;
      
      // Filtro por Centro de Distribuição (CD)
      if (selectedCd && selectedCd !== 'ALL') {
        const driverCd = (driver.cd || 'CD FT').trim().toUpperCase();
        if (driverCd !== selectedCd.trim().toUpperCase()) {
          return false;
        }
      }

      // Filtro de categoria
      if (selectedCategory !== 'ALL') {
        if (!Array.isArray(driver.categories) || !driver.categories.includes(selectedCategory as DriverCategory)) {
          return false;
        }
      }

      // Filtro de busca por nome ou Matrícula
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = driver.name ? driver.name.toLowerCase().includes(term) : false;
        const matchesMatricula = (driver.matricula || driver.cpf || '').toLowerCase().includes(term);
        if (!matchesName && !matchesMatricula) return false;
      }

      // Filtro de apenas com violações
      if (showOnlyViolations && !driversWithViolations.has(driver.id)) {
        return false;
      }

      // Filtro por status na semana
      if (selectedStatus !== 'ALL') {
        const hasStatusInWeek = weekDays.some(day => {
          const entry = schedule[`${day.dateKey}_${driver.id}`];
          return entry && entry.status === selectedStatus;
        });
        if (!hasStatusInWeek) return false;
      }

      return true;
    });
  }, [drivers, selectedCd, selectedCategory, searchTerm, showOnlyViolations, selectedStatus, driversWithViolations, weekDays, schedule]);

  // Totais do rodapé por dia
  const daySummaries = useMemo(() => {
    return weekDays.map(day => {
      let working = 0;
      let resting = 0;
      let routes = 0;
      let violationsCount = 0;

      drivers.forEach(d => {
        const key = `${day.dateKey}_${d.id}`;
        const entry = schedule[key];
        if (entry && entry.status) {
          const conf = statusMap[entry.status];
          if (conf?.isWork) working++;
          if (conf?.isRest) resting++;
          if (entry.routeCode) routes++;
        }
        if (violationsMap[key]?.length) {
          violationsCount += violationsMap[key].length;
        }
      });

      return { working, resting, routes, violationsCount };
    });
  }, [weekDays, drivers, schedule, statusMap, violationsMap]);

  // Estados de Arrastar e Soltar (Drag & Drop)
  const [draggedItem, setDraggedItem] = useState<{
    type: 'SCHEDULE_ENTRY' | 'CATALOG_ROUTE';
    sourceDateKey?: string;
    sourceDriverId?: string;
    entry?: DailyScheduleEntry;
    driverName?: string;
    catalogRoute?: CatalogRoute;
  } | null>(null);

  const [dragOverCellKey, setDragOverCellKey] = useState<string | null>(null);
  const [quickCatalogSearch, setQuickCatalogSearch] = useState('');

  // Rotas do catálogo filtradas para a barra rápida de arrastar
  const filteredQuickCatalog = useMemo(() => {
    const list = Array.isArray(catalog) ? catalog : [];
    if (!quickCatalogSearch.trim()) return list;
    const term = quickCatalogSearch.toLowerCase();
    return list.filter(r => 
      r.code.toLowerCase().includes(term) ||
      (r.description && r.description.toLowerCase().includes(term)) ||
      (r.vehicleCategory && r.vehicleCategory.toLowerCase().includes(term))
    );
  }, [catalog, quickCatalogSearch]);

  // Executar o remanejamento ao soltar na célula
  const handleDropOnCell = (targetDateKey: string, targetDriver: Driver) => {
    if (!draggedItem) return;

    if (draggedItem.type === 'SCHEDULE_ENTRY') {
      if (draggedItem.sourceDateKey && draggedItem.sourceDriverId) {
        onReassignScheduleEntry?.(
          draggedItem.sourceDateKey,
          draggedItem.sourceDriverId,
          targetDateKey,
          targetDriver.id
        );
      }
    } else if (draggedItem.type === 'CATALOG_ROUTE' && draggedItem.catalogRoute) {
      onAssignCatalogRoute?.(
        draggedItem.catalogRoute,
        targetDateKey,
        targetDriver.id
      );
    }

    setDraggedItem(null);
    setDragOverCellKey(null);
  };

  const handleExportCSVDirect = () => {
    exportScheduleToCSV(
      filteredDrivers,
      schedule,
      statusConfigs,
      weekDays.map(w => w.date),
      weekNumber,
      dateRangeFormatted,
      violations
    );
  };

  return (
    <div className="space-y-4">
      {/* BARRA SUPERIOR DE ALTERNÂNCIA DE VISÃO: MATRIZ SEMANAL vs LINHA DO TEMPO 24H */}
      <div className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1b2420] border-[rgba(255,255,255,0.09)]'
      }`}>
        <div className={`p-1 rounded-xl flex items-center border self-start ${
          isLight ? 'bg-[#f1f5f9] border-[#e2e8f0]' : 'bg-[#131916] border-[rgba(255,255,255,0.09)]'
        }`}>
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'matrix'
                ? 'bg-[#b7e800] text-[#000000] shadow-xs'
                : isLight
                  ? 'text-[#64748b] hover:text-[#0f172a]'
                  : 'text-[#94a3b8] hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Matriz Semanal</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'timeline'
                ? 'bg-[#b7e800] text-[#000000] shadow-xs'
                : isLight
                  ? 'text-[#64748b] hover:text-[#0f172a]'
                  : 'text-[#94a3b8] hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Linha do Tempo 24h</span>
          </button>
        </div>
      </div>

      {/* RENDERIZAÇÃO CONDICIONAL: Linha do Tempo 24h ou Matriz Semanal */}
      {viewMode === 'timeline' ? (
        <div className="space-y-4">
          <TimelineGanttView
            currentMonday={currentMonday}
            drivers={drivers}
            schedule={schedule}
            statusConfigs={statusConfigs}
            categoryConfigs={categoryConfigs}
            violations={violations}
            onOpenCellModal={onOpenCellModal}
            onReassignScheduleEntry={onReassignScheduleEntry}
          />
        </div>
      ) : (
        <>
          {/* Paleta Rápida Expansível de Rotas para Arrastar e Soltar */}
          {isQuickCatalogOpen && catalog.length > 0 && (
            <div className={`rounded-2xl p-4 border transition-all animate-in slide-in-from-top-3 shadow-lg ${
              isLight ? 'bg-white border-emerald-200' : 'bg-[#0b1612] border-[#224b35]'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-[#172e22]">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#bbf426] text-black flex items-center justify-center font-bold">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <span>Paleta de Rotas do Catálogo</span>
                      <span className="text-[10px] font-normal opacity-70">(Clique e arraste qualquer rota para a escala)</span>
                    </h4>
                    <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Arraste um card de rota abaixo diretamente para o dia de qualquer motorista na tabela.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
                    <input
                      type="text"
                      placeholder="Filtrar rotas..."
                      value={quickCatalogSearch}
                      onChange={(e) => setQuickCatalogSearch(e.target.value)}
                      className={`pl-8 pr-3 py-1 rounded-lg text-xs outline-none focus:ring-1 focus:ring-[#bbf426] ${
                        isLight ? 'bg-slate-100 text-slate-900 border border-slate-200' : 'bg-[#060c0a] text-slate-100 border border-[#1b3127]'
                      }`}
                    />
                  </div>
                  <button
                    onClick={() => setIsQuickCatalogOpen(false)}
                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-[#1a2d24] text-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Lista de Rotas em Chips Arrastáveis */}
              <div className="pt-3 flex flex-wrap items-center gap-2 max-h-48 overflow-y-auto pr-1">
                {filteredQuickCatalog.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Nenhuma rota encontrada para &quot;{quickCatalogSearch}&quot;</p>
                ) : (
                  filteredQuickCatalog.map(route => (
                    <div
                      key={route.id}
                      draggable={true}
                      onDragStart={(e) => {
                        setDraggedItem({
                          type: 'CATALOG_ROUTE',
                          catalogRoute: route
                        });
                        e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'CATALOG_ROUTE', route }));
                        e.dataTransfer.effectAllowed = 'copyMove';
                      }}
                      onDragEnd={() => {
                        setDraggedItem(null);
                        setDragOverCellKey(null);
                      }}
                      className={`px-3 py-2 rounded-xl border flex items-center gap-2 cursor-grab active:cursor-grabbing select-none transition-all hover:scale-105 shadow-sm group ${
                        draggedItem?.catalogRoute?.id === route.id
                          ? 'opacity-40 ring-2 ring-[#bbf426] border-[#bbf426]'
                          : isLight
                            ? 'bg-slate-50 hover:bg-emerald-50 border-slate-200 hover:border-emerald-300 text-slate-900'
                            : 'bg-[#101e18] hover:bg-[#172c22] border-[#223d30] hover:border-[#bbf426]/50 text-slate-100'
                      }`}
                      title="Arraste para qualquer célula da grade semanal para atribuir esta rota"
                    >
                      <GripVertical className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 shrink-0" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-xs text-emerald-600 dark:text-[#bbf426]">{route.code}</span>
                          <span className="text-[10px] font-mono opacity-80">{route.defaultStartTime} - {route.defaultReturnTime}</span>
                        </div>
                        {route.description && (
                          <p className="text-[10px] text-slate-500 truncate max-w-[140px]">{route.description}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Barra de Filtros e Ferramentas da Matriz */}
          <div className={`rounded-2xl p-3.5 sm:p-4 border transition-colors shadow-xs space-y-3 ${
            isLight 
              ? 'bg-white border-[#e2e8f0]' 
              : 'bg-[#1b2420] border-[rgba(255,255,255,0.09)]'
          }`}>
            
            {/* Linha 1: Seletor de CD (Centro de Distribuição) + Campo de Busca de Motorista */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              
              {/* Seletor de CD */}
              {setSelectedCd ? (
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 ${
                    isLight ? 'text-[#475569]' : 'text-[#94a3b8]'
                  }`}>
                    <Building2 className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#b7e800]'}`} /> 
                    <span>CD:</span>
                  </span>
                  
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                    <button
                      type="button"
                      onClick={() => setSelectedCd('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        selectedCd === 'ALL'
                          ? 'bg-[#b7e800] text-[#000000] shadow-xs ring-1 ring-[#b7e800]'
                          : isLight
                            ? 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0] border border-[#e2e8f0]'
                            : 'bg-[#131916] text-[#94a3b8] hover:bg-[#24302b] border border-[rgba(255,255,255,0.09)] hover:text-white'
                      }`}
                    >
                      Todos CDs
                    </button>
                    {distributionCenters.map(cd => {
                      const isSelected = selectedCd?.toUpperCase() === cd.code.toUpperCase();
                      return (
                        <button
                          key={cd.id}
                          type="button"
                          onClick={() => setSelectedCd(cd.code)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                            isSelected
                              ? 'bg-[#b7e800] text-[#000000] shadow-xs ring-1 ring-[#b7e800]'
                              : isLight
                                ? 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0] border border-[#e2e8f0]'
                                : 'bg-[#131916] text-[#94a3b8] hover:bg-[#24302b] border border-[rgba(255,255,255,0.09)] hover:text-white'
                          }`}
                          title={`${cd.name} (${cd.city}/${cd.state})`}
                        >
                          <span>{cd.code}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : <div />}

              {/* Campo de Busca de Motorista / Matrícula com Tamanho Fixo e Botão de Limpar */}
              <div className="w-full md:w-80 lg:w-96 shrink-0">
                <div className="relative w-full">
                  <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
                  <input
                    type="text"
                    placeholder="Buscar motorista ou matrícula..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-9 pr-8 py-2 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#b7e800] focus:border-[#b7e800] outline-none transition-all ${
                      isLight 
                        ? 'bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a] placeholder-slate-400 focus:bg-white' 
                        : 'bg-[#131916] border border-[rgba(255,255,255,0.09)] text-[#ffffff] placeholder-slate-500 focus:bg-[#0e1411]'
                    }`}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      title="Limpar busca"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Linha 2: Pills de Categoria de Veículo */}
            <div className={`pt-2.5 border-t flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none ${
              isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
            }`}>
              <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 ${
                isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'
              }`}>
                <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#b7e800]'}`} /> 
                <span>Categoria:</span>
              </span>
              
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {dynamicCategoryList.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-[#b7e800] text-[#000000] shadow-xs ring-1 ring-[#b7e800]'
                        : isLight
                          ? 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0] border border-[#e2e8f0]'
                          : 'bg-[#131916] text-[#94a3b8] hover:bg-[#24302b] border border-[rgba(255,255,255,0.09)] hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Linha 3: Filtros de Status da Escala & Alerta de Inconsistências */}
            <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2.5 border-t ${
              isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
            }`}>
              
              {/* Filtro por Status da Escala */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 min-w-0">
                <span className={`text-[11px] font-bold uppercase tracking-wider mr-1 shrink-0 ${
                  isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'
                }`}>
                  Status:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedStatus('ALL')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    selectedStatus === 'ALL'
                      ? 'bg-[#b7e800] text-[#000000] font-black shadow-xs ring-1 ring-[#b7e800]'
                      : isLight
                        ? 'bg-[#f1f5f9] text-[#475569] hover:text-[#0f172a] border border-[#e2e8f0]'
                        : 'bg-[#131916] text-[#94a3b8] hover:text-white border border-[rgba(255,255,255,0.09)]'
                  }`}
                >
                  Todos
                </button>
                {activeStatusConfigs.map(st => {
                  const badgeStyle = getStatusBadgeTheme(st.key, theme, st);
                  const isSelected = selectedStatus === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setSelectedStatus(isSelected ? 'ALL' : st.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 border shrink-0 ${
                        isSelected
                          ? 'ring-2 ring-[#b7e800] shadow-xs font-bold scale-105'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: badgeStyle.bg,
                        color: badgeStyle.text,
                        borderColor: isSelected ? '#b7e800' : badgeStyle.border
                      }}
                      title={st.description || st.label}
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: badgeStyle.dot }} />
                      <span>{st.key}</span>
                    </button>
                  );
                })}
              </div>

              {/* Indicador de Condutores & Toggle de Inconsistências */}
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <span className={`text-[11px] font-medium hidden lg:inline-block ${
                  isLight ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  <strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>{filteredDrivers.length}</strong> de {drivers.length} condutores
                </span>

                <button
                  type="button"
                  onClick={() => setShowOnlyViolations(!showOnlyViolations)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border cursor-pointer whitespace-nowrap ${
                    showOnlyViolations
                      ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                      : isLight
                        ? 'bg-[#f1f5f9] border-[#e2e8f0] text-[#475569] hover:text-[#0f172a]'
                        : 'bg-[#131916] border-[rgba(255,255,255,0.09)] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                  <span>Apenas com Inconsistências</span>
                </button>
              </div>
            </div>

          </div>

          {/* Tabela da Matriz Semanal */}
          <div className={`rounded-2xl shadow-xl overflow-hidden border ${
            isLight ? 'bg-white border-[#e2e8f0]' : 'bg-[#1b2420] border-[rgba(255,255,255,0.09)]'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                
                {/* Cabeçalho dos 7 dias */}
                <thead>
                  <tr className={`border-b text-xs font-bold ${
                    isLight 
                      ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#475569]' 
                      : 'bg-[#131916] border-[rgba(255,255,255,0.09)] text-[#94a3b8]'
                  }`}>
                    
                    {/* Coluna do Motorista (Sticky) */}
                    <th className={`py-3.5 px-4 min-w-[260px] max-w-[280px] sticky left-0 z-20 border-r ${
                      isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#131916] border-[rgba(255,255,255,0.09)]'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className={`uppercase tracking-wider text-[11px] font-black flex items-center gap-1.5 ${
                          isLight ? 'text-[#0f172a]' : 'text-white'
                        }`}>
                          <UserCheck className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#b7e800]'}`} />
                          Motorista & Jornada
                        </span>
                        <span className="text-[10px] text-[#64748b] font-mono">
                          {filteredDrivers.length}/{drivers.length}
                        </span>
                      </div>
                    </th>

                    {/* 7 Colunas Diárias */}
                    {weekDays.map(day => (
                      <th 
                        key={day.index} 
                        className={`py-3 px-2 min-w-[130px] text-center border-l ${
                          isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
                        } ${
                          day.isWeekend 
                            ? (isLight ? 'bg-emerald-50/40' : 'bg-[#18231e]') 
                            : ''
                        }`}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span className={`text-[10px] font-black uppercase tracking-wider ${
                            day.isWeekend 
                              ? (isLight ? 'text-emerald-700' : 'text-[#b7e800]') 
                              : (isLight ? 'text-[#64748b]' : 'text-[#94a3b8]')
                          }`}>
                            {day.name}
                          </span>
                          <span className={`text-xs font-mono font-extrabold ${
                            isLight ? 'text-[#0f172a]' : 'text-[#ffffff]'
                          }`}>
                            {day.formatted}
                          </span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Corpo da Matriz: Linhas por Motorista */}
                <tbody className={`divide-y text-xs ${
                  isLight ? 'divide-[#e2e8f0]' : 'divide-[rgba(255,255,255,0.09)]'
                }`}>
                  {filteredDrivers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-[#64748b]">
                        <p className={`font-semibold ${isLight ? 'text-[#0f172a]' : 'text-[#ffffff]'}`}>Nenhum motorista encontrado com os filtros aplicados.</p>
                        <p className="text-xs mt-1">Experimente limpar a busca ou selecionar outra categoria.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredDrivers.map(driver => {
                      const hoursSummary = driverHoursMap[driver.id];

                      return (
                        <tr key={driver.id} className={`transition-colors group ${
                          isLight ? 'hover:bg-[#f8fafc]' : 'hover:bg-[#202b26]'
                        }`}>
                          
                          {/* Coluna do Motorista (Sticky) com Badges de Carga Horária 44h / HE / Noturno */}
                          <td className={`py-3 px-4 sticky left-0 z-10 border-r transition-colors ${
                            isLight 
                              ? 'bg-white group-hover:bg-[#f8fafc] border-[#e2e8f0]' 
                              : 'bg-[#1b2420] group-hover:bg-[#202b26] border-[rgba(255,255,255,0.09)]'
                          }`}>
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className={`font-bold text-xs truncate max-w-[170px] ${
                                  isLight ? 'text-[#0f172a]' : 'text-[#ffffff]'
                                }`} title={driver.name}>
                                  {driver.name}
                                </span>
                                {!driver.active && (
                                  <span className="text-[9px] font-bold bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800 px-1.5 py-0.2 rounded">
                                    Inativo
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
                                <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border flex items-center gap-0.5 ${
                                  isLight
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-[#13231e] text-emerald-400 border-emerald-500/30'
                                }`} title={`Centro de Distribuição: ${driver.cd || 'CD FT'}`}>
                                  <Building2 className="w-2.5 h-2.5 opacity-70" />
                                  <span>{driver.cd || 'CD FT'}</span>
                                </span>
                                {(driver.matricula || driver.cpf) && (
                                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                                    isLight
                                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                                      : 'bg-[#131916] text-[#b7e800] border-[#b7e800]/30'
                                  }`} title={`Matrícula Funcional: ${driver.matricula || driver.cpf}`}>
                                    {driver.matricula || driver.cpf}
                                  </span>
                                )}
                                {(driver.categories || []).map((c, i) => (
                                  <span key={i} className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                                    isLight 
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                      : 'bg-[#131916] text-slate-300 border-[rgba(255,255,255,0.12)]'
                                  }`}>
                                    {c}
                                  </span>
                                ))}
                              </div>

                              {/* Badges de Carga Horária Semanal */}
                              {hoursSummary && (
                                <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] font-mono">
                                  {/* Total de Horas na Semana */}
                                  <span 
                                    className={`px-1.5 py-0.2 rounded font-bold border ${
                                      hoursSummary.statusAlert === 'EXCESSIVE'
                                        ? 'bg-rose-900/40 text-rose-300 border-rose-600 animate-pulse'
                                        : hoursSummary.statusAlert === 'OVERTIME'
                                          ? 'bg-amber-950/50 text-amber-300 border-amber-600'
                                          : hoursSummary.statusAlert === 'NEAR_LIMIT'
                                            ? 'bg-yellow-950/40 text-yellow-300 border-yellow-600'
                                            : isLight
                                              ? 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]'
                                              : 'bg-[#131916] text-[#94a3b8] border-[rgba(255,255,255,0.09)]'
                                    }`}
                                    title={`Total de Horas Trabalhadas na Semana: ${formatDurationHoursMinutes(hoursSummary.totalWorkedMinutes)} (Limite CLT: 44h)`}
                                  >
                                    {formatDurationHoursMinutes(hoursSummary.totalWorkedMinutes)} / 44h
                                  </span>

                                  {/* Horas Extras Acumuladas */}
                                  {hoursSummary.overtimeMinutes > 0 && (
                                    <span 
                                      className="px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                      title={`Horas Extras acumuladas na semana: ${formatDurationHoursMinutes(hoursSummary.overtimeMinutes)}`}
                                    >
                                      +{formatDurationHoursMinutes(hoursSummary.overtimeMinutes)} HE
                                    </span>
                                  )}

                                  {/* Adicional Noturno */}
                                  {hoursSummary.nightShiftMinutes > 0 && (
                                    <span 
                                      className="px-1.5 py-0.2 rounded font-bold bg-indigo-950/60 text-indigo-300 border border-indigo-700/50 flex items-center gap-0.5"
                                      title={`Horas no período noturno (22h às 05h): ${formatDurationHoursMinutes(hoursSummary.nightShiftMinutes)}`}
                                    >
                                      <Moon className="w-2.5 h-2.5" />
                                      {formatDurationHoursMinutes(hoursSummary.nightShiftMinutes)}
                                    </span>
                                  )}
                                </div>
                              )}

                              {driver.operationalRestrictions.length > 0 && (
                                <div className={`flex items-center gap-1 text-[10px] truncate ${
                                  isLight ? 'text-amber-700' : 'text-amber-300/90'
                                }`} title={driver.operationalRestrictions.join(', ')}>
                                  <Info className="w-3 h-3 text-amber-500 shrink-0" />
                                  <span className="truncate">{driver.operationalRestrictions[0]}</span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* 7 Células Diárias */}
                          {weekDays.map(day => {
                            const cellKey = `${day.dateKey}_${driver.id}`;
                            const entry = schedule[cellKey];
                            const cellViolations = violationsMap[cellKey] || [];
                            const hasSevereError = cellViolations.some(v => v.severity === 'ERROR');
                            const hasWarning = cellViolations.some(v => v.severity === 'WARNING');
                            const isBeingDraggedOver = dragOverCellKey === cellKey;
                            const isThisItemDragged = draggedItem?.type === 'SCHEDULE_ENTRY' && 
                                                      draggedItem?.sourceDateKey === day.dateKey && 
                                                      draggedItem?.sourceDriverId === driver.id;

                            if (entry && entry.status) {
                              const config = statusMap[entry.status];
                              const badgeStyle = getStatusBadgeTheme(entry.status, theme, config);

                              return (
                                <td 
                                  key={day.index} 
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = 'move';
                                  }}
                                  onDragEnter={(e) => {
                                    e.preventDefault();
                                    setDragOverCellKey(cellKey);
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverCellKey === cellKey) setDragOverCellKey(null);
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    handleDropOnCell(day.dateKey, driver);
                                  }}
                                  className={`p-1.5 border-l align-middle relative transition-colors ${
                                    isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
                                  } ${
                                    isBeingDraggedOver && !isThisItemDragged
                                      ? 'bg-[#b7e800]/15'
                                      : ''
                                  }`}
                                >
                                  {/* Indicador de Drop Zone na Célula */}
                                  {isBeingDraggedOver && !isThisItemDragged && (
                                    <div className="absolute inset-1 z-20 rounded-xl border-2 border-dashed border-[#b7e800] bg-[#b7e800]/20 flex items-center justify-center text-[10px] font-black text-black pointer-events-none shadow-lg animate-pulse backdrop-blur-[1px]">
                                      <span>Solte para transferir</span>
                                    </div>
                                  )}

                                  <div
                                    draggable={true}
                                    onDragStart={(e) => {
                                      setDraggedItem({
                                        type: 'SCHEDULE_ENTRY',
                                        sourceDateKey: day.dateKey,
                                        sourceDriverId: driver.id,
                                        driverName: driver.name,
                                        entry
                                      });
                                      e.dataTransfer.setData('text/plain', JSON.stringify({
                                        sourceDateKey: day.dateKey,
                                        sourceDriverId: driver.id,
                                        entry
                                      }));
                                      e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragEnd={() => {
                                      setDraggedItem(null);
                                      setDragOverCellKey(null);
                                    }}
                                    onClick={() => onOpenCellModal(day.dateKey, driver)}
                                    style={{
                                      backgroundColor: badgeStyle.bg,
                                      color: badgeStyle.text,
                                      borderColor: badgeStyle.border
                                    }}
                                    className={`h-16 rounded-xl p-1.5 border flex flex-col justify-between items-center text-center transition-all relative select-none cursor-grab active:cursor-grabbing group/cell hover:scale-[1.02] hover:shadow-md ${
                                      hasSevereError ? 'card-strip-error' : hasWarning ? 'card-strip-warning' : ''
                                    } ${
                                      isThisItemDragged ? 'opacity-35 scale-95 border-dashed ring-2 ring-[#b7e800]' : ''
                                    }`}
                                    title="Clique para editar • Arraste para remanejar"
                                  >
                                    {/* Ícone sutil de Grip para indicar que é arrastável */}
                                    <div className="absolute top-1 left-1.5 opacity-35 group-hover/cell:opacity-80 transition-opacity pointer-events-none">
                                      <GripVertical className="w-2.5 h-2.5" />
                                    </div>

                                    {/* Botão de Log de Auditoria do Slot */}
                                    {onOpenSlotAuditModal && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onOpenSlotAuditModal(day.dateKey, driver, entry);
                                        }}
                                        className={`absolute top-1 right-1 p-0.5 rounded-md transition-all cursor-pointer z-10 ${
                                          entry.lastModifiedBy 
                                            ? 'opacity-85 group-hover/cell:opacity-100' 
                                            : 'opacity-0 group-hover/cell:opacity-75 hover:!opacity-100'
                                        } ${
                                          isLight 
                                            ? 'bg-white/90 hover:bg-white text-slate-800 shadow-xs border border-slate-300' 
                                            : 'bg-black/70 hover:bg-black text-slate-200 hover:text-[#b7e800] border border-white/20'
                                        }`}
                                        title={
                                          entry.lastModifiedBy 
                                            ? `Última alteração: ${entry.lastModifiedBy.userName} (${formatAuditRelativeTime(entry.lastModifiedBy.timestamp)})\n${entry.lastModifiedBy.details || ''}\nClique para abrir histórico completo`
                                            : 'Histórico de auditoria do slot'
                                        }
                                      >
                                        <History className="w-2.5 h-2.5" />
                                      </button>
                                    )}

                                    {/* Ícone Sutil de Erro / Aviso no canto */}
                                    {cellViolations.length > 0 && (
                                      <div 
                                        className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center shadow-xs z-10 ${
                                          hasSevereError ? 'bg-rose-600 text-white' : 'bg-amber-500 text-black'
                                        }`}
                                        title={cellViolations.map(v => `${v.title}: ${v.message}`).join('\n')}
                                      >
                                        <AlertTriangle className="w-2 h-2" />
                                      </div>
                                    )}

                                    {/* Status com Dot Indicativo */}
                                    <div className="flex items-center gap-1 max-w-full px-2">
                                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: badgeStyle.dot }} />
                                      <span className="text-[10px] font-black tracking-wider uppercase truncate">
                                        {entry.status}
                                      </span>
                                    </div>

                                    {/* Código da Rota com Fonte Monoespacada */}
                                    {entry.routeCode ? (
                                      <span className="text-xs font-black font-mono tracking-tight my-0.5 truncate w-full text-center">
                                        {entry.routeCode}
                                      </span>
                                    ) : isRouteRequiredStatus(entry.status) ? (
                                      <span className="text-[9px] font-bold text-rose-300 bg-rose-950/80 border border-rose-600/80 px-1 py-0.2 rounded tracking-tight my-0.5 truncate max-w-full">
                                        Sem Código
                                      </span>
                                    ) : null}

                                    {/* Horários de Início e Retorno */}
                                    {entry.startTime ? (
                                      <div className="flex items-center gap-1 text-[9px] font-mono font-semibold opacity-90">
                                        <span>{entry.startTime}</span>
                                        {entry.expectedReturnTime && <span>• {entry.expectedReturnTime}</span>}
                                      </div>
                                    ) : (
                                      <div className="text-[9px] font-medium opacity-75">{config?.isRest ? 'DSR' : '—'}</div>
                                    )}

                                    {/* Indicador Sutil de Quem Modificou */}
                                    {entry.lastModifiedBy && (
                                      <div 
                                        className="absolute bottom-0.5 right-1 text-[8px] font-mono opacity-0 group-hover/cell:opacity-85 transition-opacity truncate max-w-[70px] pointer-events-none"
                                        title={`Editado por ${entry.lastModifiedBy.userName} ${formatAuditRelativeTime(entry.lastModifiedBy.timestamp)}`}
                                      >
                                        {entry.lastModifiedBy.userName.split(' ')[0]}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              );
                            }

                            // Célula Vazia com linha tracejada suave
                            return (
                              <td 
                                key={day.index} 
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                }}
                                onDragEnter={(e) => {
                                  e.preventDefault();
                                  setDragOverCellKey(cellKey);
                                }}
                                onDragLeave={() => {
                                  if (dragOverCellKey === cellKey) setDragOverCellKey(null);
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  handleDropOnCell(day.dateKey, driver);
                                }}
                                className={`p-1.5 border-l align-middle relative transition-colors ${
                                  isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
                                } ${
                                  isBeingDraggedOver
                                    ? 'bg-[#b7e800]/15'
                                    : ''
                                }`}
                              >
                                {isBeingDraggedOver ? (
                                  <div className="h-16 rounded-xl border-2 border-dashed border-[#b7e800] bg-[#b7e800]/25 flex items-center justify-center text-[10px] font-black text-black animate-pulse">
                                    <span>Solte aqui</span>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => onOpenCellModal(day.dateKey, driver)}
                                    className={`h-16 rounded-xl border border-dashed cursor-pointer flex items-center justify-center transition-all ${
                                      isLight 
                                        ? 'border-[#cbd5e1] hover:border-emerald-600 hover:bg-emerald-50/40 text-slate-400 hover:text-emerald-700' 
                                        : 'border-[#2e4038] hover:border-[#b7e800]/70 hover:bg-[#1b2420] text-[#64748b] hover:text-[#b7e800]'
                                    }`}
                                    title="Adicionar escala • Ou arraste uma rota para cá"
                                  >
                                    <Plus className="w-4 h-4 opacity-40 hover:opacity-100" />
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>

                {/* Rodapé da Tabela com Resumo da Operação Diária */}
                <tfoot>
                  <tr className={`border-t text-[11px] ${
                    isLight 
                      ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#475569]' 
                      : 'bg-[#131916] border-[rgba(255,255,255,0.09)] text-[#94a3b8]'
                  }`}>
                    <td className={`py-3 px-4 font-bold sticky left-0 z-10 border-r ${
                      isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#131916] border-[rgba(255,255,255,0.09)]'
                    }`}>
                      <div className={`flex items-center gap-1.5 ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                        <CalendarCheck className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#b7e800]'}`} />
                        <span className="font-black uppercase tracking-wider text-[10px]">Resumo Diário</span>
                      </div>
                    </td>
                    {daySummaries.map((summary, idx) => (
                      <td key={idx} className={`py-2.5 px-2 text-center border-l ${
                        isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.09)]'
                      }`}>
                        <div className="flex flex-col gap-0.5 font-mono text-[10px]">
                          <span className={`font-bold ${isLight ? 'text-emerald-700' : 'text-[#b7e800]'}`} title="Motoristas em atividade">
                            Ativos: {summary.working}
                          </span>
                          <span className={isLight ? 'text-[#64748b]' : 'text-[#94a3b8]'} title="Motoristas de Folga/DSR">
                            Folga: {summary.resting}
                          </span>
                          {summary.violationsCount > 0 && (
                            <span className="text-rose-500 font-bold flex items-center justify-center gap-0.5" title="Inconsistências identificadas">
                              <AlertTriangle className="w-2.5 h-2.5" /> {summary.violationsCount}
                            </span>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tfoot>

              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal de Exportação & Impressão */}
      {isExportModalOpen && (
        <ExportScheduleModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          drivers={drivers}
          schedule={schedule}
          statusConfigs={statusConfigs}
          categoryConfigs={categoryConfigs}
          weekDays={weekDays.map(w => w.date)}
          weekNumber={weekNumber}
          dateRangeFormatted={dateRangeFormatted}
          violations={violations}
        />
      )}

    </div>
  );
};
