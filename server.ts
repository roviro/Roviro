import express from 'express';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { getPostgresPool, initPostgresDatabase } from './src/db/postgres';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Estrutura padrão inicial
const DEFAULT_INITIAL_STATE = {
  drivers: [
    {
      id: 'drv_1',
      name: 'JEFERSON RUBENS DE SOUZA',
      matricula: 'MB-10492',
      categories: ['CARRETEIRO'],
      cnhCategory: 'E',
      phone: '5511986531134',
      active: true,
      createdAt: '2026-01-10T00:00:00.000Z'
    },
    {
      id: 'drv_2',
      name: 'VANDECI PEREIRA DOS SANTOS',
      matricula: 'MB-10495',
      categories: ['CARRETEIRO'],
      cnhCategory: 'E',
      phone: '5511977778888',
      active: true,
      createdAt: '2026-01-10T00:00:00.000Z'
    },
    {
      id: 'drv_3',
      name: 'LUCAS GONÇALVES DE OLIVEIRA',
      matricula: 'MB-10512',
      categories: ['TRUCK', 'ENTREGA_C'],
      cnhCategory: 'D',
      phone: '5511966665555',
      active: true,
      createdAt: '2026-01-12T00:00:00.000Z'
    },
    {
      id: 'drv_4',
      name: 'RODRIGO ALVES FERREIRA',
      matricula: 'MB-10520',
      categories: ['ENTREGA_C', 'VUC'],
      cnhCategory: 'C',
      phone: '5511955554444',
      active: true,
      createdAt: '2026-01-15T00:00:00.000Z'
    },
    {
      id: 'drv_5',
      name: 'MARCELO APARECIDO DA SILVA',
      matricula: 'MB-10533',
      categories: ['CARRETEIRO', 'TRUCK'],
      cnhCategory: 'E',
      phone: '5511944443333',
      active: true,
      createdAt: '2026-01-18T00:00:00.000Z'
    },
    {
      id: 'drv_6',
      name: 'ANTONIO CARLOS DE MORAES',
      matricula: 'MB-10541',
      categories: ['INSPEÇÃO', 'CARRETEIRO'],
      cnhCategory: 'E',
      phone: '5511933332222',
      active: true,
      createdAt: '2026-01-20T00:00:00.000Z'
    }
  ],
  catalog: [
    {
      id: 'rt_1',
      code: 'SP441M',
      description: 'Louveira -> SP Zona Sul (Carreta)',
      vehicleCategory: 'CARRETEIRO',
      estimatedHours: 8.5,
      defaultStartTime: '06:00',
      defaultReturnTime: '14:30',
      deliveries: [
        { seq: 1, client: 'Restaurante 102 - Morumbi', city: 'São Paulo', expectedWindow: '08:00 - 09:30' },
        { seq: 2, client: 'Restaurante 108 - Santo Amaro', city: 'São Paulo', expectedWindow: '10:00 - 11:30' },
        { seq: 3, client: 'Restaurante 115 - Interlagos', city: 'São Paulo', expectedWindow: '12:00 - 13:30' }
      ],
      active: true
    },
    {
      id: 'rt_2',
      code: 'RP286M',
      description: 'Louveira -> Ribeirão Preto Hub (Carreta)',
      vehicleCategory: 'CARRETEIRO',
      estimatedHours: 9.0,
      defaultStartTime: '05:00',
      defaultReturnTime: '14:00',
      deliveries: [
        { seq: 1, client: 'CD Hub Ribeirão Preto', city: 'Ribeirão Preto', expectedWindow: '09:00 - 12:00' }
      ],
      active: true
    },
    {
      id: 'rt_3',
      code: 'CPS110T',
      description: 'Louveira -> Campinas Centro & Taquaral (Truck)',
      vehicleCategory: 'TRUCK',
      estimatedHours: 8.0,
      defaultStartTime: '07:00',
      defaultReturnTime: '15:00',
      deliveries: [
        { seq: 1, client: 'Restaurante 201 - Centro', city: 'Campinas', expectedWindow: '08:30 - 10:00' },
        { seq: 2, client: 'Restaurante 205 - Taquaral', city: 'Campinas', expectedWindow: '10:30 - 12:00' },
        { seq: 3, client: 'Restaurante 210 - Cambuí', city: 'Campinas', expectedWindow: '12:30 - 14:00' }
      ],
      active: true
    },
    {
      id: 'rt_4',
      code: 'SJC320M',
      description: 'Louveira -> São José dos Campos (Carreta)',
      vehicleCategory: 'CARRETEIRO',
      estimatedHours: 9.5,
      defaultStartTime: '05:30',
      defaultReturnTime: '15:00',
      deliveries: [
        { seq: 1, client: 'Restaurante 301 - Dutra', city: 'SJC', expectedWindow: '08:30 - 10:30' },
        { seq: 2, client: 'Restaurante 304 - Colinas', city: 'SJC', expectedWindow: '11:00 - 13:00' }
      ],
      active: true
    },
    {
      id: 'rt_5',
      code: 'SAN105T',
      description: 'Louveira -> Baixada Santista (Truck)',
      vehicleCategory: 'TRUCK',
      estimatedHours: 10.0,
      defaultStartTime: '05:00',
      defaultReturnTime: '15:00',
      deliveries: [
        { seq: 1, client: 'Restaurante 401 - Gonzaga', city: 'Santos', expectedWindow: '09:00 - 11:00' },
        { seq: 2, client: 'Restaurante 408 - Praia Grande', city: 'Praia Grande', expectedWindow: '11:30 - 13:30' }
      ],
      active: true
    }
  ],
  distributionCenters: [
    { id: 'CD_FT', code: 'CD FT', name: 'CD Franco da Rocha / Louveira (Matriz)', city: 'Franco da Rocha', state: 'SP', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'CD_SP', code: 'CD SP', name: 'CD São Paulo Capital', city: 'São Paulo', state: 'SP', active: true, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'CD_CPS', code: 'CD CPS', name: 'CD Campinas Hub', city: 'Campinas', state: 'SP', active: true, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'CD_RJ', code: 'CD RJ', name: 'CD Rio de Janeiro', city: 'Duque de Caxias', state: 'RJ', active: true, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' }
  ],
  categories: [
    { id: 'CARRETEIRO', code: 'CARRETEIRO', name: 'Carreteiro', description: 'Veículos articulados pesados, carretas LS e bi-trens (Cat. E)', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'TRUCK', code: 'TRUCK', name: 'Truck', description: 'Caminhões pesados 3 eixos rígidos (Cat. C e D)', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'ENTREGA_C', code: 'ENTREGA_C', name: 'Entrega C', description: 'Distribuição urbana e veículos comerciais médios', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'INSPEÇÃO', code: 'INSPEÇÃO', name: 'Inspeção', description: 'Veículos leves para fiscalização, auditoria e apoio operacional', active: true, isSystem: true, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'VUC', code: 'VUC', name: 'VUC (Veículo Urbano de Carga)', description: 'Caminhões compactos para circulação em áreas de restrição central', active: true, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'TOCO', code: 'TOCO', name: 'Toco / 3/4', description: 'Caminhões de 2 eixos para distribuição regional', active: true, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'BITREM', code: 'BITREM', name: 'Bitrem / Rodotrem', description: 'Composições articuladas pesadas de longa distância', active: false, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'VAN', code: 'VAN', name: 'Van / Utilitário', description: 'Veículos utilitários leves para expressos rápidos e insumos', active: false, isSystem: false, createdAt: '2026-01-01T00:00:00.000Z' }
  ],
  statusConfigs: [
    { key: 'ROTA', label: 'Rota de Entrega', bg: '#14532d', text: '#bbf7d0', isWork: true, isRest: false, description: 'Operação de rota de entrega ativa', active: true, isSystem: true },
    { key: 'COLETA', label: 'Coleta de Fornecedor', bg: '#1e3a5f', text: '#bfdbfe', isWork: true, isRest: false, description: 'Viagem de coleta de insumos', active: true, isSystem: true },
    { key: 'TRANSFERÊNCIA', label: 'Transferência entre CDs', bg: '#3b0764', text: '#e9d5ff', isWork: true, isRest: false, description: 'Transferência de carga entre filiais', active: true, isSystem: true },
    { key: 'PLANTÃO', label: 'Plantão Operacional', bg: '#701a75', text: '#f5d0fe', isWork: true, isRest: false, description: 'Disponibilidade e prontidão no CD', active: true, isSystem: true },
    { key: 'INSPEÇÃO', label: 'Inspeção Veicular', bg: '#064e3b', text: '#a7f3d0', isWork: true, isRest: false, description: 'Treinamento e inspeção de frota', active: true, isSystem: true },
    { key: 'FOLGA', label: 'Folga', bg: '#334155', text: '#f1f5f9', isWork: false, isRest: true, description: 'Dia de descanso regular', active: true, isSystem: true },
    { key: 'DSR', label: 'D.S.R.', bg: '#1e293b', text: '#cbd5e1', isWork: false, isRest: true, description: 'Descanso Semanal Remunerado', active: true, isSystem: true },
    { key: 'FÉRIAS', label: 'Férias', bg: '#451a03', text: '#fed7aa', isWork: false, isRest: true, description: 'Período regular de férias', active: true, isSystem: true },
    { key: 'ATESTADO', label: 'Atestado Médico', bg: '#7f1d1d', text: '#fecaca', isWork: false, isRest: false, description: 'Ausência justificada por saúde', active: true, isSystem: true },
    { key: 'TREINAMENTO', label: 'Treinamento Obrigatório', bg: '#1e3a8a', text: '#dbeafe', isWork: true, isRest: false, description: 'Reciclagem e treinamento corporativo', active: true, isSystem: true },
    { key: 'MANUTENÇÃO', label: 'Apoio Manutenção', bg: '#78350f', text: '#fde68a', isWork: true, isRest: false, description: 'Acompanhamento em oficina', active: true, isSystem: true }
  ],
  schedule: {},
  finalizedSchedules: {},
  whatsappConfig: {
    webhookUrl: 'https://ashley-consultants-con-strategy.trycloudflare.com/message/sendText/Gestão de escala',
    apiToken: 'jefersonrubensdejesusroviro',
    customHeader: '🚛 *MARTIN BROWER - ESCALA OFICIAL DE TRABALHO*',
    customFooter: '⚠️ *Avisos:* Respeite o descanso obrigatório de 11h e use EPI completo.\n_Martin Brower • Impact for Good_',
    autoMarkAsSent: true
  },
  users: [
    { id: 'usr_1', name: 'Jeferson Roviro', email: 'jeferson.roviro@martinbrower.com', role: 'GESTOR', active: true, avatar: 'JR' },
    { id: 'usr_2', name: 'Analista de Operações', email: 'escala.louveira@martinbrower.com', role: 'ANALISTA', active: true, avatar: 'OP' }
  ],
  slotAudits: []
};

function sanitizeServerStatusConfigs(configs: any[]): any[] {
  if (!Array.isArray(configs) || configs.length === 0) {
    return DEFAULT_INITIAL_STATE.statusConfigs;
  }

  const defaultConfigs = DEFAULT_INITIAL_STATE.statusConfigs;

  return configs.map((s: any, idx: number) => {
    const rawKey = (s.key || s.status_key || s.id || `STATUS_${idx}`).trim().toUpperCase();
    const defaultMatch = defaultConfigs.find(init => init.key.toUpperCase() === rawKey);

    const workKeywords = ['ROTA', 'COLETA', 'ENTREGA', 'TRANSFER', 'PLANT', 'INSPEC', 'VIAGEM', 'TREINAMENTO', 'MANUTEN'];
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
      createdAt: s.createdAt || (defaultMatch as any)?.createdAt || '2026-01-01T00:00:00.000Z'
    };
  });
}

