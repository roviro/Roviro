import { 
  Driver, 
  DailyScheduleEntry, 
  StatusConfig, 
  CatalogRoute, 
  WhatsAppDriverDispatch, 
  WhatsAppWebhookConfig 
} from '../types';
import { formatDateKey } from './rulesEngine';

const DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/**
 * Normaliza e valida o número de telefone para o padrão internacional do WhatsApp.
 * Suporta formatos brasileiros comuns como (11) 98765-4321, 11987654321, 5511987654321, etc.
 */
export function formatPhoneForWhatsApp(phoneInput?: string | number | any): {
  raw: string;
  cleanNumber: string;
  isValid: boolean;
  displayFormatted: string;
} {
  if (phoneInput === null || phoneInput === undefined || phoneInput === '') {
    return { raw: '', cleanNumber: '', isValid: false, displayFormatted: 'Não cadastrado' };
  }

  const raw = String(phoneInput).trim();
  let digits = raw.replace(/\D/g, '');

  if (!digits) {
    return { raw, cleanNumber: '', isValid: false, displayFormatted: 'Inválido' };
  }

  // Se o número começar com 0 (ex: 011987654321), remove o 0
  if (digits.startsWith('0')) {
    digits = digits.substring(1);
  }

  // Se tiver 10 ou 11 dígitos, assume que é número brasileiro sem o DDI 55
  if (digits.length === 10 || digits.length === 11) {
    digits = '55' + digits;
  }

  const isValid = digits.length >= 12 && digits.length <= 14;

  // Formatação visual amigável (Ex: +55 (11) 98765-4321)
  let displayFormatted = '+' + digits;
  if (digits.startsWith('55') && digits.length === 13) {
    const ddd = digits.slice(2, 4);
    const part1 = digits.slice(4, 9);
    const part2 = digits.slice(9);
    displayFormatted = `+55 (${ddd}) ${part1}-${part2}`;
  } else if (digits.startsWith('55') && digits.length === 12) {
    const ddd = digits.slice(2, 4);
    const part1 = digits.slice(4, 8);
    const part2 = digits.slice(8);
    displayFormatted = `+55 (${ddd}) ${part1}-${part2}`;
  }

  return {
    raw,
    cleanNumber: digits,
    isValid,
    displayFormatted
  };
}

/**
 * Gera a mensagem individual personalizada de WhatsApp para um motorista com sua escala semanal completa.
 */
