export type DriverCategory = string;

export interface DistributionCenter {
  id: string; // Ex: 'CD_FT', 'CD_SP', 'CD_CPS', 'CD_RJ'
  code: string; // Sigla identificadora, Ex: 'CD FT', 'CD SP'
  name: string; // Ex: 'CD Franco da Rocha / Louveira', 'CD São Paulo Capital'
  city?: string; // Ex: 'Franco da Rocha', 'São Paulo'
  state?: string; // Ex: 'SP', 'RJ'
  active: boolean; // Se o CD está ativo no sistema
  isSystem?: boolean;
  createdAt?: string;
}

export interface CategoryConfig {
  id: string; // Ex: 'CARRETEIRO', 'TRUCK', 'VUC', etc.
  name: string; // Ex: 'Carreteiro', 'Truck Pesado', 'VUC Urbano'
  code: string; // Sigla identificadora única
  description?: string; // Descrição dos tipos de veículos ou operação
  active: boolean; // Se a categoria está habilitada para seleção
  isSystem?: boolean; // Se é uma categoria padrão de fábrica
  createdAt?: string;
}

export interface Driver {
  id: string;
  name: string;
  matricula: string; // Matrícula Funcional (Substituição de CPF por conformidade LGPD)
  cd?: string; // CD de Atendimento (Ex: 'CD FT', 'CD SP', 'CD CPS')
  cpf?: string; // Legado (compatibilidade retroativa)
  categories: DriverCategory[];
  operationalRestrictions: string[];
  phone?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface RouteDelivery {
  storeCode: string; // Ex: PRU, PPD, DAS, ITC
  side?: string; // ESQ, DIR, AMB
  dayOfWeek?: string; // 3.F, 4.F, etc.
  deliveryTime?: string; // 08:00, 10:30, etc.
  boxes?: number;
  volumeM3?: number;
  weightKg?: number;
}

export interface CatalogRoute {
  id: string;
  code: string; // Ex: SP441M, NO791M, RP788M
  description: string;
  cd?: string; // CD de Origem/Atendimento da rota (Ex: 'CD FT')
  vehicleCategory?: DriverCategory;
  rawVehicleType?: string; // Ex: MBR-CAR-FT, MBR-TRU-JD
  estimatedHours: number;
  defaultStartTime?: string;
  defaultReturnTime?: string;
  loadingDay?: string; // Ex: 2.F, 3.F
  loadingTime?: string; // Ex: 06:00, 13:00, 15:00
  totalBoxes?: number; // Total Caixas
  totalVolumeM3?: number; // Total M3
  totalWeightKg?: number; // Total KG
  deliveries?: RouteDelivery[]; // Lista detalhada de lojas/paradas
  active: boolean;
  importedFromPdf?: boolean;
  pdfPage?: number;
}

export interface StatusConfig {
  key: string;
  label: string;
  bg: string;
  text: string;
  isWork: boolean; // Contabiliza como dia trabalhado para fins de fadiga
  isRest: boolean; // Zera a contagem de dias consecutivos (Folga, Férias, DSR)
  description: string;
  active: boolean; // Se o status está habilitado para uso na escala
  isSystem?: boolean; // Se é um status padrão do sistema
  createdAt?: string;
}

export interface SlotAuditLog {
  id: string;
  timestamp: string; // ISO string
  userId: string;
  userName: string;
  userRole?: UserRole;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'REASSIGN' | 'CATALOG_ASSIGN';
  previousValues?: {
    status?: string;
    routeCode?: string;
    startTime?: string;
    expectedReturnTime?: string;
    breakMinutes?: number;
    observations?: string;
    driverName?: string;
  };
  newValues?: {
    status?: string;
    routeCode?: string;
    startTime?: string;
    expectedReturnTime?: string;
    breakMinutes?: number;
    observations?: string;
    driverName?: string;
  };
  details: string; // Descrição legível da alteração realizada
}

export interface DailyScheduleEntry {
  id: string;
  driverId: string;
  date: string; // YYYY-MM-DD
  status: string;
  routeCode?: string;
  startTime?: string; // HH:MM
  expectedReturnTime?: string; // R.PR. HH:MM
  breakMinutes?: number; // Intrajornada (almoço/pausas) em minutos
  observations?: string;
  updatedAt?: string;
  lastModifiedBy?: {
    userId: string;
    userName: string;
    userRole?: UserRole;
    timestamp: string;
    action: string;
    details?: string;
  };
  auditHistory?: SlotAuditLog[];
}

export type ViolationType = 
  | 'INTERJORNADA'
  | 'FATIGUE_6DAYS'
  | 'INTRAJORNADA'
  | 'RESTRICTION'
  | 'ROUTE_CONFLICT'
  | 'INCOMPLETE_DATA'
  | 'WEEKLY_OVERTIME'
  | 'NIGHT_SHIFT_LIMIT';

export interface DriverDailyHours {
  date: string;
  durationMinutes: number; // Bruto
  netWorkedMinutes: number; // Líquido descontando intervalo
  breakMinutes: number;
  nightShiftMinutes: number; // Minutos entre 22h e 05h
  overtimeMinutes: number; // Excesso além de 8h no dia
  startTime?: string;
  expectedReturnTime?: string;
  routeCode?: string;
  status: string;
  isWork: boolean;
  isRest: boolean;
}

export interface DriverWeekHoursSummary {
  driverId: string;
  driverName: string;
  totalWorkedMinutes: number; // Minutos trabalhados na semana
  standardMinutes: number; // Até 44h (2640 min)
  overtimeMinutes: number; // Acima de 44h ou soma diária de HE
  nightShiftMinutes: number; // Minutos entre 22h e 05h
  reducedNightHours: number; // Horas noturnas com fator CLT 52min30s
  totalBreakMinutes: number;
  daysWorkedCount: number;
  daysRestCount: number;
  statusAlert: 'NORMAL' | 'NEAR_LIMIT' | 'OVERTIME' | 'EXCESSIVE';
  dailyHours: Record<string, DriverDailyHours>;
}

export interface RuleViolation {
  id: string;
  driverId: string;
  driverName?: string;
  date: string;
  type: ViolationType;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  title: string;
  message: string;
  metric?: string; // Ex: "7h30min de descanso (mínimo: 11h)"
}

export interface WeekStats {
  totalDrivers: number;
  activeDrivers: number;
  totalShifts: number;
  totalRestDays: number;
  totalRoutesScheduled: number;
  complianceRate: number; // 0 a 100%
  totalViolations: number;
  interjornadaViolations: number;
  fatigueViolations: number;
  intrajornadaViolations: number;
  weeklyOvertimeViolations?: number;
  totalWorkedHours?: number;
  totalOvertimeHours?: number;
  totalNightHours?: number;
}

export type UserRole = 'TI' | 'ADMIN' | 'ANALISTA';

export interface User {
  id: string;
  username: string; // Apenas letras e números (sem caracteres especiais)
  fullName: string;
  email?: string;
  role: UserRole;
  passwordHash: string; // Hash simplificado/armazenado
  createdAt: string;
  lastLoginAt?: string;
}

export interface PasswordRuleCheck {
  minLength: boolean; // >= 8 caracteres
  hasUppercase: boolean; // Pelo menos 1 maiúscula
  hasLowercase: boolean; // Pelo menos 1 minúscula
  hasNumber: boolean; // Pelo menos 1 número
  hasSpecialChar: boolean; // Pelo menos 1 caractere especial
}

export interface UsernameValidationResult {
  isValid: boolean;
  message?: string;
}

export type WhatsAppDispatchStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface WhatsAppDriverDispatch {
  driverId: string;
  driverName: string;
  matricula: string;
  phone?: string;
  formattedPhone?: string;
  status: WhatsAppDispatchStatus;
  sentAt?: string;
  messageText: string;
  shiftsCount: number;
  routesCount: number;
  restCount: number;
}

export interface FinalizedScheduleRecord {
  weekKey: string; // Ex: '2026-W34' ou '2026-08-17'
  weekNumber: number;
  dateRangeFormatted: string;
  finalizedAt: string; // ISO string
  finalizedBy: {
    userId: string;
    userName: string;
    userRole?: UserRole;
  };
  notes?: string;
  complianceRate: number;
  totalViolations: number;
  dispatches: Record<string, {
    status: WhatsAppDispatchStatus;
    sentAt?: string;
    phone?: string;
  }>;
}

export interface WhatsAppWebhookConfig {
  webhookUrl?: string;
  apiToken?: string;
  instanceName?: string;
  customHeader?: string;
  customFooter?: string;
  autoMarkAsSent?: boolean;
}
