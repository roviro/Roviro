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
      CREATE TABLE IF NOT EXISTS drivers (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        matricula VARCHAR(64),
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
        vehicle_category VARCHAR(50) DEFAULT 'CARRETEIRO',
        estimated_hours NUMERIC(5,2) DEFAULT 8.5,
        default_start_time VARCHAR(10) NOT NULL,
        default_return_time VARCHAR(10) NOT NULL,
        deliveries JSONB DEFAULT '[]'::jsonb,
        active BOOLEAN DEFAULT TRUE,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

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
          INSERT INTO drivers (id, name, matricula, shift, categories, cnh_category, operational_restrictions, phone, active)
          VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7::jsonb, $8, $9)
          ON CONFLICT (id) DO NOTHING
        `, [
          d.id,
          d.name,
          d.matricula || `MB-${10400 + Math.floor(Math.random() * 500)}`,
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
          INSERT INTO route_catalog (id, code, description, vehicle_category, estimated_hours, default_start_time, default_return_time, deliveries, active)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
          ON CONFLICT (id) DO NOTHING
        `, [
          r.id,
          r.code,
          r.description || r.label || r.code,
          r.vehicleCategory || 'CARRETEIRO',
          r.estimatedHours || 8.5,
          r.defaultStartTime || '06:00',
          r.defaultReturnTime || '14:30',
          JSON.stringify(r.deliveries || []),
          r.active !== false
        ]);
      }
    }

    return true;
  } catch (err) {
    console.error('[PostgreSQL] Erro ao inicializar tabelas:', err);
    return false;
  } finally {
    if (client) client.release();
  }
}