export function generateDriverWhatsAppMessage(
  driver: Driver,
  weekDays: Date[],
  schedule: Record<string, DailyScheduleEntry>,
  statusMap: Record<string, StatusConfig>,
  catalogMap: Record<string, CatalogRoute>,
  weekNumber: number,
  dateRangeFormatted: string,
  options?: {
    customHeader?: string;
    customFooter?: string;
  }
): {
  messageText: string;
  shiftsCount: number;
  routesCount: number;
  restCount: number;
} {
  let shiftsCount = 0;
  let routesCount = 0;
  let restCount = 0;

  const header = options?.customHeader || '🚛 *MARTIN BROWER - ESCALA OFICIAL DE TRABALHO*';
  
  const lines: string[] = [];
  lines.push(header);
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push(`👤 *Motorista:* ${driver.name}`);
  lines.push(`🆔 *Matrícula:* ${driver.matricula || driver.id}`);
  lines.push(`📅 *Período:* Semana ${weekNumber} (${dateRangeFormatted})`);
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('📋 *PROGRAMAÇÃO DIÁRIA:*');
  lines.push('');

  weekDays.forEach((day, index) => {
    const dateKey = formatDateKey(day);
    const dayLabel = DAY_LABELS[index] || `Dia ${index + 1}`;
    const dayFormatted = `${day.getDate().toString().padStart(2, '0')}/${(day.getMonth() + 1).toString().padStart(2, '0')}`;
    
    const entryKey = `${dateKey}_${driver.id}`;
    const entry = schedule[entryKey];

    if (!entry || !entry.status) {
      lines.push(`• *${dayLabel} (${dayFormatted})*: ⚪ _A Definir / Sem Escala_`);
      return;
    }

    const conf = statusMap[entry.status];
    const statusLabel = conf?.label || entry.status;

    if (conf?.isRest || entry.status === 'FOLGA' || entry.status === 'FÉRIAS' || entry.status === 'INSS') {
      restCount++;
      const emoji = entry.status === 'FÉRIAS' ? '🌴' : entry.status === 'INSS' ? '🏥' : '🏖️';
      lines.push(`• *${dayLabel} (${dayFormatted})*: ${emoji} *${statusLabel.toUpperCase()}*`);
      return;
    }

    shiftsCount++;

    if (entry.routeCode) {
      routesCount++;
      const routeInfo = catalogMap[entry.routeCode.toUpperCase()];
      const start = entry.startTime || routeInfo?.defaultStartTime || '--:--';
      const end = entry.expectedReturnTime || routeInfo?.defaultReturnTime || '--:--';
      const breakInfo = entry.breakMinutes ? ` (Int: ${entry.breakMinutes}m)` : '';

      lines.push(`• *${dayLabel} (${dayFormatted})*: 🚚 *ROTA ${entry.routeCode}*`);
      lines.push(`   ⏰ *Horário:* ${start} ➔ ${end}${breakInfo}`);
      
      if (routeInfo?.description) {
        lines.push(`   📍 _${routeInfo.description}_`);
      }
      if (entry.observations) {
        lines.push(`   📝 _Obs: ${entry.observations}_`);
      }
    } else {
      const start = entry.startTime ? ` ${entry.startTime}` : '';
      const end = entry.expectedReturnTime ? ` ➔ ${entry.expectedReturnTime}` : '';
      const timeStr = (start || end) ? ` (⏰${start}${end})` : '';
      const breakInfo = entry.breakMinutes ? ` [Int: ${entry.breakMinutes}m]` : '';
      const obs = entry.observations ? ` - _${entry.observations}_` : '';

      const emoji = entry.status === 'PLANTÃO' ? '🔵' : '🟢';
      lines.push(`• *${dayLabel} (${dayFormatted})*: ${emoji} *${statusLabel}*${timeStr}${breakInfo}${obs}`);
    }
  });

  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push(`📊 *Balanço:* ${shiftsCount} dia(s) escalado(s) | ${restCount} folga(s)`);
  lines.push('');
  
  if (options?.customFooter) {
    lines.push(options.customFooter);
  } else {
    lines.push('⚠️ *Avisos e Normas Operacionais:*');
    lines.push('1. Respeite rigorosamente o descanso de 11h entre jornadas.');
    lines.push('2. Realize o check-list do veículo e use EPI completo.');
    lines.push('3. Em caso de imprevistos, avise a supervisão de tráfego.');
    lines.push('');
    lines.push('_Martin Brower • Impact for Good_');
  }

  return {
    messageText: lines.join('\n'),
    shiftsCount,
    routesCount,
    restCount
  };
}

/**
 * Cria a lista completa de dados de despacho de WhatsApp para todos os motoristas ativos na semana.
 */
export function buildWeeklyWhatsAppDispatches(
  drivers: Driver[] = [],
  weekDays: Date[] = [],
  schedule: Record<string, DailyScheduleEntry> = {},
  statusConfigs: StatusConfig[] = [],
  catalog: CatalogRoute[] = [],
  weekNumber: number = 1,
  dateRangeFormatted: string = '',
  existingDispatches?: Record<string, { status: 'PENDING' | 'SENT' | 'FAILED'; sentAt?: string; phone?: string }>,
  options?: {
    customHeader?: string;
    customFooter?: string;
  }
): WhatsAppDriverDispatch[] {
  const statusMap: Record<string, StatusConfig> = {};
  (Array.isArray(statusConfigs) ? statusConfigs : []).forEach(s => { 
    if (s && s.key) statusMap[s.key] = s; 
  });

  const catalogMap: Record<string, CatalogRoute> = {};
  (Array.isArray(catalog) ? catalog : []).forEach(c => { 
    if (c && c.code) catalogMap[c.code.toUpperCase()] = c; 
  });

  const safeDrivers = (Array.isArray(drivers) ? drivers : []).filter(d => d && d.active !== false);

  return safeDrivers.map(drv => {
    const phoneData = formatPhoneForWhatsApp(drv.phone);
    const msgResult = generateDriverWhatsAppMessage(
      drv,
      weekDays || [],
      schedule || {},
      statusMap,
      catalogMap,
      weekNumber,
      dateRangeFormatted,
      options
    );

    const prevDispatch = existingDispatches?.[drv.id];

    return {
      driverId: drv.id,
      driverName: drv.name,
      matricula: drv.matricula || drv.id,
      phone: drv.phone,
      formattedPhone: phoneData.displayFormatted,
      status: prevDispatch?.status || 'PENDING',
      sentAt: prevDispatch?.sentAt,
      messageText: msgResult.messageText,
      shiftsCount: msgResult.shiftsCount,
      routesCount: msgResult.routesCount,
      restCount: msgResult.restCount
    };
  });
}

