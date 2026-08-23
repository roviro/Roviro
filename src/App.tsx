import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  XCircle, 
  X 
} from 'lucide-react';
import { HeaderNav } from './components/Navbar';
import { WeeklyGrid } from './components/WeeklyGrid';
import { CellEditModal } from './components/CellEditModal';
import { DriversManager } from './components/DriversManager';
import { CatalogManager } from './components/CatalogManager';
import { StatusColorsManager } from './components/StatusColorsManager';
import { ComplianceAudit } from './components/ComplianceAudit';
import { AuthScreen } from './components/AuthScreen';
import { UserProfileModal } from './components/UserProfileModal';
import { SlotAuditModal } from './components/SlotAuditModal';
import { PdfRouteImportModal } from './components/PdfRouteImportModal';
import { FinalizeScheduleModal } from './components/FinalizeScheduleModal';
import { 
  Driver, 
  CatalogRoute, 
  StatusConfig, 
  DailyScheduleEntry, 
  CategoryConfig,
  WeekStats,
  User,
  FinalizedScheduleRecord,
  WhatsAppWebhookConfig,
  DistributionCenter
} from './types';
import { 
  getStoredDrivers, 
  saveDrivers, 
  getStoredCatalog, 
  saveCatalog, 
  getStoredStatusConfigs, 
  saveStatusConfigs, 
  getStoredSchedule, 
  saveSchedule,
  getStoredCategories,
  saveCategories,
  getStoredDistributionCenters,
  saveDistributionCenters,
  getStoredFinalizedSchedules,
  saveFinalizedSchedule,
  removeFinalizedSchedule,
  getStoredWhatsAppConfig,
  saveWhatsAppConfig,
  fetchServerDatabaseState,
  syncStateToServer
} from './utils/storage';
import { 
  getCurrentUserSession, 
  setCurrentUserSession, 
  logoutUser 
} from './utils/auth';
import { 
  addDays, 
  formatDateKey, 
  runFullAuditor,
  findWeeklyRouteConflict
} from './utils/rulesEngine';
import { createSlotAuditLog, appendSlotAuditHistory, attachAuditToEntry } from './utils/auditLogger';
import { exportScheduleToCSV } from './utils/exportUtils';
import { useTheme } from './context/ThemeContext';

