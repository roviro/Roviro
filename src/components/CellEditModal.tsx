import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  Save, 
  Trash2, 
  Clock, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  Calendar, 
  Info,
  Layers,
  ArrowRightLeft,
  History,
  User as UserIcon,
  Sparkles
} from 'lucide-react';
import { 
  Driver, 
  CatalogRoute, 
  StatusConfig, 
  DailyScheduleEntry, 
  RuleViolation,
  SlotAuditLog
} from '../types';
import { 
  isValidRouteCode, 
  isRouteRequiredStatus,
  parseTime, 
  formatDurationHoursMinutes, 
  addDays, 
  parseDateString, 
  formatDateKey,
  checkInterjornada,
  checkFatigueConsecutiveDays,
  checkIntrajornada,
  checkDriverRestrictions,
  findWeeklyRouteConflict
} from '../utils/rulesEngine';
import { formatAuditRelativeTime } from '../utils/auditLogger';
import { useTheme } from '../context/ThemeContext';
import { getStatusBadgeTheme } from '../utils/themeTokens';

interface CellEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  driver?: Driver;
  drivers?: Driver[];
  targetDateStr: string;
  currentEntry?: DailyScheduleEntry;
  catalog: CatalogRoute[];
  statusConfigs: StatusConfig[];
  allScheduleEntries: Record<string, DailyScheduleEntry>;
  onSaveEntry: (entries: DailyScheduleEntry[]) => void;
  onDeleteEntry: (dateStr: string, driverId: string) => void;
}

