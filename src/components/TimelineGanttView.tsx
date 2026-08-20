import React, { useState, useMemo, useEffect } from 'react';
import { 
  Clock, 
  Moon, 
  Sun, 
  Calendar, 
  Truck, 
  UserCheck, 
  AlertTriangle, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  Coffee,
  ShieldAlert,
  Activity,
  Flame,
  CheckCircle2,
  Info,
  GripVertical,
  Move
} from 'lucide-react';
import { 
  Driver, 
  DailyScheduleEntry, 
  StatusConfig, 
  RuleViolation, 
  DriverCategory,
  CategoryConfig
} from '../types';
import { 
  formatDateKey, 
  parseTime, 
  calculateDailyShiftHours,
  formatDurationHoursMinutes,
  addDays
} from '../utils/rulesEngine';
import { useTheme } from '../context/ThemeContext';

interface TimelineGanttViewProps {
  currentMonday: Date;
  drivers: Driver[];
  schedule: Record<string, DailyScheduleEntry>;
  statusConfigs: StatusConfig[];
  categoryConfigs?: CategoryConfig[];
  violations: RuleViolation[];
  onOpenCellModal: (dateStr: string, driver: Driver) => void;
  onReassignScheduleEntry?: (sourceDateKey: string, sourceDriverId: string, targetDateKey: string, targetDriverId: string) => void;
}

const DAY_NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const SHORT_DAYS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);