function sanitizeServerCategoryConfigs(configs: any[]): any[] {
  if (!Array.isArray(configs) || configs.length === 0) {
    return DEFAULT_INITIAL_STATE.categories;
  }

  return configs.map((c: any, idx: number) => {
    const rawCode = (c.code || c.key || c.id || `CAT_${idx}`).toString().trim().toUpperCase();
    const rawId = (c.id || rawCode).toString().trim();
    const defaultMatch = DEFAULT_INITIAL_STATE.categories.find(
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

function sanitizeServerDistributionCenters(centers: any[]): any[] {
  if (!Array.isArray(centers) || centers.length === 0) {
    return DEFAULT_INITIAL_STATE.distributionCenters;
  }

  return centers.map((dc: any, idx: number) => {
    const rawCode = (dc.code || dc.id || `CD_${idx}`).toString().trim().toUpperCase();
    const rawId = (dc.id || rawCode.replace(/\s+/g, '_')).toString().trim();
    const defaultMatch = DEFAULT_INITIAL_STATE.distributionCenters.find(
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

function readDatabase() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      writeDatabase(DEFAULT_INITIAL_STATE);
      return DEFAULT_INITIAL_STATE;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    const db = { ...DEFAULT_INITIAL_STATE, ...parsed };
    if (Array.isArray(db.statusConfigs)) {
      db.statusConfigs = sanitizeServerStatusConfigs(db.statusConfigs);
    }
    if (Array.isArray(db.categories)) {
      db.categories = sanitizeServerCategoryConfigs(db.categories);
    }
    if (Array.isArray(db.distributionCenters)) {
      db.distributionCenters = sanitizeServerDistributionCenters(db.distributionCenters);
    }
    return db;
  } catch (error) {
    console.error('Erro ao ler database.json:', error);
    return DEFAULT_INITIAL_STATE;
  }
}

function writeDatabase(data: any) {
  try {
    data.lastUpdated = new Date().toISOString();
    const jsonStr = JSON.stringify(data, null, 2);
    fs.writeFileSync(DB_FILE, jsonStr, 'utf-8');
    const backupFile = path.join(BACKUP_DIR, `backup_latest.json`);
    fs.writeFileSync(backupFile, jsonStr, 'utf-8');
    return true;
  } catch (error) {
    console.error('Erro ao gravar database.json:', error);
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Inicializa a conexão com o PostgreSQL se a variável de ambiente estiver definida
  // Passa os dados do arquivo JSON existente para migração automática e transparente
  const currentLocalState = readDatabase();
  const isPostgresReady = await initPostgresDatabase(currentLocalState);
  if (isPostgresReady) {
    console.log('⚡ [Database Mode] 100% POSTGRESQL ATIVO - Todas as leituras e gravações serão feitas DIRETAMENTE NO BANCO.');
  }

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Suporte a subdiretório /appescala (ex: proxy Nginx roviro.com.br/appescala/api/...)
  app.use((req, res, next) => {
    if (req.url.startsWith('/appescala/api')) {
      req.url = req.url.replace(/^\/appescala/, '');
    }
    next();
  });

  // 1. Health check
  app.get('/api/health', (req, res) => {
    const pgPool = getPostgresPool();
    res.json({
      status: 'ok',
      service: 'Martin Brower Escalas Central API',
      database: pgPool ? 'PostgreSQL Relational DB' : 'Local File Persistence',
      isPostgresActive: !!pgPool,
      serverTime: new Date().toISOString(),
      version: '2.5.0'
    });
  });

  // 2. Obter estado completo (Download inicial do banco)
  app.get('/api/state', async (req, res) => {
    const pgPool = getPostgresPool();
    if (pgPool) {
      try {
        const client = await pgPool.connect();
        try {
          const [driversRes, catalogRes, statusRes, dcsRes, schedulesRes, finRes, settingsRes] = await Promise.all([
            client.query('SELECT * FROM drivers WHERE active = TRUE ORDER BY name ASC'),
            client.query('SELECT * FROM route_catalog WHERE active = TRUE ORDER BY code ASC'),
            client.query('SELECT * FROM status_configs WHERE active = TRUE ORDER BY label ASC'),
            client.query('SELECT * FROM distribution_centers WHERE active = TRUE ORDER BY code ASC'),
            client.query('SELECT * FROM schedules'),
            client.query('SELECT * FROM finalized_schedules'),
            client.query('SELECT * FROM system_settings')
          ]);

          const drivers = driversRes.rows.map(r => ({
            id: r.id,
            name: r.name,
            matricula: r.matricula,
            cd: r.cd || 'CD FT',
            shift: r.shift,
            categories: r.categories || ['CARRETEIRO'],
            cnhCategory: r.cnh_category,
            operationalRestrictions: r.operational_restrictions || [],
            phone: r.phone,
            active: r.active
          }));

          const catalog = catalogRes.rows.map(r => ({
            id: r.id,
            code: r.code,
            description: r.description,
            cd: r.cd || 'CD FT',
            vehicleCategory: r.vehicle_category,
            estimatedHours: parseFloat(r.estimated_hours) || 8.5,
            defaultStartTime: r.default_start_time,
            defaultReturnTime: r.default_return_time,
            deliveries: r.deliveries || [],
            active: r.active,
            notes: r.notes
          }));

          const distributionCenters = sanitizeServerDistributionCenters(dcsRes.rows);
          const statusConfigs = sanitizeServerStatusConfigs(statusRes.rows);

          const schedule: Record<string, any> = {};
          for (const s of schedulesRes.rows) {
            schedule[s.slot_key] = {
              driverId: s.driver_id,
              date: s.date_key,
              routeCode: s.route_code,
              status: s.status_key,
              startTime: s.start_time,
              returnTime: s.return_time,
              breakMinutes: s.break_minutes || 60,
              notes: s.notes,
              deliveries: s.deliveries || [],
              auditHistory: s.audit_history || [],
              updatedAt: s.updated_at
            };
          }

          const finalizedSchedules: Record<string, any> = {};
          for (const f of finRes.rows) {
            finalizedSchedules[f.week_key] = f.data;
          }

          let whatsappConfig = DEFAULT_INITIAL_STATE.whatsappConfig;
          let categories = DEFAULT_INITIAL_STATE.categories;
          for (const st of settingsRes.rows) {
            if (st.setting_key === 'whatsapp_config') {
              whatsappConfig = st.setting_value;
            }
            if (st.setting_key === 'categories' && Array.isArray(st.setting_value)) {
              categories = sanitizeServerCategoryConfigs(st.setting_value);
            }
          }

          return res.json({
            success: true,
            storage: 'postgresql',
            data: {
              drivers: drivers.length > 0 ? drivers : DEFAULT_INITIAL_STATE.drivers,
              catalog: catalog.length > 0 ? catalog : DEFAULT_INITIAL_STATE.catalog,
              categories,
              distributionCenters: distributionCenters.length > 0 ? distributionCenters : DEFAULT_INITIAL_STATE.distributionCenters,
              statusConfigs,
              schedule,
              finalizedSchedules,
              whatsappConfig,
              users: DEFAULT_INITIAL_STATE.users,
              slotAudits: []
            }
          });
        } finally {
          client.release();
        }
      } catch (err: any) {
        console.error('[PostgreSQL] Erro ao ler /api/state:', err);
      }
    }

    // Fallback se PostgreSQL não estiver configurado
    try {
      const db = readDatabase();
      res.json({
        success: true,
        storage: 'local_file',
        data: db
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 3. Sincronização geral do estado
  app.post('/api/sync', async (req, res) => {
    const updates = req.body || {};
    const pgPool = getPostgresPool();

    if (pgPool) {
      try {
        const client = await pgPool.connect();
        try {
          await client.query('BEGIN');

          // Grava configurações de WhatsApp no Postgres
          if (updates.whatsappConfig) {
            await client.query(`
              INSERT INTO system_settings (setting_key, setting_value, updated_at)
              VALUES ('whatsapp_config', $1::jsonb, NOW())
              ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
            `, [JSON.stringify(updates.whatsappConfig)]);
          }

          // Sincroniza Centros de Distribuição (CDs) no Postgres
          if (updates.distributionCenters && Array.isArray(updates.distributionCenters)) {
            for (const dc of updates.distributionCenters) {
              if (!dc || !dc.id) continue;
              await client.query(`
                INSERT INTO distribution_centers (id, code, name, city, state, active, is_system)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (id) DO UPDATE SET
                  code = EXCLUDED.code,
                  name = EXCLUDED.name,
                  city = EXCLUDED.city,
                  state = EXCLUDED.state,
                  active = EXCLUDED.active,
                  is_system = EXCLUDED.is_system
              `, [
                dc.id,
                dc.code || dc.id,
                dc.name || dc.code,
                dc.city || '',
                dc.state || 'SP',
                dc.active !== false,
                Boolean(dc.isSystem)
              ]);
            }
          }

          // Sincroniza motoristas no Postgres
          if (updates.drivers && Array.isArray(updates.drivers)) {
            const activeDriverIds = updates.drivers.map((d: any) => d.id).filter(Boolean);
            if (activeDriverIds.length > 0) {
              await client.query('DELETE FROM drivers WHERE id != ALL($1)', [activeDriverIds]);
            }
            for (const d of updates.drivers) {
              if (!d || !d.id) continue;
              await client.query(`
                INSERT INTO drivers (id, name, matricula, cd, shift, categories, cnh_category, operational_restrictions, phone, active, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8::jsonb, $9, $10, NOW())
                ON CONFLICT (id) DO UPDATE SET
                  name = EXCLUDED.name,
                  matricula = EXCLUDED.matricula,
                  cd = EXCLUDED.cd,
                  shift = EXCLUDED.shift,
                  categories = EXCLUDED.categories,
                  cnh_category = EXCLUDED.cnh_category,
                  operational_restrictions = EXCLUDED.operational_restrictions,
                  phone = EXCLUDED.phone,
                  active = EXCLUDED.active,
                  updated_at = NOW()
              `, [
                d.id,
                d.name || '',
                d.matricula || '',
                d.cd || 'CD FT',
                d.shift || 'Manhã',
                JSON.stringify(d.categories || ['CARRETEIRO']),
                d.cnhCategory || 'E',
                JSON.stringify(d.operationalRestrictions || []),
                d.phone || '',
                d.active !== false
              ]);
            }
          }

          // Sincroniza catálogo de rotas no Postgres
          if (updates.catalog && Array.isArray(updates.catalog)) {
            const activeCatalogIds = updates.catalog.map((r: any) => r.id).filter(Boolean);
            if (activeCatalogIds.length > 0) {
              await client.query('DELETE FROM route_catalog WHERE id != ALL($1)', [activeCatalogIds]);
            }
            for (const r of updates.catalog) {
              if (!r || !r.id) continue;
              await client.query(`
                INSERT INTO route_catalog (id, code, description, cd, vehicle_category, estimated_hours, default_start_time, default_return_time, deliveries, active, notes)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11)
                ON CONFLICT (id) DO UPDATE SET
                  code = EXCLUDED.code,
                  description = EXCLUDED.description,
                  cd = EXCLUDED.cd,
                  vehicle_category = EXCLUDED.vehicle_category,
                  estimated_hours = EXCLUDED.estimated_hours,
                  default_start_time = EXCLUDED.default_start_time,
                  default_return_time = EXCLUDED.default_return_time,
                  deliveries = EXCLUDED.deliveries,
                  active = EXCLUDED.active,
                  notes = EXCLUDED.notes
              `, [
                r.id,
                r.code,
                r.description || '',
                r.cd || 'CD FT',
                r.vehicleCategory || 'CARRETEIRO',
                parseFloat(r.estimatedHours) || 8.5,
                r.defaultStartTime || '06:00',
                r.defaultReturnTime || '14:30',
                JSON.stringify(r.deliveries || []),
                r.active !== false,
                r.notes || ''
              ]);
            }
          }

          // Sincroniza categorias no Postgres
          if (updates.categories && Array.isArray(updates.categories)) {
            const sanitizedCats = sanitizeServerCategoryConfigs(updates.categories);
            await client.query(`
              INSERT INTO system_settings (setting_key, setting_value, updated_at)
              VALUES ('categories', $1::jsonb, NOW())
              ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()
            `, [JSON.stringify(sanitizedCats)]);
          }

          // Sincroniza cores e status no Postgres
          if (updates.statusConfigs && Array.isArray(updates.statusConfigs)) {
            for (const st of updates.statusConfigs) {
              if (!st || !st.key) continue;
              await client.query(`
                INSERT INTO status_configs (key, label, bg, text, is_work, is_rest, description, active, is_system)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                ON CONFLICT (key) DO UPDATE SET
                  label = EXCLUDED.label,
                  bg = EXCLUDED.bg,
                  text = EXCLUDED.text,
                  is_work = EXCLUDED.is_work,
                  is_rest = EXCLUDED.is_rest,
                  description = EXCLUDED.description,
                  active = EXCLUDED.active,
                  is_system = EXCLUDED.is_system
              `, [
                st.key,
                st.label || st.key,
                st.bg || '#334155',
                st.text || '#ffffff',
                Boolean(st.isWork),
                Boolean(st.isRest),
                st.description || '',
                st.active !== false,
                Boolean(st.isSystem)
              ]);
            }
          }

          // Sincroniza e limpa todas as escalas no Postgres
          if (updates.schedule && typeof updates.schedule === 'object') {
            const activeKeys = Object.keys(updates.schedule);
            if (activeKeys.length > 0) {
              // Deleta slots que foram removidos ou limpos na escala
              await client.query('DELETE FROM schedules WHERE slot_key != ALL($1)', [activeKeys]);
            } else {
              await client.query('DELETE FROM schedules');
            }

            for (const [slotKey, entry] of Object.entries(updates.schedule as Record<string, any>)) {
              if (!entry || !entry.driverId) continue;
              await client.query(`
                INSERT INTO schedules (slot_key, driver_id, date_key, route_code, status_key, start_time, return_time, break_minutes, notes, deliveries, audit_history, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, NOW())
                ON CONFLICT (slot_key) DO UPDATE
                SET route_code = EXCLUDED.route_code,
                    status_key = EXCLUDED.status_key,
                    start_time = EXCLUDED.start_time,
                    return_time = EXCLUDED.return_time,
                    break_minutes = EXCLUDED.break_minutes,
                    notes = EXCLUDED.notes,
                    deliveries = EXCLUDED.deliveries,
                    audit_history = EXCLUDED.audit_history,
                    updated_at = NOW()
              `, [
                slotKey,
                entry.driverId,
                entry.date || slotKey.split('_')[0],
                entry.routeCode || null,
                entry.status || null,
                entry.startTime || null,
                entry.returnTime || null,
                entry.breakMinutes || 60,
                entry.notes || null,
                JSON.stringify(entry.deliveries || []),
                JSON.stringify(entry.auditHistory || [])
              ]);
            }
          }

          // Grava escalas finalizadas
          if (updates.finalizedSchedules && typeof updates.finalizedSchedules === 'object') {
            for (const [weekKey, record] of Object.entries(updates.finalizedSchedules as Record<string, any>)) {
              await client.query(`
                INSERT INTO finalized_schedules (week_key, data, updated_at)
                VALUES ($1, $2::jsonb, NOW())
                ON CONFLICT (week_key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
              `, [weekKey, JSON.stringify(record)]);
            }
          }

          await client.query('COMMIT');
          return res.json({ success: true, message: 'Dados gravados com sucesso diretamente no PostgreSQL.', storage: 'postgresql' });
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      } catch (err: any) {
        console.error('[PostgreSQL] Falha ao sincronizar com banco:', err);
      }
    }

    try {
      const currentDb = readDatabase();
      const updatedDb = { ...currentDb, ...updates, lastUpdated: new Date().toISOString() };
      writeDatabase(updatedDb);
      res.json({ success: true, message: 'Dados salvos no servidor.', lastUpdated: updatedDb.lastUpdated });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 4. Salvar/Atualizar ou Apagar slot específico (Arrastar e soltar atômico)
  app.post('/api/schedule/slot', async (req, res) => {
    const { slotKey, entry, auditLog } = req.body;
    if (!slotKey) {
      return res.status(400).json({ success: false, message: 'slotKey obrigatório' });
    }

    const pgPool = getPostgresPool();
    if (pgPool) {
      try {
        const client = await pgPool.connect();
        try {
          await client.query('BEGIN');

          if (!entry || (!entry.routeCode && !entry.status)) {
            // Se o slot estiver vazio (ex: arrastou para outro lugar), DELETA DIRETO DO BANCO
            await client.query('DELETE FROM schedules WHERE slot_key = $1', [slotKey]);
          } else {
            await client.query(`
              INSERT INTO schedules (slot_key, driver_id, date_key, route_code, status_key, start_time, return_time, break_minutes, notes, deliveries, audit_history, updated_at)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, NOW())
              ON CONFLICT (slot_key) DO UPDATE
              SET route_code = EXCLUDED.route_code,
                  status_key = EXCLUDED.status_key,
                  start_time = EXCLUDED.start_time,
                  return_time = EXCLUDED.return_time,
                  break_minutes = EXCLUDED.break_minutes,
                  notes = EXCLUDED.notes,
                  deliveries = EXCLUDED.deliveries,
                  audit_history = EXCLUDED.audit_history,
                  updated_at = NOW()
            `, [
              slotKey,
              entry.driverId,
              entry.date || slotKey.split('_')[0],
              entry.routeCode || null,
              entry.status || null,
              entry.startTime || null,
              entry.returnTime || null,
              entry.breakMinutes || 60,
              entry.notes || null,
              JSON.stringify(entry.deliveries || []),
              JSON.stringify(entry.auditHistory || [])
            ]);
          }

          if (auditLog) {
            await client.query(`
              INSERT INTO slot_audits (slot_key, driver_name, date_str, action, details)
              VALUES ($1, $2, $3, $4, $5::jsonb)
            `, [slotKey, auditLog.driverName || '', auditLog.date || '', auditLog.action || 'UPDATE', JSON.stringify(auditLog)]);
          }

          await client.query('COMMIT');
          return res.json({ success: true, slotKey, entry, storage: 'postgresql' });
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      } catch (err: any) {
        console.error('[PostgreSQL] Erro ao gravar slot no PostgreSQL:', err);
      }
    }

    try {
      const db = readDatabase();
      db.schedule = db.schedule || {};
      if (entry) {
        db.schedule[slotKey] = entry;
      } else {
        delete db.schedule[slotKey];
      }
      writeDatabase(db);
      res.json({ success: true, slotKey, entry });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 5. Gestão de Motoristas
  app.get('/api/drivers', async (req, res) => {
    const pgPool = getPostgresPool();
    if (pgPool) {
      try {
        const result = await pgPool.query('SELECT * FROM drivers WHERE active = TRUE ORDER BY name ASC');
        return res.json({ success: true, drivers: result.rows });
      } catch (err: any) {
        console.error(err);
      }
    }
    const db = readDatabase();
    res.json({ success: true, drivers: db.drivers || [] });
  });

  // 6. Efetivação de Escala
  app.post('/api/finalized', async (req, res) => {
    const record = req.body;
    if (!record || !record.weekKey) {
      return res.status(400).json({ success: false, message: 'weekKey obrigatório.' });
    }

    const pgPool = getPostgresPool();
    if (pgPool) {
      try {
        await pgPool.query(`
          INSERT INTO finalized_schedules (week_key, data, updated_at)
          VALUES ($1, $2::jsonb, NOW())
          ON CONFLICT (week_key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
        `, [record.weekKey, JSON.stringify(record)]);
        return res.json({ success: true, record, storage: 'postgresql' });
      } catch (err: any) {
        console.error(err);
      }
    }

    const db = readDatabase();
    db.finalizedSchedules = db.finalizedSchedules || {};
    db.finalizedSchedules[record.weekKey] = record;
    writeDatabase(db);
    res.json({ success: true, record });
  });

  // 7. Download da Especificação Técnica em Word (.docx)
  app.get('/api/download-spec', (req, res) => {
    const docxPath = path.join(process.cwd(), 'public', 'Especificacao_Tecnica_Sistema_Roviro.docx');
    if (fs.existsSync(docxPath)) {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', 'attachment; filename="Especificacao_Tecnica_Sistema_Roviro.docx"');
      return res.sendFile(docxPath);
    }
    return res.status(404).json({ success: false, message: 'Arquivo de especificação não encontrado.' });
  });

  // 8. Proxy Seguro de Envio de Mensagens WhatsApp (Evolution API / Webhook)
  app.post('/api/whatsapp/send', async (req, res) => {
    const { webhookUrl, apiToken, instanceName, phone, message, driverName } = req.body;

    if (!webhookUrl) {
      return res.status(400).json({ success: false, message: 'URL da Evolution API ou Webhook não informada.' });
    }

    if (!phone) {
      return res.status(400).json({ success: false, message: 'Número de telefone obrigatório.' });
    }

    const instance = (instanceName || 'gestao').trim();
    const rawUrl = webhookUrl.trim();
    
    // Constrói a lista de URLs candidatas (tenta URL fornecida e, se falhar ou estiver em docker, tenta o host interno do docker)
    const urlsToTry: string[] = [];

    let primaryUrl = rawUrl;
    if (!rawUrl.includes('/message/sendText') && !rawUrl.includes('/webhook') && !rawUrl.includes('/send-message')) {
      primaryUrl = `${rawUrl.replace(/\/+$/, '')}/message/sendText/${instance}`;
    }
    urlsToTry.push(primaryUrl);

    // Se estiver em container Docker e o endereço for o da Evolution API externa (ex: api.roviro.com.br ou localhost), adiciona o endereço interno da rede docker
    if (rawUrl.includes('api.roviro.com.br') || rawUrl.includes('localhost') || rawUrl.includes('127.0.0.1')) {
      urlsToTry.push(`http://evolution_api:8080/message/sendText/${instance}`);
    }

    const payload = {
      number: phone,
      text: message,
      delay: 1200,
      linkPreview: false
    };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (apiToken) {
      headers['apikey'] = apiToken.trim();
      headers['Authorization'] = `Bearer ${apiToken.trim()}`;
    }

    let lastError: any = null;
    let lastStatus = 500;
    let lastErrorText = '';

    for (const targetUrl of urlsToTry) {
      try {
        console.log(`[WhatsApp Proxy] Tentando envio para: ${targetUrl} (Número: ${phone})`);
        const response = await fetch(targetUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000)
        });

        if (response.ok) {
          const respData = await response.json().catch(() => ({}));
          console.log(`[WhatsApp Proxy] ✅ Mensagem enviada com sucesso para ${driverName || phone}`);
          return res.json({
            success: true,
            message: `Mensagem enviada com sucesso para ${driverName || phone}!`,
            data: respData
          });
        } else {
          lastStatus = response.status;
          lastErrorText = await response.text().catch(() => '');
          console.warn(`[WhatsApp Proxy] Resposta HTTP ${response.status} de ${targetUrl}:`, lastErrorText);

          // Se for erro de autorização ou instância não encontrada, não adianta tentar outro URL
          if (response.status === 401 || response.status === 403) {
            return res.status(response.status).json({
              success: false,
              message: `Chave de API / Token incorreto na Evolution API (${response.status}).`
            });
          }

          if (response.status === 404 && lastErrorText.includes('Instance')) {
            return res.status(404).json({
              success: false,
              message: `A instância "${instance}" não existe na Evolution API. Crie a instância na Evolution API e leia o QR Code.`
            });
          }
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[WhatsApp Proxy] Falha ao conectar em ${targetUrl}:`, err.message);
      }
    }

    // Se todas as tentativas falharam
    return res.status(lastStatus || 502).json({
      success: false,
      message: lastErrorText 
        ? `Evolution API retornou erro (${lastStatus}): ${lastErrorText}`
        : (lastError ? `Falha de conexão com a Evolution API: ${lastError.message}` : 'Falha no envio da mensagem.')
    });
  });

  // ============================================================================
  // INTEGRAÇÃO COM FRONTEND
  // ============================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use('/appescala', express.static(distPath));
    app.get(['/appescala', '/appescala/*', '*'], (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚛 Martin Brower Escalas Server rodando na porta ${PORT}`);
  });
}

startServer();
