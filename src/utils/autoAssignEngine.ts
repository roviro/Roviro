import { Driver, CatalogRoute, DailyScheduleEntry, DriverCategory, CategoryConfig } from '../types';
import { addDays, formatDateKey, parseTime } from './rulesEngine';

export interface RouteAssignmentSuggestion {
  route: CatalogRoute;
  targetDateKey: string;
  dayOfWeekName: string;
  dayIndex: number; // 0 = Seg, 1 = Ter, ..., 6 = Dom
  assignedDriver: Driver | null;
  candidateDrivers: {
    driver: Driver;
    isEligible: boolean;
    score: number;
    reasons: string[];
    currentWeekHours: number;
  }[];
  status: 'OPTIMAL' | 'WARNING' | 'UNASSIGNED';
  notes: string;
  isSelected: boolean;
}

export interface AutoAssignSummary {
  totalRoutes: number;
  assignedCount: number;
  unassignedCount: number;
  suggestions: RouteAssignmentSuggestion[];
  driversUtilized: number;
}

const DAY_MAP_PT: Record<string, number> = {
  '2.F': 0,
  '2ª': 0,
  '2A': 0,
  'SEG': 0,
  'SEGUNDA': 0,
  '3.F': 1,
  '3ª': 1,
  '3A': 1,
  'TER': 1,
  'TERCA': 1,
  'TERÇA': 1,
  '4.F': 2,
  '4ª': 2,
  '4A': 2,
  'QUA': 2,
  'QUARTA': 2,
  '5.F': 3,
  '5ª': 3,
  '5A': 3,
  'QUI': 3,
  'QUINTA': 3,
  '6.F': 4,
  '6ª': 4,
  '6A': 4,
  'SEX': 4,
  'SEXTA': 4,
  'SAB': 5,
  'SÁB': 5,
  'SABADO': 5,
  'SÁBADO': 5,
  'DOM': 6,
  'DOMINGO': 6
};

const DAY_NAMES_DISPLAY = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo'
];

/**
 * Converte string de horário (HH:mm) para minutos desde 00:00
 */
export function timeStringToMinutes(timeStr?: string): number {
  if (!timeStr) return 0;
  const parsed = parseTime(timeStr);
  if (!parsed) return 0;
  return parsed.hours * 60 + parsed.minutes;
}

/**
 * Calcula duração de turno em minutos
 */
export function calculateShiftMinutes(startTimeStr?: string, returnTimeStr?: string): number {
  if (!startTimeStr || !returnTimeStr) return 0;
  const start = timeStringToMinutes(startTimeStr);
  let end = timeStringToMinutes(returnTimeStr);
  if (end <= start) end += 24 * 60;
  return end - start;
}

/**
 * Normaliza o dia da semana vindo do documento de Embarque Definitivo (ex: '2.F', 'TER', 'SEX')
 * para um índice de 0 a 6 (0 = Segunda, 6 = Domingo).
 */
export function extractDayIndexFromRoute(route: CatalogRoute): number {
  if (route.deliveries && route.deliveries.length > 0) {
    const firstDay = route.deliveries[0].dayOfWeek;
    if (firstDay) {
      const clean = firstDay.toUpperCase().trim().replace(/[^A-Z0-9ª.]/g, '');
      for (const [key, idx] of Object.entries(DAY_MAP_PT)) {
        if (clean.includes(key)) return idx;
      }
    }
  }

  if (route.loadingDay) {
    const clean = route.loadingDay.toUpperCase().trim().replace(/[^A-Z0-9ª.]/g, '');
    for (const [key, idx] of Object.entries(DAY_MAP_PT)) {
      if (clean.includes(key)) return idx;
    }
  }

  // Tenta extrair da descrição se houver padrão
  const desc = (route.description || '').toUpperCase();
  for (const [key, idx] of Object.entries(DAY_MAP_PT)) {
    if (desc.includes(key)) return idx;
  }

  // Padrão: Segunda-feira (0)
  return 0;
}

/**
 * Calcula a jornada atual de cada motorista na semana em minutos.
 */
function calculateDriverCurrentHours(
  driverId: string,
  schedule: Record<string, DailyScheduleEntry>,
  currentMonday: Date
): number {
  let totalMinutes = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(currentMonday, i);
    const dateKey = formatDateKey(d);
    const entry = schedule[`${dateKey}_${driverId}`];
    if (entry && entry.status === 'ROTA' && entry.startTime && entry.expectedReturnTime) {
      const duration = calculateShiftMinutes(entry.startTime, entry.expectedReturnTime);
      totalMinutes += duration;
    }
  }
  return totalMinutes;
}

/**
 * Verifica descanso interjornada mínimo de 11h entre dias consecutivos conforme CLT.
 */
