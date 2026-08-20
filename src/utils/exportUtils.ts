import { Driver, DailyScheduleEntry, StatusConfig, RuleViolation } from '../types';
import { 
  formatDateKey, 
  calculateDriverWeekHoursSummary, 
  formatDurationHoursMinutes,
  formatMinutesToDecimal
} from './rulesEngine';

const DAY_NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

/**
 * Gera e dispara o download do arquivo CSV formatado para Excel (com BOM UTF-8)
 */
export function exportScheduleToCSV(
  drivers: Driver[] = [],
  schedule: Record<string, DailyScheduleEntry> = {},
  statusConfigs: StatusConfig[] = [],
  weekDays: Date[] = [],
  weekNumber: number = 1,
  dateRangeFormatted: string = '',
  violations: RuleViolation[] = []
) {
  const statusMap: Record<string, StatusConfig> = {};
  (Array.isArray(statusConfigs) ? statusConfigs : []).forEach(s => {
    if (s && s.key) statusMap[s.key] = s;
  });

  const violationsMap: Record<string, RuleViolation[]> = {};
  (Array.isArray(violations) ? violations : []).forEach(v => {
    if (v && v.date && v.driverId) {
      const key = `${v.date}_${v.driverId}`;
      if (!violationsMap[key]) violationsMap[key] = [];
      violationsMap[key].push(v);
    }
  });

  // Cabeçalhos das Colunas
  const headers = [
    'Motorista',
    'Matrícula',
    'Categorias',
    'Status Ativo',
    'Restrições Operacionais',
    ...(Array.isArray(weekDays) ? weekDays : []).map((d, i) => `${DAY_NAMES[i]} (${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})`),
    'Total Horas Semanais',
    'Horas Normais (até 44h)',
    'Horas Extras Semanais',
    'Adicional Noturno (22h-05h)',
    'Noturno Reduzido CLT (52.5min)',
    'Total Intervalos / Pausas',
    'Dias Trabalhados',
    'Folgas / DSR',
    'Status Carga Horária',
    'Pendências / Violações'
  ];

  const rows: string[][] = [];
  const safeDrivers = Array.isArray(drivers) ? drivers : [];

  safeDrivers.forEach(driver => {
    if (!driver) return;
    const summary = calculateDriverWeekHoursSummary(driver, weekDays, schedule, statusMap);
    
    // Colunas de cada dia da semana
    const dayCells = (Array.isArray(weekDays) ? weekDays : []).map(d => {
      const dateKey = formatDateKey(d);
      const entry = schedule[`${dateKey}_${driver.id}`];
      if (!entry || !entry.status) return '—';

      let text = entry.status;
      if (entry.routeCode) {
        text += ` [${entry.routeCode}]`;
      }
      if (entry.startTime && entry.expectedReturnTime) {
        text += ` ${entry.startTime}-${entry.expectedReturnTime}`;
      }
      if (entry.breakMinutes) {
        text += ` (Pausa: ${entry.breakMinutes}m)`;
      }
      return text;
    });

    // Inconsistências do motorista na semana
    const driverViolations = (Array.isArray(violations) ? violations : []).filter(v => v && v.driverId === driver.id);
    const violationSummary = driverViolations.length > 0 
      ? driverViolations.map(v => `[${v.type}] ${v.title}`).join(' | ')
      : 'Conforme';

    const statusAlertText = 
      summary.statusAlert === 'EXCESSIVE' ? 'CRÍTICO (>54h)' :
      summary.statusAlert === 'OVERTIME' ? 'HORAS EXTRAS (>44h)' :
      summary.statusAlert === 'NEAR_LIMIT' ? 'ALERTA (40h-44h)' : 'NORMAL';

    const driverRestrictions = Array.isArray(driver.operationalRestrictions) 
      ? driver.operationalRestrictions 
      : (Array.isArray((driver as any).restrictions) ? (driver as any).restrictions : []);

    const row = [
      driver.name,
      driver.matricula || driver.cpf || '—',
      (Array.isArray(driver.categories) ? driver.categories : []).join(', '),
      driver.active ? 'Ativo' : 'Inativo',
      driverRestrictions.join(', ') || 'Nenhuma',
      ...dayCells,
      formatDurationHoursMinutes(summary.totalWorkedMinutes),
      formatDurationHoursMinutes(summary.standardMinutes),
      formatDurationHoursMinutes(summary.overtimeMinutes),
      formatDurationHoursMinutes(summary.nightShiftMinutes),
      `${summary.reducedNightHours}h`,
      formatDurationHoursMinutes(summary.totalBreakMinutes),
      summary.daysWorkedCount.toString(),
      summary.daysRestCount.toString(),
      statusAlertText,
      violationSummary
    ];

    rows.push(row);
  });

  // Monta conteúdo em CSV delimitado por ponto-e-vírgula (padrão brasileiro no Excel)
  const escapeCell = (cell: string) => {
    const str = cell ?? '';
    if (str.includes(';') || str.includes('\n') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvHeader = [
    `# MARTIN BROWER - ESCALA SEMANAL DE MOTORISTAS`,
    `# Semana: ${weekNumber} (${dateRangeFormatted})`,
    `# Gerado em: ${new Date().toLocaleString('pt-BR')}`,
    ''
  ].join('\r\n');

  const csvBody = [
    headers.map(escapeCell).join(';'),
    ...rows.map(row => row.map(escapeCell).join(';'))
  ].join('\r\n');

  const fullCSV = `${csvHeader}\r\n${csvBody}`;

  // BOM UTF-8 para garantir abertura correta no Excel
  const blob = new Blob(['\uFEFF' + fullCSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Escala_Motoristas_Semana_${weekNumber}_${dateRangeFormatted.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
