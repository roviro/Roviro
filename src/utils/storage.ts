import { Driver, CatalogRoute, StatusConfig, DailyScheduleEntry, CategoryConfig, FinalizedScheduleRecord, WhatsAppWebhookConfig, User, DistributionCenter } from '../types';

export const INITIAL_DISTRIBUTION_CENTERS: DistributionCenter[] = [
  { 
    id: 'CD_FT', 
    code: 'CD FT', 
    name: 'CD Franco da Rocha / Louveira (Matriz)', 
    city: 'Franco da Rocha', 
    state: 'SP', 
    active: true, 
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'CD_SP', 
    code: 'CD SP', 
    name: 'CD São Paulo Capital', 
    city: 'São Paulo', 
    state: 'SP', 
    active: true, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'CD_CPS', 
    code: 'CD CPS', 
    name: 'CD Campinas Hub', 
    city: 'Campinas', 
    state: 'SP', 
    active: true, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'CD_RJ', 
    code: 'CD RJ', 
    name: 'CD Rio de Janeiro', 
    city: 'Duque de Caxias', 
    state: 'RJ', 
    active: true, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export const INITIAL_CATEGORIES: CategoryConfig[] = [
  { 
    id: 'CARRETEIRO', 
    name: 'Carreteiro', 
    code: 'CARRETEIRO', 
    description: 'Veículos articulados pesados, carretas LS e bi-trens (Cat. E)', 
    active: true, 
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'TRUCK', 
    name: 'Truck', 
    code: 'TRUCK', 
    description: 'Caminhões pesados 3 eixos rígidos (Cat. C e D)', 
    active: true, 
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'ENTREGA_C', 
    name: 'Entrega C', 
    code: 'ENTREGA_C', 
    description: 'Distribuição urbana e veículos comerciais médios', 
    active: true, 
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'INSPEÇÃO', 
    name: 'Inspeção', 
    code: 'INSPEÇÃO', 
    description: 'Veículos leves para fiscalização, auditoria e apoio operacional', 
    active: true, 
    isSystem: true,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'VUC', 
    name: 'VUC (Veículo Urbano de Carga)', 
    code: 'VUC', 
    description: 'Caminhões compactos para circulação em áreas de restrição central', 
    active: true, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'TOCO', 
    name: 'Toco / 3/4', 
    code: 'TOCO', 
    description: 'Caminhões de 2 eixos para distribuição regional', 
    active: true, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'BITREM', 
    name: 'Bitrem / Rodotrem', 
    code: 'BITREM', 
    description: 'Composições articuladas pesadas de longa distância', 
    active: false, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  { 
    id: 'VAN', 
    name: 'Van / Utilitário', 
    code: 'VAN', 
    description: 'Veículos utilitários leves para expressos rápidos e insumos', 
    active: false, 
    isSystem: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

export const INITIAL_STATUS_CONFIGS: StatusConfig[] = [
  { key: 'ROTA', label: 'Rota Padrão', bg: '#14532d', text: '#bbf7d0', isWork: true, isRest: false, description: 'Viagem / Rota de Linha ou Distribuição', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'COLETA', label: 'Coleta', bg: '#166534', text: '#dcfce7', isWork: true, isRest: false, description: 'Operação de Coleta em Fornecedor/Cliente', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'TRANSFERÊNCIA', label: 'Transferência', bg: '#065f46', text: '#d1fae5', isWork: true, isRest: false, description: 'Transferência Inter-filiais / Centros de Distribuição', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'ENTREGA', label: 'Entrega Urbana', bg: '#047857', text: '#a7f3d0', isWork: true, isRest: false, description: 'Distribuição Urbana de Carga', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'FOLGA', label: 'Folga / DSR', bg: '#334155', text: '#f1f5f9', isWork: false, isRest: true, description: 'Descanso Semanal Remunerado', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'PLANTÃO', label: 'Plantão', bg: '#1e3a8a', text: '#bfdbfe', isWork: true, isRest: false, description: 'Disponibilidade de Prontidão no CD', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'FÉRIAS', label: 'Férias', bg: '#713f12', text: '#fef08a', isWork: false, isRest: true, description: 'Período Regulamentar de Férias', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'RETORNO', label: 'Retorno de Viagem', bg: '#115e59', text: '#99f6e4', isWork: true, isRest: false, description: 'Percurso de Retorno à Base', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'INSS', label: 'Afastado (INSS/Médico)', bg: '#7f1d1d', text: '#fecaca', isWork: false, isRest: true, description: 'Licença Médica ou Benefício Previdenciário', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'TREINAMENTO', label: 'Treinamento / Reciclagem', bg: '#065f46', text: '#a7f3d0', isWork: false, isRest: false, description: 'Capacitação Operacional ou Segurança', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'INSPEÇÃO', label: 'Inspeção / Auditoria', bg: '#581c87', text: '#f3e8ff', isWork: true, isRest: false, description: 'Inspeção de Frota ou Teste de Pista', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'OFICINA', label: 'Oficina / Manutenção', bg: '#4c1d95', text: '#e9d5ff', isWork: false, isRest: false, description: 'Acompanhamento de Manutenção Mecânica', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'PERNOITE', label: 'Pernoite em Trânsito', bg: '#312e81', text: '#c7d2fe', isWork: false, isRest: false, description: 'Pernoite em Ponto de Parada Autorizado', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { key: 'EXAME', label: 'Exame Toxicológico/ASO', bg: '#991b1b', text: '#fee2e2', isWork: false, isRest: false, description: 'Realização de Exames Ocupacionais', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' }
];

export const INITIAL_DRIVERS: Driver[] = [
  {
    id: 'drv_1',
    name: 'JEFERSON RUBENS DE SOUZA',
    matricula: 'MB-10492',
    cd: 'CD FT',
    categories: ['CARRETEIRO'],
    operationalRestrictions: ['Treinamento MOPP Atualizado'],
    phone: '(11) 98653-1134',
    active: true,
    createdAt: '2026-01-10T08:00:00.000Z'
  },
  {
    id: 'drv_2',
    name: 'VANDECI BASTOS MOREIRA',
    matricula: 'MB-10518',
    cd: 'CD FT',
    categories: ['CARRETEIRO', 'TRUCK'],
    operationalRestrictions: ['Restrição de Horário (Apenas Diurno)'],
    phone: '(11) 97654-3210',
    active: true,
    createdAt: '2026-01-15T08:00:00.000Z'
  },
  {
    id: 'drv_3',
    name: 'LUCAS SILVA NASCIMENTO',
    matricula: 'MB-10644',
    cd: 'CD FT',
    categories: ['TRUCK'],
    operationalRestrictions: ['Exige Ajudante Operacional'],
    phone: '(11) 96543-2109',
    active: true,
    createdAt: '2026-02-01T08:00:00.000Z'
  },
  {
    id: 'drv_4',
    name: 'MARCOS ANTONIO DE PAULA',
    matricula: 'MB-10781',
    cd: 'CD FT',
    categories: ['ENTREGA_C', 'TRUCK'],
    operationalRestrictions: [],
    phone: '(19) 99123-4567',
    active: true,
    createdAt: '2026-02-10T08:00:00.000Z'
  },
  {
    id: 'drv_5',
    name: 'ROBERTO CARLOS GUIMARÃES',
    matricula: 'MB-10825',
    cd: 'CD FT',
    categories: ['CARRETEIRO'],
    operationalRestrictions: ['Afastado Temporário (Atestado)'],
    phone: '(11) 99887-6655',
    active: false,
    createdAt: '2026-02-20T08:00:00.000Z'
  },
  {
    id: 'drv_6',
    name: 'CLAUDIO HENRIQUE ALVES',
    matricula: 'MB-10990',
    cd: 'CD FT',
    categories: ['INSPEÇÃO', 'CARRETEIRO'],
    operationalRestrictions: ['Instrutor de Direção Defensiva'],
    phone: '(11) 94433-2211',
    active: true,
    createdAt: '2026-03-01T08:00:00.000Z'
  }
];

export const INITIAL_CATALOG: CatalogRoute[] = [
  { id: 'rt_1', code: 'SP441M', cd: 'CD FT', description: 'CD Louveira -> Grande SP Sul (Carreta)', vehicleCategory: 'CARRETEIRO', estimatedHours: 8.5, defaultStartTime: '06:00', defaultReturnTime: '14:30', active: true },
  { id: 'rt_2', code: 'RP286M', cd: 'CD FT', description: 'CD Louveira -> Ribeirão Preto Hub (Carreta)', vehicleCategory: 'CARRETEIRO', estimatedHours: 9.0, defaultStartTime: '05:00', defaultReturnTime: '14:00', active: true },
  { id: 'rt_3', code: 'RJ105N', cd: 'CD FT', description: 'CD Louveira -> Rio de Janeiro Dutra (Carreta)', vehicleCategory: 'CARRETEIRO', estimatedHours: 10.0, defaultStartTime: '21:00', defaultReturnTime: '07:00', active: true },
  { id: 'rt_4', code: 'CP302T', cd: 'CD FT', description: 'Campinas RMC Distribuição (Truck)', vehicleCategory: 'TRUCK', estimatedHours: 7.5, defaultStartTime: '07:00', defaultReturnTime: '14:30', active: true },
  { id: 'rt_5', code: 'ST554M', cd: 'CD FT', description: 'Santos Baixada Santista (Entrega C)', vehicleCategory: 'ENTREGA_C', estimatedHours: 8.0, defaultStartTime: '06:30', defaultReturnTime: '14:30', active: true },
  { id: 'rt_6', code: 'MG780N', cd: 'CD FT', description: 'Belo Horizonte Expresso Noturno (Carreta)', vehicleCategory: 'CARRETEIRO', estimatedHours: 9.5, defaultStartTime: '20:00', defaultReturnTime: '05:30', active: true }
];

const STORAGE_KEYS = {
  DRIVERS: 'gestao_escalas_drivers_v2',
  CATALOG: 'gestao_escalas_catalog_v2',
  STATUS: 'gestao_escalas_status_v2',
  SCHEDULE: 'gestao_escalas_schedule_v2',
  CATEGORIES: 'gestao_escalas_categories_v2',
  DISTRIBUTION_CENTERS: 'gestao_escalas_distribution_centers_v2',
  USER_PREFS: 'gestao_escalas_prefs_v2',
  FINALIZED_SCHEDULES: 'gestao_escalas_finalized_v2',
  WHATSAPP_CONFIG: 'gestao_escalas_whatsapp_config_v2'
};

export function sanitizeDistributionCenters(centers: any[]): DistributionCenter[] {
  if (!Array.isArray(centers) || centers.length === 0) {
    return INITIAL_DISTRIBUTION_CENTERS;
  }

  return centers.map((dc: any, idx: number) => {
    const rawCode = (dc.code || dc.id || `CD_${idx}`).toString().trim().toUpperCase();
    const rawId = (dc.id || rawCode.replace(/\s+/g, '_')).toString().trim();
    const defaultMatch = INITIAL_DISTRIBUTION_CENTERS.find(
      init => init.code.toUpperCase() === rawCode || init.id.toUpperCase() === rawId.toUpperCase()
    );

    const name = (dc.name || defaultMatch?.name || rawCode).toString().trim();
    const city = (dc.city || defaultMatch?.city || '').toString().trim();
    const state = (dc.state || defaultMatch?.state || 'SP').toString().trim();
    const active = dc.active !== false && dc.active !== 0;
    const isSystem = dc.isSystem ?? (defaultMatch !== undefined);
    const createdAt = dc.createdAt || defaultMatch?.createdAt || '2026-01-01T00:00:00.000Z';

    return {
      id: rawId,
      code: rawCode,
      name,
      city,
      state,
      active,
      isSystem,
      createdAt
    };
  });
}

export function getStoredDistributionCenters(): DistributionCenter[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DISTRIBUTION_CENTERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.DISTRIBUTION_CENTERS, JSON.stringify(INITIAL_DISTRIBUTION_CENTERS));
      return INITIAL_DISTRIBUTION_CENTERS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const sanitized = sanitizeDistributionCenters(parsed);
      localStorage.setItem(STORAGE_KEYS.DISTRIBUTION_CENTERS, JSON.stringify(sanitized));
      return sanitized;
    }
    return INITIAL_DISTRIBUTION_CENTERS;
  } catch {
    return INITIAL_DISTRIBUTION_CENTERS;
  }
}

export function saveDistributionCenters(centers: DistributionCenter[]): void {
  const safe = sanitizeDistributionCenters(centers);
  localStorage.setItem(STORAGE_KEYS.DISTRIBUTION_CENTERS, JSON.stringify(safe));
}

export function sanitizeCategoryConfigs(configs: any[]): CategoryConfig[] {
  if (!Array.isArray(configs) || configs.length === 0) {
    return INITIAL_CATEGORIES;
  }

  return configs.map((c: any, idx: number) => {
    const rawCode = (c.code || c.key || c.id || `CAT_${idx}`).toString().trim().toUpperCase();
    const rawId = (c.id || rawCode).toString().trim();
    const defaultMatch = INITIAL_CATEGORIES.find(
      init => init.code.toUpperCase() === rawCode || init.id.toUpperCase() === rawId.toUpperCase()
    );

    const name = (c.name || c.label || c.title || defaultMatch?.name || rawCode).toString().trim();
    const description = (c.description || defaultMatch?.description || '').toString().trim();
    const active = c.active !== false && c.active !== 0;
    const isSystem = c.isSystem ?? (defaultMatch !== undefined);
    const createdAt = c.createdAt || defaultMatch?.createdAt || '2026-01-01T00:00:00.000Z';

    return {
      id: rawCode || rawId,
      code: rawCode || rawId,
      name,
      description,
      active,
      isSystem,
      createdAt
    };
  });
}

export function getStoredCategories(): CategoryConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
      return INITIAL_CATEGORIES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const sanitized = sanitizeCategoryConfigs(parsed);
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(sanitized));
      return sanitized;
    }
    return INITIAL_CATEGORIES;
  } catch {
    return INITIAL_CATEGORIES;
  }
}