function checkInterJourneyRest(
  driverId: string,
  targetDateKey: string,
  startTime: string,
  expectedReturnTime: string,
  schedule: Record<string, DailyScheduleEntry>,
  currentMonday: Date,
  dayIndex: number
): { ok: boolean; reason?: string } {
  const newStartMin = timeStringToMinutes(startTime);
  let newReturnMin = timeStringToMinutes(expectedReturnTime);
  if (newReturnMin < newStartMin) newReturnMin += 24 * 60; // Vira a noite

  // 1. Verifica o dia anterior (se houver)
  if (dayIndex > 0) {
    const prevDate = addDays(currentMonday, dayIndex - 1);
    const prevKey = formatDateKey(prevDate);
    const prevEntry = schedule[`${prevKey}_${driverId}`];

    if (prevEntry && prevEntry.status === 'ROTA' && prevEntry.expectedReturnTime) {
      let prevReturnMin = timeStringToMinutes(prevEntry.expectedReturnTime);
      const prevStartMin = timeStringToMinutes(prevEntry.startTime || '06:00');
      if (prevReturnMin < prevStartMin) prevReturnMin += 24 * 60;

      // Descanso entre prevReturn e newStart (24h de diferença)
      const restMinutes = (24 * 60 - prevReturnMin) + newStartMin;
      if (restMinutes < 11 * 60) {
        return {
          ok: false,
          reason: `Descanso insuficiente com o dia anterior (${Math.floor(restMinutes / 60)}h${restMinutes % 60}m < 11h mín)`
        };
      }
    }
  }

  // 2. Verifica o dia seguinte (se houver)
  if (dayIndex < 6) {
    const nextDate = addDays(currentMonday, dayIndex + 1);
    const nextKey = formatDateKey(nextDate);
    const nextEntry = schedule[`${nextKey}_${driverId}`];

    if (nextEntry && nextEntry.status === 'ROTA' && nextEntry.startTime) {
      const nextStartMin = timeStringToMinutes(nextEntry.startTime);
      const restMinutes = (24 * 60 - newReturnMin) + nextStartMin;
      if (restMinutes < 11 * 60) {
        return {
          ok: false,
          reason: `Descanso insuficiente com o dia seguinte (${Math.floor(restMinutes / 60)}h${restMinutes % 60}m < 11h mín)`
        };
      }
    }
  }

  return { ok: true };
}

/**
 * Motor de Auto-Vinculação Inteligente de Rotas para Motoristas.
 * Avalia perfil de veículo, disponibilidade semanal, descanso de 11h e balanceamento de carga horária.
 */