export const CellEditModal: React.FC<CellEditModalProps> = ({
  isOpen,
  onClose,
  driver,
  drivers = [],
  targetDateStr,
  currentEntry,
  catalog,
  statusConfigs,
  allScheduleEntries,
  onSaveEntry,
  onDeleteEntry
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [activeTab, setActiveTab] = useState<'edit' | 'audit'>('edit');
  const [status, setStatus] = useState<string>(currentEntry?.status || 'ROTA');
  const [routeCode, setRouteCode] = useState<string>(currentEntry?.routeCode || '');
  const [startTime, setStartTime] = useState<string>(currentEntry?.startTime || '06:00');
  const [expectedReturnTime, setExpectedReturnTime] = useState<string>(currentEntry?.expectedReturnTime || '14:30');
  const [breakMinutes, setBreakMinutes] = useState<number>(currentEntry?.breakMinutes ?? 60);
  const [observations, setObservations] = useState<string>(currentEntry?.observations || '');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [routeCodeError, setRouteCodeError] = useState<string | null>(null);
  
  // Lote de datas (para folgas ou férias de múltiplos dias)
  const [isBatchMode, setIsBatchMode] = useState<boolean>(false);
  const [batchStartDate, setBatchStartDate] = useState<string>(targetDateStr || '');
  const [batchEndDate, setBatchEndDate] = useState<string>(targetDateStr || '');

  const auditHistory: SlotAuditLog[] = currentEntry?.auditHistory || [];

  const safeStatusConfigs = Array.isArray(statusConfigs) ? statusConfigs : [];
  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  const safeDrivers = Array.isArray(drivers) ? drivers : [];

  const statusMap = useMemo(() => {
    const map: Record<string, StatusConfig> = {};
    safeStatusConfigs.forEach(s => { if (s && s.key) map[s.key] = s; });
    return map;
  }, [safeStatusConfigs]);

  const selectedStatusConfig = statusMap[status] || safeStatusConfigs[0];
  const isWorkShift = selectedStatusConfig?.isWork;
  const isRouteNameRequired = isRouteRequiredStatus(status);
  const isMissingRequiredRoute = isRouteNameRequired && !routeCode.trim();

  // Limpa erro ao trocar status
  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    setRouteCodeError(null);
  };

  // Atualiza os campos quando a rota do catálogo for selecionada
  const handleSelectCatalogRoute = (code: string) => {
    setRouteCode(code);
    setRouteCodeError(null);
    const found = catalog.find(r => r.code === code);
    if (found) {
      if (found.defaultStartTime) setStartTime(found.defaultStartTime);
      if (found.defaultReturnTime) setExpectedReturnTime(found.defaultReturnTime);
      if (!observations && found.deliveries && found.deliveries.length > 0) {
        setObservations(`Lojas: ${found.deliveries.map(d => d.storeCode).join(' ➔ ')} (${found.totalBoxes || 0} cxs, ${found.totalVolumeM3 || 0} m³)`);
      } else if (!observations && found.description) {
        setObservations(found.description);
      }
    }
  };

  // Cálculo da jornada planejada em tempo real
  const calculatedDuration = useMemo(() => {
    if (!isWorkShift || !startTime || !expectedReturnTime) return null;
    const s = parseTime(startTime);
    const e = parseTime(expectedReturnTime);
    if (!s || !e) return null;

    let total = (e.hours * 60 + e.minutes) - (s.hours * 60 + s.minutes);
    if (total <= 0) total += 24 * 60; // Virada de noite
    return total;
  }, [isWorkShift, startTime, expectedReturnTime]);

  // LIVE RULES SIMULATION: Valida em tempo real antes de salvar
  const { liveViolations, routeConflict } = useMemo(() => {
    const violations: RuleViolation[] = [];

    // Objeto mock provisório
    const mockEntry: DailyScheduleEntry = {
      id: currentEntry?.id || `temp_${Date.now()}`,
      driverId: driver.id,
      date: targetDateStr,
      status,
      routeCode: isWorkShift && routeCode.trim() ? routeCode.trim().toUpperCase() : undefined,
      startTime: isWorkShift ? startTime : undefined,
      expectedReturnTime: isWorkShift ? expectedReturnTime : undefined,
      breakMinutes: isWorkShift ? breakMinutes : undefined,
      observations
    };

    // 0. Validação de Obrigatoriedade de Nomenclatura da Rota / Coleta / Transferência
    if (isRouteNameRequired && !routeCode.trim()) {
      violations.push({
        id: `missing_route_name_${driver.id}_${targetDateStr}`,
        driverId: driver.id,
        driverName: driver.name,
        date: targetDateStr,
        type: 'INCOMPLETE_DATA',
        severity: 'ERROR',
        title: `Bloqueio: Nomenclatura de ${status} Obrigatória`,
        message: `Ao vincular ${status} (Rota, Coleta ou Transferência), o preenchimento da nomenclatura/código é obrigatório. O salvamento está bloqueado até que o identificador seja informado.`,
        metric: 'Identificação da rota não preenchida'
      });
    }

    // 1. Validação de Conflito de Rotas Repetidas na Semana / Mesmo Dia
    let conflictFound: { conflictingDriver: Driver; date: string; isSameDay: boolean } | null = null;
    if (isWorkShift && mockEntry.routeCode) {
      conflictFound = findWeeklyRouteConflict(
        mockEntry.routeCode,
        targetDateStr,
        driver.id,
        allScheduleEntries,
        drivers
      );

      if (conflictFound) {
        const formattedConflictDate = conflictFound.date.split('-').reverse().join('/');
        violations.push({
          id: `route_conflict_${driver.id}_${targetDateStr}`,
          driverId: driver.id,
          date: targetDateStr,
          type: 'ROUTE_CONFLICT',
          severity: 'ERROR',
          title: conflictFound.isSameDay 
            ? 'Bloqueio: Rota Repetida no Mesmo Dia' 
            : 'Bloqueio: Rota Repetida na Semana',
          message: `A rota ${mockEntry.routeCode} já está alocada para ${conflictFound.conflictingDriver.name} no dia ${formattedConflictDate}. Não é permitido mais de um motorista na mesma rota.`,
          metric: `Conflito com: ${conflictFound.conflictingDriver.name} (${formattedConflictDate})`
        });
      }
    }

    // 2. Validação de Restrição do Motorista
    const restrV = checkDriverRestrictions(driver, mockEntry, statusMap);
    if (restrV) violations.push(restrV);

    // 3. Validação de Interjornada com o dia anterior (D-1 -> D)
    const prevDateStr = formatDateKey(addDays(parseDateString(targetDateStr), -1));
    const prevEntry = allScheduleEntries[`${prevDateStr}_${driver.id}`];
    if (prevEntry) {
      const prevInterV = checkInterjornada(prevEntry, mockEntry, driver.name);
      if (prevInterV) violations.push(prevInterV);
    }

    // 4. Validação de Interjornada com o dia seguinte (D -> D+1)
    const nextDateStr = formatDateKey(addDays(parseDateString(targetDateStr), 1));
    const nextEntry = allScheduleEntries[`${nextDateStr}_${driver.id}`];
    if (nextEntry) {
      const nextInterV = checkInterjornada(mockEntry, nextEntry, driver.name);
      if (nextInterV) violations.push(nextInterV);
    }

    // 5. Validação de Fadiga / 6 Dias Consecutivos
    const mockAll = { ...allScheduleEntries, [`${targetDateStr}_${driver.id}`]: mockEntry };
    const fatigueV = checkFatigueConsecutiveDays(driver.id, targetDateStr, mockAll, statusMap, driver.name);
    if (fatigueV) violations.push(fatigueV);

    // 6. Validação de Intrajornada
    const intraV = checkIntrajornada(mockEntry, statusMap, driver.name);
    if (intraV) violations.push(intraV);

    return { liveViolations: violations, routeConflict: conflictFound };
  }, [driver, drivers, targetDateStr, status, routeCode, startTime, expectedReturnTime, breakMinutes, observations, isWorkShift, isRouteNameRequired, statusMap, allScheduleEntries, currentEntry]);

  const hasErrors = liveViolations.some(v => v.severity === 'ERROR');

  const handleSave = () => {
    // Validação estrita de Nomenclatura Obrigatória
    if (isRouteNameRequired && !routeCode.trim()) {
      setRouteCodeError(`A nomenclatura da ${status.toLowerCase()} é obrigatória. Digite o código para salvar.`);
      return;
    }

    // Se rota preenchida e conflito de duplicidade com outro motorista
    if (routeConflict) {
      const formattedConflictDate = routeConflict.date.split('-').reverse().join('/');
      // Se houver conflito, remove a rota duplicada do outro motorista para manter unicidade estrita
      onDeleteEntry(routeConflict.date, routeConflict.conflictingDriver.id);
    }

    if (isBatchMode) {
      const start = parseDateString(batchStartDate);
      const end = parseDateString(batchEndDate);
      if (start > end) {
        return;
      }

      const entriesToSave: DailyScheduleEntry[] = [];
      let curr = new Date(start);
      while (curr <= end) {
        const dStr = formatDateKey(curr);
        entriesToSave.push({
          id: `sch_${driver.id}_${dStr}_${Date.now()}`,
          driverId: driver.id,
          date: dStr,
          status,
          routeCode: isWorkShift ? routeCode.trim().toUpperCase() : undefined,
          startTime: isWorkShift ? startTime : undefined,
          expectedReturnTime: isWorkShift ? expectedReturnTime : undefined,
          breakMinutes: isWorkShift ? breakMinutes : undefined,
          observations: observations.trim() || undefined,
          updatedAt: new Date().toISOString()
        });
        curr = addDays(curr, 1);
      }
      onSaveEntry(entriesToSave);
    } else {
      const singleEntry: DailyScheduleEntry = {
        id: currentEntry?.id || `sch_${driver.id}_${targetDateStr}_${Date.now()}`,
        driverId: driver.id,
        date: targetDateStr,
        status,
        routeCode: isWorkShift ? routeCode.trim().toUpperCase() : undefined,
        startTime: isWorkShift ? startTime : undefined,
        expectedReturnTime: isWorkShift ? expectedReturnTime : undefined,
        breakMinutes: isWorkShift ? breakMinutes : undefined,
        observations: observations.trim() || undefined,
        updatedAt: new Date().toISOString()
      };
      onSaveEntry([singleEntry]);
    }
    onClose();
  };

  const handleExecuteDelete = () => {
    if (driver && targetDateStr) {
      onDeleteEntry(targetDateStr, driver.id);
    }
    onClose();
  };

  if (!isOpen || !driver || !targetDateStr) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className={`border rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors ${
        isLight 
          ? 'bg-white border-[#e2e8f0] text-[#0f172a]' 
          : 'bg-[#161d1a] border-[rgba(255,255,255,0.08)] text-[#ffffff]'
      }`}>
        
        {/* Cabeçalho do Modal */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${
          isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#0d1110] border-[rgba(255,255,255,0.08)]'
        }`}>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-black uppercase tracking-wider ${isLight ? 'text-emerald-700' : 'text-[#b7e800]'}`}>Lançamento de Escala</span>
              <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>•</span>
              <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-600' : 'text-[#94a3b8]'}`}>{(targetDateStr || '').split('-').reverse().join('/')}</span>
            </div>
            <h2 className={`text-base font-extrabold flex items-center gap-2 ${isLight ? 'text-[#0f172a]' : 'text-white'}`}>
              {driver.name}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={onClose}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors border cursor-pointer ${
                isLight 
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200' 
                  : 'bg-[#0d1110] hover:bg-[#1a2320] text-[#94a3b8] hover:text-white border-[rgba(255,255,255,0.08)]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de Abas do Modal (Edição vs Log de Auditoria) */}
        <div className={`px-6 pt-2 border-b flex items-center justify-between gap-2 ${
          isLight ? 'bg-[#f1f5f9] border-[#e2e8f0]' : 'bg-[#0d1110] border-[rgba(255,255,255,0.08)]'
        }`}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-t border-x -mb-[1px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'edit'
                  ? (isLight ? 'bg-white border-[#e2e8f0] text-slate-900 border-b-transparent' : 'bg-[#161d1a] border-[rgba(255,255,255,0.08)] text-[#b7e800] border-b-[#161d1a]')
                  : (isLight ? 'border-transparent text-slate-500 hover:text-slate-800' : 'border-transparent text-[#94a3b8] hover:text-white')
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Escala & Parâmetros</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-t border-x -mb-[1px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'audit'
                  ? (isLight ? 'bg-white border-[#e2e8f0] text-slate-900 border-b-transparent' : 'bg-[#161d1a] border-[rgba(255,255,255,0.08)] text-[#b7e800] border-b-[#161d1a]')
                  : (isLight ? 'border-transparent text-slate-500 hover:text-slate-800' : 'border-transparent text-[#94a3b8] hover:text-white')
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Log de Auditoria</span>
              {auditHistory.length > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-black ${
                  activeTab === 'audit'
                    ? (isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-[#b7e800]/20 text-[#b7e800]')
                    : (isLight ? 'bg-slate-200 text-slate-700' : 'bg-[#0d1110] text-[#94a3b8]')
                }`}>
                  {auditHistory.length}
                </span>
              )}
            </button>
          </div>

          {currentEntry?.lastModifiedBy && (
            <div className="hidden sm:flex items-center gap-1.5 pb-1 text-[11px] font-mono text-[#94a3b8]">
              <Clock className="w-3 h-3 text-[#b7e800]" />
              <span className="truncate max-w-[200px]" title={`Última alteração por ${currentEntry.lastModifiedBy.userName}`}>
                Modificado por <strong className="font-bold">{currentEntry.lastModifiedBy.userName}</strong> ({formatAuditRelativeTime(currentEntry.lastModifiedBy.timestamp)})
              </span>
            </div>
          )}
        </div>

        {/* Corpo do Modal */}
        {activeTab === 'audit' ? (
          <div className={`p-6 overflow-y-auto space-y-4 flex-1 scrollbar-thin ${
            isLight ? 'bg-white' : 'bg-[#0b1411]'
          }`}>
            <div className="flex items-center justify-between pb-2 border-b border-inherit">
              <div className="flex items-center gap-2">
                <History className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`} />
                <h3 className="text-xs font-bold uppercase tracking-wider">Histórico de Modificações deste Slot</h3>
              </div>
              <span className="text-[11px] font-mono opacity-60">{auditHistory.length} registro(s)</span>
            </div>

            {auditHistory.length === 0 ? (
              <div className={`text-center py-12 rounded-2xl border border-dashed ${
                isLight ? 'border-slate-300 text-slate-500 bg-slate-50' : 'border-[#1d3027] text-slate-400 bg-[#08120e]'
              }`}>
                <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-bold">Nenhuma alteração anterior gravada para este slot.</p>
                <p className="text-[11px] opacity-75 mt-0.5 max-w-sm mx-auto">
                  Ao salvar ou editar esta escala, os detalhes do operador, horário e comparativo de mudanças serão armazenados aqui.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {auditHistory.map((item, i) => (
                  <div 
                    key={`audit_${item.id || i}_${i}`}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e1b15] border-[#1d3327]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-inherit">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">
                          <UserIcon className="w-3 h-3" />
                        </div>
                        <span className="text-xs font-bold">{item.userName}</span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                          item.userRole === 'ADMIN'
                            ? (isLight ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-amber-950/60 text-amber-300 border-amber-700/60')
                            : (isLight ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-blue-950/60 text-blue-300 border-blue-700/60')
                        }`}>
                          {item.userRole || 'Operador'}
                        </span>
                      </div>

                      <span className={`text-[11px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        {formatAuditRelativeTime(item.timestamp)}
                      </span>
                    </div>

                    <div className="pt-2 text-xs space-y-1.5">
                      <p className="font-semibold">{item.details}</p>

                      {item.previousValues && item.newValues && (
                        <div className={`mt-1.5 p-2 rounded-xl border text-[11px] font-mono grid grid-cols-1 sm:grid-cols-2 gap-2 ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#182820]'
                        }`}>
                          <div className="opacity-75">
                            <span className="text-[9px] uppercase font-bold block opacity-60">Antes:</span>
                            <span>{item.previousValues.status || '—'} {item.previousValues.routeCode ? `• Rota ${item.previousValues.routeCode}` : ''} {item.previousValues.startTime ? `(${item.previousValues.startTime}-${item.previousValues.expectedReturnTime})` : ''}</span>
                          </div>
                          <div className="font-bold">
                            <span className={`text-[9px] uppercase block ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`}>Depois:</span>
                            <span>{item.newValues.status || '—'} {item.newValues.routeCode ? `• Rota ${item.newValues.routeCode}` : ''} {item.newValues.startTime ? `(${item.newValues.startTime}-${item.newValues.expectedReturnTime})` : ''}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Corpo com Scroll do Formulário */
          <div className={`p-6 overflow-y-auto space-y-5 flex-1 scrollbar-thin ${
            isLight ? 'bg-white' : 'bg-[#0b1411]'
          }`}>
          
          {/* Restrições Operacionais do Motorista */}
          {driver.operationalRestrictions.length > 0 && (
            <div className={`border rounded-xl p-3 text-xs flex items-start gap-2.5 ${
              isLight 
                ? 'bg-amber-50 border-amber-200 text-amber-900' 
                : 'bg-amber-950/30 border-amber-800/60 text-amber-200'
            }`}>
              <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Restrições / Observações do Motorista:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {driver.operationalRestrictions.map((r, i) => (
                    <span key={i} className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                      isLight 
                        ? 'bg-amber-100 text-amber-900 border border-amber-200' 
                        : 'bg-amber-900/60 text-amber-300'
                    }`}>
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Seleção de Status / Atividade */}
          <div>
            <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${
              isLight ? 'text-slate-700' : 'text-slate-300'
            }`}>
              Status / Atividade
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {statusConfigs
                .filter(cfg => cfg.active !== false || cfg.key === status)
                .map(cfg => {
                  const isSelected = status === cfg.key;
                  const badgeStyle = getStatusBadgeTheme(cfg.key, theme, cfg);
                  return (
                    <button
                      key={cfg.key}
                      type="button"
                      onClick={() => handleStatusChange(cfg.key)}
                      style={{
                        backgroundColor: isSelected ? badgeStyle.bg : (isLight ? '#f8fafc' : '#0d1110'),
                        color: isSelected ? badgeStyle.text : (isLight ? '#475569' : '#94a3b8'),
                        borderColor: isSelected ? '#b7e800' : (isLight ? '#e2e8f0' : 'rgba(255,255,255,0.08)')
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center justify-center relative cursor-pointer ${
                        isSelected 
                          ? 'ring-2 ring-[#b7e800] shadow-xs scale-[1.02]' 
                          : (isLight ? 'hover:border-slate-300' : 'hover:border-[rgba(255,255,255,0.18)]')
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: badgeStyle.dot }} />
                        <span>{cfg.key}</span>
                      </div>
                      {cfg.active === false && (
                        <span className="text-[9px] opacity-75 font-normal tracking-tight">(Inativo)</span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Campos Específicos para Jornada de Trabalho (ROTA, COLETA, TRANSFERÊNCIA, ENTREGA, PLANTÃO) */}
          {isWorkShift ? (
            <div className={`border rounded-2xl p-4 space-y-4 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  isLight ? 'text-emerald-800' : 'text-[#bbf426]'
                }`}>
                  <Clock className="w-3.5 h-3.5" /> Detalhes do Turno & Rota
                </span>
                {calculatedDuration !== null && (
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
                    isLight 
                      ? 'text-emerald-800 bg-emerald-100 border-emerald-300' 
                      : 'text-[#bbf426] bg-[#14261d] border-[#213f30]'
                  }`}>
                    Jornada: {formatDurationHoursMinutes(calculatedDuration)}
                  </span>
                )}
              </div>

              {/* Rota / Coleta / Transferência */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    <span>
                      {status === 'COLETA'
                        ? 'Nomenclatura / Código da Coleta'
                        : status.includes('TRANSFER')
                          ? 'Nomenclatura / Código da Transferência'
                          : 'Nomenclatura / Código da Rota'}
                    </span>
                    {isRouteNameRequired && (
                      <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-500 border border-rose-500/30">
                        * Obrigatório
                      </span>
                    )}
                  </label>
                  <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {catalog.length} rota(s) no catálogo
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      placeholder={
                        status === 'COLETA'
                          ? 'Ex: COL-01, COL-SP, SP441M'
                          : status.includes('TRANSFER')
                            ? 'Ex: TRF-SP-RJ, TRF-01, SP441M'
                            : 'Ex: SP441M, RJ102D, ROTA-01'
                      }
                      value={routeCode}
                      onChange={(e) => {
                        setRouteCode(e.target.value.toUpperCase());
                        setRouteCodeError(null);
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase outline-none transition-all ${
                        isMissingRequiredRoute
                          ? (isLight 
                              ? 'bg-rose-50/60 border-2 border-rose-500 text-slate-900 placeholder-rose-400 ring-2 ring-rose-500/20' 
                              : 'bg-rose-950/20 border-2 border-rose-500 text-white placeholder-rose-300/60 ring-2 ring-rose-500/20')
                          : isLight 
                            ? 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-[#bbf426]' 
                            : 'bg-[#0b1411] border border-[#1d3027] text-white focus:ring-2 focus:ring-[#bbf426]'
                      }`}
                    />
                  </div>
                  {catalog.length > 0 && (
                    <div className="w-48 sm:w-56 shrink-0">
                      <select
                        onChange={(e) => handleSelectCatalogRoute(e.target.value)}
                        value=""
                        className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none truncate ${
                          isLight 
                            ? 'bg-white border border-slate-200 text-slate-700' 
                            : 'bg-[#0b1411] border border-[#1d3027] text-slate-300'
                        }`}
                        title="Selecionar rota do catálogo"
                      >
                        <option key="default_catalog_option" value="" className={isLight ? 'bg-white text-slate-500' : 'bg-[#0b1411] text-slate-400'}>
                          + Preencher do Catálogo...
                        </option>
                        {catalog.map((r, idx) => (
                          <option 
                            key={`cat_${r.id || r.code || idx}_${idx}`} 
                            value={r.code}
                            className={isLight ? 'bg-white text-slate-900 font-semibold' : 'bg-[#0b1411] text-slate-100 font-semibold'}
                          >
                            {r.code} - {r.description || r.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {isMissingRequiredRoute && (
                  <p className="text-[11px] text-rose-500 font-bold mt-1.5 flex items-center gap-1.5 animate-in fade-in">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                    <span>A nomenclatura é obrigatória para {status.toLowerCase()}. Preencha o código para salvar.</span>
                  </p>
                )}

                {routeCodeError && !isMissingRequiredRoute && (
                  <p className="text-[11px] text-rose-500 font-bold mt-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                    <span>{routeCodeError}</span>
                  </p>
                )}
              </div>

              {/* Horários */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Saída Prevista
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-white border border-slate-200 text-slate-900' 
                        : 'bg-[#0b1411] border border-[#1d3027] text-white'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Retorno Previsto (RPR)
                  </label>
                  <input
                    type="time"
                    value={expectedReturnTime}
                    onChange={(e) => setExpectedReturnTime(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-white border border-slate-200 text-slate-900' 
                        : 'bg-[#0b1411] border border-[#1d3027] text-white'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Intervalo (minutos)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="180"
                    step="15"
                    value={breakMinutes}
                    onChange={(e) => setBreakMinutes(Number(e.target.value))}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-white border border-slate-200 text-slate-900' 
                        : 'bg-[#0b1411] border border-[#1d3027] text-white'
                    }`}
                  />
                </div>
              </div>

            </div>
          ) : (
            /* Lançamento em Lote para Folga / Férias / Afastamento */
            <div className={`border rounded-2xl p-4 space-y-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  <Calendar className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`} />
                  Lançamento de Múltiplos Dias
                </span>
                <label className={`flex items-center gap-2 cursor-pointer text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  <input
                    type="checkbox"
                    checked={isBatchMode}
                    onChange={(e) => setIsBatchMode(e.target.checked)}
                    className="rounded bg-[#0b1411] border-[#1d3027] text-[#bbf426] focus:ring-0"
                  />
                  <span>Aplicar em período contínuo</span>
                </label>
              </div>

              {isBatchMode && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Data Inicial:</label>
                    <input
                      type="date"
                      value={batchStartDate}
                      onChange={(e) => setBatchStartDate(e.target.value)}
                      className={`w-full rounded-xl px-3 py-1.5 text-xs ${
                        isLight 
                          ? 'bg-white border border-slate-200 text-slate-900' 
                          : 'bg-[#0b1411] border border-[#1d3027] text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Data Final:</label>
                    <input
                      type="date"
                      value={batchEndDate}
                      onChange={(e) => setBatchEndDate(e.target.value)}
                      className={`w-full rounded-xl px-3 py-1.5 text-xs ${
                        isLight 
                          ? 'bg-white border border-slate-200 text-slate-900' 
                          : 'bg-[#0b1411] border border-[#1d3027] text-white'
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Observações */}
          <div>
            <label className={`block text-xs font-bold mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Observações Operacionais
            </label>
            <input
              type="text"
              placeholder="Ex: Treinamento matutino, troca de ajudante solicitada..."
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                isLight 
                  ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                  : 'bg-[#060c0a] border border-[#1d3027] text-slate-100'
              }`}
            />
          </div>

          {/* PAINEL DE VALIDAÇÃO EM TEMPO REAL */}
          <div className={`border rounded-2xl overflow-hidden ${
            isLight ? 'border-slate-200' : 'border-[#17251e]'
          }`}>
            <div className={`px-4 py-2.5 border-b flex items-center justify-between ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
            }`}>
              <span className={`text-xs font-bold flex items-center gap-1.5 ${
                isLight ? 'text-slate-800' : 'text-slate-200'
              }`}>
                <ShieldAlert className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`} />
                Diagnóstico de Conformidade em Tempo Real
              </span>
              <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Validação Automática</span>
            </div>

            <div className={`p-3 space-y-2 ${
              isLight ? 'bg-slate-50' : 'bg-[#08120e]'
            }`}>
              {liveViolations.length === 0 ? (
                <div className={`flex items-center gap-2 text-xs py-1 ${isLight ? 'text-emerald-800 font-semibold' : 'text-[#bbf426]'}`}>
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-600' : 'text-[#bbf426]'}`} />
                  <span>Escala em perfeita conformidade! Nenhum alerta de interjornada ou fadiga detectado.</span>
                </div>
              ) : (
                liveViolations.map((v, i) => (
                  <div 
                    key={`viol_${v.id || i}_${i}`} 
                    className={`p-2.5 rounded-xl text-xs flex items-start gap-2 border ${
                      v.severity === 'ERROR' 
                        ? (isLight ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-rose-950/40 border-rose-800/80 text-rose-200') 
                        : (isLight ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-amber-950/40 border-amber-800/80 text-amber-200')
                    }`}
                  >
                    <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${v.severity === 'ERROR' ? 'text-rose-500' : 'text-amber-500'}`} />
                    <div>
                      <div className="font-bold flex items-center gap-1.5">
                        <span>{v.title}</span>
                        {v.severity === 'ERROR' && (
                          <span className={`text-[10px] px-1.5 rounded uppercase font-black ${
                            isLight ? 'bg-rose-200 text-rose-900' : 'bg-rose-900/80 text-rose-300'
                          }`}>Severo</span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-90 mt-0.5">{v.message}</p>
                      {v.metric && (
                        <p className={`text-[10px] font-mono mt-1 font-semibold ${
                          isLight ? 'text-emerald-800 font-bold' : 'text-[#bbf426]'
                        }`}>{v.metric}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
        )}

        {/* Rodapé de Ações */}
        <div className={`px-6 py-4 border-t flex items-center justify-between ${
          isLight ? 'bg-[#f8fafc] border-[#e2e8f0]' : 'bg-[#0d1110] border-[rgba(255,255,255,0.08)]'
        }`}>
          <div>
            <button
              type="button"
              onClick={handleExecuteDelete}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                isLight 
                  ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200 shadow-xs' 
                  : 'text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border-rose-800/80 shadow-xs'
              }`}
              title="Excluir o lançamento da escala para esta data"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              Limpar Célula
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isLight 
                  ? 'text-[#475569] bg-[#f1f5f9] hover:bg-slate-200 border-[#e2e8f0]' 
                  : 'text-[#94a3b8] bg-[#161d1a] hover:bg-[#1f2824] hover:text-white border-[rgba(255,255,255,0.08)]'
              }`}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isMissingRequiredRoute}
              title={isMissingRequiredRoute ? `Preencha a nomenclatura da ${status.toLowerCase()} para salvar a escala` : undefined}
              className={`px-5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-xs ${
                isMissingRequiredRoute
                  ? 'opacity-50 cursor-not-allowed bg-slate-300 dark:bg-slate-800 text-slate-500 shadow-none'
                  : hasErrors 
                    ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-amber-400/20 cursor-pointer' 
                    : 'btn-mb-accent cursor-pointer'
              }`}
            >
              <Save className="w-4 h-4" />
              {isMissingRequiredRoute ? 'Nomenclatura Obrigatória' : hasErrors ? 'Confirmar c/ Alertas' : 'Salvar Escala'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