export function saveCategories(categories: CategoryConfig[]): void {
  const safe = sanitizeCategoryConfigs(categories);
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(safe));
}

export function getStoredDrivers(): Driver[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DRIVERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(INITIAL_DRIVERS));
      return INITIAL_DRIVERS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((d: any, idx: number) => {
        let phone = d.phone;
        if (d.id === 'drv_1' && (!phone || phone === '(11) 98765-4321')) {
          phone = '(11) 98653-1134';
        }
        const rest = Array.isArray(d.operationalRestrictions) 
          ? d.operationalRestrictions 
          : (Array.isArray(d.restrictions) ? d.restrictions : []);
        return {
          ...d,
          phone,
          matricula: d.matricula || (d.cpf ? `MB-${d.cpf.replace(/\D/g, '').slice(-5) || (10400 + idx)}` : `MB-${10400 + idx}`),
          categories: Array.isArray(d.categories) && d.categories.length > 0 ? d.categories : ['CARRETEIRO'],
          operationalRestrictions: rest,
          restrictions: rest
        };
      });
    }
    return INITIAL_DRIVERS;
  } catch {
    return INITIAL_DRIVERS;
  }
}

export function saveDrivers(drivers: Driver[]): void {
  const safeDrivers = Array.isArray(drivers) ? drivers : [];
  localStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(safeDrivers));
}

