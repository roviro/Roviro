import React from 'react';
import { 
  X, 
  History, 
  User as UserIcon, 
  Clock, 
  Calendar, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles, 
  FileText,
  Tag,
  AlertCircle
} from 'lucide-react';
import { DailyScheduleEntry, Driver, SlotAuditLog } from '../types';
import { formatAuditRelativeTime } from '../utils/auditLogger';
import { useTheme } from '../context/ThemeContext';

interface SlotAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry?: DailyScheduleEntry | null;
  currentEntry?: DailyScheduleEntry | null;
  driver?: Driver | null;
  dateStr?: string;
  targetDateStr?: string;
}

export const SlotAuditModal: React.FC<SlotAuditModalProps> = ({
  isOpen,
  onClose,
  entry,
  currentEntry,
  driver,
  dateStr,
  targetDateStr
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  if (!isOpen) return null;

  const effectiveDateStr = dateStr || targetDateStr || '';
  const effectiveEntry = currentEntry || entry;
  const formattedDate = effectiveDateStr ? effectiveDateStr.split('-').reverse().join('/') : 'Data não informada';
  const history: SlotAuditLog[] = effectiveEntry?.auditHistory || [];

  const getActionBadge = (action: SlotAuditLog['action']) => {
    switch (action) {
      case 'CREATE':
        return {
          label: 'Lançamento Inicial',
          bg: isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-emerald-950/70 text-[#bbf426] border-emerald-800'
        };
      case 'CATALOG_ASSIGN':
        return {
          label: 'Catálogo de Rotas',
          bg: isLight ? 'bg-cyan-100 text-cyan-800 border-cyan-300' : 'bg-cyan-950/70 text-cyan-300 border-cyan-800'
        };
      case 'REASSIGN':
        return {
          label: 'Remanejamento',
          bg: isLight ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-amber-950/70 text-amber-300 border-amber-800'
        };
      case 'DELETE':
        return {
          label: 'Exclusão',
          bg: isLight ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-rose-950/70 text-rose-300 border-rose-800'
        };
      default:
        return {
          label: 'Alteração de Escala',
          bg: isLight ? 'bg-indigo-100 text-indigo-800 border-indigo-300' : 'bg-indigo-950/70 text-indigo-300 border-indigo-800'
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className={`border rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] transition-colors ${
        isLight 
          ? 'bg-white border-slate-200 text-slate-900' 
          : 'bg-[#0b1411] border-[#17251e] text-slate-100'
      }`}>
        
        {/* Cabeçalho */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070d0b] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-md ${
              isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#14261d] text-[#bbf426] border border-[#213f30]'
            }`}>
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-black uppercase tracking-wider ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`}>
                  Log de Auditoria por Slot
                </span>
                <span className={isLight ? 'text-slate-300' : 'text-slate-600'}>•</span>
                <span className={`text-xs font-mono font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {formattedDate}
                </span>
              </div>
              <h2 className={`text-sm font-extrabold flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {driver?.name || 'Condutor'}
              </h2>
            </div>
          </div>

          <button 
            onClick={onClose}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors border cursor-pointer ${
              isLight 
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200' 
                : 'bg-[#121f19] hover:bg-[#1b2f25] text-slate-400 hover:text-white border-[#21372b]'
            }`}
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Resumo Atual do Slot */}
        <div className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs ${
          isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-2">
            <span className={`font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Estado Atual:</span>
            {entry ? (
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold px-2 py-0.5 rounded bg-[#bbf426] text-black text-[11px]">
                  {entry.status}
                </span>
                {entry.routeCode && (
                  <span className="font-mono font-bold px-2 py-0.5 rounded border border-inherit text-[11px]">
                    Rota {entry.routeCode}
                  </span>
                )}
                {entry.startTime && (
                  <span className="font-mono text-[11px] opacity-80">
                    ({entry.startTime} - {entry.expectedReturnTime || '—'})
                  </span>
                )}
              </div>
            ) : (
              <span className="italic opacity-60">Slot vazio (sem escala lançada)</span>
            )}
          </div>

          {entry?.lastModifiedBy && (
            <div className="flex items-center gap-1 text-[11px] opacity-75">
              <Clock className="w-3 h-3" />
              <span>Última edição {formatAuditRelativeTime(entry.lastModifiedBy.timestamp)}</span>
            </div>
          )}
        </div>

        {/* Lista de Registros da Trilha de Auditoria */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 scrollbar-thin">
          {history.length === 0 ? (
            <div className={`text-center py-10 rounded-2xl border border-dashed ${
              isLight ? 'border-slate-300 text-slate-500 bg-slate-50' : 'border-[#1d3027] text-slate-400 bg-[#08120e]'
            }`}>
              <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-bold">Nenhum histórico detalhado registrado para este slot.</p>
              <p className="text-[11px] opacity-75 mt-0.5">
                Todas as próximas alterações, trocas de rota e lançamentos deste motorista nesta data serão auditados aqui com identificação do operador e horário.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-[#1a3124]">
              {history.map((item, idx) => {
                const badge = getActionBadge(item.action);

                return (
                  <div key={item.id || idx} className="relative group">
                    {/* Marcador na Linha do Tempo */}
                    <div className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 transition-transform group-hover:scale-125 ${
                      idx === 0 
                        ? (isLight ? 'bg-emerald-600 border-white' : 'bg-[#bbf426] border-[#0b1411]') 
                        : (isLight ? 'bg-slate-400 border-white' : 'bg-slate-600 border-[#0b1411]')
                    }`} />

                    <div className={`rounded-2xl p-4 border transition-all ${
                      isLight 
                        ? 'bg-slate-50 hover:bg-white border-slate-200 shadow-xs' 
                        : 'bg-[#0d1a14] hover:bg-[#11231a] border-[#1c3327]'
                    }`}>
                      {/* Linha 1: Autor, Papel e Data */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-inherit">
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                            item.userRole === 'ADMIN'
                              ? 'bg-amber-500/20 text-amber-500 border border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          }`}>
                            <UserIcon className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold">{item.userName}</span>
                            <span className={`text-[10px] font-mono ml-1.5 px-1.5 py-0.2 rounded border ${
                              item.userRole === 'ADMIN'
                                ? (isLight ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-amber-950/60 text-amber-300 border-amber-700/60')
                                : (isLight ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-blue-950/60 text-blue-300 border-blue-700/60')
                            }`}>
                              {item.userRole || 'Operador'}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-[11px] font-mono block ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                            {formatAuditRelativeTime(item.timestamp)}
                          </span>
                        </div>
                      </div>

                      {/* Linha 2: Tipo de Ação & Descrição */}
                      <div className="pt-2.5 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${badge.bg}`}>
                            {badge.label}
                          </span>
                        </div>

                        <p className={`text-xs font-medium ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                          {item.details}
                        </p>

                        {/* Comparativo Antes vs Depois se disponível */}
                        {item.previousValues && item.newValues && (
                          <div className={`mt-2 p-2.5 rounded-xl border text-[11px] font-mono grid grid-cols-1 sm:grid-cols-2 gap-2 ${
                            isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#192b21]'
                          }`}>
                            {/* Anterior */}
                            <div className="space-y-0.5">
                              <span className="text-[10px] uppercase font-bold opacity-60 block">Antes:</span>
                              <div className="opacity-80">
                                {item.previousValues.status && <span>Status: {item.previousValues.status} </span>}
                                {item.previousValues.routeCode && <span>| Rota: {item.previousValues.routeCode} </span>}
                                {item.previousValues.startTime && <span>| {item.previousValues.startTime}-{item.previousValues.expectedReturnTime}</span>}
                              </div>
                            </div>

                            {/* Novo */}
                            <div className="space-y-0.5 border-t sm:border-t-0 sm:border-l sm:pl-2 border-inherit">
                              <span className={`text-[10px] uppercase font-bold block ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`}>Depois:</span>
                              <div className="font-bold">
                                {item.newValues.status && <span>Status: {item.newValues.status} </span>}
                                {item.newValues.routeCode && <span>| Rota: {item.newValues.routeCode} </span>}
                                {item.newValues.startTime && <span>| {item.newValues.startTime}-{item.newValues.expectedReturnTime}</span>}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className={`px-6 py-3.5 border-t flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070d0b] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-1.5 text-[11px] opacity-75">
            <ShieldCheck className={`w-4 h-4 ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`} />
            <span>Trilha de auditoria em conformidade com governança e LGPD</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isLight 
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300' 
                : 'bg-[#16271f] hover:bg-[#203a2e] text-slate-200 border-[#274837]'
            }`}
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
