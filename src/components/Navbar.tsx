import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Truck, 
  Calendar, 
  Users, 
  BookOpen, 
  ShieldCheck, 
  Palette, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  RotateCcw, 
  AlertTriangle,
  User as UserIcon,
  LogOut,
  Sun,
  Moon,
  SlidersHorizontal,
  Download,
  FileUp,
  MessageSquare,
  CheckCircle2,
  Printer,
  Cpu,
  Crown,
  Building2
} from 'lucide-react';
import { WeekStats, User, FinalizedScheduleRecord, DistributionCenter } from '../types';
import { useTheme } from '../context/ThemeContext';
import { getRoleDisplayName } from '../utils/auth';

const MONTH_NAMES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const WEEK_DAYS_HEADER = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function computeISOWeekNumber(d: Date): number {
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay()) + 7) % 7);
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

interface HeaderNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentMonday: Date;
  weekNumber: number;
  dateRangeFormatted: string;
  distributionCenters?: DistributionCenter[];
  selectedCd?: string;
  onSelectCd?: (cd: string) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onSelectDate: (dateStr: string) => void;
  onResetToday: () => void;
  weekStats: WeekStats;
  currentUser: User;
  onOpenProfile: () => void;
  onLogout: () => void;
  onToggleQuickCatalog?: () => void;
  isQuickCatalogOpen?: boolean;
  onExportCSV?: () => void;
  onOpenPrintPDF?: () => void;
  onOpenPdfImport?: () => void;
  isFinalized?: boolean;
  onOpenFinalizeModal?: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  setActiveTab,
  currentMonday,
  weekNumber,
  dateRangeFormatted,
  distributionCenters = [],
  selectedCd = 'ALL',
  onSelectCd,
  onPrevWeek,
  onNextWeek,
  onSelectDate,
  onResetToday,
  weekStats,
  currentUser,
  onOpenProfile,
  onLogout,
  onToggleQuickCatalog,
  isQuickCatalogOpen = false,
  onExportCSV,
  onOpenPrintPDF,
  onOpenPdfImport,
  isFinalized = false,
  onOpenFinalizeModal
}) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  const [isCdDropdownOpen, setIsCdDropdownOpen] = useState(false);
  const cdDropdownRef = useRef<HTMLDivElement>(null);

  // Fechar dropdown de CD ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (cdDropdownRef.current && !cdDropdownRef.current.contains(event.target as Node)) {
        setIsCdDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Estado e Referência do Popover do Calendário
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [viewYear, setViewYear] = useState(() => currentMonday.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => currentMonday.getMonth());

  // Sempre que o calendário abrir ou a semana atual mudar, sincroniza o mês visualizado
  useEffect(() => {
    if (isCalendarOpen) {
      setViewYear(currentMonday.getFullYear());
      setViewMonth(currentMonday.getMonth());
    }
  }, [isCalendarOpen, currentMonday]);

  // Fecha o menu suspenso e o calendário ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsCalendarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Navegação no Popover do Calendário
  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleSelectDay = (dateKey: string) => {
    onSelectDate(dateKey);
    setIsCalendarOpen(false);
  };

  // Cálculo da Grade Semanal do Mês para o Calendário
  const calendarGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const dayOfWeek = (firstDay.getDay() + 6) % 7; // 0 = Seg, 6 = Dom
    const startDate = new Date(viewYear, viewMonth, 1 - dayOfWeek);

    const weeks = [];
    const curr = new Date(startDate);
    const today = new Date();
    const todayDateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    // Início e fim da semana ativa
    const currentMondayTimestamp = new Date(currentMonday.getFullYear(), currentMonday.getMonth(), currentMonday.getDate()).getTime();
    const currentSundayTimestamp = currentMondayTimestamp + 6 * 24 * 60 * 60 * 1000;

    for (let w = 0; w < 6; w++) {
      const days = [];
      const mondayOfRow = new Date(curr);
      const rowMondayKey = `${mondayOfRow.getFullYear()}-${String(mondayOfRow.getMonth() + 1).padStart(2, '0')}-${String(mondayOfRow.getDate()).padStart(2, '0')}`;
      let isRowSelected = false;

      for (let d = 0; d < 7; d++) {
        const dObj = new Date(curr);
        const y = dObj.getFullYear();
        const m = String(dObj.getMonth() + 1).padStart(2, '0');
        const day = String(dObj.getDate()).padStart(2, '0');
        const dateKey = `${y}-${m}-${day}`;
        const isCurrentMonth = dObj.getMonth() === viewMonth;
        const isToday = dateKey === todayDateKey;
        
        const dTime = new Date(y, dObj.getMonth(), dObj.getDate()).getTime();
        const isSelectedWeek = dTime >= currentMondayTimestamp && dTime <= currentSundayTimestamp;
        if (isSelectedWeek) {
          isRowSelected = true;
        }

        days.push({
          date: dObj,
          dateKey,
          dayNumber: dObj.getDate(),
          isCurrentMonth,
          isToday,
          isSelectedWeek
        });

        curr.setDate(curr.getDate() + 1);
      }

      const weekNum = computeISOWeekNumber(mondayOfRow);
      weeks.push({
        weekNum,
        days,
        isRowSelected,
        mondayDateKey: rowMondayKey
      });

      // Se já passou do mês visualizado e a semana terminou, podemos encerrar
      if (w >= 4 && curr.getMonth() !== viewMonth) {
        break;
      }
    }

    return weeks;
  }, [viewYear, viewMonth, currentMonday]);

  const complianceColor = weekStats.complianceRate === 100 
    ? (isLight 
        ? 'text-emerald-800 bg-emerald-100/90 border-emerald-300' 
        : 'text-[#000000] bg-[#b7e800] border-[#b7e800] font-black')
    : weekStats.complianceRate >= 80 
      ? (isLight 
          ? 'text-amber-800 bg-amber-100 border-amber-300' 
          : 'text-amber-300 bg-amber-950/40 border-amber-800/60') 
      : (isLight 
          ? 'text-rose-800 bg-rose-100 border-rose-300' 
          : 'text-rose-400 bg-rose-950/50 border-rose-800/60');

  const tabLabels: Record<string, string> = {
    escala: 'Grade Semanal',
    motoristas: 'Motoristas',
    catalogo: 'Catálogo de Rotas',
    auditoria: 'Auditoria da Escala',
    cores: 'Gestão de Status'
  };

  return (
    <header className={`${isLight ? 'bg-white/95 border-[#e2e8f0] text-[#0f172a] shadow-xs' : 'bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-[#ffffff] shadow-xl'} border-b sticky top-0 z-30 backdrop-blur-md transition-colors duration-200`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2.5 gap-3">
          
          {/* Logo Martin Brower Ampliado com Nome da Aplicação */}
          <button
            onClick={() => setActiveTab('escala')}
            className="flex items-center gap-3.5 group cursor-pointer text-left focus:outline-none"
            title="Voltar para a Grade Semanal"
          >
            <div className="w-10 h-10 rounded-xl bg-[#b7e800] text-[#000000] flex items-center justify-center font-black shadow-md shadow-[#b7e800]/20 ring-1 ring-[#b7e800]/40 shrink-0 transition-transform group-hover:scale-105">
              <Truck className="w-5.5 h-5.5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className={`text-xs font-black tracking-wider uppercase ${isLight ? 'text-emerald-700' : 'text-[#b7e800]'}`}>
                  MARTIN BROWER
                </span>
              </div>
              <h1 className={`text-base font-black tracking-tight leading-tight ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
                Gestão de Escalas
              </h1>
            </div>
          </button>

          {/* Centro: Seletor Global de CD, Controle de Semanas, Referência e Calendário Popover */}
          <div className="flex items-center gap-2 relative" ref={calendarRef}>
            
            {/* Seletor Global de Centro de Distribuição (CD) */}
            {onSelectCd && (
              <div className="relative" ref={cdDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsCdDropdownOpen(!isCdDropdownOpen)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none shadow-xs ${
                    isCdDropdownOpen
                      ? (isLight ? 'bg-emerald-50 text-emerald-900 border-emerald-400 ring-2 ring-emerald-400/20' : 'bg-[#131916] text-[#b7e800] border-[#b7e800]/60 ring-2 ring-[#b7e800]/20')
                      : (isLight ? 'bg-[#f1f5f9] hover:bg-[#e2e8f0] border-[#e2e8f0] text-slate-800' : 'bg-[#131916] hover:bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-slate-100')
                  }`}
                  title="Filtrar ou selecionar Centro de Distribuição (CD)"
                >
                  <Building2 className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-[#b7e800]'}`} />
                  <span className="font-black">{selectedCd === 'ALL' ? 'Todos os CDs' : selectedCd}</span>
                  <ChevronDown className={`w-3 h-3 opacity-60 transition-transform duration-200 ${isCdDropdownOpen ? 'rotate-180 opacity-100' : ''}`} />
                </button>

                {isCdDropdownOpen && (
                  <div className={`absolute top-full mt-2 left-0 z-50 w-64 p-2 rounded-2xl border shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 ${
                    isLight ? 'bg-white/98 border-[#e2e8f0] text-slate-900 shadow-slate-200/80' : 'bg-[#1b2420]/98 border-[rgba(255,255,255,0.09)] text-slate-100 shadow-black/80'
                  }`}>
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider opacity-60">
                      Unidade de Atendimento (CD)
                    </div>
                    <button
                      type="button"
                      onClick={() => { onSelectCd('ALL'); setIsCdDropdownOpen(false); }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        selectedCd === 'ALL'
                          ? 'bg-[#b7e800] text-black font-black'
                          : (isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-[#24302b] text-slate-200')
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 opacity-80" />
                        <span>Todos os CDs (Visão Geral)</span>
                      </div>
                      {selectedCd === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                    <div className="my-1 border-t border-inherit opacity-40" />
                    <div className="max-h-56 overflow-y-auto space-y-1">
                      {distributionCenters.map(cd => {
                        const isSelected = selectedCd?.toUpperCase() === cd.code.toUpperCase();
                        return (
                          <button
                            key={cd.id}
                            type="button"
                            onClick={() => { onSelectCd(cd.code); setIsCdDropdownOpen(false); }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-[#b7e800] text-black font-black'
                                : (isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-[#24302b] text-slate-200')
                            }`}
                          >
                            <div className="truncate pr-2">
                              <div className="font-black text-xs">{cd.code}</div>
                              <div className="text-[10px] opacity-70 truncate">{cd.name}</div>
                            </div>
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Seletor de Semana Principal com Abertura de Calendário */}
            <div className={`flex items-center rounded-xl p-0.5 shadow-inner border transition-all ${
              isCalendarOpen 
                ? (isLight ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-400/20' : 'bg-[#131916] border-[#b7e800]/60 ring-2 ring-[#b7e800]/20')
                : (isLight ? 'bg-[#f1f5f9] border-[#e2e8f0]' : 'bg-[#131916] border-[rgba(255,255,255,0.09)]')
            }`}>
              <button 
                onClick={onPrevWeek}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isLight 
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#1b2420]'
                }`}
                title="Semana Anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {/* Botão de Range de Data / Semana que abre o Calendário */}
              <button
                type="button"
                onClick={() => setIsCalendarOpen(!isCalendarOpen)}
                className={`flex items-center px-2 py-1 gap-1.5 rounded-lg transition-all cursor-pointer select-none group ${
                  isCalendarOpen
                    ? (isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-[#1b2420] text-white')
                    : (isLight ? 'hover:bg-white/80 text-slate-800' : 'hover:bg-[#1b2420] text-slate-100')
                }`}
                title="Clique para abrir o calendário e navegar pelas semanas ou datas"
              >
                <Calendar className={`w-3.5 h-3.5 transition-transform group-hover:scale-110 ${
                  isLight ? 'text-emerald-600' : 'text-[#b7e800]'
                }`} />
                
                <span className="text-xs font-bold tracking-tight">
                  {dateRangeFormatted}
                </span>

                <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded border transition-colors ${
                  isLight 
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 group-hover:bg-emerald-100' 
                    : 'bg-[#1b2420] text-[#b7e800] border-[rgba(255,255,255,0.09)] group-hover:border-[#b7e800]/60'
                }`}>
                  Sem. {weekNumber}
                </span>

                <ChevronDown className={`w-3 h-3 opacity-60 transition-transform duration-200 ${
                  isCalendarOpen ? 'rotate-180 text-emerald-600 dark:text-[#b7e800] opacity-100' : ''
                }`} />
              </button>

              <button 
                onClick={onNextWeek}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isLight 
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-white' 
                    : 'text-[#94a3b8] hover:text-white hover:bg-[#1b2420]'
                }`}
                title="Próxima Semana"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* POPOVER DO CALENDÁRIO INTERATIVO */}
            {isCalendarOpen && (
              <div 
                className={`absolute top-full mt-2 left-1/2 -translate-x-1/2 z-50 w-84 sm:w-92 p-4 rounded-2xl border shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 ${
                  isLight 
                    ? 'bg-white/98 border-[#e2e8f0] text-slate-900 shadow-slate-200/80' 
                    : 'bg-[#1b2420]/98 border-[rgba(255,255,255,0.09)] text-slate-100 shadow-black/80'
                }`}
              >
                {/* Cabeçalho do Mês / Ano */}
                <div className="flex items-center justify-between pb-3 border-b border-inherit">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isLight ? 'bg-slate-50 hover:bg-slate-100 border-[#e2e8f0] text-slate-700' : 'bg-[#131916] hover:bg-[#24302b] border-[rgba(255,255,255,0.09)] text-slate-200'
                      }`}
                      title="Mês Anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isLight ? 'bg-slate-50 hover:bg-slate-100 border-[#e2e8f0] text-slate-700' : 'bg-[#131916] hover:bg-[#24302b] border-[rgba(255,255,255,0.09)] text-slate-200'
                      }`}
                      title="Próximo Mês"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-center">
                    <h3 className="text-xs font-black uppercase tracking-wider">
                      {MONTH_NAMES_PT[viewMonth]} {viewYear}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setViewYear(now.getFullYear());
                      setViewMonth(now.getMonth());
                      onResetToday();
                      setIsCalendarOpen(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      isLight 
                        ? 'bg-slate-100 hover:bg-slate-200 border-[#e2e8f0] text-slate-700' 
                        : 'bg-[#131916] hover:bg-[#24302b] border-[rgba(255,255,255,0.09)] text-[#b7e800]'
                    }`}
                  >
                    Hoje
                  </button>
                </div>

                {/* Cabeçalho dos Dias da Semana */}
                <div className="grid grid-cols-8 gap-1 pt-3 pb-1 text-center text-[10px] font-bold uppercase tracking-wider opacity-60">
                  <div className="text-center">Sem</div>
                  {WEEK_DAYS_HEADER.map((dayName, idx) => (
                    <div key={idx} className={idx >= 5 ? (isLight ? 'text-amber-700' : 'text-amber-400') : ''}>
                      {dayName}
                    </div>
                  ))}
                </div>

                {/* Grade das Semanas do Mês */}
                <div className="space-y-1 pt-1">
                  {calendarGrid.map((weekRow, wIdx) => {
                    const isSelected = weekRow.isRowSelected;

                    return (
                      <div 
                        key={wIdx} 
                        className={`grid grid-cols-8 gap-1 items-center p-0.5 rounded-xl transition-all ${
                          isSelected 
                            ? (isLight ? 'bg-emerald-100/90 ring-1 ring-emerald-400/40' : 'bg-[#131916] ring-1 ring-[#b7e800]/40') 
                            : 'hover:bg-slate-100/60 dark:hover:bg-[#24302b]/60'
                        }`}
                      >
                        {/* Botão da Semana (Sem. XX) */}
                        <button
                          type="button"
                          onClick={() => handleSelectDay(weekRow.mondayDateKey)}
                          className={`py-1 rounded-lg text-[10px] font-mono font-extrabold transition-all cursor-pointer text-center ${
                            isSelected 
                              ? (isLight ? 'bg-emerald-700 text-white shadow-xs' : 'bg-[#b7e800] text-[#000000] shadow-xs') 
                              : (isLight ? 'text-slate-500 hover:text-emerald-700 hover:bg-slate-200' : 'text-[#94a3b8] hover:text-[#b7e800] hover:bg-[#1b2420]')
                          }`}
                          title={`Selecionar toda a Semana ${weekRow.weekNum}`}
                        >
                          S{weekRow.weekNum}
                        </button>

                        {/* 7 Dias da Semana */}
                        {weekRow.days.map((dayItem, dIdx) => {
                          const isCurrentMonth = dayItem.isCurrentMonth;
                          const isToday = dayItem.isToday;

                          return (
                            <button
                              key={dIdx}
                              type="button"
                              onClick={() => handleSelectDay(dayItem.dateKey)}
                              className={`h-7 rounded-lg text-xs font-mono font-bold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                                isSelected
                                  ? (isLight 
                                      ? 'text-slate-950 hover:bg-emerald-200' 
                                      : 'text-white hover:bg-[#24302b]')
                                  : isCurrentMonth
                                    ? (isLight ? 'text-slate-800 hover:bg-slate-200' : 'text-slate-200 hover:bg-[#1b2420]')
                                    : (isLight ? 'text-slate-300 hover:bg-slate-100' : 'text-slate-600 hover:bg-[#131916]')
                              } ${isToday ? 'ring-1 ring-amber-500 font-black' : ''}`}
                              title={`${dayItem.dayNumber} de ${MONTH_NAMES_PT[dayItem.date.getMonth()]} de ${dayItem.date.getFullYear()}`}
                            >
                              <span>{dayItem.dayNumber}</span>
                              {isToday && (
                                <span className="w-1 h-1 rounded-full bg-amber-500 absolute bottom-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                {/* Rodapé do Popover com Atalhos */}
                <div className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-1 text-[11px] ${
                  isLight ? 'border-[#e2e8f0] text-slate-600' : 'border-[rgba(255,255,255,0.09)] text-[#94a3b8]'
                }`}>
                  <button
                    type="button"
                    onClick={() => { onPrevWeek(); setIsCalendarOpen(false); }}
                    className="hover:text-emerald-600 dark:hover:text-[#b7e800] font-semibold cursor-pointer"
                  >
                    ← Anterior
                  </button>

                  <div className="flex items-center gap-1.5 text-[10px] font-mono opacity-70">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Hoje</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => { onNextWeek(); setIsCalendarOpen(false); }}
                    className="hover:text-emerald-600 dark:hover:text-[#b7e800] font-semibold cursor-pointer"
                  >
                    Próxima →
                  </button>
                </div>

              </div>
            )}

            {/* Botão Hoje na barra */}
            <button
              onClick={onResetToday}
              className={`hidden sm:flex px-2.5 py-1.5 rounded-xl text-xs font-semibold border items-center gap-1.5 transition-colors shadow-xs cursor-pointer ${
                isLight 
                  ? 'bg-[#f1f5f9] hover:bg-[#e2e8f0] border-[#e2e8f0] text-[#475569]' 
                  : 'bg-[#131916] hover:bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-[#94a3b8] hover:text-white'
              }`}
              title="Voltar para a semana de referência atual"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Hoje</span>
            </button>

            {/* Alertas de Conformidade */}
            {isAdmin && weekStats.totalViolations > 0 && (
              <button
                onClick={() => setActiveTab('auditoria')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-transform hover:scale-105 cursor-pointer ${complianceColor}`}
                title="Ver inconsistências na auditoria"
              >
                <AlertTriangle className="w-3.5 h-3.5 animate-pulse text-amber-500" />
                <span className="hidden md:inline">{weekStats.totalViolations} Alerta(s)</span>
              </button>
            )}

            {/* BOTÃO PRINCIPAL: EFETIVAR ESCALA & DISPARO WHATSAPP */}
            {onOpenFinalizeModal && (
              <button
                onClick={onOpenFinalizeModal}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm hover:scale-[1.02] ${
                  isFinalized
                    ? (isLight
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200'
                        : 'bg-[#183a27] text-[#25D366] border border-[#25D366]/40 hover:bg-[#204932]')
                    : (isLight
                        ? 'bg-[#25D366] text-black hover:bg-[#20b858] shadow-[#25D366]/20'
                        : 'bg-[#25D366] text-black hover:bg-[#20b858] shadow-[#25D366]/30')
                }`}
                title="Efetivar escala semanal e enviar mensagens via WhatsApp aos motoristas"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{isFinalized ? 'Escala Efetivada' : 'Efetivar Escala'}</span>
                <span className="lg:hidden">WhatsApp</span>
                {isFinalized && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-[#25D366]" />}
              </button>
            )}
          </div>

          {/* Canto Direito: Botão Ícone Mais Opções (Sem Texto) + Perfil */}
          <div className="flex items-center gap-2">

            {/* Alternar Tema */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl border flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
                isLight 
                  ? 'bg-[#f1f5f9] hover:bg-[#e2e8f0] border-[#e2e8f0] text-slate-700' 
                  : 'bg-[#131916] hover:bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-slate-200'
              }`}
              title={isLight ? 'Mudar para Tema Escuro' : 'Mudar para Tema Claro'}
            >
              {isLight ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-[#b7e800]" />}
            </button>

            {/* BOTÃO MAIS OPÇÕES - APENAS ÍCONE */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className={`p-2 rounded-xl text-xs font-bold border transition-all shadow-xs flex items-center justify-center cursor-pointer ${
                  isMenuOpen || activeTab !== 'escala'
                    ? (isLight 
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-400 ring-2 ring-emerald-400/20' 
                        : 'bg-[#24302b] text-[#b7e800] border-[#b7e800]/50 ring-2 ring-[#b7e800]/20')
                    : (isLight 
                        ? 'bg-[#f1f5f9] hover:bg-[#e2e8f0] border-[#e2e8f0] text-slate-700' 
                        : 'bg-[#131916] hover:bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-[#94a3b8] hover:text-white')
                }`}
                title="Mais Opções & Ferramentas"
                aria-label="Mais Opções"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {/* Dropdown Popover do Menu Clean */}
              {isMenuOpen && (
                <div className={`absolute right-0 mt-2 w-64 rounded-2xl shadow-2xl border p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 ${
                  isLight 
                    ? 'bg-white border-[#e2e8f0] text-slate-800' 
                    : 'bg-[#1b2420] border-[rgba(255,255,255,0.09)] text-slate-100'
                }`}>
                  
                  <div className="px-3 py-1.5 border-b border-inherit mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-60">Módulos & Exportações</span>
                    <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                      currentUser.role === 'TI'
                        ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300'
                        : currentUser.role === 'ADMIN'
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-800 dark:text-[#b7e800]'
                    }`}>
                      {getRoleDisplayName(currentUser.role)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <button
                      onClick={() => { setActiveTab('escala'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                        activeTab === 'escala'
                          ? 'bg-[#b7e800] text-[#000000] font-extrabold'
                          : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200')
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-emerald-500" />
                        <span>Grade Semanal</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('motoristas'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                        activeTab === 'motoristas'
                          ? 'bg-[#b7e800] text-[#000000] font-extrabold'
                          : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200')
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-emerald-500" />
                        <span>Cadastro de Motoristas</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('catalogo'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                        activeTab === 'catalogo'
                          ? 'bg-[#b7e800] text-[#000000] font-extrabold'
                          : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200')
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <BookOpen className="w-4 h-4 text-cyan-500" />
                        <span>Catálogo de Rotas</span>
                      </div>
                    </button>

                    {/* Exportar Escala em PDF / Impressão */}
                    {onOpenPrintPDF && (
                      <button
                        onClick={() => { onOpenPrintPDF(); setIsMenuOpen(false); }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-semibold text-left cursor-pointer ${
                          isLight ? 'hover:bg-slate-100 text-slate-800' : 'hover:bg-[#24302b] text-slate-100'
                        }`}
                        title="Exportar a grade semanal em documento PDF formatado para impressão"
                      >
                        <div className="flex items-center gap-2.5">
                          <Printer className="w-4 h-4 text-rose-500" />
                          <span>Exportar Escala em PDF</span>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/20">
                          PDF
                        </span>
                      </button>
                    )}

                    {onOpenPdfImport && (
                      <button
                        onClick={() => { onOpenPdfImport(); setIsMenuOpen(false); }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                          isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <FileUp className="w-4 h-4 text-emerald-500" />
                          <span>Importar Rotas (PDF)</span>
                        </div>
                      </button>
                    )}

                    {(currentUser.role === 'TI' || currentUser.role === 'ADMIN') && (
                      <button
                        onClick={() => { setActiveTab('auditoria'); setIsMenuOpen(false); }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                          activeTab === 'auditoria'
                            ? 'bg-[#b7e800] text-[#000000] font-extrabold'
                            : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200')
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <ShieldCheck className="w-4 h-4 text-amber-500" />
                          <span>Auditoria da Escala</span>
                        </div>
                        {weekStats.totalViolations > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-600 text-white font-bold">
                            {weekStats.totalViolations}
                          </span>
                        )}
                      </button>
                    )}

                    <button
                      onClick={() => { setActiveTab('cores'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors font-medium text-left cursor-pointer ${
                        activeTab === 'cores'
                          ? 'bg-[#b7e800] text-[#000000] font-extrabold'
                          : (isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200')
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Palette className="w-4 h-4 text-purple-500" />
                        <span>Gestão de Status</span>
                      </div>
                    </button>
                  </div>

                  <div className="my-1.5 border-t border-inherit" />

                  {/* Perfil & Logout */}
                  <div className="space-y-1">
                    <button
                      onClick={() => { onOpenProfile(); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl transition-colors text-left cursor-pointer ${
                        isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#24302b] text-slate-200'
                      }`}
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      <span>Meu Perfil & Segurança</span>
                    </button>

                    <button
                      onClick={() => { onLogout(); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-xl transition-colors text-left text-rose-500 hover:bg-rose-500/10 cursor-pointer`}
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair do Sistema</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Avatar Rápido do Usuário */}
            <button
              onClick={onOpenProfile}
              className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shadow-xs hover:scale-105 transition-transform cursor-pointer ring-1 ${
                currentUser.role === 'TI'
                  ? 'bg-purple-600 text-white ring-purple-400/50 shadow-purple-600/20'
                  : currentUser.role === 'ADMIN'
                    ? 'bg-amber-400 text-black ring-amber-300/50 shadow-amber-400/20'
                    : 'bg-[#b7e800] text-[#000000] ring-[#b7e800]/40'
              }`}
              title={`${currentUser.fullName} (${getRoleDisplayName(currentUser.role)})`}
            >
              {currentUser.role === 'TI' ? <Cpu className="w-4 h-4" /> : currentUser.fullName.charAt(0).toUpperCase()}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
};