export const TimelineGanttView: React.FC<TimelineGanttViewProps> = ({
  currentMonday,
  drivers,
  schedule,
  statusConfigs,
  categoryConfigs = [],
  violations,
  onOpenCellModal,
  onReassignScheduleEntry
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Estado de Arrastar e Soltar na Linha do Tempo
  const [draggedDriverId, setDraggedDriverId] = useState<string | null>(null);
  const [dragOverDriverId, setDragOverDriverId] = useState<string | null>(null);

  // Lista dinâmica de categorias
  const dynamicCategoryList = useMemo(() => {
    const list: { id: string; label: string }[] = [{ id: 'ALL', label: 'Todas as Categorias' }];
    const safeCats = Array.isArray(categoryConfigs) ? categoryConfigs : [];
    safeCats.filter(c => c.active).forEach(c => {
      list.push({ id: c.id, label: c.name });
    });
    return list;
  }, [categoryConfigs]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryConfig>();
    (Array.isArray(categoryConfigs) ? categoryConfigs : []).forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    return map;
  }, [categoryConfigs]);

  // Dia selecionado na semana (0 a 6: Seg a Dom)
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(() => {
    const today = new Date();
    const currentMondayTime = new Date(currentMonday).setHours(0, 0, 0, 0);
    const todayTime = new Date(today).setHours(0, 0, 0, 0);
    const diffDays = Math.round((todayTime - currentMondayTime) / (1000 * 60 * 60 * 24));
    return (diffDays >= 0 && diffDays <= 6) ? diffDays : 0;
  });

  // Filtros
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showOnlyWorking, setShowOnlyWorking] = useState<boolean>(false);

  // Hora atual em tempo real (para indicador vertical "Agora")
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // 7 dias da semana
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(currentMonday, i);
      const isToday = formatDateKey(d) === formatDateKey(new Date());
      return {
        index: i,
        date: d,
        dateKey: formatDateKey(d),
        shortName: SHORT_DAYS[i],
        fullName: DAY_NAMES[i],
        formatted: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        isToday,
        isWeekend: i >= 5
      };
    });
  }, [currentMonday]);

  const activeDay = weekDays[selectedDayIndex] || weekDays[0];

  // Configurações de status
  const statusMap = useMemo(() => {
    const map: Record<string, StatusConfig> = {};
    statusConfigs.forEach(s => {
      if (s && s.key) map[s.key] = s;
    });
    return map;
  }, [statusConfigs]);

  // Violações mapeadas por motorista no dia ativo
  const dayViolationsMap = useMemo(() => {
    const map: Record<string, RuleViolation[]> = {};
    violations.forEach(v => {
      if (v.date === activeDay.dateKey) {
        if (!map[v.driverId]) map[v.driverId] = [];
        map[v.driverId].push(v);
      }
    });
    return map;
  }, [violations, activeDay.dateKey]);

  // Lista filtrada de motoristas
  const filteredDrivers = useMemo(() => {
    return drivers.filter(driver => {
      if (!driver) return false;

      // Categoria
      if (selectedCategory !== 'ALL' && !driver.categories.includes(selectedCategory as DriverCategory)) {
        return false;
      }

      // Busca
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = driver.name ? driver.name.toLowerCase().includes(term) : false;
        const matchesMatricula = (driver.matricula || driver.cpf || '').toLowerCase().includes(term);
        if (!matchesName && !matchesMatricula) return false;
      }

      // Apenas trabalhando no dia
      if (showOnlyWorking) {
        const entry = schedule[`${activeDay.dateKey}_${driver.id}`];
        if (!entry || !entry.status) return false;
        const isRest = ['FOLGA', 'DSR', 'FÉRIAS', 'ATESTADO'].includes(entry.status.toUpperCase());
        if (isRest) return false;
      }

      return true;
    });
  }, [drivers, selectedCategory, searchTerm, showOnlyWorking, activeDay.dateKey, schedule]);

  // Métricas do Painel do Dia Ativo (Operação Hoje / Live Dispatch)
  const dayStats = useMemo(() => {
    let workingCount = 0;
    let restCount = 0;
    let nightShiftCount = 0;
    let onTheRoadNowCount = 0;
    const hourlyDepartures: number[] = new Array(24).fill(0);

    drivers.forEach(driver => {
      const entry = schedule[`${activeDay.dateKey}_${driver.id}`];
      if (!entry || !entry.status) return;

      const conf = statusMap[entry.status];
      const isWork = conf ? conf.isWork : !['FOLGA', 'DSR', 'FÉRIAS'].includes(entry.status.toUpperCase());

      if (isWork) {
        workingCount++;
        const daily = calculateDailyShiftHours(entry, statusMap);
        if (daily.nightShiftMinutes > 0) {
          nightShiftCount++;
        }

        if (entry.startTime) {
          const st = parseTime(entry.startTime);
          if (st) {
            hourlyDepartures[st.hours]++;
            
            // Verifica se está em rota no momento atual (se for hoje)
            if (activeDay.isToday && entry.expectedReturnTime) {
              const et = parseTime(entry.expectedReturnTime);
              if (et) {
                const sMin = st.hours * 60 + st.minutes;
                let eMin = et.hours * 60 + et.minutes;
                if (eMin <= sMin) eMin += 24 * 60; // virada de dia
                
                if (currentTimeMinutes >= sMin && currentTimeMinutes <= eMin) {
                  onTheRoadNowCount++;
                }
              }
            }
          }
        }
      } else {
        restCount++;
      }
    });

    // Encontra a hora com maior pico de partidas
    let peakHour = 6;
    let maxDepartures = 0;
    hourlyDepartures.forEach((count, h) => {
      if (count > maxDepartures) {
        maxDepartures = count;
        peakHour = h;
      }
    });

    return {
      workingCount,
      restCount,
      nightShiftCount,
      onTheRoadNowCount,
      peakHourFormatted: `${String(peakHour).padStart(2, '0')}:00`,
      maxDepartures
    };
  }, [drivers, schedule, activeDay.dateKey, activeDay.isToday, statusMap, currentTimeMinutes]);

  // Função para calcular o posicionamento da barra de Gantt
  const getGanttBarSegments = (startTimeStr?: string, returnTimeStr?: string) => {
    if (!startTimeStr || !returnTimeStr) return null;
    const start = parseTime(startTimeStr);
    const end = parseTime(returnTimeStr);
    if (!start || !end) return null;

    const startMin = start.hours * 60 + start.minutes;
    let endMin = end.hours * 60 + end.minutes;

    const TOTAL_DAY_MIN = 24 * 60; // 1440 min

    // Se o horário de retorno for menor ou igual ao de saída, virou a meia-noite
    if (endMin <= startMin) {
      // Segmento 1: Dia 1 (startMin até 1440)
      const seg1Left = (startMin / TOTAL_DAY_MIN) * 100;
      const seg1Width = ((TOTAL_DAY_MIN - startMin) / TOTAL_DAY_MIN) * 100;

      // Segmento 2: Dia 2 (0 até endMin)
      const seg2Left = 0;
      const seg2Width = (endMin / TOTAL_DAY_MIN) * 100;

      return {
        isOvernight: true,
        segments: [
          { left: seg1Left, width: seg1Width, label: `${startTimeStr} ➔ 24:00` },
          { left: seg2Left, width: seg2Width, label: `00:00 ➔ ${returnTimeStr}` }
        ],
        totalDurationMin: (TOTAL_DAY_MIN - startMin) + endMin
      };
    } else {
      // Turno normal dentro do mesmo dia
      const left = (startMin / TOTAL_DAY_MIN) * 100;
      const width = ((endMin - startMin) / TOTAL_DAY_MIN) * 100;

      return {
        isOvernight: false,
        segments: [
          { left, width: Math.max(width, 1.5), label: `${startTimeStr} - ${returnTimeStr}` }
        ],
        totalDurationMin: endMin - startMin
      };
    }
  };

  return (
    <div className="space-y-4">
      
      {/* Barra de Seleção de Dia da Semana */}
      <div className={`p-2 sm:p-3 rounded-2xl border transition-colors shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        
        {/* Abas dos 7 Dias */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {weekDays.map((day) => {
            const isSelected = day.index === selectedDayIndex;
            return (
              <button
                key={day.index}
                onClick={() => setSelectedDayIndex(day.index)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex flex-col items-center min-w-[76px] relative cursor-pointer ${
                  isSelected
                    ? 'bg-[#bbf426] text-black shadow-md shadow-[#bbf426]/20 ring-2 ring-[#bbf426]/40'
                    : isLight
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      : 'bg-[#121f18] text-slate-300 hover:bg-[#1a2d24] border border-[#21372b]'
                }`}
              >
                {day.isToday && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                )}
                <span className="text-[10px] uppercase font-black">{day.shortName}</span>
                <span className="text-xs font-mono font-bold">{day.formatted}</span>
              </button>
            );
          })}
        </div>

        {/* Botão Atalho Hoje & Indicador */}
        <div className="flex items-center gap-2 self-end md:self-auto">
          <button
            onClick={() => {
              const todayIdx = weekDays.findIndex(d => d.isToday);
              if (todayIdx >= 0) setSelectedDayIndex(todayIdx);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              activeDay.isToday
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                : isLight
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                  : 'bg-[#121f18] hover:bg-[#1a2d24] border-[#21372b] text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Focar no Dia de Hoje</span>
          </button>
        </div>

      </div>

      {/* Painel Operação do Dia (Live Dispatch & KPIs) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        
        <div className={`p-3.5 rounded-2xl border transition-all ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0b1411] border-[#17251e]'
        }`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Escalados no Dia</span>
            <UserCheck className={`w-4 h-4 ${isLight ? 'text-emerald-600' : 'text-[#bbf426]'}`} />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono tracking-tight">{dayStats.workingCount}</span>
            <span className="text-[11px] text-slate-400">de {drivers.length} motoristas</span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border transition-all ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0b1411] border-[#17251e]'
        }`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {activeDay.isToday ? 'Em Rota Agora' : 'Folgas / DSR'}
            </span>
            {activeDay.isToday ? (
              <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
            ) : (
              <Coffee className="w-4 h-4 text-amber-500" />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono tracking-tight text-emerald-600 dark:text-[#bbf426]">
              {activeDay.isToday ? dayStats.onTheRoadNowCount : dayStats.restCount}
            </span>
            <span className="text-[11px] text-slate-400">
              {activeDay.isToday ? 'veículos em trânsito' : 'descanso programado'}
            </span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border transition-all ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0b1411] border-[#17251e]'
        }`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Turno Noturno</span>
            <Moon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono tracking-tight text-indigo-600 dark:text-indigo-400">
              {dayStats.nightShiftCount}
            </span>
            <span className="text-[11px] text-slate-400">saídas 22h-05h</span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border transition-all ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0b1411] border-[#17251e]'
        }`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className={`font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Pico de Saídas</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black font-mono tracking-tight">{dayStats.peakHourFormatted}</span>
            <span className="text-[11px] text-slate-400">({dayStats.maxDepartures} saídas)</span>
          </div>
        </div>

      </div>

      {/* Barra de Filtros e Busca */}
      <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#bbf426]'}`} />
          {dynamicCategoryList.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-[#bbf426] text-black'
                  : isLight
                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    : 'bg-[#121f18] text-slate-300 hover:bg-[#1a2d24]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs select-none">
            <input
              type="checkbox"
              checked={showOnlyWorking}
              onChange={(e) => setShowOnlyWorking(e.target.checked)}
              className="rounded text-[#bbf426] focus:ring-0"
            />
            <span>Apenas em Atividade</span>
          </label>

          <div className="relative min-w-[200px]">
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
            <input
              type="text"
              placeholder="Buscar motorista ou matrícula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-8 pr-3 py-1 rounded-xl text-xs outline-none ${
                isLight 
                  ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                  : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-500'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Visualizador Gantt de 24 Horas */}
      <div className={`rounded-2xl shadow-xl border overflow-hidden transition-colors ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        
        {/* Cabeçalho da Escala de 24 Horas */}
        <div className={`p-3 border-b flex items-center justify-between text-xs ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0b] border-[#15241d]'
        }`}>
          <div className="flex items-center gap-2">
            <Clock className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`} />
            <span className="font-extrabold text-xs uppercase tracking-wider">
              Linha do Tempo 24h: {activeDay.fullName} ({activeDay.formatted})
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-indigo-950/80 border border-indigo-700"></span>
              <span className="text-indigo-400 font-medium">Faixa Noturna (22h - 05h)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#bbf426] border border-black/30"></span>
              <span className={isLight ? 'text-slate-700' : 'text-slate-300'}>Jornada Ativa</span>
            </div>
          </div>
        </div>

        {/* Quadro com Eixo Temporal Horizontal */}
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            
            {/* Régua de Horas (00h a 23h) */}
            <div className={`grid grid-cols-[240px_1fr] border-b text-[10px] font-mono font-bold ${
              isLight ? 'bg-slate-100 border-slate-200 text-slate-600' : 'bg-[#060c0a] border-[#17251e] text-slate-400'
            }`}>
              <div className="py-2.5 px-4 border-r border-slate-200 dark:border-[#17251e] uppercase tracking-wider text-[11px] font-sans">
                Motorista
              </div>
              
              <div className="grid grid-cols-24 relative">
                {HOURS_24.map(hour => {
                  const isNight = hour >= 22 || hour < 5;
                  return (
                    <div
                      key={hour}
                      className={`py-2 text-center border-r border-slate-200 dark:border-[#17251e]/60 ${
                        isNight ? (isLight ? 'bg-indigo-50/60 text-indigo-900 font-black' : 'bg-indigo-950/30 text-indigo-300 font-black') : ''
                      }`}
                    >
                      {String(hour).padStart(2, '0')}h
                    </div>
                  );
                })}

                {/* Marcador Vertical da Hora Atual ("Agora") */}
                {activeDay.isToday && (
                  <div
                    className="absolute top-0 bottom-0 z-30 pointer-events-none flex flex-col items-center"
                    style={{
                      left: `${(currentTimeMinutes / (24 * 60)) * 100}%`
                    }}
                  >
                    <div className="bg-rose-500 text-white text-[9px] font-bold px-1 rounded-b shadow-md -translate-x-1/2">
                      Agora
                    </div>
                    <div className="w-0.5 h-full bg-rose-500/80 shadow-sm shadow-rose-500"></div>
                  </div>
                )}
              </div>
            </div>

            {/* Linhas por Motorista */}
            <div className={`divide-y text-xs ${
              isLight ? 'divide-slate-200' : 'divide-[#17251e]'
            }`}>
              {filteredDrivers.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  Nenhum motorista encontrado com os filtros selecionados.
                </div>
              ) : (
                filteredDrivers.map(driver => {
                  const entry = schedule[`${activeDay.dateKey}_${driver.id}`];
                  const driverViolations = dayViolationsMap[driver.id] || [];
                  const hasViolation = driverViolations.length > 0;
                  const ganttData = getGanttBarSegments(entry?.startTime, entry?.expectedReturnTime);
                  const isRest = entry && ['FOLGA', 'DSR', 'FÉRIAS', 'ATESTADO'].includes(entry.status.toUpperCase());
                  const daily = calculateDailyShiftHours(entry, statusMap);

                  return (
                    <div
                      key={driver.id}
                      className={`grid grid-cols-[240px_1fr] transition-colors group ${
                        isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'
                      }`}
                    >
                      
                      {/* Coluna do Motorista */}
                      <div className={`py-3 px-4 border-r flex flex-col justify-center gap-1 ${
                        isLight ? 'border-slate-200' : 'border-[#17251e]'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className={`font-bold text-xs truncate max-w-[150px] ${
                            isLight ? 'text-slate-900' : 'text-slate-100'
                          }`} title={driver.name}>
                            {driver.name}
                          </span>
                          {hasViolation && (
                            <span 
                              className="w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px] shadow"
                              title={driverViolations.map(v => v.title).join('\n')}
                            >
                              <AlertTriangle className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                          {(driver.categories || []).map((c, i) => {
                            const catObj = categoryMap.get(c);
                            const displayName = catObj ? catObj.name : c;
                            return (
                              <span key={i} className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-[#14261d] text-[#bbf426] border-[#213f30]'
                              }`}>
                                {displayName}
                              </span>
                            );
                          })}
                        </div>

                        {entry && entry.status && (
                          <div className="text-[10px] flex items-center gap-1.5 font-mono">
                            <span className="font-bold opacity-80 uppercase">{entry.status}</span>
                            {daily.netWorkedMinutes > 0 && (
                              <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                                • {formatDurationHoursMinutes(daily.netWorkedMinutes)}
                              </span>
                            )}
                            {daily.nightShiftMinutes > 0 && (
                              <span className="text-indigo-400 flex items-center gap-0.5" title="Horas no período noturno">
                                <Moon className="w-2.5 h-2.5" /> {formatDurationHoursMinutes(daily.nightShiftMinutes)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Faixa Gantt das 24 Horas (Zona de Arrastar e Soltar) */}
                      <div 
                        onClick={() => onOpenCellModal(activeDay.dateKey, driver)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDragEnter={(e) => {
                          e.preventDefault();
                          setDragOverDriverId(driver.id);
                        }}
                        onDragLeave={(e) => {
                          if (dragOverDriverId === driver.id) setDragOverDriverId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const targetDriverId = driver.id;
                          if (draggedDriverId && draggedDriverId !== targetDriverId) {
                            onReassignScheduleEntry?.(activeDay.dateKey, draggedDriverId, activeDay.dateKey, targetDriverId);
                          }
                          setDraggedDriverId(null);
                          setDragOverDriverId(null);
                        }}
                        className={`relative h-16 w-full cursor-pointer flex items-center transition-all ${
                          dragOverDriverId === driver.id && draggedDriverId !== driver.id
                            ? 'bg-[#bbf426]/15 ring-2 ring-[#bbf426] ring-inset'
                            : ''
                        }`}
                        title={entry ? "Clique para editar • Arraste a barra para remanejar para outro motorista" : "Clique para lançar escala • Solte uma rota aqui para atribuir"}
                      >
                        {/* Linhas de Grade de Fundo (24 colunas) */}
                        <div className="absolute inset-0 grid grid-cols-24 pointer-events-none">
                          {HOURS_24.map(h => {
                            const isNight = h >= 22 || h < 5;
                            return (
                              <div
                                key={h}
                                className={`border-r border-slate-200/50 dark:border-[#17251e]/40 ${
                                  isNight ? (isLight ? 'bg-indigo-50/30' : 'bg-indigo-950/20') : ''
                                }`}
                              ></div>
                            );
                          })}
                        </div>

                        {/* Indicador Flutuante de Drop Zone */}
                        {dragOverDriverId === driver.id && draggedDriverId !== driver.id && (
                          <div className="absolute inset-x-2 inset-y-1.5 z-20 rounded-xl border-2 border-dashed border-[#bbf426] bg-[#bbf426]/20 flex items-center justify-center text-xs font-bold text-slate-900 dark:text-[#bbf426] pointer-events-none shadow-lg animate-pulse backdrop-blur-[1px]">
                            <span>Solte para remanejar para {driver.name}</span>
                          </div>
                        )}

                        {/* Barra de Folga / DSR (Draggable) */}
                        {isRest && (
                          <div 
                            draggable={true}
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDraggedDriverId(driver.id);
                              e.dataTransfer.setData('text/plain', JSON.stringify({ sourceDriverId: driver.id, dateKey: activeDay.dateKey }));
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggedDriverId(null);
                              setDragOverDriverId(null);
                            }}
                            className={`mx-4 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/50 text-slate-500 text-xs font-bold flex items-center gap-1.5 cursor-grab active:cursor-grabbing hover:border-slate-500 transition-all ${
                              draggedDriverId === driver.id ? 'opacity-40 scale-95' : ''
                            }`}
                          >
                            <GripVertical className="w-3.5 h-3.5 opacity-60" />
                            <Coffee className="w-3.5 h-3.5" />
                            <span>Descanso Programado ({entry?.status})</span>
                          </div>
                        )}

                        {/* Barra(s) de Jornada Ativa (Draggable) */}
                        {ganttData && !isRest && (
                          <>
                            {ganttData.segments.map((seg, segIdx) => (
                              <div
                                key={segIdx}
                                draggable={true}
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  setDraggedDriverId(driver.id);
                                  e.dataTransfer.setData('text/plain', JSON.stringify({ sourceDriverId: driver.id, dateKey: activeDay.dateKey }));
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => {
                                  setDraggedDriverId(null);
                                  setDragOverDriverId(null);
                                }}
                                className={`absolute h-9 rounded-xl px-2 flex items-center justify-between text-[11px] font-bold shadow-md select-none transition-transform hover:scale-[1.01] overflow-hidden text-black cursor-grab active:cursor-grabbing ${
                                  draggedDriverId === driver.id ? 'opacity-40 scale-95 ring-2 ring-dashed ring-black' : ''
                                }`}
                                style={{
                                  left: `${seg.left}%`,
                                  width: `${seg.width}%`,
                                  backgroundColor: '#bbf426',
                                  border: '1px solid #9cdb18'
                                }}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <GripVertical className="w-3.5 h-3.5 opacity-70 shrink-0" />
                                  {entry?.routeCode ? (
                                    <span className="font-mono font-black tracking-tight">{entry.routeCode}</span>
                                  ) : (
                                    <span className="font-mono">{entry?.status}</span>
                                  )}
                                  <span className="text-[9px] opacity-85 font-mono hidden sm:inline">{seg.label}</span>
                                </div>

                                {entry?.breakMinutes && entry.breakMinutes > 0 && (
                                  <span className="text-[9px] px-1 py-0.2 rounded bg-black/20 text-black font-mono font-bold shrink-0 ml-1">
                                    {entry.breakMinutes}m pausa
                                  </span>
                                )}
                              </div>
                            ))}
                          </>
                        )}

                        {/* Sem Lançamento */}
                        {!entry?.status && !dragOverDriverId && (
                          <div className="text-[11px] text-slate-400 dark:text-slate-600 pl-4 italic opacity-60 hover:opacity-100 flex items-center gap-1">
                            <span>+ Clique para lançar escala</span>
                          </div>
                        )}

                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
