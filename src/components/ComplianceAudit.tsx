import React from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  UserX, 
  Calendar,
  Layers,
  ArrowRight,
  Moon,
  Timer
} from 'lucide-react';
import { RuleViolation, WeekStats, Driver } from '../types';
import { useTheme } from '../context/ThemeContext';

interface ComplianceAuditProps {
  violations: RuleViolation[];
  weekStats: WeekStats;
  drivers: Driver[];
  onSelectDriverToFix?: (driverId: string, dateStr: string) => void;
}

export const ComplianceAudit: React.FC<ComplianceAuditProps> = ({
  violations,
  weekStats,
  drivers,
  onSelectDriverToFix
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const driversMap = React.useMemo(() => {
    const map: Record<string, Driver> = {};
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    safeDrivers.forEach(d => { 
      if (d && d.id) map[d.id] = d; 
    });
    return map;
  }, [drivers]);

  return (
    <div className="space-y-6">
      
      {/* Cabeçalho do Diagnóstico */}
      <div className={`rounded-2xl p-6 border shadow-xl transition-colors ${
        isLight 
          ? 'bg-white border-slate-200 shadow-slate-100' 
          : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b ${
          isLight ? 'border-slate-200' : 'border-[#17251e]'
        }`}>
          <div className="flex items-center gap-3.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg ${
              weekStats.complianceRate === 100 
                ? (isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#183124] text-[#bbf426] border border-[#27533c]') 
                : (isLight ? 'bg-rose-100 text-rose-800 border border-rose-300' : 'bg-rose-950/80 text-rose-400 border border-rose-800')
            }`}>
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Auditoria de Conformidade da Escala & CLT
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Diagnóstico automatizado de descansos obrigatórios (Lei 13.103/2015), limite semanal de 44h CLT e adicionais noturnos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className={`rounded-xl px-4 py-2 text-right border ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#1c2f25]'
            }`}>
              <span className={`text-[10px] uppercase tracking-wider font-bold block ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}>Score Operacional</span>
              <span className={`text-xl font-black ${
                weekStats.complianceRate === 100 
                  ? (isLight ? 'text-emerald-700' : 'text-[#bbf426]') 
                  : weekStats.complianceRate >= 80 
                    ? (isLight ? 'text-amber-700' : 'text-yellow-400') 
                    : (isLight ? 'text-rose-700' : 'text-rose-400')
              }`}>
                {weekStats.complianceRate}%
              </span>
            </div>
          </div>
        </div>

        {/* Métricas de Auditoria */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className={`p-3 rounded-xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
          }`}>
            <span className={`text-[11px] block font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Total de Alertas</span>
            <span className={`text-lg font-black ${
              weekStats.totalViolations > 0 
                ? (isLight ? 'text-rose-700' : 'text-rose-400') 
                : (isLight ? 'text-emerald-700' : 'text-[#bbf426]')
            }`}>
              {weekStats.totalViolations}
            </span>
          </div>

          <div className={`p-3 rounded-xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
          }`}>
            <span className={`text-[11px] block font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Interjornada (&lt;11h)</span>
            <span className={`text-lg font-black ${
              weekStats.interjornadaViolations > 0 ? (isLight ? 'text-rose-700' : 'text-rose-400') : (isLight ? 'text-slate-700' : 'text-slate-300')
            }`}>
              {weekStats.interjornadaViolations}
            </span>
          </div>

          <div className={`p-3 rounded-xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
          }`}>
            <span className={`text-[11px] block font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Fadiga (&gt;6 dias trab.)</span>
            <span className={`text-lg font-black ${
              weekStats.fatigueViolations > 0 ? (isLight ? 'text-amber-700' : 'text-yellow-400') : (isLight ? 'text-slate-700' : 'text-slate-300')
            }`}>
              {weekStats.fatigueViolations}
            </span>
          </div>

          <div className={`p-3 rounded-xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
          }`}>
            <span className={`text-[11px] block font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Intrajornada / Limite 44h</span>
            <span className={`text-lg font-black ${
              (weekStats.intrajornadaViolations || 0) + (weekStats.weeklyOvertimeViolations || 0) > 0 ? (isLight ? 'text-amber-700' : 'text-yellow-400') : (isLight ? 'text-slate-700' : 'text-slate-300')
            }`}>
              {(weekStats.intrajornadaViolations || 0) + (weekStats.weeklyOvertimeViolations || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Lista Detalhada de Inconsistências */}
      <div className={`rounded-2xl border shadow-xl overflow-hidden ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`p-4 border-b flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-4 h-4 ${isLight ? 'text-amber-600' : 'text-[#bbf426]'}`} />
            <h3 className={`text-xs font-black uppercase tracking-wider ${
              isLight ? 'text-slate-800' : 'text-white'
            }`}>
              Detalhamento dos Apontamentos de Escala
            </h3>
          </div>
          <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {violations.length} ocorrência(s) detectada(s)
          </span>
        </div>

        <div className={`p-4 divide-y ${
          isLight ? 'divide-slate-200' : 'divide-[#17251e]'
        }`}>
          {violations.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className={`w-12 h-12 mx-auto mb-3 ${isLight ? 'text-emerald-600' : 'text-[#bbf426]'}`} />
              <h4 className={`text-sm font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                Nenhuma inconsistência operacional encontrada!
              </h4>
              <p className={`text-xs max-w-md mx-auto mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Todos os motoristas estão respeitando os intervalos de descanso entre jornadas, dias máximos contínuos e regras operacionais.
              </p>
            </div>
          ) : (
            violations.map(v => {
              const driver = driversMap[v.driverId];
              const isSevere = v.severity === 'ERROR';

              return (
                <div key={v.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${
                      isSevere 
                        ? (isLight ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-rose-950/40 border-rose-800 text-rose-400') 
                        : (isLight ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-amber-950/40 border-amber-800 text-amber-400')
                    }`}>
                      {v.type === 'INTERJORNADA' && <Clock className="w-4 h-4" />}
                      {v.type === 'FATIGUE_6DAYS' && <Calendar className="w-4 h-4" />}
                      {v.type === 'RESTRICTION' && <UserX className="w-4 h-4" />}
                      {v.type === 'INTRAJORNADA' && <Layers className="w-4 h-4" />}
                      {v.type === 'WEEKLY_OVERTIME' && <Timer className="w-4 h-4" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-xs ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                          {v.driverName || driver?.name || 'Motorista'}
                        </span>
                        <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                          isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-[#122019] text-[#bbf426] border-[#223d2f]'
                        }`}>
                          {v.date.split('-').reverse().join('/')}
                        </span>
                        {isSevere ? (
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase ${
                            isLight ? 'bg-rose-100 text-rose-800' : 'bg-rose-900 text-rose-200'
                          }`}>
                            Grave
                          </span>
                        ) : (
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                            isLight ? 'bg-amber-100 text-amber-800' : 'bg-amber-900 text-amber-200'
                          }`}>
                            Alerta
                          </span>
                        )}
                      </div>

                      <p className={`text-xs mt-1 font-semibold ${
                        isSevere 
                          ? (isLight ? 'text-rose-800' : 'text-rose-300') 
                          : (isLight ? 'text-amber-800' : 'text-amber-300')
                      }`}>
                        {v.title}: <span className={`font-normal ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>{v.message}</span>
                      </p>

                      {v.metric && (
                        <p className={`text-[11px] font-mono mt-0.5 font-bold ${
                          isLight ? 'text-emerald-700' : 'text-[#bbf426]'
                        }`}>
                          {v.metric}
                        </p>
                      )}
                    </div>
                  </div>

                  {onSelectDriverToFix && (
                    <button
                      onClick={() => onSelectDriverToFix(v.driverId, v.date)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 shrink-0 transition-colors border cursor-pointer ${
                        isLight 
                          ? 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border-slate-200' 
                          : 'bg-[#121f18] hover:bg-[#1b2f25] text-slate-300 hover:text-[#bbf426] border-[#21372b]'
                      }`}
                    >
                      <span>Ajustar Escala</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
};

