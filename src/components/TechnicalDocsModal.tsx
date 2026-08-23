import React, { useState } from 'react';
import { 
  FileCode2, 
  Database, 
  Code2, 
  Copy, 
  Check, 
  Layers, 
  ShieldCheck, 
  Terminal,
  Monitor,
  FileSpreadsheet,
  FileUp,
  MessageSquare,
  Sparkles,
  Truck,
  Calendar,
  Clock,
  AlertTriangle,
  Info,
  CheckCircle2,
  Users,
  Download,
  FileText
} from 'lucide-react';
import { 
  SQL_SCHEMA_DDL, 
  JSON_SCHEMA_MODEL, 
  PSEUDOCODE_BUSINESS_LOGIC 
} from '../utils/technicalDocumentation';
import { downloadTechnicalSpecificationDocx } from '../utils/generateTechnicalSpecDocx';

export const TechnicalDocsModal: React.FC = () => {
  const [docTab, setDocTab] = useState<'EVIDENCIAS' | 'MANUAL' | 'SQL' | 'PSEUDOCODE' | 'JSON'>('EVIDENCIAS');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const activeContent = docTab === 'SQL' 
    ? SQL_SCHEMA_DDL 
    : docTab === 'PSEUDOCODE' 
      ? PSEUDOCODE_BUSINESS_LOGIC 
      : JSON_SCHEMA_MODEL;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadDocx = async () => {
    try {
      setIsDownloading(true);
      await downloadTechnicalSpecificationDocx();
    } catch (e) {
      console.error(e);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Cabeçalho */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Documentação Técnica & Manual Operacional com Evidências Visuais
              </h2>
              <p className="text-xs text-slate-400">
                Guia completo de parâmetros, fluxo de importação PDF, motor de regras CLT e integração WhatsApp.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadDocx}
              disabled={isDownloading}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/20 active:scale-95 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'Gerando Word...' : 'Baixar Especificação Word (.docx)'}</span>
            </button>

            {(docTab === 'SQL' || docTab === 'PSEUDOCODE' || docTab === 'JSON') && (
              <button
                onClick={handleCopy}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-all shadow-sm"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado!' : 'Copiar Código'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Abas Técnicas */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            onClick={() => setDocTab('EVIDENCIAS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'EVIDENCIAS'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Monitor className="w-4 h-4" />
            📸 Evidências Visuais das Telas
          </button>

          <button
            onClick={() => setDocTab('MANUAL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'MANUAL'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Manual & Parâmetros do Sistema
          </button>

          <button
            onClick={() => setDocTab('SQL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'SQL'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Database className="w-4 h-4" />
            Esquema SQL DDL (PostgreSQL)
          </button>

          <button
            onClick={() => setDocTab('PSEUDOCODE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'PSEUDOCODE'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Pseudocódigo de Regras & CLT
          </button>

          <button
            onClick={() => setDocTab('JSON')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'JSON'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            JSON Schema Model
          </button>
        </div>
      </div>

      {/* ABA DE EVIDÊNCIAS VISUAIS DAS TELAS */}
      {docTab === 'EVIDENCIAS' && (
        <div className="space-y-8">
          
          {/* EVIDÊNCIA 1: GRADE SEMANAL DE ESCALAS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center">1</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Painel Principal: Grade Semanal de Escala Operacional</h3>
                  <p className="text-[11px] text-slate-400">Matriz interativa de alocação de motoristas x dias da semana com validação em tempo real.</p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-slate-800 text-emerald-400 border border-slate-700">Tela Ativa</span>
            </div>

            {/* MOCKUP VISUAL HIGH-FIDELITY DA GRADE */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner">
              {/* Top Bar Mockup */}
              <div className="bg-slate-900/90 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="font-bold text-slate-200">Semana 34 (17/08/2026 a 23/08/2026)</span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">38 Motoristas Ativos</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded text-[10px] font-semibold">100% CLT Compliant</span>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded text-[10px] font-semibold">Todas as Rotas Alocadas</span>
                </div>
              </div>

              {/* Tabela Mockup */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                      <th className="p-3 w-48">Motorista / Matrícula</th>
                      <th className="p-3 bg-slate-900/90 text-slate-200">Seg 17/08</th>
                      <th className="p-3">Ter 18/08</th>
                      <th className="p-3">Qua 19/08</th>
                      <th className="p-3">Qui 20/08</th>
                      <th className="p-3">Sex 21/08</th>
                      <th className="p-3">Sáb 22/08</th>
                      <th className="p-3">Dom 23/08</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-[11px]">
                    {/* Linha 1 */}
                    <tr className="hover:bg-slate-900/30">
                      <td className="p-3 font-semibold text-slate-200">
                        <div>ANTONIO SILVA</div>
                        <div className="text-[10px] font-mono text-slate-500">Mat: 10442 • Carreta</div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">RP787M</div>
                          <div className="text-slate-400 font-mono">08:00 - 16:00</div>
                          <div className="text-[9px] text-slate-500 truncate max-w-[100px]">MTO➔ARQ➔AAA...</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">RP789M</div>
                          <div className="text-slate-400 font-mono">09:00 - 17:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">CP773M</div>
                          <div className="text-slate-400 font-mono">08:00 - 16:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">NO791M</div>
                          <div className="text-slate-400 font-mono">08:00 - 16:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">SP755M</div>
                          <div className="text-slate-400 font-mono">08:00 - 16:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-center text-slate-500 font-semibold text-[10px]">
                          FOLGA
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-center text-slate-500 font-semibold text-[10px]">
                          FOLGA
                        </div>
                      </td>
                    </tr>

                    {/* Linha 2 */}
                    <tr className="hover:bg-slate-900/30">
                      <td className="p-3 font-semibold text-slate-200">
                        <div>CARLOS EDUARDO</div>
                        <div className="text-[10px] font-mono text-slate-500">Mat: 10889 • Truck</div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">TR102M</div>
                          <div className="text-slate-400 font-mono">06:00 - 14:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">TR104M</div>
                          <div className="text-slate-400 font-mono">06:00 - 14:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-center text-slate-500 font-semibold text-[10px]">
                          FOLGA DSR
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">TR108M</div>
                          <div className="text-slate-400 font-mono">06:00 - 14:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">TR110M</div>
                          <div className="text-slate-400 font-mono">06:00 - 14:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-2 text-[10px]">
                          <div className="font-bold text-emerald-400">TR112M</div>
                          <div className="text-slate-400 font-mono">06:00 - 14:00</div>
                        </div>
                      </td>
                      <td className="p-2">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-center text-slate-500 font-semibold text-[10px]">
                          FOLGA
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* EVIDÊNCIA 2: MODAL DE IMPORTAÇÃO DE PDF E MOTOR INTELIGENTE */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 font-bold text-xs flex items-center justify-center">2</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Módulo de Extração de PDF & Escalação Inteligente</h3>
                  <p className="text-[11px] text-slate-400">Interpreta relatórios de "Embarque Definitivo" multi-páginas e aloca a equipe automaticamente.</p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-slate-800 text-blue-400 border border-slate-700">Parser v2.5</span>
            </div>

            {/* MOCKUP DO MODAL DE PDF */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-600/20 text-blue-400 rounded-xl">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-100">38 Rotas Extraídas do Relatório de Embarque</div>
                    <div className="text-[11px] text-slate-400">38 de 38 rotas atribuídas • 0 advertências de interjornada</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Escalação Inteligente (Auto)</span>
                  </div>
                  <div className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Vincular à Grade Semanal</span>
                  </div>
                </div>
              </div>

              {/* Tabela de Rotas Parseadas */}
              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 font-mono text-[11px]">
                    <tr className="border-b border-slate-800">
                      <th className="p-2.5">Data</th>
                      <th className="p-2.5">Horário</th>
                      <th className="p-2.5">Código / Rota</th>
                      <th className="p-2.5">Itinerário de Lojas (Exato)</th>
                      <th className="p-2.5">Categoria</th>
                      <th className="p-2.5">Motorista Atribuído</th>
                      <th className="p-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-[11px]">
                    <tr>
                      <td className="p-2.5 font-mono text-slate-300">17/08/2026</td>
                      <td className="p-2.5 font-mono text-slate-400">08:00 - 16:00</td>
                      <td className="p-2.5 font-bold text-amber-400">RP787M</td>
                      <td className="p-2.5 text-slate-300">
                        <div className="text-[10px] text-slate-400 font-semibold">Lojas: MTO ➔ ARQ ➔ AAA ➔ CVA ➔ BRT ➔ NSB</div>
                        <div className="text-[9px] text-emerald-400 font-mono">739 cxs • 32.7m³ • 10.429 kg</div>
                      </td>
                      <td className="p-2.5"><span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]">MBR-CAR-FT</span></td>
                      <td className="p-2.5 font-semibold text-emerald-400">ANTONIO SILVA (Mat: 10442)</td>
                      <td className="p-2.5 text-center"><span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold">Escalado</span></td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-mono text-slate-300">17/08/2026</td>
                      <td className="p-2.5 font-mono text-slate-400">09:00 - 17:00</td>
                      <td className="p-2.5 font-bold text-amber-400">RP789M</td>
                      <td className="p-2.5 text-slate-300">
                        <div className="text-[10px] text-slate-400 font-semibold">Lojas: CST ➔ ISC ➔ RWL ➔ SCD ➔ PFR</div>
                        <div className="text-[9px] text-emerald-400 font-mono">512 cxs • 24.1m³ • 8.120 kg</div>
                      </td>
                      <td className="p-2.5"><span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]">MBR-CAR-FT</span></td>
                      <td className="p-2.5 font-semibold text-emerald-400">ROBERTO SANTOS (Mat: 10650)</td>
                      <td className="p-2.5 text-center"><span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold">Escalado</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* EVIDÊNCIA 3: MODAL DE EFETIVAÇÃO WHATSAPP */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center">3</span>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Disparo Automático de Escalas via WhatsApp (Evolution API)</h3>
                  <p className="text-[11px] text-slate-400">Envio pontual e seguro dos espelhos de escala para o WhatsApp de cada motorista cadastrado.</p>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">CORS Proxy OK</span>
            </div>

            {/* MOCKUP DA TELA DE WHATSAPP */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Endereço do Servidor de Mensagens</div>
                  <div className="text-xs font-mono font-bold text-slate-200">https://api.roviro.com.br</div>
                  <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                    Conectado com Sucesso via Proxy Interno
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Chave de Conexão WhatsApp</div>
                  <div className="text-xs font-mono font-bold text-slate-200">B65C479014DDB3728573D7E43C726</div>
                  <div className="text-[10px] text-slate-400">Instância: <span className="text-amber-400 font-bold">mb_transporte</span></div>
                </div>
              </div>

              {/* Exemplo de Mensagem Renderizada */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4">
                <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>Modelo da Mensagem Formatada Entregue no Celular do Motorista:</span>
                </div>
                <div className="bg-[#0b141a] border border-slate-800 rounded-lg p-3.5 font-sans text-xs text-slate-200 leading-relaxed max-w-lg space-y-2">
                  <div className="font-bold text-emerald-400">🚛 *MARTIN BROWER - ESCALA OFICIAL DE TRABALHO*</div>
                  <div>Olá, *ANTONIO SILVA* (Matrícula: 10442). Segue sua escala para a semana:</div>
                  <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800 space-y-1 text-[11px]">
                    <div>📅 *Segunda-Feira (17/08/2026)*</div>
                    <div>🕒 Horário: *08:00 às 16:00*</div>
                    <div>📍 Rota: *RP787M* (Carreta)</div>
                    <div className="text-slate-400">📦 Lojas: MTO ➔ ARQ ➔ AAA ➔ CVA ➔ BRT ➔ NSB (739 cxs, 32.7m³)</div>
                  </div>
                  <div className="text-[10px] text-slate-400 pt-1">
                    ⚠️ *Avisos:* Respeite o descanso obrigatório de 11h e use EPI completo.<br />
                    _Martin Brower • Impact for Good_
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ABA DO MANUAL & PARÂMETROS */}
      {docTab === 'MANUAL' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-amber-400" />
              Tabela de Parâmetros e Variáveis de Sistema
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-800 rounded-xl overflow-hidden">
                <thead className="bg-slate-950 text-slate-300 font-mono">
                  <tr className="border-b border-slate-800">
                    <th className="p-3">Parâmetro / Variável</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Valor Padrão</th>
                    <th className="p-3">Regra de Negócio / Descrição</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-[11px] text-slate-300">
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">minIntervaloInterjornada</td>
                    <td className="p-3 font-mono text-slate-400">Number (Horas)</td>
                    <td className="p-3 font-mono text-slate-200">11</td>
                    <td className="p-3">CLT Art. 66 / Lei 13.103. Mínimo de 11 horas de descanso ininterrupto entre o fim de uma rota e o início da próxima.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">maxHorasDiarias</td>
                    <td className="p-3 font-mono text-slate-400">Number (Horas)</td>
                    <td className="p-3 font-mono text-slate-200">10</td>
                    <td className="p-3">Jornada normal de 8h + limite de até 2h extras permitidas por acordo coletivo.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">categoriaVeiculo</td>
                    <td className="p-3 font-mono text-slate-400">String Enum</td>
                    <td className="p-3 font-mono text-slate-200">MBR-CAR-FT</td>
                    <td className="p-3">Carreta (MBR-CAR-FT), Truck (MBR-TRU-FT), Toco ou Van. Motorista deve possuir CNH e habilitação compatível.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">EVOLUTION_API_URL</td>
                    <td className="p-3 font-mono text-slate-400">String (URL)</td>
                    <td className="p-3 font-mono text-slate-200">https://api.roviro.com.br</td>
                    <td className="p-3">Endpoint da Evolution API para envio de mensagens. Roteado internamente via proxy para evitar bloqueios de CORS.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">AUTHENTICATION_API_KEY</td>
                    <td className="p-3 font-mono text-slate-400">String (Hex)</td>
                    <td className="p-3 font-mono text-slate-200">B65C479014DDB3728573D7E43C726</td>
                    <td className="p-3">Chave mestre de autenticação da instância de WhatsApp.</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-amber-400">DATABASE_URL</td>
                    <td className="p-3 font-mono text-slate-400">String (URI)</td>
                    <td className="p-3 font-mono text-slate-200">postgresql://mb_admin:...</td>
                    <td className="p-3">Conexão persistente com PostgreSQL do container para retenção definitiva de escalas e auditoria.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* BLOCO DE CÓDIGO FORMATADO (SQL, PSEUDOCODE, JSON) */}
      {(docTab === 'SQL' || docTab === 'PSEUDOCODE' || docTab === 'JSON') && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              <span className="ml-2 font-bold text-slate-300">
                {docTab === 'SQL' ? 'schema_escala_motoristas.sql' : docTab === 'PSEUDOCODE' ? 'transaction_rules_engine.pseudo' : 'escala_schema.json'}
              </span>
            </div>

            <span className="text-[11px] font-mono text-slate-500">UTF-8 • Standalone Ready</span>
          </div>

          <div className="p-4 overflow-x-auto max-h-[600px] scrollbar-thin">
            <pre className="text-xs font-mono text-emerald-400/90 leading-relaxed">
              <code>{activeContent}</code>
            </pre>
          </div>
        </div>
      )}

    </div>
  );
};