export function getStoredCatalog(): CatalogRoute[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATALOG);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(INITIAL_CATALOG));
      return INITIAL_CATALOG;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((r: any) => ({
        ...r,
        deliveries: Array.isArray(r.deliveries) ? r.deliveries : []
      }));
    }
    return INITIAL_CATALOG;
  } catch {
    return INITIAL_CATALOG;
  }
}

export function saveCatalog(catalog: CatalogRoute[]): void {
  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  localStorage.setItem(STORAGE_KEYS.CATALOG, JSON.stringify(safeCatalog));
}

export function sanitizeStatusConfigs(configs: any[]): StatusConfig[] {
  if (!Array.isArray(configs) || configs.length === 0) {
    return INITIAL_STATUS_CONFIGS;
  }

  return configs.map((s: any, idx: number) => {
    const rawKey = (s.key || s.status_key || s.id || `STATUS_${idx}`).trim().toUpperCase();
    const defaultMatch = INITIAL_STATUS_CONFIGS.find(init => init.key.toUpperCase() === rawKey);

    // Determina se é jornada de trabalho ou descanso caso venha indefinido
    const workKeywords = ['ROTA', 'COLETA', 'ENTREGA', 'TRANSFER', 'PLANT', 'INSPEC', 'VIAGEM'];
    const restKeywords = ['FOLGA', 'DSR', 'FÉRIAS', 'FERIAS', 'INSS', 'ATESTADO'];

    let isWork = s.isWork ?? s.is_work;
    if (isWork === undefined || isWork === null) {
      if (defaultMatch) {
        isWork = defaultMatch.isWork;
      } else {
        isWork = workKeywords.some(k => rawKey.includes(k));
      }
    } else {
      isWork = Boolean(isWork);
    }

    let isRest = s.isRest ?? s.is_rest;
    if (isRest === undefined || isRest === null) {
      if (defaultMatch) {
        isRest = defaultMatch.isRest;
      } else {
        isRest = restKeywords.some(k => rawKey.includes(k));
      }
    } else {
      isRest = Boolean(isRest);
    }

    // Cores seguras
    let bg = (s.bg || s.bg_color || '').trim();
    let text = (s.text || s.text_color || '').trim();

    if (!bg || bg === '#000000' || bg === 'black') {
      bg = defaultMatch?.bg || (isWork ? '#14532d' : isRest ? '#334155' : '#1e293b');
    }
    if (!text || text === '#000000' || text === 'black') {
      text = defaultMatch?.text || (isWork ? '#bbf7d0' : isRest ? '#f1f5f9' : '#cbd5e1');
    }

    return {
      key: rawKey,
      label: s.label || defaultMatch?.label || rawKey,
      bg,
      text,
      isWork,
      isRest,
      description: s.description || defaultMatch?.description || '',
      active: s.active !== false && s.active !== 0,
      isSystem: s.isSystem ?? (defaultMatch !== undefined),
      createdAt: s.createdAt || defaultMatch?.createdAt || '2026-01-01T00:00:00.000Z'
    };
  });
}

