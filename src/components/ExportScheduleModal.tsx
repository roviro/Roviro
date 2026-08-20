import React, { useRef, useState } from 'react';
import { 
  X, 
  Printer, 
  FileSpreadsheet, 
  Download, 
  CheckCircle, 
  AlertTriangle, 
  Calendar, 
  Truck, 
  Filter, 
  Clock, 
  Moon,
  Info
} from 'lucide-react';
import { 
  Driver, 
  DailyScheduleEntry, 
  StatusConfig, 
  RuleViolation, 
  DriverCategory,
  CategoryConfig
} from '../types';
import { 
  formatDateKey, 
  calculateDriverWeekHoursSummary, 
  formatDurationHoursMinutes 
} from '../utils/rulesEngine';
import { exportScheduleToCSV } from '../utils/exportUtils';
import { useTheme } from '../context/ThemeContext';

interface ExportScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  drivers: Driver[];
  schedule: Record<string, DailyScheduleEntry>;
  statusConfigs: StatusConfig[];
  categoryConfigs?: CategoryConfig[];
  weekDays: Date[];
  weekNumber: number;
  dateRangeFormatted: string;
  violations: RuleViolation[];
}

const DAY_NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export const ExportScheduleModal: React.FC<ExportScheduleModalProps> = ({
  isOpen,
  onClose,
  drivers,
  schedule,
  statusConfigs,
  categoryConfigs = [],
  weekDays,
  weekNumber,
  dateRangeFormatted,
  violations
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [onlyActive, setOnlyActive] = useState<boolean>(true);
  const [includeStatsSummary, setIncludeStatsSummary] = useState<boolean>(true);

  const safeCategoryConfigs = Array.isArray(categoryConfigs) ? categoryConfigs : [];

  const statusMap: Record<string, StatusConfig> = {};
  statusConfigs.forEach(s => {
    if (s && s.key) statusMap[s.key] = s;
  });

  const filteredDrivers = drivers.filter(d => {
    if (onlyActive && !d.active) return false;
    if (selectedCategory !== 'ALL' && !d.categories.includes(selectedCategory as DriverCategory)) {
      return false;
    }
    return true;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    exportScheduleToCSV(
      filteredDrivers,
      schedule,
      statusConfigs,
      weekDays,
      weekNumber,
      dateRangeFormatted,
      violations
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className={`w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl border transition-colors overflow-hidden ${
        isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0a1410] border-[#1a2d24] text-slate-100'
      }`}>
        
        {/* Cabeçalho do Modal (Não aparece no print) */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between no-print ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0b] border-[#15241d]'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#bbf426] text-black flex items-center justify-center font-black shadow-md shadow-[#bbf426]/20">
              <Printer className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
                Exportação & Impressão da Escala
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#bbf426]/20 text-[#719812] dark:text-[#bbf426] border border-[#bbf426]/30 font-mono font-bold">
                  Semana {weekNumber}
                </span>
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Período de {dateRangeFormatted} • Pronto para Quadro de Avisos e Folha de Pagamento
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-md shadow-emerald-900/20 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar Excel / CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#bbf426] hover:bg-[#a6db20] text-black flex items-center gap-1.5 shadow-md shadow-[#bbf426]/20 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Gerar PDF</span>
            </button>

            <button
              onClick={onClose}
              className={`p-2 rounded-xl border transition-colors ${
                isLight ? 'hover:bg-slate-200 border-slate-200 text-slate-500' : 'hover:bg-[#13221b] border-[#1d3027] text-slate-400'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra de Filtros e Ajustes Pré-Impressão (Não aparece no print) */}
        <div className={`p-3 sm:px-5 border-b flex flex-wrap items-center justify-between gap-3 text-xs no-print ${
          isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#0d1814] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-2">
            <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#bbf426]'}`} />
            <span className="font-bold">Filtrar para Impressão:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border outline-none ${
                isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-[#080f0c] border-[#1f3529] text-slate-200'
              }`}
            >
              <option value="ALL">Todas as Categorias ({drivers.length})</option>
              {safeCategoryConfigs.filter(c => c.active).map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1.5 ml-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyActive}
                onChange={(e) => setOnlyActive(e.target.checked)}
                className="rounded text-[#bbf426] focus:ring-0"
              />
              <span>Apenas Ativos</span>
            </label>

            <label className="flex items-center gap-1.5 ml-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeStatsSummary}
                onChange={(e) => setIncludeStatsSummary(e.target.checked)}
                className="rounded text-[#bbf426] focus:ring-0"
              />
              <span>Incluir Resumo de Carga Horária</span>
            </label>
          </div>

          <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            Exibindo {filteredDrivers.length} motorista(s) • Formato A4 Paisagem
          </span>
        </div>

        {/* Área de Visualização do Documento Impresso */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto print-area bg-white text-slate-900">
          
          {/* Cabeçalho Oficial Martin Brower */}
          <div className="border-b-2 border-slate-800 pb-3 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#bbf426] text-black flex items-center justify-center font-black border border-black/20">
                <Truck className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="text-[10px] font-black tracking-widest text-emerald-800 uppercase">
                  Martin Brower Brasil • Impact for Good
                </div>
                <h1 className="text-xl font-black text-slate-950 uppercase tracking-tight">
                  Quadro Oficial de Escala Semanal de Motoristas
                </h1>
              </div>
            </div>

            <div className="text-right text-xs">
              <div className="font-mono font-bold text-slate-900">
                Semana {weekNumber} • {dateRangeFormatted}
              </div>
              <div className="text-[10px] text-slate-500">
                Emissão: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>

          {/* Tabela Formatada para Impressão */}
          <div className="border border-slate-300 rounded-lg overflow-hidden mb-4">
            <table className="w-full border-collapse text-left text-[10px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold">
                  <th className="py-2 px-2 border-r border-slate-300 w-[180px]">Motorista / Categorias</th>
                  {weekDays.map((day, idx) => (
                    <th key={idx} className="py-2 px-1 text-center border-r border-slate-300">
                      <div className="uppercase font-extrabold text-[9px]">{DAY_NAMES[idx].slice(0, 3)}</div>
                      <div className="text-[10px] font-mono">{day.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</div>
                    </th>
                  ))}
                  {includeStatsSummary && (
                    <>
                      <th className="py-2 px-1 text-center border-r border-slate-300 w-[60px]" title="Total de horas trabalhadas no período">
                        Total
                      </th>
                      <th className="py-2 px-1 text-center border-r border-slate-300 w-[60px]" title="Horas extras além de 44h">
                        H. Extras
                      </th>
                      <th className="py-2 px-1 text-center border-r border-slate-300 w-[60px]" title="Adicional Noturno (22h-05h)">
                        Noturno
                      </th>
                    </>
                  )}
                  <th className="py-2 px-1 text-center w-[70px]">Assinatura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredDrivers.map((driver, drvIdx) => {
                  const summary = calculateDriverWeekHoursSummary(driver, weekDays, schedule, statusMap);

                  return (
                    <tr key={driver.id} className={drvIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      
                      {/* Motorista */}
                      <td className="py-2 px-2 border-r border-slate-300 font-bold text-slate-900">
                        <div className="truncate max-w-[170px]">{driver.name}</div>
                        <div className="text-[8px] text-slate-500 font-mono">
                          {driver.categories.join(' • ')} {driver.operationalRestrictions.length > 0 && `(${driver.operationalRestrictions[0]})`}
                        </div>
                      </td>

                      {/* 7 Dias */}
                      {weekDays.map((day, dayIdx) => {
                        const dateKey = formatDateKey(day);
                        const entry = schedule[`${dateKey}_${driver.id}`];

                        if (!entry || !entry.status) {
                          return (
                            <td key={dayIdx} className="py-1 px-1 text-center border-r border-slate-300 text-slate-400">
                              —
                            </td>
                          );
                        }

                        const isRest = ['FOLGA', 'DSR', 'FÉRIAS'].includes(entry.status.toUpperCase());

                        return (
                          <td key={dayIdx} className={`py-1 px-1 text-center border-r border-slate-300 ${
                            isRest ? 'bg-slate-100/90 text-slate-600 font-bold' : ''
                          }`}>
                            <div className="font-extrabold text-[9px] uppercase tracking-tight">
                              {entry.status}
                            </div>
                            {entry.routeCode && (
                              <div className="font-mono font-bold text-[9px] text-emerald-800">
                                {entry.routeCode}
                              </div>
                            )}
                            {entry.startTime && (
                              <div className="text-[8px] font-mono text-slate-600">
                                {entry.startTime} {entry.expectedReturnTime ? `-${entry.expectedReturnTime}` : ''}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Totais de Horas */}
                      {includeStatsSummary && (
                        <>
                          <td className="py-1 px-1 text-center border-r border-slate-300 font-mono font-bold text-slate-900">
                            {formatDurationHoursMinutes(summary.totalWorkedMinutes)}
                          </td>
                          <td className={`py-1 px-1 text-center border-r border-slate-300 font-mono font-bold ${
                            summary.overtimeMinutes > 0 ? 'text-amber-700 bg-amber-50' : 'text-slate-500'
                          }`}>
                            {summary.overtimeMinutes > 0 ? `+${formatDurationHoursMinutes(summary.overtimeMinutes)}` : '0h'}
                          </td>
                          <td className={`py-1 px-1 text-center border-r border-slate-300 font-mono font-bold ${
                            summary.nightShiftMinutes > 0 ? 'text-indigo-800 bg-indigo-50' : 'text-slate-500'
                          }`}>
                            {summary.nightShiftMinutes > 0 ? formatDurationHoursMinutes(summary.nightShiftMinutes) : '0h'}
                          </td>
                        </>
                      )}

                      {/* Espaço para Rubrica/Assinatura do Motorista */}
                      <td className="py-1 px-1 border-slate-300 text-center">
                        <div className="border-b border-slate-400 w-12 mx-auto my-2"></div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Rodapé do Relatório: Validações Legais & Assinaturas */}
          <div className="grid grid-cols-2 gap-6 pt-3 mt-4 border-t border-slate-300 text-[10px] text-slate-600">
            <div>
              <p className="font-bold text-slate-900 mb-1">Notas de Legislação e Segurança (Lei 13.103/2015):</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[9px]">
                <li>Descanso obrigatório de no mínimo 11 horas ininterruptas entre jornadas (Interjornada).</li>
                <li>Limite máximo de 6 dias consecutivos de trabalho sem descanso semanal remunerado (Prevenção de Fadiga).</li>
                <li>Pausa intrajornada obrigatória para refeição e descanso em jornadas superiores a 6 horas.</li>
              </ul>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="flex-1 text-center">
                <div className="border-b border-slate-400 pb-1 mb-1 font-bold text-[9px]">
                  Supervisão de Escalas / Logística
                </div>
                <div className="text-[8px] text-slate-500">Assinatura & Data</div>
              </div>
              <div className="flex-1 text-center">
                <div className="border-b border-slate-400 pb-1 mb-1 font-bold text-[9px]">
                  Coordenação de Frota & Garagem
                </div>
                <div className="text-[8px] text-slate-500">Assinatura & Data</div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
