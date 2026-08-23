import * as pdfjsLib from 'pdfjs-dist';
import { CatalogRoute, DriverCategory, RouteDelivery } from '../types';

// Configuração robusta do worker para ambientes Vite / Netlify / Produção
if (typeof window !== 'undefined' && pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
  try {
    const version = pdfjsLib.version || '4.10.38';
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;
  } catch (e) {
    console.warn('Não foi possível inicializar GlobalWorkerOptions prévio:', e);
  }
}

export interface PdfParsingResult {
  success: boolean;
  documentTitle?: string;
  billingDate?: string;
  distributionCenter?: string;
  totalPages: number;
  totalRoutes: number;
  totalBoxes: number;
  totalVolumeM3: number;
  totalWeightKg: number;
  routes: CatalogRoute[];
  categoryCounts: Record<string, number>;
  errors?: string[];
  warnings?: string[];
}

/**
 * Mapeia o Tipo de Veículo do PDF (ex: MBR-CAR-FT, MBR-TRU-JD, MBR-TOC-FT, MBR-VUC-FT, MBR-VLE-FT, MBR-3/4-FT)
 * para a categoria do condutor correspondente no sistema.
 */
export function mapVehicleTypeToCategory(vehicleType?: string): DriverCategory {
  if (!vehicleType) return 'CARRETEIRO';
  const clean = vehicleType.toUpperCase();
  
  if (clean.includes('CAR') || clean.includes('CARRET') || clean.includes('BITREM')) {
    return 'CARRETEIRO';
  }
  if (clean.includes('TRU') || clean.includes('TRUCK')) {
    return 'TRUCK';
  }
  if (clean.includes('TOC') || clean.includes('TOCO')) {
    return 'TRUCK';
  }
  if (clean.includes('VUC')) {
    return 'ENTREGA_C';
  }
  if (clean.includes('VLE') || clean.includes('VAN')) {
    return 'VAN';
  }
  if (clean.includes('3/4') || clean.includes('3-4') || clean.includes('34')) {
    return 'ENTREGA_C';
  }
  return 'CARRETEIRO';
}

/**
 * Calcula a duração estimada e o horário de retorno com base no horário de carregamento e paradas
 */
