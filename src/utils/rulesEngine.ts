import { 
  DailyScheduleEntry, 
  Driver, 
  RuleViolation, 
  StatusConfig,
  DriverDailyHours,
  DriverWeekHoursSummary
} from '../types';

/**
 * Utilitários de data e tempo
 */
export function parseDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function parseTime(timeStr?: string | any): { hours: number; minutes: number } | null {
  if (!timeStr) return null;
  const clean = String(timeStr).trim().toUpperCase().replace('HS', '').replace('H', ':');
  const parts = clean.split(':');
  if (parts.length >= 1) {
    const hours = parseInt(parts[0], 10);
    const minutes = parts.length > 1 ? parseInt(parts[1], 10) : 0;
    if (!isNaN(hours) && hours >= 0 && hours < 24 && !isNaN(minutes) && minutes >= 0 && minutes < 60) {
      return { hours, minutes };
    }
  }
  return null;
}

export function formatTimeDisplay(hours: number, minutes: number): string {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatDurationHoursMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}min`;
}

export function formatMinutesToDecimal(minutes: number): string {
  return (minutes / 60).toFixed(1) + 'h';
}

/**
 * Calcula os minutos trabalhados no período noturno (22:00 às 05:00) conforme Art. 73 da CLT
 */
export function calculateNightShiftMinutes(startTimeStr?: string, returnTimeStr?: string): number {
  if (!startTimeStr || !returnTimeStr) return 0;
  const start = parseTime(startTimeStr);
  const end = parseTime(returnTimeStr);
  if (!start || !end) return 0;

  const startMin = start.hours * 60 + start.minutes;
  let endMin = end.hours * 60 + end.minutes;

  // Se o retorno for menor ou igual ao início, assume que virou a noite (+ 1440 min)
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }

  let nightMinutes = 0;

  // Itera minuto a minuto ou por fatias
  // Intervalo 1: Dia 1 das 22h às 24h (1320 a 1440)
  // Intervalo 2: Dia 2 das 00h às 05h (1440 a 1740)
  // Intervalo 3: Dia 1 das 00h às 05h (0 a 300)
  // Intervalo 4: Dia 2 das 22h às 24h (2760 a 2880 se durasse mais de 24h)
  for (let m = startMin; m < endMin; m++) {
    const minInDay = m % (24 * 60);
    // 22h00 (1320) até 24h00 (1440) OU 00h00 (0) até 05h00 (300)
    if (minInDay >= 22 * 60 || minInDay < 5 * 60) {
      nightMinutes++;
    }
  }

  return nightMinutes;
}

/**
 * Calcula os dados de jornada de um dia específico
 */
export function calculateDailyShiftHours(
  entry?: DailyScheduleEntry,
  statusConfigsMap?: Record<string, StatusConfig>
): DriverDailyHours {
  const defaultRes: DriverDailyHours = {
    date: entry?.date || '',
    durationMinutes: 0,
    netWorkedMinutes: 0,
    breakMinutes: 0,
    nightShiftMinutes: 0,
    overtimeMinutes: 0,
    startTime: entry?.startTime,
    expectedReturnTime: entry?.expectedReturnTime,
    routeCode: entry?.routeCode,
    status: entry?.status || '',
    isWork: false,
    isRest: true
  };

  if (!entry || !entry.status) return defaultRes;

  const conf = statusConfigsMap ? statusConfigsMap[entry.status] : null;
  const isWork = conf && conf.isWork !== undefined 
    ? Boolean(conf.isWork) 
    : !['FOLGA', 'DSR', 'FÉRIAS', 'FERIAS', 'ATESTADO', 'INSS', 'EXAME', 'OFICINA'].includes(entry.status.toUpperCase());
  const isRest = conf && conf.isRest !== undefined 
    ? Boolean(conf.isRest) 
    : ['FOLGA', 'DSR', 'FÉRIAS', 'FERIAS'].includes(entry.status.toUpperCase());

  if (!isWork || !entry.startTime || !entry.expectedReturnTime) {
    return {
      ...defaultRes,
      status: entry.status,
      isWork,
      isRest
    };
  }

  const start = parseTime(entry.startTime);
  const end = parseTime(entry.expectedReturnTime);
  if (!start || !end) {
    return {
      ...defaultRes,
      status: entry.status,
      isWork,
      isRest
    };
  }

  const startMin = start.hours * 60 + start.minutes;
  let endMin = end.hours * 60 + end.minutes;
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }

  const durationMinutes = endMin - startMin;
  const breakMinutes = Math.max(0, entry.breakMinutes ?? 0);
  const netWorkedMinutes = Math.max(0, durationMinutes - breakMinutes);
  const nightShiftMinutes = calculateNightShiftMinutes(entry.startTime, entry.expectedReturnTime);
  
  // Limite padrão CLT diário: 8h = 480 minutos. O que passa é Hora Extra diária.
  const overtimeMinutes = Math.max(0, netWorkedMinutes - (8 * 60));

  return {
    date: entry.date,
    durationMinutes,
    netWorkedMinutes,
    breakMinutes,
    nightShiftMinutes,
    overtimeMinutes,
    startTime: entry.startTime,
    expectedReturnTime: entry.expectedReturnTime,
    routeCode: entry.routeCode,
    status: entry.status,
    isWork,
    isRest
  };
}

/**
 * Calcula o resumo semanal de carga horária para um motorista (44h normais, Horas Extras e Noturno)
 */
export function calculateDriverWeekHoursSummary(
  driver: Driver,
  weekDays: Date[],
  scheduleEntries: Record<string, DailyScheduleEntry>,
  statusConfigsMap: Record<string, StatusConfig>
): DriverWeekHoursSummary {
  let totalWorkedMinutes = 0;
  let totalBreakMinutes = 0;
  let nightShiftMinutes = 0;
  let daysWorkedCount = 0;
  let daysRestCount = 0;
  const dailyHours: Record<string, DriverDailyHours> = {};

  weekDays.forEach(day => {
    const dateKey = formatDateKey(day);
    const entry = scheduleEntries[`${dateKey}_${driver.id}`];
    const daily = calculateDailyShiftHours(entry, statusConfigsMap);
    dailyHours[dateKey] = daily;

    if (daily.isWork) {
      daysWorkedCount++;
      totalWorkedMinutes += daily.netWorkedMinutes;
      totalBreakMinutes += daily.breakMinutes;
      nightShiftMinutes += daily.nightShiftMinutes;
    } else if (daily.isRest) {
      daysRestCount++;
    }
  });

  // Limite semanal CLT: 44h = 2640 min
  const STANDARD_WEEK_MINUTES = 44 * 60; // 2640 min
  const standardMinutes = Math.min(totalWorkedMinutes, STANDARD_WEEK_MINUTES);
  const overtimeMinutes = Math.max(0, totalWorkedMinutes - STANDARD_WEEK_MINUTES);

  // Fator de hora noturna reduzida CLT (52,5 min = 1h noturna -> 60 / 52.5 = 1.142857)
  const reducedNightHours = Number(((nightShiftMinutes / 52.5)).toFixed(1));

  let statusAlert: 'NORMAL' | 'NEAR_LIMIT' | 'OVERTIME' | 'EXCESSIVE' = 'NORMAL';
  if (totalWorkedMinutes > 54 * 60) {
    statusAlert = 'EXCESSIVE'; // > 54h na semana (Crítico)
  } else if (totalWorkedMinutes > STANDARD_WEEK_MINUTES) {
    statusAlert = 'OVERTIME'; // > 44h na semana
  } else if (totalWorkedMinutes >= 40 * 60) {
    statusAlert = 'NEAR_LIMIT'; // 40h a 44h (Alerta de aproximação)
  }

  return {
    driverId: driver.id,
    driverName: driver.name,
    totalWorkedMinutes,
    standardMinutes,
    overtimeMinutes,
    nightShiftMinutes,
    reducedNightHours,
    totalBreakMinutes,
    daysWorkedCount,
    daysRestCount,
    statusAlert,
    dailyHours
  };
}

/**
 * Cria um objeto Date preciso considerando se o horário de retorno ultrapassa a meia-noite
 */
export function buildDateTime(dateStr: string, timeStr: string, isNextDayOvernight = false): Date | null {
  const t = parseTime(timeStr);
  if (!t) return null;
  const base = parseDateString(dateStr);
  if (isNextDayOvernight) {
    base.setDate(base.getDate() + 1);
  }
  base.setHours(t.hours, t.minutes, 0, 0);
  return base;
}

/**
 * 1. REGRA DE INTERJORNADA (Art. 67 e 235-C da CLT / Lei 13.103)
 * Mínimo de 11 horas ininterruptas de descanso entre o fim de uma jornada e o início da seguinte.
 */
export function checkInterjornada(
  currentEntry?: DailyScheduleEntry,
  nextEntry?: DailyScheduleEntry,
  driverName?: string
): RuleViolation | null {
  if (!currentEntry || !nextEntry) return null;

  // Ambos precisam ter horários especificados ou status de trabalho
  const rprTime = currentEntry.expectedReturnTime;
  const nextStartTime = nextEntry.startTime;

  if (!rprTime || !nextStartTime) return null;

  const curEndT = parseTime(rprTime);
  const curStartT = parseTime(currentEntry.startTime);
  const nextStartT = parseTime(nextStartTime);

  if (!curEndT || !nextStartT) return null;

  // Se o retorno do dia atual for antes do início do dia atual, ocorreu virada de noite
  const overnightCurrent = curStartT ? (curEndT.hours < curStartT.hours) : false;

  const currentEndDate = buildDateTime(currentEntry.date, rprTime, overnightCurrent);
  const nextStartDate = buildDateTime(nextEntry.date, nextStartTime, false);

  if (!currentEndDate || !nextStartDate) return null;

  // Diferença em minutos
  const diffMinutes = Math.round((nextStartDate.getTime() - currentEndDate.getTime()) / (1000 * 60));

  const MIN_REST_MINUTES = 11 * 60; // 11 horas = 660 minutos

  if (diffMinutes < MIN_REST_MINUTES) {
    const restFormatted = diffMinutes > 0 ? formatDurationHoursMinutes(diffMinutes) : '0h (Sobreposição de turno)';
    return {
      id: `inter_${currentEntry.driverId}_${currentEntry.date}`,
      driverId: currentEntry.driverId,
      driverName,
      date: nextEntry.date,
      type: 'INTERJORNADA',
      severity: 'ERROR',
      title: 'Violação de Interjornada (Descanso < 11h)',
      message: `Intervalo insuficiente entre o Retorno Previsto de ${currentEntry.date} (${rprTime}) e a Saída de ${nextEntry.date} (${nextStartTime}).`,
      metric: `Descanso apurado: ${restFormatted} | Mínimo obrigatório: 11h00min`
    };
  }

  return null;
}

/**
 * 2. REGRA DE ESTOURO SEMANAL / FADIGA (Limite de 6 Dias Consecutivos sem Folga)
 * Nenhum motorista pode trabalhar 7 dias consecutivos sem ao menos 1 descanso (Folga/DSR).
 */
export function checkFatigueConsecutiveDays(
  driverId: string,
  targetDateStr: string,
  allEntries: Record<string, DailyScheduleEntry>,
  statusConfigsMap: Record<string, StatusConfig>,
  driverName?: string
): RuleViolation | null {
  const targetEntry = allEntries[`${targetDateStr}_${driverId}`];
  if (!targetEntry || !targetEntry.status) return null;

  const targetConfig = statusConfigsMap[targetEntry.status];
  // Se o dia alvo é folga/descanso, não viola
  if (!targetConfig || targetConfig.isRest) return null;
  if (!targetConfig.isWork) return null;

  // Conta dias consecutivos de trabalho retroativamente
  let consecutiveWorkDays = 1; // O próprio dia alvo é trabalho
  const targetDate = parseDateString(targetDateStr);

  // Olha até 14 dias para trás
  for (let i = 1; i <= 14; i++) {
    const prevDate = addDays(targetDate, -i);
    const prevKey = `${formatDateKey(prevDate)}_${driverId}`;
    const prevEntry = allEntries[prevKey];

    if (!prevEntry || !prevEntry.status) {
      // Sem registro, quebra a contagem contínua assumindo neutralidade
      break;
    }

    const conf = statusConfigsMap[prevEntry.status];
    if (conf && conf.isRest) {
      // Encontrou folga, encerra busca
      break;
    } else if (conf && conf.isWork) {
      consecutiveWorkDays++;
    } else {
      break;
    }
  }

  if (consecutiveWorkDays > 6) {
    return {
      id: `fatigue_${driverId}_${targetDateStr}`,
      driverId,
      driverName,
      date: targetDateStr,
      type: 'FATIGUE_6DAYS',
      severity: 'ERROR',
      title: `Alerta Severo: Limite de 6 Dias Consecutivos Excedido`,
      message: `Motorista escalado por ${consecutiveWorkDays} dias consecutivos sem folga/DSR. Risco grave de fadiga e passivo trabalhista (Art. 67 CLT).`,
      metric: `${consecutiveWorkDays}º dia consecutivo de jornada ativa`
    };
  }

  return null;
}

/**
 * 3. REGRA DE INTRAJORNADA E TEMPO DE DIREÇÃO CONTÍNUA
 * Jornadas > 6h necessitam de intervalo intrajornada (1h de refeição/descanso)
 * Tempo máximo de direção ininterrupta = 5h30min.
 */
export function checkIntrajornada(
  entry: DailyScheduleEntry,
  statusConfigsMap: Record<string, StatusConfig>,
  driverName?: string
): RuleViolation | null {
  if (!entry.status) return null;
  const conf = statusConfigsMap[entry.status];
  if (!conf || !conf.isWork) return null;

  if (!entry.startTime || !entry.expectedReturnTime) return null;

  const startT = parseTime(entry.startTime);
  const endT = parseTime(entry.expectedReturnTime);
  if (!startT || !endT) return null;

  let totalMinutes = (endT.hours * 60 + endT.minutes) - (startT.hours * 60 + startT.minutes);
  if (totalMinutes <= 0) {
    // Virada de dia (+ 24h)
    totalMinutes += 24 * 60;
  }

  // Jornada superior a 10h (8h normal + 2h extras limite legal)
  if (totalMinutes > 10 * 60) {
    return {
      id: `intra_overtime_${entry.driverId}_${entry.date}`,
      driverId: entry.driverId,
      driverName,
      date: entry.date,
      type: 'INTRAJORNADA',
      severity: 'WARNING',
      title: 'Jornada Diária Excessiva (> 10h)',
      message: `A jornada prevista (${formatDurationHoursMinutes(totalMinutes)}) ultrapassa o limite máximo diário de 10 horas (8h normais + 2h extras).`,
      metric: `Jornada total: ${formatDurationHoursMinutes(totalMinutes)}`
    };
  }

  // Jornada superior a 6h sem previsão de intervalo adequado
  const breakMinutes = entry.breakMinutes ?? 0;
  if (totalMinutes > 6 * 60 && breakMinutes < 60) {
    return {
      id: `intra_break_${entry.driverId}_${entry.date}`,
      driverId: entry.driverId,
      driverName,
      date: entry.date,
      type: 'INTRAJORNADA',
      severity: 'WARNING',
      title: 'Alerta de Intrajornada (Intervalo de Refeição)',
      message: `Jornada de ${formatDurationHoursMinutes(totalMinutes)} exige no mínimo 1 hora de intervalo para repouso e alimentação (Art. 71 CLT). Intervalo alocado: ${breakMinutes} min.`,
      metric: `Intervalo previsto: ${breakMinutes} min (Mínimo: 60 min)`
    };
  }

  return null;
}

/**
 * 4. REGRA DE RESTRIÇÕES OPERACIONAIS DO MOTORISTA
 */
export function checkDriverRestrictions(
  driver: Driver,
  entry: DailyScheduleEntry,
  statusConfigsMap: Record<string, StatusConfig>
): RuleViolation | null {
  if (!entry.status) return null;
  const conf = statusConfigsMap[entry.status];

  // Se motorista está afastado ou inativo
  const isAfastado = driver.operationalRestrictions.some(r => 
    r.toLowerCase().includes('afastado') || r.toLowerCase().includes('inss')
  ) || !driver.active;

  if (isAfastado && conf && conf.isWork) {
    return {
      id: `restr_afastado_${driver.id}_${entry.date}`,
      driverId: driver.id,
      driverName: driver.name,
      date: entry.date,
      type: 'RESTRICTION',
      severity: 'ERROR',
      title: 'Motorista com Bloqueio Operacional / Afastado',
      message: `O motorista ${driver.name} possui cadastro como Afastado/Inativo e não pode ser escalado para atividades de trabalho (${entry.status}).`,
      metric: 'Restrição: Afastado / Inativo'
    };
  }

  // Restrição de Noturno
  const hasNoNightRestriction = driver.operationalRestrictions.some(r => 
    r.toLowerCase().includes('restrição de horário') || r.toLowerCase().includes('apenas diurno') || r.toLowerCase().includes('sem noturno')
  );

  if (hasNoNightRestriction && entry.startTime) {
    const startT = parseTime(entry.startTime);
    if (startT && (startT.hours < 5 || startT.hours >= 22)) {
      return {
        id: `restr_night_${driver.id}_${entry.date}`,
        driverId: driver.id,
        driverName: driver.name,
        date: entry.date,
        type: 'RESTRICTION',
        severity: 'WARNING',
        title: 'Violação de Restrição de Horário Diurno',
        message: `Motorista ${driver.name} possui particularidade operacional que veda turnos noturnos/madrugada (Saída às ${entry.startTime}).`,
        metric: `Saída agendada: ${entry.startTime}`
      };
    }
  }

  return null;
}

/**
 * 5. REGRA DE CONFLITO DE ROTAS REPETIDAS (Mesmo Dia e Mesma Semana)
 * Verifica se a mesma rota foi atribuída para mais de um motorista no mesmo dia ou na mesma semana
 */
export function findWeeklyRouteConflict(
  routeCode: string,
  targetDateStr: string,
  targetDriverId: string,
  allEntries: Record<string, DailyScheduleEntry>,
  drivers: Driver[]
): { conflictingDriver: Driver; date: string; isSameDay: boolean } | null {
  if (!routeCode || !targetDateStr) return null;
  const cleanRoute = routeCode.trim().toUpperCase();
  if (!cleanRoute) return null;

  // Calcula a segunda-feira da semana de targetDateStr
  const targetDate = parseDateString(targetDateStr);
  const day = targetDate.getDay();
  const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(targetDate);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);

  const weekDateKeys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    weekDateKeys.add(formatDateKey(addDays(monday, i)));
  }

  for (const key in allEntries) {
    const entry = allEntries[key];
    if (
      entry &&
      entry.routeCode &&
      entry.routeCode.trim().toUpperCase() === cleanRoute &&
      entry.driverId !== targetDriverId &&
      weekDateKeys.has(entry.date)
    ) {
      const confDriver = drivers.find(d => d.id === entry.driverId);
      if (confDriver) {
        return {
          conflictingDriver: confDriver,
          date: entry.date,
          isSameDay: entry.date === targetDateStr
        };
      }
    }
  }
  return null;
}

export function checkRouteConflicts(
  targetEntry: DailyScheduleEntry,
  allEntries: Record<string, DailyScheduleEntry>,
  drivers: Driver[]
): RuleViolation | null {
  if (!targetEntry.routeCode || !targetEntry.date) return null;
  const routeCodeUpper = targetEntry.routeCode.trim().toUpperCase();
  if (!routeCodeUpper) return null;

  const conflict = findWeeklyRouteConflict(
    routeCodeUpper,
    targetEntry.date,
    targetEntry.driverId,
    allEntries,
    drivers
  );

  if (conflict) {
    if (conflict.isSameDay) {
      return {
        id: `route_conflict_day_${targetEntry.driverId}_${targetEntry.date}`,
        driverId: targetEntry.driverId,
        date: targetEntry.date,
        type: 'ROUTE_CONFLICT',
        severity: 'ERROR',
        title: `Bloqueio: Rota Repetida no Mesmo Dia`,
        message: `A rota ${routeCodeUpper} já está alocada para ${conflict.conflictingDriver.name} na mesma data (${targetEntry.date.split('-').reverse().join('/')}). Não é permitido mais de um motorista na mesma rota.`,
        metric: `Rota Duplicada: ${routeCodeUpper}`
      };
    } else {
      return {
        id: `route_conflict_week_${targetEntry.driverId}_${targetEntry.date}`,
        driverId: targetEntry.driverId,
        date: targetEntry.date,
        type: 'ROUTE_CONFLICT',
        severity: 'ERROR',
        title: `Bloqueio: Rota Repetida na Semana`,
        message: `A rota ${routeCodeUpper} já está atribuída a ${conflict.conflictingDriver.name} no dia ${conflict.date.split('-').reverse().join('/')}. Cada rota deve ser única durante a semana.`,
        metric: `Rota na Semana: ${routeCodeUpper}`
      };
    }
  }

  return null;
}

/**
 * Executa todas as auditorias para a grade inteira ou semana especificada
 */
export function runFullAuditor(
  driversOrSchedule: Driver[] | Record<string, DailyScheduleEntry>,
  scheduleOrDrivers: Record<string, DailyScheduleEntry> | Driver[],
  statusConfigs: StatusConfig[],
  dateScope?: Date[] | string,
  endDateStr?: string
): RuleViolation[] {
  let drivers: Driver[] = [];
  let scheduleEntries: Record<string, DailyScheduleEntry> = {};

  // Normalização caso a ordem dos parâmetros seja invertida
  if (Array.isArray(driversOrSchedule)) {
    drivers = driversOrSchedule;
    scheduleEntries = (scheduleOrDrivers && typeof scheduleOrDrivers === 'object' && !Array.isArray(scheduleOrDrivers)) 
      ? scheduleOrDrivers as Record<string, DailyScheduleEntry>
      : {};
  } else if (Array.isArray(scheduleOrDrivers)) {
    drivers = scheduleOrDrivers;
    scheduleEntries = (driversOrSchedule && typeof driversOrSchedule === 'object' && !Array.isArray(driversOrSchedule))
      ? driversOrSchedule as Record<string, DailyScheduleEntry>
      : {};
  }

  if (!Array.isArray(drivers)) {
    drivers = [];
  }
  if (!scheduleEntries || typeof scheduleEntries !== 'object') {
    scheduleEntries = {};
  }
  if (!Array.isArray(statusConfigs)) {
    statusConfigs = [];
  }

  let startDate: string | undefined = undefined;
  let endDate: string | undefined = undefined;

  if (Array.isArray(dateScope) && dateScope.length > 0) {
    const sorted = [...dateScope].sort((a, b) => a.getTime() - b.getTime());
    startDate = formatDateKey(sorted[0]);
    endDate = formatDateKey(sorted[sorted.length - 1]);
  } else if (typeof dateScope === 'string') {
    startDate = dateScope;
    endDate = endDateStr;
  }

  const violations: RuleViolation[] = [];
  const statusMap: Record<string, StatusConfig> = {};
  statusConfigs.forEach(s => { 
    if (s && s.key) statusMap[s.key] = s; 
  });

  const driversMap: Record<string, Driver> = {};
  drivers.forEach(d => { 
    if (d && d.id) driversMap[d.id] = d; 
  });

  // Lista de motoristas
  drivers.forEach(driver => {
    if (!driver || !driver.id) return;

    // Ordena as entradas do motorista por data
    const driverDates = Object.keys(scheduleEntries)
      .filter(k => k.endsWith(`_${driver.id}`))
      .map(k => scheduleEntries[k]?.date)
      .filter(Boolean)
      .sort();

    driverDates.forEach((dateStr) => {
      if (startDate && dateStr < startDate) return;
      if (endDate && dateStr > endDate) return;

      const currentEntry = scheduleEntries[`${dateStr}_${driver.id}`];
      if (!currentEntry) return;

      // 1. Fadiga 6 dias
      const fatigueV = checkFatigueConsecutiveDays(driver.id, dateStr, scheduleEntries, statusMap, driver.name);
      if (fatigueV) violations.push(fatigueV);

      // 2. Intrajornada
      const intraV = checkIntrajornada(currentEntry, statusMap, driver.name);
      if (intraV) violations.push(intraV);

      // 3. Restrição operacional
      const restrV = checkDriverRestrictions(driver, currentEntry, statusMap);
      if (restrV) violations.push(restrV);

      // 4. Conflito de rotas
      const routeV = checkRouteConflicts(currentEntry, scheduleEntries, drivers);
      if (routeV) violations.push(routeV);

      // 4.1 Obrigatoriedade de Nomenclatura para Rota, Coleta e Transferência
      if (isRouteRequiredStatus(currentEntry.status) && (!currentEntry.routeCode || !currentEntry.routeCode.trim())) {
        violations.push({
          id: `missing_route_name_${driver.id}_${dateStr}`,
          driverId: driver.id,
          driverName: driver.name,
          date: dateStr,
          type: 'INCOMPLETE_DATA',
          severity: 'ERROR',
          title: `Bloqueio: Nomenclatura de ${currentEntry.status} Obrigatória`,
          message: `A escala de ${driver.name} em ${dateStr.split('-').reverse().join('/')} está com status "${currentEntry.status}", mas a nomenclatura/código da rota, coleta ou transferência não foi preenchida.`,
          metric: `Status: ${currentEntry.status} (Sem Código)`
        });
      }

      // 5. Interjornada com o dia seguinte
      const nextDate = addDays(parseDateString(dateStr), 1);
      const nextDateStr = formatDateKey(nextDate);
      const nextEntry = scheduleEntries[`${nextDateStr}_${driver.id}`];

      if (nextEntry) {
        const interV = checkInterjornada(currentEntry, nextEntry, driver.name);
        if (interV) violations.push(interV);
      }
    });

    // 6. Auditoria de Carga Horária Semanal (Limite 44h CLT e Horas Extras)
    if (Array.isArray(dateScope) && dateScope.length === 7) {
      const summary = calculateDriverWeekHoursSummary(driver, dateScope, scheduleEntries, statusMap);
      if (summary.totalWorkedMinutes > 44 * 60) {
        const overtimeFormatted = formatDurationHoursMinutes(summary.overtimeMinutes);
        const totalFormatted = formatDurationHoursMinutes(summary.totalWorkedMinutes);
        const isCritical = summary.totalWorkedMinutes > 54 * 60;
        const lastDayStr = formatDateKey(dateScope[dateScope.length - 1]);

        violations.push({
          id: `weekly_ot_${driver.id}_${lastDayStr}`,
          driverId: driver.id,
          driverName: driver.name,
          date: lastDayStr,
          type: 'WEEKLY_OVERTIME',
          severity: isCritical ? 'ERROR' : 'WARNING',
          title: isCritical 
            ? 'Carga Horária Semanal Crítica (> 54h)' 
            : 'Limite Semanal Excedido (> 44h CLT)',
          message: `O motorista ${driver.name} totalizou ${totalFormatted} de jornada nesta semana (${overtimeFormatted} de horas extras acumuladas). Limite padrão CLT: 44h00min semanais.`,
          metric: `Jornada: ${totalFormatted} | Horas Extras: ${overtimeFormatted}`
        });
      }
    }
  });

  return violations;
}

/**
 * Verifica se um determinado status exige obrigatoriamente a nomenclatura / código da rota
 * Obrigatório para: Rota, Coleta, Transferência, Entrega e variações correlatas
 */
export function isRouteRequiredStatus(status?: string): boolean {
  if (!status) return false;
  const s = status.trim().toUpperCase();
  const directMatches = [
    'ROTA',
    'COLETA',
    'TRANSFERÊNCIA',
    'TRANSFERENCIA',
    'ENTREGA',
    'RETORNO'
  ];
  if (directMatches.includes(s)) return true;
  if (s.includes('ROTA') || s.includes('COLETA') || s.includes('TRANSFER') || s.includes('ENTREGA')) {
    return true;
  }
  return false;
}

/**
 * Validação de Formato de Rota (Ex: SP441M -> 2 letras, 3 números, 1 letra)
 */
export function isValidRouteCode(code: string): boolean {
  if (!code) return false;
  const clean = code.trim().toUpperCase();
  const regex = /^[A-Z]{2}\d{3}[A-Z]$/;
  return regex.test(clean);
}

/**
 * Formatação e Validação de Matrícula Funcional (Substituição de CPF para conformidade LGPD)
 */
export function formatMatricula(matricula: string): string {
  if (!matricula) return '';
  return matricula.trim().toUpperCase();
}

export function isValidMatricula(matricula: string): boolean {
  if (!matricula) return false;
  const clean = matricula.trim();
  // Matrícula alfanumérica entre 3 e 20 caracteres (ex: MB-10492, MAT1234, 984021)
  return clean.length >= 3 && clean.length <= 20;
}

/**
 * Formatação e Validação de CPF
 */
export function formatCPF(cpf?: string | any): string {
  if (!cpf) return '';
  const digits = String(cpf).replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function isValidCPF(cpf?: string | any): boolean {
  if (!cpf) return false;
  const clean = String(cpf).replace(/\D/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1+$/.test(clean)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9), 10)) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10), 10)) return false;

  return true;
}