function getMondayOfDate(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function getWeekNumber(d: Date): number {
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

export function App() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Autenticação & Sessão
  const [currentUser, setCurrentUser] = useState<User | null>(() => getCurrentUserSession());
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Estados Centrais dos Dados
  const [distributionCenters, setDistributionCenters] = useState<DistributionCenter[]>(() => getStoredDistributionCenters());
  const [selectedCd, setSelectedCd] = useState<string>('ALL');
  const [drivers, setDrivers] = useState<Driver[]>(() => getStoredDrivers());
  const [catalog, setCatalog] = useState<CatalogRoute[]>(() => getStoredCatalog());
  const [statusConfigs, setStatusConfigs] = useState<StatusConfig[]>(() => getStoredStatusConfigs());
  const [categories, setCategories] = useState<CategoryConfig[]>(() => getStoredCategories());
  const [schedule, setSchedule] = useState<Record<string, DailyScheduleEntry>>(() => getStoredSchedule());

  // Navegação Temporal
  const [currentMonday, setCurrentMonday] = useState<Date>(() => getMondayOfDate(new Date()));

  // Aba Ativa ('escala' | 'motoristas' | 'catalogo' | 'auditoria' | 'cores')
  const [activeTab, setActiveTab] = useState<'escala' | 'motoristas' | 'catalogo' | 'auditoria' | 'cores'>('escala');

  // Filtros da Grade Semanal
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showOnlyViolations, setShowOnlyViolations] = useState<boolean>(false);

  // Modal de Edição de Célula de Escala
  const [isCellModalOpen, setIsCellModalOpen] = useState<boolean>(false);
  const [modalTargetDateStr, setModalTargetDateStr] = useState<string>('');
  const [modalSelectedDriver, setModalSelectedDriver] = useState<Driver | null>(null);

  // Modal de Histórico de Auditoria do Slot
  const [slotAuditTarget, setSlotAuditTarget] = useState<{
    dateStr: string;
    driver: Driver;
    entry?: DailyScheduleEntry;
  } | null>(null);

  // Toast Feedback Global (Sobre todas as telas e modais)
  const [toastMessage, setToastMessage] = useState<{ id: number; text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now();
    setToastMessage({ id, text, type });
    const duration = type === 'error' ? 6500 : 4000;
    setTimeout(() => {
      setToastMessage(current => (current?.id === id ? null : current));
    }, duration);
  }, []);

  // Login handler
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentUserSession(user);
    showToast(`Bem-vindo ao sistema, ${user.fullName}!`);
  };

  // Logout handler
  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    setIsProfileModalOpen(false);
  };

  const handleUserUpdated = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setCurrentUserSession(updatedUser);
    showToast('Dados do usuário atualizados com sucesso!');
  };

  // Modais de Exportação, Catálogo Rápido & Importação de PDF
  const [isQuickCatalogOpen, setIsQuickCatalogOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Efetivação de Escala Semanal & WhatsApp
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [finalizedSchedules, setFinalizedSchedules] = useState<Record<string, FinalizedScheduleRecord>>(() => getStoredFinalizedSchedules());
  const [whatsappConfig, setWhatsAppConfig] = useState<WhatsAppWebhookConfig>(() => getStoredWhatsAppConfig());

  // Sincronização Inicial com o Banco Centralizado da VPS
  const [isServerSyncing, setIsServerSyncing] = useState(false);

  useEffect(() => {
    async function loadServerData() {
      setIsServerSyncing(true);
      const serverState = await fetchServerDatabaseState();
      if (serverState) {
        if (Array.isArray(serverState.distributionCenters) && serverState.distributionCenters.length > 0) setDistributionCenters(serverState.distributionCenters);
        if (Array.isArray(serverState.drivers) && serverState.drivers.length > 0) setDrivers(serverState.drivers);
        if (Array.isArray(serverState.catalog) && serverState.catalog.length > 0) setCatalog(serverState.catalog);
        if (Array.isArray(serverState.categories) && serverState.categories.length > 0) setCategories(serverState.categories);
        if (Array.isArray(serverState.statusConfigs) && serverState.statusConfigs.length > 0) setStatusConfigs(serverState.statusConfigs);
        if (serverState.schedule && typeof serverState.schedule === 'object' && Object.keys(serverState.schedule).length > 0) setSchedule(serverState.schedule);
        if (serverState.finalizedSchedules && typeof serverState.finalizedSchedules === 'object') setFinalizedSchedules(serverState.finalizedSchedules);
        if (serverState.whatsappConfig && typeof serverState.whatsappConfig === 'object') setWhatsAppConfig(serverState.whatsappConfig);
      }
      setIsServerSyncing(false);
    }
    loadServerData();
  }, []);

  const handleExportCSVDirect = () => {
    exportScheduleToCSV(
      drivers,
      schedule,
      statusConfigs,
      currentWeekDays,
      weekNumber,
      dateRangeFormatted,
      weekViolations
    );
    showToast('Escala semanal exportada para Excel/CSV com sucesso!', 'success');
  };

  // Garante que analistas não fiquem presos na aba de auditoria
  useEffect(() => {
    if (currentUser && currentUser.role === 'ANALISTA' && activeTab === 'auditoria') {
      setActiveTab('escala');
    }
  }, [currentUser, activeTab]);

  // Cálculo das datas da semana atual (Segunda a Domingo)
  const currentWeekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(currentMonday, i));
  }, [currentMonday]);

  // Auditoria da Semana Atual em Tempo Real
  const weekViolations = useMemo(() => {
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    const safeSchedule = schedule && typeof schedule === 'object' ? schedule : {};
    const safeConfigs = Array.isArray(statusConfigs) ? statusConfigs : [];
    return runFullAuditor(safeDrivers, safeSchedule, safeConfigs, currentWeekDays);
  }, [drivers, schedule, statusConfigs, currentWeekDays]);

  // Estatísticas Rápidas da Semana
  const weekStats: WeekStats = useMemo(() => {
    let totalScheduledDrivers = 0;
    let totalRoutesScheduled = 0;
    let totalBreakHours = 0;

    const scheduledDriverSet = new Set<string>();
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    const safeSchedule = schedule && typeof schedule === 'object' ? schedule : {};

    currentWeekDays.forEach(day => {
      const dStr = formatDateKey(day);
      safeDrivers.forEach(drv => {
        if (!drv || !drv.id) return;
        const entry = safeSchedule[`${dStr}_${drv.id}`];
        if (entry) {
          scheduledDriverSet.add(drv.id);
          if (entry.routeCode) {
            totalRoutesScheduled++;
          }
          if (entry.breakMinutes) {
            totalBreakHours += entry.breakMinutes / 60;
          }
        }
      });
    });

    totalScheduledDrivers = scheduledDriverSet.size;

    const interjornadaViolations = weekViolations.filter(v => v.type === 'INTERJORNADA').length;
    const fatigueViolations = weekViolations.filter(v => v.type === 'FATIGUE_6DAYS').length;
    const intrajornadaViolations = weekViolations.filter(v => v.type === 'INTRAJORNADA').length;
    const restrictionViolations = weekViolations.filter(v => v.type === 'RESTRICTION').length;
    const weeklyOvertimeViolations = weekViolations.filter(v => v.type === 'WEEKLY_OVERTIME').length;

    const activeCount = safeDrivers.filter(d => d && d.active).length;
    const totalSlots = activeCount * 7;
    const complianceRate = totalSlots > 0 
      ? Math.max(0, Math.round(((totalSlots - weekViolations.length) / totalSlots) * 100))
      : 100;

    return {
      totalDrivers: activeCount,
      totalScheduledDrivers,
      totalRoutesScheduled,
      totalViolations: weekViolations.length,
      totalBreakHours,
      interjornadaViolations,
      fatigueViolations,
      intrajornadaViolations,
      restrictionViolations,
      weeklyOvertimeViolations,
      complianceRate
    };
  }, [drivers, schedule, currentWeekDays, weekViolations]);

  // Controles de Navegação da Semana
  const handlePrevWeek = () => {
    setCurrentMonday(prev => addDays(prev, -7));
  };

  const handleNextWeek = () => {
    setCurrentMonday(prev => addDays(prev, 7));
  };

  const handleResetToday = () => {
    setCurrentMonday(getMondayOfDate(new Date()));
  };

  const handleSelectDate = (dateStr: string) => {
    if (!dateStr) return;
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      setCurrentMonday(getMondayOfDate(d));
    }
  };

  const weekNumber = useMemo(() => getWeekNumber(currentMonday), [currentMonday]);

  const dateRangeFormatted = useMemo(() => {
    const sunday = addDays(currentMonday, 6);
    const startStr = currentMonday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    const endStr = sunday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `${startStr} a ${endStr}`;
  }, [currentMonday]);

  // Chave Única da Semana para Registro de Efetivação
  const currentWeekKey = useMemo(() => {
    return `week_${currentMonday.getFullYear()}-W${String(weekNumber).padStart(2, '0')}_${currentMonday.toISOString().slice(0, 10)}`;
  }, [currentMonday, weekNumber]);

  const currentFinalizedRecord = finalizedSchedules[currentWeekKey];

  const handleFinalizeSchedule = (record: FinalizedScheduleRecord) => {
    saveFinalizedSchedule(record);
    const updated = {
      ...finalizedSchedules,
      [record.weekKey]: record
    };
    setFinalizedSchedules(updated);
    syncStateToServer({ finalizedSchedules: updated });
  };

  const handleUnfinalizeSchedule = (wKey: string) => {
    removeFinalizedSchedule(wKey);
    const updated = { ...finalizedSchedules };
    delete updated[wKey];
    setFinalizedSchedules(updated);
    syncStateToServer({ finalizedSchedules: updated });
  };

  const handleUpdateDriverPhone = (driverId: string, newPhone: string) => {
    const updated = drivers.map(d => d.id === driverId ? { ...d, phone: newPhone } : d);
    setDrivers(updated);
    saveDrivers(updated);
    syncStateToServer({ drivers: updated });
  };

  const handleSaveWhatsAppConfig = (config: WhatsAppWebhookConfig) => {
    setWhatsAppConfig(config);
    saveWhatsAppConfig(config);
    syncStateToServer({ whatsappConfig: config });
  };

  // Abertura do Modal de Edição de Célula
  const handleOpenCellModal = (dateStr: string, driver: Driver) => {
    setModalTargetDateStr(dateStr);
    setModalSelectedDriver(driver);
    setIsCellModalOpen(true);
  };

  // Abertura rápida do Modal de Histórico de Auditoria do Slot
  const handleOpenSlotAuditModal = (dateStr: string, driver: Driver, entry?: DailyScheduleEntry) => {
    setSlotAuditTarget({
      dateStr,
      driver,
      entry: entry || schedule[`${dateStr}_${driver.id}`]
    });
  };

  // Salvar entradas da escala (única ou lote)
  const handleSaveScheduleEntries = (entries: DailyScheduleEntry[]) => {
    const updated = { ...schedule };
    entries.forEach(e => {
      const key = `${e.date}_${e.driverId}`;
      const previousEntry = schedule[key];

      // Gera o registro de auditoria para o slot modificado
      const auditLog = createSlotAuditLog(
        currentUser,
        previousEntry ? 'UPDATE' : 'CREATE',
        previousEntry,
        e
      );

      const entryWithAudit = attachAuditToEntry(e, auditLog);

      // Se houver rota, remove qualquer alocação prévia da mesma rota por outro motorista na semana
      if (entryWithAudit.routeCode) {
        const conflict = findWeeklyRouteConflict(entryWithAudit.routeCode, entryWithAudit.date, entryWithAudit.driverId, updated, drivers);
        if (conflict) {
          delete updated[`${conflict.date}_${conflict.conflictingDriver.id}`];
        }
      }
      updated[key] = entryWithAudit;
    });
    setSchedule(updated);
    saveSchedule(updated);
    syncStateToServer({ schedule: updated });
    showToast(`${entries.length} registro(s) de escala atualizado(s)!`);
  };

  // Remanejar entrada da escala (Arrastar e Soltar entre motoristas e dias)
  const handleReassignScheduleEntry = (
    sourceDateKey: string,
    sourceDriverId: string,
    targetDateKey: string,
    targetDriverId: string
  ) => {
    const sourceKey = `${sourceDateKey}_${sourceDriverId}`;
    const targetKey = `${targetDateKey}_${targetDriverId}`;

    if (sourceKey === targetKey) return;

    const sourceEntry = schedule[sourceKey];
    if (!sourceEntry) return;

    const targetEntry = schedule[targetKey];
    const sourceDriver = drivers.find(d => d.id === sourceDriverId);
    const targetDriver = drivers.find(d => d.id === targetDriverId);

    const updated = { ...schedule };

    // Remove do motorista/dia de origem
    delete updated[sourceKey];

    // Cria registro de auditoria para o remanejamento
    const movedEntryRaw: DailyScheduleEntry = {
      ...sourceEntry,
      driverId: targetDriverId,
      date: targetDateKey,
      updatedAt: new Date().toISOString()
    };

    const moveLog = createSlotAuditLog(
      currentUser,
      'REASSIGN',
      targetEntry,
      movedEntryRaw,
      `Remanejado de ${sourceDriver?.name || 'Motorista'} (${sourceDateKey}) para ${targetDriver?.name || 'Motorista'} (${targetDateKey})`
    );

    updated[targetKey] = attachAuditToEntry(movedEntryRaw, moveLog);

    // Se o destino já possuía uma tarefa, troca (swap) para a origem
    if (targetEntry) {
      const swappedEntryRaw: DailyScheduleEntry = {
        ...targetEntry,
        driverId: sourceDriverId,
        date: sourceDateKey,
        updatedAt: new Date().toISOString()
      };

      const swapLog = createSlotAuditLog(
        currentUser,
        'REASSIGN',
        sourceEntry,
        swappedEntryRaw,
        `Trocado com ${targetDriver?.name || 'Motorista'} (${targetDateKey}) para ${sourceDriver?.name || 'Motorista'} (${sourceDateKey})`
      );

      updated[sourceKey] = attachAuditToEntry(swappedEntryRaw, swapLog);
      showToast(`Escalas trocadas entre ${sourceDriver?.name || 'Motorista'} e ${targetDriver?.name || 'Motorista'}!`);
    } else {
      const taskLabel = sourceEntry.routeCode ? `Rota ${sourceEntry.routeCode}` : sourceEntry.status;
      showToast(`${taskLabel} remanejada para ${targetDriver?.name || 'Motorista'} (${targetDateKey})!`);
    }

    setSchedule(updated);
    saveSchedule(updated);
    syncStateToServer({ schedule: updated });
  };

  // Atribuir rota do catálogo arrastando para um motorista/dia
  const handleAssignCatalogRoute = (
    catalogRoute: CatalogRoute,
    targetDateKey: string,
    targetDriverId: string
  ) => {
    const targetKey = `${targetDateKey}_${targetDriverId}`;
    const targetDriver = drivers.find(d => d.id === targetDriverId);
    const previousEntry = schedule[targetKey];

    const updated = { ...schedule };

    // Remove duplicidade da rota caso já estivesse com outro motorista na semana
    const conflict = findWeeklyRouteConflict(catalogRoute.code, targetDateKey, targetDriverId, updated, drivers);
    if (conflict) {
      delete updated[`${conflict.date}_${conflict.conflictingDriver.id}`];
    }

    const rawEntry: DailyScheduleEntry = {
      id: `sched_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      date: targetDateKey,
      driverId: targetDriverId,
      status: 'ROTA',
      routeCode: catalogRoute.code,
      startTime: catalogRoute.defaultStartTime || '06:00',
      expectedReturnTime: catalogRoute.defaultReturnTime || '14:30',
      observations: catalogRoute.deliveries && catalogRoute.deliveries.length > 0
        ? `Lojas: ${catalogRoute.deliveries.map(d => d.storeCode).join(' ➔ ')} (${catalogRoute.totalBoxes || 0} cxs, ${catalogRoute.totalVolumeM3 || 0} m³)`
        : (catalogRoute.description ? `Atribuído via catálogo: ${catalogRoute.description}` : ''),
      updatedAt: new Date().toISOString()
    };

    const assignLog = createSlotAuditLog(
      currentUser,
      'CATALOG_ASSIGN',
      previousEntry,
      rawEntry,
      `Atribuição direta do catálogo: Rota ${catalogRoute.code}`
    );

    updated[targetKey] = attachAuditToEntry(rawEntry, assignLog);

    setSchedule(updated);
    saveSchedule(updated);
    syncStateToServer({ schedule: updated });
    showToast(`Rota ${catalogRoute.code} atribuída a ${targetDriver?.name || 'Motorista'}!`);
  };

  // Excluir entrada da escala
  const handleDeleteScheduleEntry = (dateStr: string, driverId: string) => {
    const key = `${dateStr}_${driverId}`;
    const updated = { ...schedule };
    delete updated[key];
    setSchedule(updated);
    saveSchedule(updated);
    syncStateToServer({ schedule: updated });
    showToast('Célula limpa com sucesso.', 'info');
  };

  // CRUD Motoristas
  const handleSaveDriver = (driver: Driver) => {
    const index = drivers.findIndex(d => d.id === driver.id);
    let updated: Driver[];
    if (index >= 0) {
      updated = [...drivers];
      updated[index] = driver;
      showToast(`Motorista ${driver.name} atualizado.`);
    } else {
      updated = [driver, ...drivers];
      showToast(`Novo motorista ${driver.name} cadastrado!`);
    }
    setDrivers(updated);
    saveDrivers(updated);
    syncStateToServer({ drivers: updated });
  };

  const handleDeleteDriver = (id: string) => {
    const updated = drivers.filter(d => d.id !== id);
    setDrivers(updated);
    saveDrivers(updated);

    // Limpa entradas de escala do motorista excluído
    const updatedSchedule = { ...schedule };
    Object.keys(updatedSchedule).forEach(k => {
      if (k.endsWith(`_${id}`)) {
        delete updatedSchedule[k];
      }
    });
    setSchedule(updatedSchedule);
    saveSchedule(updatedSchedule);
    syncStateToServer({ drivers: updated, schedule: updatedSchedule });

    showToast('Motorista e escalas associadas removidos.', 'info');
  };

  // CRUD Catálogo de Rotas
  const handleSaveRoute = (route: CatalogRoute) => {
    const index = catalog.findIndex(r => r.id === route.id || r.code === route.code);
    let updated: CatalogRoute[];
    if (index >= 0) {
      updated = [...catalog];
      updated[index] = route;
      showToast(`Rota ${route.code} atualizada no catálogo.`);
    } else {
      updated = [route, ...catalog];
      showToast(`Rota ${route.code} adicionada ao catálogo!`);
    }
    setCatalog(updated);
    saveCatalog(updated);
    syncStateToServer({ catalog: updated });
  };

  const handleSaveBatchRoutes = (
    newRoutes: CatalogRoute[], 
    mode: 'merge' | 'append' | 'replace' = 'merge'
  ) => {
    let updated: CatalogRoute[];
    if (mode === 'replace') {
      updated = [...newRoutes];
      showToast(`${newRoutes.length} rotas importadas. Catálogo substituído com sucesso!`);
    } else if (mode === 'merge') {
      const incomingMap = new Map<string, CatalogRoute>();
      newRoutes.forEach(r => incomingMap.set(r.code.toUpperCase(), r));
      
      // Atualizar existentes
      const mergedExisting = catalog.map(existing => {
        const replacement = incomingMap.get(existing.code.toUpperCase());
        if (replacement) {
          incomingMap.delete(existing.code.toUpperCase());
          return { ...existing, ...replacement, id: existing.id };
        }
        return existing;
      });
      // Adicionar novas restantes
      const remainingNew = Array.from(incomingMap.values());
      updated = [...remainingNew, ...mergedExisting];
      showToast(`${newRoutes.length} rota(s) importada(s) e mescladas ao catálogo com sucesso!`);
    } else {
      // append
      const existingCodes = new Set(catalog.map(r => r.code.toUpperCase()));
      const toAdd = newRoutes.filter(r => !existingCodes.has(r.code.toUpperCase()));
      updated = [...toAdd, ...catalog];
      showToast(`${toAdd.length} nova(s) rota(s) adicionada(s) ao catálogo!`);
    }
    setCatalog(updated);
    saveCatalog(updated);
    syncStateToServer({ catalog: updated });
  };

  const handleApplyScheduleBatch = (newEntries: Record<string, DailyScheduleEntry>) => {
    const updatedSchedule = { ...schedule, ...newEntries };
    setSchedule(updatedSchedule);
    saveSchedule(updatedSchedule);
    syncStateToServer({ schedule: updatedSchedule });
    const count = Object.keys(newEntries).length;
    showToast(`${count} rota(s) vinculada(s) à escala da semana com sucesso!`, 'success');
  };

  const handleDeleteRoute = (id: string) => {
    const updated = catalog.filter(r => r.id !== id);
    setCatalog(updated);
    saveCatalog(updated);
    syncStateToServer({ catalog: updated });
    showToast('Rota excluída do catálogo.', 'info');
  };

  // Salvar Centros de Distribuição (Multi-CD)
  const handleSaveDistributionCenters = (updated: DistributionCenter[]) => {
    setDistributionCenters(updated);
    saveDistributionCenters(updated);
    syncStateToServer({ distributionCenters: updated });
    showToast('Centros de Distribuição salvos com sucesso!');
  };

  // Atualizar Categorias de Veículos / Motoristas
  const handleSaveCategories = (updatedCategories: CategoryConfig[]) => {
    setCategories(updatedCategories);
    saveCategories(updatedCategories);
    syncStateToServer({ categories: updatedCategories });
    showToast('Categorias de veículos salvas com sucesso!');
  };

  // Atualizar Cores de Status
  const handleUpdateStatusConfigs = (configs: StatusConfig[]) => {
    setStatusConfigs(configs);
    saveStatusConfigs(configs);
    syncStateToServer({ statusConfigs: configs });
    showToast('Cores e regras de status salvas!');
  };

  // Correção Direta a partir da aba de Auditoria
  const handleSelectDriverToFix = (driverId: string, dateStr: string) => {
    const drv = drivers.find(d => d.id === driverId);
    if (drv) {
      setActiveTab('escala');
      handleOpenCellModal(dateStr, drv);
    }
  };

  // Se o usuário NÃO estiver autenticado, exibe a Tela de Login e Cadastro
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-[#b7e800] selection:text-black transition-colors ${
      isLight ? 'bg-[#f8fafc] text-[#0f172a]' : 'bg-[#131916] text-[#ffffff]'
    }`}>
      
      {/* Barra de Navegação Superior */}
      <HeaderNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentMonday={currentMonday}
        weekNumber={weekNumber}
        dateRangeFormatted={dateRangeFormatted}
        distributionCenters={distributionCenters}
        selectedCd={selectedCd}
        onSelectCd={setSelectedCd}
        onPrevWeek={handlePrevWeek}
        onNextWeek={handleNextWeek}
        onSelectDate={handleSelectDate}
        onResetToday={handleResetToday}
        weekStats={weekStats}
        currentUser={currentUser}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onLogout={handleLogout}
        onToggleQuickCatalog={() => setIsQuickCatalogOpen(prev => !prev)}
        isQuickCatalogOpen={isQuickCatalogOpen}
        onExportCSV={handleExportCSVDirect}
        onOpenPrintPDF={() => setIsExportModalOpen(true)}
        onOpenPdfImport={() => setIsPdfModalOpen(true)}
        isFinalized={Boolean(currentFinalizedRecord)}
        onOpenFinalizeModal={() => setIsFinalizeModalOpen(true)}
      />

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {activeTab === 'escala' && (
          <WeeklyGrid
            currentMonday={currentMonday}
            weekNumber={weekNumber}
            dateRangeFormatted={dateRangeFormatted}
            drivers={drivers}
            catalog={catalog}
            schedule={schedule}
            statusConfigs={statusConfigs}
            categoryConfigs={categories}
            violations={weekViolations}
            distributionCenters={distributionCenters}
            selectedCd={selectedCd}
            setSelectedCd={setSelectedCd}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            showOnlyViolations={showOnlyViolations}
            setShowOnlyViolations={setShowOnlyViolations}
            onOpenCellModal={handleOpenCellModal}
            onOpenSlotAuditModal={handleOpenSlotAuditModal}
            onReassignScheduleEntry={handleReassignScheduleEntry}
            onAssignCatalogRoute={handleAssignCatalogRoute}
            isQuickCatalogOpen={isQuickCatalogOpen}
            setIsQuickCatalogOpen={setIsQuickCatalogOpen}
            isExportModalOpen={isExportModalOpen}
            setIsExportModalOpen={setIsExportModalOpen}
            onOpenPdfImport={() => setIsPdfModalOpen(true)}
            finalizedRecord={currentFinalizedRecord}
            onOpenFinalizeModal={() => setIsFinalizeModalOpen(true)}
          />
        )}

        {activeTab === 'motoristas' && (
          <DriversManager
            drivers={drivers}
            categoryConfigs={categories}
            distributionCenters={distributionCenters}
            selectedCd={selectedCd}
            onSaveDriver={handleSaveDriver}
            onDeleteDriver={handleDeleteDriver}
            onSaveCategoryConfigs={handleSaveCategories}
            onSaveDistributionCenters={handleSaveDistributionCenters}
          />
        )}

        {activeTab === 'catalogo' && (
          <CatalogManager
            catalog={catalog}
            categoryConfigs={categories}
            distributionCenters={distributionCenters}
            selectedCd={selectedCd}
            onSaveRoute={handleSaveRoute}
            onSaveBatchRoutes={handleSaveBatchRoutes}
            onDeleteRoute={handleDeleteRoute}
            onSaveDistributionCenters={handleSaveDistributionCenters}
          />
        )}

        {activeTab === 'auditoria' && (
          isAdmin ? (
            <ComplianceAudit
              violations={weekViolations}
              weekStats={weekStats}
              drivers={drivers}
              onSelectDriverToFix={handleSelectDriverToFix}
            />
          ) : (
            <div className="p-12 text-center bg-[#131916] border border-[rgba(255,255,255,0.09)] rounded-2xl">
              <p className="text-slate-300 font-semibold">Apenas administradores têm permissão para acessar a Auditoria de Conformidade.</p>
            </div>
          )
        )}

        {activeTab === 'cores' && (
          <StatusColorsManager
            statusConfigs={statusConfigs}
            onUpdateStatusConfig={handleUpdateStatusConfigs}
          />
        )}

      </main>

      {/* Modal de Lançamento / Edição de Célula */}
      {isCellModalOpen && modalSelectedDriver && (
        <CellEditModal
          isOpen={isCellModalOpen}
          onClose={() => setIsCellModalOpen(false)}
          driver={modalSelectedDriver}
          drivers={drivers}
          targetDateStr={modalTargetDateStr}
          currentEntry={schedule[`${modalTargetDateStr}_${modalSelectedDriver.id}`]}
          catalog={catalog}
          statusConfigs={statusConfigs}
          allScheduleEntries={schedule}
          onSaveEntry={handleSaveScheduleEntries}
          onDeleteEntry={handleDeleteScheduleEntry}
        />
      )}

      {/* Modal de Log de Auditoria Rápido por Slot */}
      {slotAuditTarget && (
        <SlotAuditModal
          isOpen={Boolean(slotAuditTarget)}
          onClose={() => setSlotAuditTarget(null)}
          driver={slotAuditTarget.driver}
          dateStr={slotAuditTarget.dateStr}
          targetDateStr={slotAuditTarget.dateStr}
          entry={schedule[`${slotAuditTarget.dateStr}_${slotAuditTarget.driver.id}`] || slotAuditTarget.entry}
          currentEntry={schedule[`${slotAuditTarget.dateStr}_${slotAuditTarget.driver.id}`] || slotAuditTarget.entry}
        />
      )}

      {/* Modal de Perfil do Usuário & Segurança */}
      {isProfileModalOpen && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          onUserUpdated={handleUserUpdated}
        />
      )}

      {/* Modal Global de Importação de Rotas via PDF */}
      {isPdfModalOpen && (
        <PdfRouteImportModal
          isOpen={isPdfModalOpen}
          onClose={() => setIsPdfModalOpen(false)}
          existingCatalog={catalog}
          categoryConfigs={categories}
          drivers={drivers}
          schedule={schedule}
          currentMonday={currentMonday}
          distributionCenters={distributionCenters}
          selectedCd={selectedCd}
          onImportRoutes={handleSaveBatchRoutes}
          onApplyScheduleBatch={handleApplyScheduleBatch}
        />
      )}

      {/* Modal de Efetivação de Escala & Notificações WhatsApp */}
      {isFinalizeModalOpen && (
        <FinalizeScheduleModal
          isOpen={isFinalizeModalOpen}
          onClose={() => setIsFinalizeModalOpen(false)}
          currentMonday={currentMonday}
          weekDays={currentWeekDays}
          weekNumber={weekNumber}
          dateRangeFormatted={dateRangeFormatted}
          drivers={drivers}
          schedule={schedule}
          statusConfigs={statusConfigs}
          catalog={catalog}
          violations={weekViolations}
          currentUser={currentUser}
          finalizedRecord={currentFinalizedRecord}
          onFinalizeSchedule={handleFinalizeSchedule}
          onUnfinalizeSchedule={handleUnfinalizeSchedule}
          onUpdateDriverPhone={handleUpdateDriverPhone}
          whatsappConfig={whatsappConfig}
          onSaveWhatsAppConfig={handleSaveWhatsAppConfig}
          showToast={showToast}
        />
      )}

      {/* Rodapé Corporativo */}
      <footer className={`border-t py-4 text-center text-xs transition-colors ${
        isLight ? 'border-slate-200 bg-white text-slate-500' : 'border-[#16251e] bg-[#09110e] text-slate-400'
      }`}>
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`font-bold ${isLight ? 'text-emerald-800' : 'text-[#bbf426]'}`}>Martin Brower</span>
            <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>•</span>
            <span>Impact for Good • Sistema de Gestão de Escalas de Motoristas</span>
          </div>
          <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>Perfil Ativo: {currentUser.role === 'ADMIN' ? 'Administrador' : 'Analista'} • SHA-256</span>
        </div>
      </footer>

      {/* ALERTA / NOTIFICAÇÃO GLOBAL (RENDERIZADA NO TOPO ABSOLUTO SOBRE TODOS OS MODAIS E TELAS) */}
      {toastMessage && (
        <div 
          id="global-system-alert"
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[99999] pointer-events-auto w-[92vw] max-w-lg animate-in slide-in-from-top-4 fade-in duration-200"
          style={{ zIndex: 99999 }}
        >
          <div className={`p-4 rounded-2xl shadow-2xl border-2 flex items-start justify-between gap-3.5 backdrop-blur-md transition-all ${
            toastMessage.type === 'error'
              ? (isLight ? 'bg-rose-50/95 border-rose-500 text-rose-950 shadow-rose-500/20' : 'bg-[#26090e]/95 border-rose-500 text-rose-100 shadow-[0_15px_40px_rgba(244,63,94,0.35)]')
              : toastMessage.type === 'info'
                ? (isLight ? 'bg-sky-50/95 border-sky-500 text-sky-950 shadow-sky-500/20' : 'bg-[#091a26]/95 border-sky-500 text-sky-100 shadow-[0_15px_40px_rgba(14,165,233,0.3)]')
                : (isLight ? 'bg-emerald-50/95 border-emerald-500 text-emerald-950 shadow-emerald-500/20' : 'bg-[#0a2114]/95 border-[#bbf426] text-emerald-100 shadow-[0_15px_40px_rgba(187,244,38,0.25)]')
          }`}>
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="shrink-0 mt-0.5">
                {toastMessage.type === 'error' && (
                  <div className="p-1.5 rounded-xl bg-rose-500/20 text-rose-400">
                    <AlertTriangle className="w-5 h-5 text-rose-500" />
                  </div>
                )}
                {toastMessage.type === 'info' && (
                  <div className="p-1.5 rounded-xl bg-sky-500/20 text-sky-400">
                    <Info className="w-5 h-5 text-sky-400" />
                  </div>
                )}
                {toastMessage.type === 'success' && (
                  <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-5 h-5 text-[#bbf426]" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-black uppercase tracking-wider ${
                    toastMessage.type === 'error'
                      ? 'text-rose-500'
                      : toastMessage.type === 'info'
                        ? 'text-sky-500'
                        : (isLight ? 'text-emerald-700' : 'text-[#bbf426]')
                  }`}>
                    {toastMessage.type === 'error' ? 'Aviso de Erro' : toastMessage.type === 'info' ? 'Informação' : 'Sucesso'}
                  </span>
                </div>
                <p className="text-xs font-semibold leading-relaxed break-words">
                  {toastMessage.text}
                </p>
              </div>
            </div>

            {/* Botão de Fechar Alerta */}
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                isLight ? 'hover:bg-black/10 text-slate-500 hover:text-slate-800' : 'hover:bg-white/10 text-slate-400 hover:text-white'
              }`}
              title="Fechar Notificação"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