function calculateRouteTimes(
  loadingTime?: string, 
  deliveries?: RouteDelivery[]
): { estimatedHours: number; defaultStartTime: string; defaultReturnTime: string } {
  const startTime = loadingTime && /^\d{1,2}:\d{2}$/.test(loadingTime) ? loadingTime : '06:00';
  
  if (!deliveries || deliveries.length === 0) {
    const [h, m] = startTime.split(':').map(Number);
    const returnTotalMin = (h * 60 + m + Math.round(8.5 * 60)) % (24 * 60);
    const retH = Math.floor(returnTotalMin / 60).toString().padStart(2, '0');
    const retM = (returnTotalMin % 60).toString().padStart(2, '0');
    return {
      estimatedHours: 8.5,
      defaultStartTime: startTime,
      defaultReturnTime: `${retH}:${retM}`
    };
  }

  // Obter horários válidos de entrega
  const validTimes = deliveries
    .map(d => d.deliveryTime)
    .filter((t): t is string => !!t && /^\d{1,2}:\d{2}$/.test(t));

  if (validTimes.length === 0) {
    const [h, m] = startTime.split(':').map(Number);
    const returnTotalMin = (h * 60 + m + Math.round(8.5 * 60)) % (24 * 60);
    const retH = Math.floor(returnTotalMin / 60).toString().padStart(2, '0');
    const retM = (returnTotalMin % 60).toString().padStart(2, '0');
    return {
      estimatedHours: 8.5,
      defaultStartTime: startTime,
      defaultReturnTime: `${retH}:${retM}`
    };
  }

  const [startH, startM] = startTime.split(':').map(Number);
  const lastDeliveryTime = validTimes[validTimes.length - 1];
  const [lastH, lastM] = lastDeliveryTime.split(':').map(Number);

  let startTotalMin = startH * 60 + startM;
  let lastTotalMin = lastH * 60 + lastM;

  // Se a última entrega é numericamente menor que o início (virada de noite/madrugada)
  if (lastTotalMin < startTotalMin) {
    lastTotalMin += 24 * 60;
  }

  let spanMinutes = lastTotalMin - startTotalMin;

  // Se o intervalo entre carregamento e última entrega for superior a 14h (ex: carregamento prévio no dia anterior),
  // calcula a jornada com base na primeira e última entrega + 1h de carregamento/saída + 1h de retorno
  if (spanMinutes > 14 * 60 && validTimes.length > 0) {
    const firstDeliveryTime = validTimes[0];
    const [firstH, firstM] = firstDeliveryTime.split(':').map(Number);
    let firstTotalMin = firstH * 60 + firstM;
    if (lastTotalMin < firstTotalMin) lastTotalMin += 24 * 60;
    
    // Jornada operacional estimada: da primeira à última entrega + 2.5h (deslocamentos ida/volta)
    spanMinutes = (lastTotalMin - firstTotalMin) + 150;
  }

  // Duração = tempo de rota + 1h (60 min) de retorno ao CD e check-in
  const totalMinToReturn = spanMinutes + 60;
  let hours = Math.round((totalMinToReturn / 60) * 10) / 10;
  
  if (hours < 5.0) hours = 6.0;
  if (hours > 12.0) hours = 9.5;

  const returnMinutes = (startTotalMin + Math.round(hours * 60)) % (24 * 60);
  const retH = Math.floor(returnMinutes / 60).toString().padStart(2, '0');
  const retM = (returnMinutes % 60).toString().padStart(2, '0');

  return {
    estimatedHours: hours,
    defaultStartTime: startTime,
    defaultReturnTime: `${retH}:${retM}`
  };
}

/**
 * Analisador de Texto Estruturado para o formato padrão do Embarque Definitivo (McDonald's / Martin-Brower)
 */