export function getStoredStatusConfigs(): StatusConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATUS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.STATUS, JSON.stringify(INITIAL_STATUS_CONFIGS));
      return INITIAL_STATUS_CONFIGS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const sanitized = sanitizeStatusConfigs(parsed);
      // Atualiza o storage com dados higienizados para não perpetuar dados corrompidos
      localStorage.setItem(STORAGE_KEYS.STATUS, JSON.stringify(sanitized));
      return sanitized;
    }
    return INITIAL_STATUS_CONFIGS;
  } catch {
    return INITIAL_STATUS_CONFIGS;
  }
}

export function saveStatusConfigs(configs: StatusConfig[]): void {
  const safeConfigs = sanitizeStatusConfigs(configs);
  localStorage.setItem(STORAGE_KEYS.STATUS, JSON.stringify(safeConfigs));
}

export function getStoredSchedule(): Record<string, DailyScheduleEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SCHEDULE);
    if (!raw) {
      // Cria uma escala inicial demonstrativa para a semana 10 a 16 de Agosto de 2026
      const demo: Record<string, DailyScheduleEntry> = {
        '2026-08-10_drv_1': { id: 'sch_1', driverId: 'drv_1', date: '2026-08-10', status: 'ROTA', routeCode: 'SP441M', startTime: '06:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-11_drv_1': { id: 'sch_2', driverId: 'drv_1', date: '2026-08-11', status: 'ROTA', routeCode: 'RP286M', startTime: '06:00', expectedReturnTime: '15:30', breakMinutes: 60 },
        '2026-08-12_drv_1': { id: 'sch_3', driverId: 'drv_1', date: '2026-08-12', status: 'ROTA', routeCode: 'SP441M', startTime: '06:00', expectedReturnTime: '14:30', breakMinutes: 60 },
        '2026-08-13_drv_1': { id: 'sch_4', driverId: 'drv_1', date: '2026-08-13', status: 'ROTA', routeCode: 'CP302T', startTime: '06:00', expectedReturnTime: '14:00', breakMinutes: 60 },
        '2026-08-14_drv_1': { id: 'sch_5', driverId: 'drv_1', date: '2026-08-14', status: 'ROTA', routeCode: 'SP441M', startTime: '06:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-15_drv_1': { id: 'sch_6', driverId: 'drv_1', date: '2026-08-15', status: 'PLANTÃO', startTime: '07:00', expectedReturnTime: '13:00', breakMinutes: 30 },
        '2026-08-16_drv_1': { id: 'sch_7', driverId: 'drv_1', date: '2026-08-16', status: 'FOLGA' },

        // Vandeci: Violação intencional de interjornada (quarta saída 22h, quinta saída 06h -> apenas 8h de descanso)
        '2026-08-10_drv_2': { id: 'sch_8', driverId: 'drv_2', date: '2026-08-10', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-11_drv_2': { id: 'sch_9', driverId: 'drv_2', date: '2026-08-11', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:30', breakMinutes: 60 },
        '2026-08-12_drv_2': { id: 'sch_10', driverId: 'drv_2', date: '2026-08-12', status: 'ROTA', routeCode: 'ST554M', startTime: '13:00', expectedReturnTime: '22:30', breakMinutes: 60 },
        '2026-08-13_drv_2': { id: 'sch_11', driverId: 'drv_2', date: '2026-08-13', status: 'ROTA', routeCode: 'CP302T', startTime: '06:00', expectedReturnTime: '14:30', breakMinutes: 60 }, // Alerta de interjornada
        '2026-08-14_drv_2': { id: 'sch_12', driverId: 'drv_2', date: '2026-08-14', status: 'FOLGA' },
        '2026-08-15_drv_2': { id: 'sch_13', driverId: 'drv_2', date: '2026-08-15', status: 'PLANTÃO', startTime: '08:00', expectedReturnTime: '14:00', breakMinutes: 30 },
        '2026-08-16_drv_2': { id: 'sch_14', driverId: 'drv_2', date: '2026-08-16', status: 'FOLGA' },

        // Lucas: 7 dias de trabalho direto sem folga (alerta severo de fadiga)
        '2026-08-10_drv_3': { id: 'sch_15', driverId: 'drv_3', date: '2026-08-10', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-11_drv_3': { id: 'sch_16', driverId: 'drv_3', date: '2026-08-11', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-12_drv_3': { id: 'sch_17', driverId: 'drv_3', date: '2026-08-12', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-13_drv_3': { id: 'sch_18', driverId: 'drv_3', date: '2026-08-13', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-14_drv_3': { id: 'sch_19', driverId: 'drv_3', date: '2026-08-14', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 },
        '2026-08-15_drv_3': { id: 'sch_20', driverId: 'drv_3', date: '2026-08-15', status: 'PLANTÃO', startTime: '08:00', expectedReturnTime: '14:00', breakMinutes: 30 },
        '2026-08-16_drv_3': { id: 'sch_21', driverId: 'drv_3', date: '2026-08-16', status: 'ROTA', routeCode: 'CP302T', startTime: '07:00', expectedReturnTime: '15:00', breakMinutes: 60 } // Alerta de fadiga 7º dia
      };
      localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(demo));
      return demo;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveSchedule(schedule: Record<string, DailyScheduleEntry>): void {
  localStorage.setItem(STORAGE_KEYS.SCHEDULE, JSON.stringify(schedule));
}

export function getStoredFinalizedSchedules(): Record<string, FinalizedScheduleRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FINALIZED_SCHEDULES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveFinalizedSchedule(record: FinalizedScheduleRecord): void {
  const all = getStoredFinalizedSchedules();
  all[record.weekKey] = record;
  localStorage.setItem(STORAGE_KEYS.FINALIZED_SCHEDULES, JSON.stringify(all));
}

export function saveFinalizedSchedules(all: Record<string, FinalizedScheduleRecord>): void {
  localStorage.setItem(STORAGE_KEYS.FINALIZED_SCHEDULES, JSON.stringify(all));
}

export function removeFinalizedSchedule(weekKey: string): void {
  const all = getStoredFinalizedSchedules();
  delete all[weekKey];
  localStorage.setItem(STORAGE_KEYS.FINALIZED_SCHEDULES, JSON.stringify(all));
}

export function getStoredWhatsAppConfig(): WhatsAppWebhookConfig {
  const defaultConfig: WhatsAppWebhookConfig = {
    webhookUrl: 'https://api.roviro.com.br',
    apiToken: 'B65C479014DDB3728573D7E43C726',
    instanceName: 'gestao',
    customHeader: '🚛 *MARTIN BROWER - ESCALA OFICIAL DE TRABALHO*',
    customFooter: '⚠️ *Avisos:* Respeite o descanso obrigatório de 11h e use EPI completo.\n_Martin Brower • Impact for Good_',
    autoMarkAsSent: true
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WHATSAPP_CONFIG);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.WHATSAPP_CONFIG, JSON.stringify(defaultConfig));
      return defaultConfig;
    }
    const parsed = JSON.parse(raw);
    
    // Migração de instâncias antigas ou URLs temporárias do Cloudflare
    if (!parsed.webhookUrl || parsed.webhookUrl.includes('trycloudflare.com') || parsed.webhookUrl.includes('localhost') || parsed.webhookUrl.includes('z-api.io')) {
      parsed.webhookUrl = defaultConfig.webhookUrl;
      parsed.apiToken = defaultConfig.apiToken;
      parsed.instanceName = defaultConfig.instanceName;
      localStorage.setItem(STORAGE_KEYS.WHATSAPP_CONFIG, JSON.stringify(parsed));
    }

    if (!parsed.instanceName || parsed.instanceName === 'escala-mb' || parsed.instanceName === 'Gestão de escala') {
      parsed.instanceName = 'gestao';
      localStorage.setItem(STORAGE_KEYS.WHATSAPP_CONFIG, JSON.stringify(parsed));
    }

    return {
      ...defaultConfig,
      ...parsed
    };
  } catch {
    return defaultConfig;
  }
}

export function saveWhatsAppConfig(config: WhatsAppWebhookConfig): void {
  localStorage.setItem(STORAGE_KEYS.WHATSAPP_CONFIG, JSON.stringify(config));
}

export function resetToDemoData(): void {
  localStorage.removeItem(STORAGE_KEYS.DRIVERS);
  localStorage.removeItem(STORAGE_KEYS.CATALOG);
  localStorage.removeItem(STORAGE_KEYS.STATUS);
  localStorage.removeItem(STORAGE_KEYS.SCHEDULE);
  localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
  localStorage.removeItem(STORAGE_KEYS.FINALIZED_SCHEDULES);
  localStorage.removeItem(STORAGE_KEYS.WHATSAPP_CONFIG);
}

// ============================================================================
// SINCRONIZAÇÃO COM A API DO SERVIDOR (VPS / BANCO CENTRALIZADO)
// ============================================================================

export interface ServerDatabaseState {
  drivers?: Driver[];
  catalog?: CatalogRoute[];
  categories?: CategoryConfig[];
  distributionCenters?: DistributionCenter[];
  statusConfigs?: StatusConfig[];
  schedule?: Record<string, DailyScheduleEntry>;
  finalizedSchedules?: Record<string, FinalizedScheduleRecord>;
  whatsappConfig?: WhatsAppWebhookConfig;
  users?: User[];
  slotAudits?: any[];
  lastUpdated?: string;
}

/**
 * Helper para resolver rotas da API tanto na raiz (/) quanto no subdiretório (/appescala)
 */
export function resolveApiUrl(apiPath: string): string {
  const clean = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/appescala')) {
    return `/appescala${clean}`;
  }
  return clean;
}