export function runSmartAutoAssignment(
  routes: CatalogRoute[],
  drivers: Driver[],
  schedule: Record<string, DailyScheduleEntry>,
  currentMonday: Date,
  categoryConfigs: CategoryConfig[] = []
): AutoAssignSummary {
  // Cria cópia mutável da simulação de escala para evitar sobreposições acumuladas
  const simulatedSchedule: Record<string, DailyScheduleEntry> = { ...schedule };
  const suggestions: RouteAssignmentSuggestion[] = [];

  // Rastreia minutos acumulados por motorista durante a simulação
  const driverWorkMinutes: Record<string, number> = {};
  drivers.forEach(d => {
    driverWorkMinutes[d.id] = calculateDriverCurrentHours(d.id, schedule, currentMonday);
  });

  const activeDrivers = drivers.filter(d => d.active);

  for (const route of routes) {
    const dayIndex = extractDayIndexFromRoute(route);
    const targetDate = addDays(currentMonday, dayIndex);
    const targetDateKey = formatDateKey(targetDate);
    const dayOfWeekName = DAY_NAMES_DISPLAY[dayIndex];

    const routeStart = route.defaultStartTime || '06:00';
    const routeReturn = route.defaultReturnTime || '14:30';
    const routeCategory = (route.vehicleCategory || 'CARRETEIRO').toUpperCase();

    const candidateDrivers: RouteAssignmentSuggestion['candidateDrivers'] = [];

    for (const driver of activeDrivers) {
      let isEligible = true;
      const reasons: string[] = [];
      let score = 100;

      // 1. Compatibilidade de Categoria de Veículo (Driver pode ter múltiplas categorias)
      const driverCategories = (driver.categories || []).map(c => c.toUpperCase());
      const isCategoryMatch = driverCategories.includes(routeCategory) || driverCategories.length === 0;

      if (!isCategoryMatch) {
        isEligible = false;
        reasons.push(`Perfil diferente (${driverCategories.join(', ') || 'Nenhum'} ≠ ${routeCategory})`);
        score -= 50;
      } else {
        reasons.push(`Perfil compatível (${routeCategory})`);
        score += 20;
      }

      // 2. Disponibilidade no Dia
      const cellKey = `${targetDateKey}_${driver.id}`;
      const currentEntry = simulatedSchedule[cellKey];

      if (currentEntry) {
        const statusUpper = (currentEntry.status || '').toUpperCase();
        if (statusUpper === 'FÉRIAS' || statusUpper === 'FERIAS') {
          isEligible = false;
          reasons.push('Motorista em Férias no dia');
          score -= 100;
        } else if (statusUpper === 'ATESTADO' || statusUpper === 'AFASTADO') {
          isEligible = false;
          reasons.push('Motorista com Atestado/Afastamento');
          score -= 100;
        } else if (statusUpper === 'ROTA' && currentEntry.routeCode) {
          isEligible = false;
          reasons.push(`Já escalado na rota ${currentEntry.routeCode}`);
          score -= 90;
        } else if (statusUpper === 'FOLGA' || statusUpper === 'DSR') {
          reasons.push('Possui Folga (DSR) marcada neste dia');
          score -= 30;
        }
      }

      // 3. Descanso Interjornada de 11h
      const restCheck = checkInterJourneyRest(
        driver.id,
        targetDateKey,
        routeStart,
        routeReturn,
        simulatedSchedule,
        currentMonday,
        dayIndex
      );

      if (!restCheck.ok) {
        isEligible = false;
        reasons.push(restCheck.reason || 'Conflito de descanso CLT 11h');
        score -= 60;
      } else {
        reasons.push('Descanso 11h CLT OK');
        score += 10;
      }

      // 4. Balanceamento de Carga Horária Semanal
      const currentHours = (driverWorkMinutes[driver.id] || 0) / 60;
      if (currentHours < 20) {
        score += 15;
        reasons.push(`Carga semanal leve (${currentHours.toFixed(1)}h)`);
      } else if (currentHours > 40) {
        score -= 15;
        reasons.push(`Carga semanal alta (${currentHours.toFixed(1)}h)`);
      }

      candidateDrivers.push({
        driver,
        isEligible,
        score,
        reasons,
        currentWeekHours: currentHours
      });
    }

    // Ordena candidatos: elegíveis primeiro, maior score, menor carga horária
    candidateDrivers.sort((a, b) => {
      if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1;
      if (b.score !== a.score) return b.score - a.score;
      return a.currentWeekHours - b.currentWeekHours;
    });

    const bestCandidate = candidateDrivers.find(c => c.isEligible);
    const assignedDriver = bestCandidate ? bestCandidate.driver : null;

    let status: RouteAssignmentSuggestion['status'] = 'UNASSIGNED';
    let notes = 'Nenhum motorista compatível disponível';

    if (assignedDriver) {
      status = 'OPTIMAL';
      notes = `Compatível: Perfil ${routeCategory} • Descanso CLT OK`;

      // Atualiza a escala simulada para as próximas iterações
      const cellKey = `${targetDateKey}_${assignedDriver.id}`;
      simulatedSchedule[cellKey] = {
        id: `${targetDateKey}_${assignedDriver.id}`,
        driverId: assignedDriver.id,
        date: targetDateKey,
        status: 'ROTA',
        routeCode: route.code,
        startTime: routeStart,
        expectedReturnTime: routeReturn,
        observations: route.deliveries && route.deliveries.length > 0
          ? `Lojas: ${route.deliveries.map(d => d.storeCode).join(' ➔ ')} (${route.totalBoxes || 0} cxs)`
          : (route.description || ''),
        updatedAt: new Date().toISOString()
      };

      const durationMinutes = calculateShiftMinutes(routeStart, routeReturn);
      driverWorkMinutes[assignedDriver.id] = (driverWorkMinutes[assignedDriver.id] || 0) + durationMinutes;
    } else if (candidateDrivers.length > 0 && candidateDrivers[0].driver) {
      status = 'WARNING';
      notes = `Atenção: ${candidateDrivers[0].reasons[0] || 'Incompatibilidade'}`;
    }

    suggestions.push({
      route,
      targetDateKey,
      dayOfWeekName,
      dayIndex,
      assignedDriver,
      candidateDrivers,
      status,
      notes,
      isSelected: Boolean(assignedDriver)
    });
  }

  const assignedCount = suggestions.filter(s => s.assignedDriver && s.isSelected).length;
  const unassignedCount = suggestions.length - assignedCount;
  const utilizedDriverIds = new Set(suggestions.filter(s => s.assignedDriver && s.isSelected).map(s => s.assignedDriver!.id));

  return {
    totalRoutes: routes.length,
    assignedCount,
    unassignedCount,
    suggestions,
    driversUtilized: utilizedDriverIds.size
  };
}