export function parseEmbarqueDefinitivoText(fullText: string, pageCount: number = 1): PdfParsingResult {
  const lines = fullText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  
  let documentTitle = 'Embarque Definitivo - McDonald\'s / Martin-Brower';
  let billingDate = '';
  let distributionCenter = '';

  // Capturar Metadados no Início
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const line = lines[i];
    const fatMatch = line.match(/Faturamento:\s*([0-9]{2}\/[0-9]{2}\/[0-9]{2,4})/i);
    if (fatMatch) billingDate = fatMatch[1];

    const cdMatch = line.match(/CD:\s*([^\s]+(?:\s+[^\s]+)?)/i);
    if (cdMatch) distributionCenter = cdMatch[1];
  }

  const rawRouteBlocks: {
    code: string;
    lines: string[];
    startPageIndex?: number;
  }[] = [];

  let currentBlock: { code: string; lines: string[]; startPageIndex?: number; hasTotal?: boolean } | null = null;
  let currentPage = 1;

  // Regex robusta para identificar cabeçalho de rota da Martin Brower / McDonald's
  // Exemplos: "RP787M KMs:", "CP773M KMS:", "NO791M KMs:", "SP755M", "RP787M" no topo de tabela
  const routeHeaderRegex = /\b([A-Z]{2}\d{2,4}[A-Z]?|[A-Z0-9]{5,8})\s*(?:KMs:|KM:|KMS:|$)/i;
  const isStrictRouteCode = (str: string): boolean => {
    const s = str.trim().toUpperCase();
    if (['TOTAL', 'SECO', 'CONGELADO', 'RESFRIADO', 'ENTREGA', 'EMBARQUE', 'DEFINITIVO', 'FATURAMENTO', 'MCDONALD', 'FOODTOWN'].includes(s)) {
      return false;
    }
    // Formatos típicos MB: 2 letras + 3 números + 1 letra (ex: RP787M, CP773M, NO791M, SP755M)
    if (/^[A-Z]{2}\d{3}[A-Z]$/.test(s)) return true;
    if (/^[A-Z]{2}\d{2,4}[A-Z]?$/.test(s)) return true;
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detecção de marcador de página
    const pageMatch = line.match(/P[áa]g(?:ina)?:\s*(\d+)\s*\/\s*(\d+)/i) || line.match(/---\s*P[áa]gina\s+(\d+)\s*---/i);
    if (pageMatch) {
      currentPage = parseInt(pageMatch[1], 10) || currentPage;
    }

    // Regex robusta para identificar qualquer código de rota Martin Brower (ex: RP787M, RP789M, CP773M, NO791M, etc.)
    const isStrictRouteCode = (str: string): boolean => {
      const s = str.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (['TOTAL', 'SECO', 'CONGELADO', 'RESFRIADO', 'ENTREGA', 'EMBARQUE', 'DEFINITIVO', 'FATURAMENTO', 'MCDONALD', 'FOODTOWN', 'PAGINA', 'PLACA', 'MOTORISTA', 'CARREGAMENTO'].includes(s)) {
        return false;
      }
      return /^[A-Z]{2}\d{2,4}[A-Z]?$/.test(s) || /^[A-Z0-9]{5,8}$/.test(s);
    };

    let detectedRouteCode: string | null = null;

    // Caso 1: Rota com "KMs" ou no início da linha (ex: "RP787M KMs:", "RP789M KMs:", "RP787M")
    const kmMatch = line.match(/^([A-Z0-9]{5,8})\s*(?:KMs?|KM|KMS)?:?/i) || line.match(/\b([A-Z]{2}\d{2,4}[A-Z]?)\s*(?:KMs?|KM|KMS)?:?/i);
    if (kmMatch && isStrictRouteCode(kmMatch[1])) {
      detectedRouteCode = kmMatch[1].toUpperCase();
    } else {
      const firstToken = line.split(/\s+/)[0]?.replace(/[^A-Z0-9]/gi, '').toUpperCase();
      if (firstToken && isStrictRouteCode(firstToken)) {
        detectedRouteCode = firstToken;
      }
    }

    if (detectedRouteCode) {
      if (currentBlock) {
        rawRouteBlocks.push(currentBlock);
      }
      currentBlock = {
        code: detectedRouteCode,
        lines: [line],
        startPageIndex: currentPage,
        hasTotal: false
      };
      continue;
    }

    if (currentBlock) {
      // Se a linha for o início de uma nova rota sem formatação ideal, fecha o bloco
      currentBlock.lines.push(line);
      if (/^Total\s+\d+\s+[\d,.]+\s+\d+/i.test(line)) {
        currentBlock.hasTotal = true;
      }
    }
  }

  if (currentBlock) {
    rawRouteBlocks.push(currentBlock);
  }

  const parsedRoutes: CatalogRoute[] = [];
  const categoryCounts: Record<string, number> = {};
  let totalBoxes = 0;
  let totalVolumeM3 = 0;
  let totalWeightKg = 0;

  for (const block of rawRouteBlocks) {
    const routeCode = block.code;
    
    // Delimitar as linhas do bloco estritamente até o "Total" da rota
    // para evitar vazamento de entregas de páginas/rotas subsequentes
    const validBlockLines: string[] = [];
    for (const l of block.lines) {
      validBlockLines.push(l);
      if (/^Total\s+\d+\s+[\d,.]+\s+\d+/i.test(l)) {
        // Encontrou o Total da rota, para a captura de entregas deste bloco
        break;
      }
    }

    const blockText = validBlockLines.join('\n');

    // 1. Extrair Lojas / Entregas da rota estritamente
    const deliveries: RouteDelivery[] = [];
    const deliveryLineRegex = /\b([A-Z0-9]{2,4})\s+(ESQ|DIR|AMB|\*{3})\s+(\d+\.F|\d{1,2}\/\d{1,2})\s+(\d{1,2}:\d{2})\s+(\d+)\s+([\d,.]+)\s+(\d+)/gi;
    
    let delMatch: RegExpExecArray | null;
    while ((delMatch = deliveryLineRegex.exec(blockText)) !== null) {
      const storeCode = delMatch[1].toUpperCase();
      // Evitar palavras reservadas
      if (!['TOTAL', 'SECO', 'CONG', 'RESF', 'CARNE'].includes(storeCode)) {
        const side = delMatch[2].toUpperCase();
        const dayOfWeek = delMatch[3];
        const deliveryTime = delMatch[4];
        const boxes = parseInt(delMatch[5], 10) || 0;
        const volumeM3 = parseFloat(delMatch[6].replace(',', '.')) || 0;
        const weightKg = parseInt(delMatch[7], 10) || 0;

        deliveries.push({
          storeCode,
          side,
          dayOfWeek,
          deliveryTime,
          boxes,
          volumeM3,
          weightKg
        });
      }
    }

    // 2. Extrair Carregamento: "Carregamento: 2.F 06:00" ou "Carregamento: 3.F 00:01"
    let loadingDay = '';
    let loadingTime = '';
    const carMatch = blockText.match(/Carregamento:\s*(\d+\.F|\w+)?\s*(\d{1,2}:\d{2})/i);
    if (carMatch) {
      loadingDay = carMatch[1] ? carMatch[1].trim() : '';
      loadingTime = carMatch[2] ? carMatch[2].trim() : '';
    }

    // 3. Extrair Tipo de Veículo: "Tipo de Veículo: MBR-CAR-FT"
    let rawVehicleType = '';
    const veicMatch = blockText.match(/Tipo\s+de\s+Ve[íi]culo:\s*([A-Z0-9\-\/]+)/i);
    if (veicMatch) {
      rawVehicleType = veicMatch[1].trim();
    }

    // 4. Extrair Totais da Rota: "Total 813 33,6 10801"
    let routeBoxes = 0;
    let routeVolume = 0;
    let routeWeight = 0;

    const totalMatch = blockText.match(/Total\s+(\d+)\s+([\d,.]+)\s+(\d+)/i);
    if (totalMatch) {
      routeBoxes = parseInt(totalMatch[1], 10) || 0;
      routeVolume = parseFloat(totalMatch[2].replace(',', '.')) || 0;
      routeWeight = parseInt(totalMatch[3], 10) || 0;
    } else if (deliveries.length > 0) {
      routeBoxes = deliveries.reduce((acc, d) => acc + (d.boxes || 0), 0);
      routeVolume = Math.round(deliveries.reduce((acc, d) => acc + (d.volumeM3 || 0), 0) * 10) / 10;
      routeWeight = deliveries.reduce((acc, d) => acc + (d.weightKg || 0), 0);
    }

    totalBoxes += routeBoxes;
    totalVolumeM3 += routeVolume;
    totalWeightKg += routeWeight;

    // 5. Mapear Categoria
    const vehicleCategory = mapVehicleTypeToCategory(rawVehicleType);
    categoryCounts[vehicleCategory] = (categoryCounts[vehicleCategory] || 0) + 1;

    // 6. Calcular Horários e Duração
    const times = calculateRouteTimes(loadingTime, deliveries);

    // 7. Montar Descrição Operacional Informativa
    const storeSequence = deliveries.map(d => d.storeCode).join(' ➔ ');
    const storeCount = deliveries.length;
    const storeSummary = storeCount > 0 ? `${storeCount} ${storeCount === 1 ? 'Loja' : 'Lojas'}` : '';
    const volSummary = routeVolume > 0 ? `${routeVolume.toString().replace('.', ',')} m³` : '';
    const cxSummary = routeBoxes > 0 ? `${routeBoxes} Cxs` : '';
    
    const extraDetails = [storeSummary, cxSummary, volSummary, rawVehicleType].filter(Boolean).join(' | ');
    const description = storeSequence 
      ? `${storeSequence} (${extraDetails})` 
      : (rawVehicleType ? `Rota Operacional ${routeCode} [${rawVehicleType}]` : `Rota Operacional ${routeCode}`);

    parsedRoutes.push({
      id: `rt_${routeCode}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      code: routeCode,
      description,
      vehicleCategory,
      rawVehicleType: rawVehicleType || undefined,
      estimatedHours: times.estimatedHours,
      defaultStartTime: times.defaultStartTime,
      defaultReturnTime: times.defaultReturnTime,
      loadingDay: loadingDay || undefined,
      loadingTime: loadingTime || undefined,
      totalBoxes: routeBoxes || undefined,
      totalVolumeM3: routeVolume || undefined,
      totalWeightKg: routeWeight || undefined,
      deliveries: deliveries.length > 0 ? deliveries : undefined,
      active: true,
      importedFromPdf: true,
      pdfPage: block.startPageIndex || 1
    });
  }

  // Ordenar rotas pelo código
  parsedRoutes.sort((a, b) => a.code.localeCompare(b.code));

  return {
    success: parsedRoutes.length > 0,
    documentTitle,
    billingDate: billingDate || '01/08/26',
    distributionCenter: distributionCenter || 'FT FOODTOWN',
    totalPages: pageCount,
    totalRoutes: parsedRoutes.length,
    totalBoxes,
    totalVolumeM3: Math.round(totalVolumeM3 * 10) / 10,
    totalWeightKg,
    routes: parsedRoutes,
    categoryCounts
  };
}

/**
 * Fallback nativo 100% client-side para extração de texto de PDF sem dependência de workers externos.
 * Utiliza DecompressionStream nativo do navegador para descompactar fluxos FlateDecode e extrair operadores de texto.
 */
async function extractTextWithNativeFallback(data: ArrayBuffer): Promise<{ text: string; pageCount: number }> {
  const bytes = new Uint8Array(data);
  const textDecoder = new TextDecoder('latin1');
  const rawString = textDecoder.decode(bytes);

  const pageMatches = rawString.match(/\/Type\s*\/Page\b/g);
  const pageCount = pageMatches ? pageMatches.length : 1;

  const textLines: string[] = [];

  // 1. Extrair operadores de texto comuns: (Texto) Tj e [(T1) (T2)] TJ
  const extractOperatorsFromStr = (str: string) => {
    // Regex para strings entre parênteses: (exemplo) Tj ou [(ex) 10 (emplo)] TJ
    const tjRegex = /\(([^)]+)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(str)) !== null) {
      if (m[1]) textLines.push(m[1]);
    }

    const tjArrayRegex = /\[(.*?)\]\s*TJ/g;
    while ((m = tjArrayRegex.exec(str)) !== null) {
      const inner = m[1];
      const innerStrings = inner.match(/\(([^)]+)\)/g);
      if (innerStrings) {
        const combined = innerStrings.map(s => s.slice(1, -1)).join('');
        if (combined.trim()) textLines.push(combined);
      }
    }
  };

  // Extrair de fluxos de texto não-comprimidos
  extractOperatorsFromStr(rawString);

  // 2. Localizar streams comprimidos (FlateDecode) e descompactar via DecompressionStream nativo
  if (typeof DecompressionStream !== 'undefined') {
    const streamHeader = new TextEncoder().encode('stream');
    const endstreamHeader = new TextEncoder().encode('endstream');

    let searchIdx = 0;
    while (searchIdx < bytes.length) {
      const streamPos = findSubarrayIndex(bytes, streamHeader, searchIdx);
      if (streamPos === -1) break;

      let start = streamPos + 6;
      if (bytes[start] === 0x0d && bytes[start + 1] === 0x0a) start += 2; // \r\n
      else if (bytes[start] === 0x0a || bytes[start] === 0x0d) start += 1; // \n or \r

      const endPos = findSubarrayIndex(bytes, endstreamHeader, start);
      if (endPos === -1) break;

      const compressedChunk = bytes.subarray(start, endPos);
      if (compressedChunk.length > 4) {
        try {
          const ds = new DecompressionStream('deflate');
          const writer = ds.writable.getWriter();
          writer.write(compressedChunk);
          writer.close();
          const decompressedBuf = await new Response(ds.readable).arrayBuffer();
          const decompressedStr = new TextDecoder('latin1').decode(new Uint8Array(decompressedBuf));
          extractOperatorsFromStr(decompressedStr);
        } catch {
          // Ignora se não for formato zlib/deflate compatível
        }
      }

      searchIdx = endPos + 9;
    }
  }

  // Filtrar e organizar linhas
  const cleanedText = textLines
    .map(l => l.replace(/\\([()\\])/g, '$1').trim())
    .filter(Boolean)
    .join('\n');

  return {
    text: cleanedText,
    pageCount: Math.max(1, pageCount)
  };
}

function findSubarrayIndex(source: Uint8Array, target: Uint8Array, fromIndex: number = 0): number {
  outer: for (let i = fromIndex; i <= source.length - target.length; i++) {
    for (let j = 0; j < target.length; j++) {
      if (source[i + j] !== target[j]) continue outer;
    }
    return i;
  }
  return -1;
}

/**
 * Extrai texto completo de um arquivo PDF carregado pelo usuário no navegador via pdfjs-dist
 * com tolerância a falhas e fallback automático.
 */
export async function extractTextFromPdfFile(
  file: File | ArrayBuffer,
  onProgress?: (current: number, total: number) => void
): Promise<{ text: string; pageCount: number }> {
  const data = file instanceof File ? await file.arrayBuffer() : file;

  // Tentativa 1: Biblioteca PDF.js principal
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(data),
      useSystemFonts: true
    });

    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      const items = textContent.items as Array<{
        str: string;
        transform: number[];
        hasEOL?: boolean;
      }>;

      const lineMap = new Map<number, Array<{ x: number; str: string }>>();
      
      for (const item of items) {
        if (!item.str || !item.transform) continue;
        const x = item.transform[4];
        const y = Math.round(item.transform[5] / 3) * 3; // quantização de linha 3px
        
        if (!lineMap.has(y)) {
          lineMap.set(y, []);
        }
        lineMap.get(y)!.push({ x, str: item.str });
      }

      const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
      const pageLines: string[] = [];

      for (const y of sortedYs) {
        const lineItems = lineMap.get(y)!;
        lineItems.sort((a, b) => a.x - b.x);
        const lineStr = lineItems.map(it => it.str).join(' ');
        pageLines.push(lineStr);
      }

      pageTexts.push(`--- Página ${pageNum} ---\n` + pageLines.join('\n'));

      if (onProgress) {
        onProgress(pageNum, pageCount);
      }
    }

    const fullText = pageTexts.join('\n\n');
    if (fullText.trim().length > 50) {
      return { text: fullText, pageCount };
    }
  } catch (pdfjsError) {
    console.warn('PDF.js encontrou um problema ao ler o arquivo, ativando mecanismo nativo de fallback:', pdfjsError);
  }

  // Tentativa 2: Fallback Nativo Client-side (sem dependência de workers ou módulos externos)
  try {
    const fallbackResult = await extractTextWithNativeFallback(data);
    if (fallbackResult.text.length > 50) {
      return fallbackResult;
    }
  } catch (fallbackError) {
    console.error('Falha no fallback nativo:', fallbackError);
  }

  throw new Error('Não foi possível extrair o texto do arquivo PDF. Certifique-se de que o documento não esteja protegido por senha ou corrompido.');
}

/**
 * Função de alto nível para carregar e interpretar o PDF de rotas em uma única chamada
 */
export async function parsePdfRoutesFile(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PdfParsingResult> {
  const { text, pageCount } = await extractTextFromPdfFile(file, onProgress);
  return parseEmbarqueDefinitivoText(text, pageCount);
}