/**
 * Busca o estado completo do banco de dados centralizado na VPS
 */
export async function fetchServerDatabaseState(): Promise<ServerDatabaseState | null> {
  try {
    const res = await fetch(resolveApiUrl('/api/state'));
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) return null;
    const json = await res.json();
    if (json && json.success && json.data) {
      const data = json.data as ServerDatabaseState;
      
      const safeDrivers = Array.isArray(data.drivers) ? data.drivers.map((d: any, idx: number) => {
        const rest = Array.isArray(d.operationalRestrictions) 
          ? d.operationalRestrictions 
          : (Array.isArray(d.restrictions) ? d.restrictions : []);
        return {
          ...d,
          cd: d.cd || 'CD FT',
          matricula: d.matricula || (d.cpf ? `MB-${d.cpf.replace(/\D/g, '').slice(-5) || (10400 + idx)}` : `MB-${10400 + idx}`),
          categories: Array.isArray(d.categories) && d.categories.length > 0 ? d.categories : ['CARRETEIRO'],
          operationalRestrictions: rest,
          restrictions: rest
        };
      }) : undefined;

      const safeCatalog = Array.isArray(data.catalog) ? data.catalog.map((r: any) => ({
        ...r,
        cd: r.cd || 'CD FT',
        deliveries: Array.isArray(r.deliveries) ? r.deliveries : []
      })) : undefined;

      const safeCategories = Array.isArray(data.categories) ? sanitizeCategoryConfigs(data.categories) : undefined;
      const safeDistributionCenters = Array.isArray(data.distributionCenters) ? sanitizeDistributionCenters(data.distributionCenters) : undefined;
      const safeStatusConfigs = Array.isArray(data.statusConfigs) ? sanitizeStatusConfigs(data.statusConfigs) : undefined;

      if (safeDrivers && safeDrivers.length > 0) saveDrivers(safeDrivers);
      if (safeCatalog && safeCatalog.length > 0) saveCatalog(safeCatalog);
      if (safeCategories && safeCategories.length > 0) saveCategories(safeCategories);
      if (safeDistributionCenters && safeDistributionCenters.length > 0) saveDistributionCenters(safeDistributionCenters);
      if (safeStatusConfigs && safeStatusConfigs.length > 0) saveStatusConfigs(safeStatusConfigs);
      if (data.schedule && typeof data.schedule === 'object') saveSchedule(data.schedule);
      if (data.finalizedSchedules && typeof data.finalizedSchedules === 'object') saveFinalizedSchedules(data.finalizedSchedules);
      if (data.whatsappConfig && typeof data.whatsappConfig === 'object') saveWhatsAppConfig(data.whatsappConfig);
      if (Array.isArray(data.users) && data.users.length > 0) {
        localStorage.setItem('mb_auth_users', JSON.stringify(data.users));
      }
      
      return {
        ...data,
        drivers: safeDrivers,
        catalog: safeCatalog,
        categories: safeCategories,
        distributionCenters: safeDistributionCenters,
        statusConfigs: safeStatusConfigs
      };
    }
    return null;
  } catch {
    // Se estiver rodando apenas client-side ou sem backend ativo, ignora silenciosamente
    return null;
  }
}

/**
 * Envia alterações para serem salvas no disco do servidor VPS
 */
export async function syncStateToServer(updates: Partial<ServerDatabaseState>): Promise<boolean> {
  try {
    const res = await fetch(resolveApiUrl('/api/sync'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Salva alteração de um slot específico diretamente na API com auditoria
 */
export async function syncSlotChangeToServer(
  slotKey: string, 
  entry?: DailyScheduleEntry, 
  auditLog?: any
): Promise<boolean> {
  try {
    const res = await fetch(resolveApiUrl('/api/schedule/slot'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slotKey, entry, auditLog })
    });
    return res.ok;
  } catch {
    return false;
  }
}
