import { SlotAuditLog, DailyScheduleEntry, User } from '../types';

/**
 * Formata o timestamp de auditoria para visualização rápida e amigável
 */
export function formatAuditRelativeTime(isoString?: string): string {
  if (!isoString) return 'Data não informada';
  
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);

  const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  if (diffSec < 45) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHours < 24 && date.getDate() === now.getDate()) return `hoje às ${timeStr}`;
  
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth() && date.getFullYear() === yesterday.getFullYear()) {
    return `ontem às ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${dateStr} às ${timeStr}`;
}

/**
 * Gera uma descrição humanizada das diferenças entre a versão anterior e a nova versão do slot
 */
export function describeSlotChanges(
  prev?: Partial<DailyScheduleEntry>,
  next?: Partial<DailyScheduleEntry>,
  action?: string
): string {
  if (action === 'CATALOG_ASSIGN') {
    return `Atribuição direta do catálogo: Rota ${next?.routeCode || ''} (${next?.startTime || '06:00'} às ${next?.expectedReturnTime || '14:30'})`;
  }

  if (action === 'REASSIGN') {
    return 'Remanejamento de escala por arrastar e soltar';
  }

  if (!prev) {
    if (next?.routeCode) {
      return `Lançamento de ${next.status}: Rota ${next.routeCode} (${next.startTime || '06:00'} - ${next.expectedReturnTime || '14:30'})`;
    }
    return `Lançamento inicial com status ${next?.status || 'ROTA'}`;
  }

  const changes: string[] = [];

  // Mudança de status
  if (prev.status !== next?.status && next?.status) {
    changes.push(`Status: ${prev.status || '—'} → ${next.status}`);
  }

  // Mudança de rota
  if (prev.routeCode !== next?.routeCode) {
    if (prev.routeCode && next?.routeCode) {
      changes.push(`Rota: ${prev.routeCode} → ${next.routeCode}`);
    } else if (next?.routeCode) {
      changes.push(`Rota definida: ${next.routeCode}`);
    } else if (prev.routeCode) {
      changes.push(`Rota removida (${prev.routeCode})`);
    }
  }

  // Mudança de horários
  const prevTimes = prev.startTime ? `${prev.startTime} - ${prev.expectedReturnTime || '—'}` : '';
  const nextTimes = next?.startTime ? `${next.startTime} - ${next?.expectedReturnTime || '—'}` : '';
  if (prevTimes !== nextTimes && nextTimes) {
    changes.push(`Horário: ${prevTimes || 'Sem horário'} → ${nextTimes}`);
  }

  // Mudança de intervalo
  if (prev.breakMinutes !== next?.breakMinutes && next?.breakMinutes !== undefined) {
    changes.push(`Intervalo: ${prev.breakMinutes || 0}m → ${next.breakMinutes}m`);
  }

  // Mudança de observações
  if (prev.observations !== next?.observations && next?.observations) {
    changes.push(`Obs: "${next.observations}"`);
  }

  if (changes.length === 0) {
    return 'Atualização cadastral do slot';
  }

  return changes.join(' • ');
}

/**
 * Cria um registro de auditoria completo para o slot
 */
export function createSlotAuditLog(
  user?: Partial<User> | null,
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'REASSIGN' | 'CATALOG_ASSIGN' = 'UPDATE',
  prevEntry?: DailyScheduleEntry,
  newEntryData?: Partial<DailyScheduleEntry>,
  customDetails?: string
): SlotAuditLog {
  const timestamp = new Date().toISOString();
  const details = customDetails || describeSlotChanges(prevEntry, newEntryData, action);

  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    timestamp,
    userId: user?.id || 'sistema',
    userName: user?.fullName || user?.username || 'Operador',
    userRole: user?.role || 'ANALISTA',
    action,
    previousValues: prevEntry ? {
      status: prevEntry.status,
      routeCode: prevEntry.routeCode,
      startTime: prevEntry.startTime,
      expectedReturnTime: prevEntry.expectedReturnTime,
      breakMinutes: prevEntry.breakMinutes,
      observations: prevEntry.observations
    } : undefined,
    newValues: newEntryData ? {
      status: newEntryData.status,
      routeCode: newEntryData.routeCode,
      startTime: newEntryData.startTime,
      expectedReturnTime: newEntryData.expectedReturnTime,
      breakMinutes: newEntryData.breakMinutes,
      observations: newEntryData.observations
    } : undefined,
    details
  };
}

/**
 * Mescla e limita o histórico de auditoria por slot (mantém até 30 registros mais recentes)
 */
export function appendSlotAuditHistory(
  existingHistory?: SlotAuditLog[],
  newLog?: SlotAuditLog
): SlotAuditLog[] {
  if (!newLog) return existingHistory || [];
  const list = existingHistory ? [newLog, ...existingHistory] : [newLog];
  // Mantém até os 30 últimos registros
  return list.slice(0, 30);
}

/**
 * Anexa o registro de auditoria à entrada da escala, atualizando seu histórico e metadados de modificação
 */
export function attachAuditToEntry(
  entry: DailyScheduleEntry,
  log: SlotAuditLog
): DailyScheduleEntry {
  const updatedHistory = appendSlotAuditHistory(entry.auditHistory, log);
  return {
    ...entry,
    auditHistory: updatedHistory,
    lastModifiedBy: {
      userId: log.userId,
      userName: log.userName,
      timestamp: log.timestamp,
      action: log.action,
      details: log.details
    },
    updatedAt: log.timestamp
  };
}