/**
 * Gera URL direta para abertura no WhatsApp Web ou App.
 */
export function getWhatsAppDirectUrl(phone: string | undefined, messageText: string): string | null {
  const phoneData = formatPhoneForWhatsApp(phone);
  if (!phoneData.isValid) {
    return null;
  }
  return `https://api.whatsapp.com/send?phone=${phoneData.cleanNumber}&text=${encodeURIComponent(messageText)}`;
}

/**
 * Disparo via Backend Proxy ou Evolution API / Webhook
 */
export async function sendWhatsAppViaWebhook(
  config: WhatsAppWebhookConfig,
  dispatch: WhatsAppDriverDispatch
): Promise<{ success: boolean; message: string }> {
  if (!config.webhookUrl) {
    return {
      success: false,
      message: 'Nenhuma URL de API configurada. Utilize o botão Enviar WhatsApp direto ou configure a Evolution API.'
    };
  }

  const phoneData = formatPhoneForWhatsApp(dispatch.phone);
  if (!phoneData.isValid) {
    return {
      success: false,
      message: `Número de telefone inválido para o motorista ${dispatch.driverName}.`
    };
  }

  // 1. Tenta PRIMEIRO através do Backend Proxy (/api/whatsapp/send) para evitar restrições de CORS do navegador
  try {
    const proxyResponse = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        webhookUrl: config.webhookUrl,
        apiToken: config.apiToken,
        instanceName: config.instanceName || 'escala-mb',
        phone: phoneData.cleanNumber,
        message: dispatch.messageText,
        driverId: dispatch.driverId,
        driverName: dispatch.driverName,
        matricula: dispatch.matricula
      })
    });

    if (proxyResponse.ok) {
      const data = await proxyResponse.json();
      return {
        success: data.success ?? true,
        message: data.message || `Mensagem enviada com sucesso para ${dispatch.driverName}!`
      };
    } else {
      const errorData = await proxyResponse.json().catch(() => ({}));
      if (errorData && errorData.message) {
        return {
          success: false,
          message: errorData.message
        };
      }
    }
  } catch (backendError) {
    console.warn('Backend proxy /api/whatsapp/send indisponível, tentando envio direto...', backendError);
  }

  // 2. Fallback direto caso o backend não esteja disponível
  try {
    const rawUrl = config.webhookUrl.trim();
    let targetUrl = rawUrl;

    if (!rawUrl.includes('/message/sendText') && !rawUrl.includes('/webhook') && !rawUrl.includes('/send-message')) {
      const instance = config.instanceName?.trim() || 'escala-mb';
      targetUrl = `${rawUrl.replace(/\/+$/, '')}/message/sendText/${instance}`;
    }

    const payload = {
      number: phoneData.cleanNumber,
      text: dispatch.messageText,
      delay: 1200,
      linkPreview: false
    };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (config.apiToken) {
      headers['apikey'] = config.apiToken.trim();
      headers['Authorization'] = `Bearer ${config.apiToken.trim()}`;
    }

    const safeUrl = encodeURI(targetUrl);

    const response = await fetch(safeUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      return {
        success: true,
        message: `Mensagem enviada com sucesso para ${dispatch.driverName} via Evolution API!`
      };
    } else {
      const errorText = await response.text().catch(() => '');
      return {
        success: false,
        message: `Erro na Evolution API (${response.status}): ${errorText || 'Falha no envio da mensagem.'}`
      };
    }
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? `Falha de rede/CORS: ${error.message}` : 'Falha na conexão com a Evolution API.'
    };
  }
}
