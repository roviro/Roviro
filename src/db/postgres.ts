import { Pool, PoolClient } from 'pg';

let pool: Pool | null = null;

export function getPostgresPool(): Pool | null {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return null;
  }

  if (!pool) {
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: process.env.DATABASE_SSL === 'true' || databaseUrl.includes('render.com') || databaseUrl.includes('railway.app') || databaseUrl.includes('supabase.co')
        ? { rejectUnauthorized: false }
        : undefined,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
      console.error('[PostgreSQL] Erro inesperado no cliente de conexão:', err);
    });
  }

  return pool;
}

export async function initPostgresDatabase(defaultState: any): Promise<boolean> {
  const db = getPostgresPool();
  if (!db) {
    console.log('[Database] DATABASE_URL não configurada no .env. Operando em modo de contingência.');
    return false;
  }

  let client: PoolClient | null = null;
  try {
    client = await db.connect();
    console.log('[PostgreSQL] Conexão estabelecida com sucesso com o banco de dados.');

    // Cria as tabelas relacionais obrigatórias
    await client.query(`
      CREATE TABLE IF NOT EXISTS distribution_centers (
        id VARCHAR(64) PRIMARY KEY,
        code VARCHAR(64) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        city VARCHAR(100),
        state VARCHAR(10),
        active BOOLEAN DEFAULT TRUE,
        is_system BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS drivers (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        matricula VARCHAR(64),
        cd VARCHAR(64) DEFAULT 'CD FT',
        shift VARCHAR(50) DEFAULT 'Manhã',
        categories JSONB DEFAULT '["CARRETEIRO"]'::jsonb,
        cnh_category VARCHAR(10) DEFAULT 'E',
        operational_restrictions JSONB DEFAULT '[]'::jsonb,
        phone VARCHAR(32),
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS route_catalog (
        id VARCHAR(64) PRIMARY KEY,
        code VARCHAR(64) UNIQUE NOT NULL,
        description VARCHAR(255) NOT NULL,
        cd VARCHAR(64) DEFAULT 'CD FT',
        vehicle_category VARCHAR(50) DEFAULT 'CARRETEIRO',
        estimated_hours NUMERIC(5,2) DEFAULT 8.5,
        default_start_time VARCHAR(10) NOT NULL,
        default_return_time VARCHAR(10) NOT NULL,
        deliveries JSONB DEFAULT '[]'::jsonb,
        active BOOLEAN DEFAULT TRUE,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Migrações seguras de colunas caso as tabelas já existam
      ALTER TABLE drivers ADD COLUMN IF NOT EXISTS cd VARCHAR(64) DEFAULT 'CD FT';
      ALTER TABLE route_catalog ADD COLUMN IF NOT EXISTS cd VARCHAR(64) DEFAULT 'CD FT';

      -- Criação de Índices para alta performance
      CREATE INDEX IF NOT EXISTS idx_drivers_cd ON drivers(cd);
      CREATE INDEX IF NOT EXISTS idx_routes_cd ON route_catalog(cd);
      CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date_key);
      CREATE INDEX IF NOT EXISTS idx_schedules_driver ON schedules(driver_id);

      CREATE TABLE IF NOT EXISTS status_configs (
        key VARCHAR(64) PRIMARY KEY,
        label VARCHAR(255) NOT NULL,
        bg VARCHAR(32) NOT NULL,
        text VARCHAR(32) NOT NULL,
        is_work BOOLEAN DEFAULT FALSE,
        is_rest BOOLEAN DEFAULT FALSE,
        description TEXT,
        active BOOLEAN DEFAULT TRUE,
        is_system BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS schedules (
        slot_key VARCHAR(128) PRIMARY KEY,
        driver_id VARCHAR(64) NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
        date_key VARCHAR(32) NOT NULL,
        route_code VARCHAR(64),
        status_key VARCHAR(64),
        start_time VARCHAR(10),
        return_time VARCHAR(10),
        break_minutes INT DEFAULT 60,
        notes TEXT,
        deliveries JSONB DEFAULT '[]'::jsonb,
        audit_history JSONB DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS finalized_schedules (
        week_key VARCHAR(64) PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS system_settings (
        setting_key VARCHAR(64) PRIMARY KEY,
        setting_value JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS slot_audits (
        id SERIAL PRIMARY KEY,
        slot_key VARCHAR(128),
        driver_name VARCHAR(255),
        date_str VARCHAR(32),
        action VARCHAR(64),
        details JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // Semeia distribution_centers caso a tabela esteja vazia
    const dcCount = await client.query('SELECT COUNT(*) FROM distribution_centers');
    if (parseInt(dcCount.rows[0].count, 10) === 0) {
      console.log('[PostgreSQL] Populando tabela distribution_centers no banco...');
      const initialDcs = defaultState?.distributionCenters || [
        { id: 'CD_FT', code: 'CD FT', name: 'CD Franco da Rocha / Louveira (Matriz)', city: 'Franco da Rocha', state: 'SP', active: true, isSystem: true },
        { id: 'CD_SP', code: 'CD SP', name: 'CD São Paulo Capital', city: 'São Paulo', state: 'SP', active: true, isSystem: false },
        { id: 'CD_CPS', code: 'CD CPS', name: 'CD Campinas Hub', city: 'Campinas', state: 'SP', active: true, isSystem: false },
        { id: 'CD_RJ', code: 'CD RJ', name: 'CD Rio de Janeiro', city: 'Duque de Caxias', state: 'RJ', active: true, isSystem: false }
      ];
      for (const dc of initialDcs) {
        await client.query(`
          INSERT INTO distribution_centers (id, code, name, city, state, active, is_system)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (id) DO NOTHING
        `, [dc.id, dc.code, dc.name, dc.city || '', dc.state || 'SP', dc.active !== false, Boolean(dc.isSystem)]);
      }
    }

    // Semeia statusConfigs iniciais no banco caso a tabela esteja vazia
    const statusCount = await client.query('SELECT COUNT(*) FROM status_configs');
    if (parseInt(statusCount.rows[0].count, 10) === 0 && defaultState?.statusConfigs?.length) {
      console.log('[PostgreSQL] Populando tabela status_configs no banco...');
      for (const st of defaultState.statusConfigs) {
        await client.query(`
          INSERT INTO status_configs (key, label, bg, text, is_work, is_rest, description, active, is_system)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (key) DO NOTHING
        `, [st.key, st.label, st.bg, st.text, Boolean(st.isWork), Boolean(st.isRest), st.description || '', st.active !== false, Boolean(st.isSystem)]);
      }
    }

    // Semeia motoristas caso a tabela esteja vazia
    const driverCount = await client.query('SELECT COUNT(*) FROM drivers');
    if (parseInt(driverCount.rows[0].count, 10) === 0 && defaultState?.drivers?.length) {
      console.log('[PostgreSQL] Populando tabela drivers no banco...');
      for (const d of defaultState.drivers) {
        await client.query(`
          INSERT INTO drivers (id, name, matricula, cd, shift, categories, cnh_category, operational_restrictions, phone, active)
          VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8::jsonb, $9, $10)
          ON CONFLICT (id) DO NOTHING
        `, [
          d.id,
          d.name,
          d.matricula || `MB-${10400 + Math.floor(Math.random() * 500)}`,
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

    // Semeia catálogo de rotas
    const catalogCount = await client.query('SELECT COUNT(*) FROM route_catalog');
    if (parseInt(catalogCount.rows[0].count, 10) === 0 && defaultState?.catalog?.length) {
      console.log('[PostgreSQL] Populando catálogo de rotas no banco...');
      for (const r of defaultState.catalog) {
        await client.query(`
          INSERT INTO route_catalog (id, code, description, cd, vehicle_category, estimated_hours, default_start_time, default_return_time, deliveries, active)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
          ON CONFLICT (id) DO NOTHING
        `, [
          r.id,
          r.code,
          r.description || r.label || r.code,
          r.cd || 'CD FT',
          r.vehicleCategory || 'CARRETEIRO',
          r.estimatedHours || 8.5,
          r.defaultStartTime || '06:00',
          r.defaultReturnTime || '14:30',
          JSON.stringify(r.deliveries || []),
          r.active !== false
        ]);
      }
    }

    // Semeia escalas existentes do JSON
    const scheduleCount = await client.query('SELECT COUNT(*) FROM schedules');
    if (parseInt(scheduleCount.rows[0].count, 10) === 0 && defaultState?.schedule && Object.keys(defaultState.schedule).length > 0) {
      console.log('[PostgreSQL] Migrando escalas existentes para o banco relacional...');
      for (const [slotKey, slot] of Object.entries<any>(defaultState.schedule)) {
        if (!slot || !slot.driverId || !slot.date) continue;
        await client.query(`
          INSERT INTO schedules (slot_key, driver_id, date_key, route_code, status_key, start_time, return_time, break_minutes, notes, deliveries, audit_history)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb)
          ON CONFLICT (slot_key) DO UPDATE SET
            route_code = EXCLUDED.route_code,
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
          slot.driverId,
          slot.date,
          slot.routeCode || null,
          slot.status || null,
          slot.startTime || null,
          slot.returnTime || null,
          slot.breakMinutes || 60,
          slot.notes || null,
          JSON.stringify(slot.deliveries || []),
          JSON.stringify(slot.auditHistory || [])
        ]);
      }
    }

    // Semeia escalas finalizadas
    const finCount = await client.query('SELECT COUNT(*) FROM finalized_schedules');
    if (parseInt(finCount.rows[0].count, 10) === 0 && defaultState?.finalizedSchedules && Object.keys(defaultState.finalizedSchedules).length > 0) {
      console.log('[PostgreSQL] Migrando histórico de semanas finalizadas...');
      for (const [weekKey, data] of Object.entries(defaultState.finalizedSchedules)) {
        await client.query(`
          INSERT INTO finalized_schedules (week_key, data)
          VALUES ($1, $2::jsonb)
          ON CONFLICT (week_key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
        `, [weekKey, JSON.stringify(data)]);
      }
    }

    // Semeia configurações do sistema (Categorias e WhatsApp)
    if (defaultState?.categories?.length) {
      await client.query(`
        INSERT INTO system_settings (setting_key, setting_value)
        VALUES ('categories', $1::jsonb)
        ON CONFLICT (setting_key) DO NOTHING
      `, [JSON.stringify(defaultState.categories)]);
    }
    if (defaultState?.whatsappConfig) {
      await client.query(`
        INSERT INTO system_settings (setting_key, setting_value)
        VALUES ('whatsapp_config', $1::jsonb)
        ON CONFLICT (setting_key) DO NOTHING
      `, [JSON.stringify(defaultState.whatsappConfig)]);
    }

    return true;
  } catch (err) {
    console.error('[PostgreSQL] Erro ao inicializar tabelas:', err);
    return false;
  } finally {
    if (client) client.release();
  }
}
