import React, { useState } from 'react';
import { 
  Building2, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  AlertCircle, 
  MapPin, 
  CheckCircle2, 
  ShieldCheck,
  Building,
  Layers,
  Users
} from 'lucide-react';
import { DistributionCenter, Driver, CatalogRoute } from '../types';
import { useTheme } from '../context/ThemeContext';

interface DistributionCentersModalProps {
  isOpen: boolean;
  onClose: () => void;
  distributionCenters: DistributionCenter[];
  drivers?: Driver[];
  catalog?: CatalogRoute[];
  onSaveDistributionCenters: (centers: DistributionCenter[]) => void;
}

export const DistributionCentersModal: React.FC<DistributionCentersModalProps> = ({
  isOpen,
  onClose,
  distributionCenters,
  drivers = [],
  catalog = [],
  onSaveDistributionCenters
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('SP');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const safeDcs = Array.isArray(distributionCenters) ? distributionCenters : [];

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setCity('');
    setState('SP');
    setActive(true);
    setFormError(null);
  };

  const handleStartEdit = (dc: DistributionCenter) => {
    setEditingId(dc.id);
    setCode(dc.code);
    setName(dc.name);
    setCity(dc.city || '');
    setState(dc.state || 'SP');
    setActive(dc.active !== false);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();

    if (!cleanCode) {
      setFormError('Informe a sigla ou código do CD (ex: CD FT, CD SP).');
      return;
    }

    if (!cleanName) {
      setFormError('Informe a descrição ou nome da unidade/CD.');
      return;
    }

    const codeConflict = safeDcs.some(
      dc => dc.id !== editingId && dc.code.toUpperCase() === cleanCode
    );
    if (codeConflict) {
      setFormError(`Já existe um Centro de Distribuição com a sigla "${cleanCode}".`);
      return;
    }

    let updatedList: DistributionCenter[];
    if (editingId) {
      updatedList = safeDcs.map(dc => {
        if (dc.id === editingId) {
          return {
            ...dc,
            code: cleanCode,
            name: cleanName,
            city: city.trim() || undefined,
            state: state.trim().toUpperCase() || 'SP',
            active
          };
        }
        return dc;
      });
    } else {
      const newDc: DistributionCenter = {
        id: `CD_${cleanCode.replace(/[^A-Z0-9]/g, '_')}_${Date.now()}`,
        code: cleanCode,
        name: cleanName,
        city: city.trim() || undefined,
        state: state.trim().toUpperCase() || 'SP',
        active: true,
        isSystem: false,
        createdAt: new Date().toISOString()
      };
      updatedList = [...safeDcs, newDc];
    }

    onSaveDistributionCenters(updatedList);
    resetForm();
  };

  const handleDelete = (id: string, cdCode: string) => {
    const target = safeDcs.find(d => d.id === id);
    if (target?.isSystem) {
      alert('Centros de Distribuição principais do sistema não podem ser excluídos.');
      return;
    }

    const driversInCd = drivers.filter(d => (d.cd || 'CD FT').toUpperCase() === cdCode.toUpperCase()).length;
    const routesInCd = catalog.filter(r => (r.cd || 'CD FT').toUpperCase() === cdCode.toUpperCase()).length;

    let confirmMsg = `Deseja realmente remover o ${cdCode}?`;
    if (driversInCd > 0 || routesInCd > 0) {
      confirmMsg += `\n\nAtenção: Existem ${driversInCd} motorista(s) e ${routesInCd} rota(s) vinculados a este CD.`;
    }

    if (confirm(confirmMsg)) {
      const updated = safeDcs.filter(d => d.id !== id);
      onSaveDistributionCenters(updated);
      if (editingId === id) resetForm();
    }
  };

  const handleToggleActive = (id: string) => {
    const updated = safeDcs.map(dc => {
      if (dc.id === id) {
        return { ...dc, active: !dc.active };
      }
      return dc;
    });
    onSaveDistributionCenters(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`w-full max-w-3xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0c1512] border-[#1d3027]'
      }`}>
        
        {/* Header */}
        <div className={`p-6 border-b flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold shadow-lg ${
              isLight 
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                : 'bg-[#172c21] text-[#bbf426] border border-[#274b37]'
            }`}>
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Centros de Distribuição (Multi-CD)
                </h2>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 ${
                  isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-[#14261d] text-[#bbf426] border-[#224032]'
                }`}>
                  <ShieldCheck className="w-3 h-3" />
                  Multi-Unidade
                </span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Cadastre e gerencie as filiais e bases operacionais para alocação de motoristas e rotas.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-[#1a2d24] text-slate-400'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Formulário de Adicionar / Editar */}
          <form onSubmit={handleSubmit} className={`p-4 rounded-2xl border ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
          }`}>
            <h3 className={`text-xs font-black uppercase tracking-wider mb-3 flex items-center gap-2 ${
              isLight ? 'text-slate-800' : 'text-white'
            }`}>
              {editingId ? <Edit3 className="w-4 h-4 text-[#bbf426]" /> : <Plus className="w-4 h-4 text-[#bbf426]" />}
              <span>{editingId ? 'Editar Centro de Distribuição' : 'Cadastrar Novo Centro de Distribuição'}</span>
            </h3>

            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {/* Sigla / Código */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  Sigla / Código *
                </label>
                <input
                  type="text"
                  placeholder="Ex: CD FT"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className={`w-full rounded-xl px-3 py-1.5 text-xs font-bold font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                    isLight ? 'bg-white border border-slate-200 text-slate-900' : 'bg-[#0c1512] border border-[#1d3027] text-white'
                  }`}
                />
              </div>

              {/* Nome / Descrição */}
              <div className="sm:col-span-3">
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  Nome / Unidade Operacional *
                </label>
                <input
                  type="text"
                  placeholder="Ex: CD Franco da Rocha / Louveira (Matriz)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                    isLight ? 'bg-white border border-slate-200 text-slate-900' : 'bg-[#0c1512] border border-[#1d3027] text-white'
                  }`}
                />
              </div>

              {/* Cidade */}
              <div className="sm:col-span-2">
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  Cidade / Município
                </label>
                <input
                  type="text"
                  placeholder="Ex: Franco da Rocha"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={`w-full rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                    isLight ? 'bg-white border border-slate-200 text-slate-900' : 'bg-[#0c1512] border border-[#1d3027] text-white'
                  }`}
                />
              </div>

              {/* UF */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  UF / Estado
                </label>
                <input
                  type="text"
                  maxLength={2}
                  placeholder="SP"
                  value={state}
                  onChange={(e) => setState(e.target.value.toUpperCase())}
                  className={`w-full rounded-xl px-3 py-1.5 text-xs uppercase font-mono font-bold focus:ring-2 focus:ring-[#bbf426] outline-none ${
                    isLight ? 'bg-white border border-slate-200 text-slate-900' : 'bg-[#0c1512] border border-[#1d3027] text-white'
                  }`}
                />
              </div>

              {/* Botões */}
              <div className="flex items-end gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      isLight ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-[#17251e] text-slate-300 border-[#274b37]'
                    }`}
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-1.5 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-md shadow-[#bbf426]/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingId ? 'Salvar CD' : 'Adicionar CD'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Lista de CDs Cadastrados */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-white'}`}>
                Unidades Cadastradas ({safeDcs.length})
              </h3>
              <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {safeDcs.filter(d => d.active).length} ativos
              </span>
            </div>

            <div className={`divide-y rounded-2xl border overflow-hidden ${
              isLight ? 'bg-white divide-slate-200 border-slate-200' : 'bg-[#060c0a] divide-[#17251e] border-[#1d3027]'
            }`}>
              {safeDcs.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Nenhum Centro de Distribuição cadastrado.
                </div>
              ) : (
                safeDcs.map(dc => {
                  const driversCount = drivers.filter(d => (d.cd || 'CD FT').toUpperCase() === dc.code.toUpperCase()).length;
                  const routesCount = catalog.filter(r => (r.cd || 'CD FT').toUpperCase() === dc.code.toUpperCase()).length;

                  return (
                    <div 
                      key={dc.id} 
                      className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                        !dc.active ? 'opacity-50' : ''
                      } ${isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          dc.code === 'CD FT'
                            ? (isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-[#172c21] text-[#bbf426]')
                            : (isLight ? 'bg-blue-100 text-blue-800' : 'bg-[#1e3a5f] text-blue-300')
                        }`}>
                          <Building className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs font-black font-mono px-2 py-0.5 rounded border ${
                              isLight 
                                ? 'bg-slate-100 text-slate-800 border-slate-300' 
                                : 'bg-[#121f18] text-[#bbf426] border-[#21372b]'
                            }`}>
                              {dc.code}
                            </span>
                            <span className={`text-sm font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              {dc.name}
                            </span>
                            {dc.isSystem && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/40">
                                Matriz / Sistema
                              </span>
                            )}
                            {!dc.active && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300/40">
                                Inativo
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400 flex-wrap">
                            {dc.city && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-slate-500" />
                                <span>{dc.city} - {dc.state || 'SP'}</span>
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3 text-slate-500" />
                              <span>{driversCount} motorista(s)</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Layers className="w-3 h-3 text-slate-500" />
                              <span>{routesCount} rota(s)</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(dc.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            dc.active
                              ? (isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' : 'bg-emerald-950/40 text-emerald-300 border-emerald-800 hover:bg-emerald-900/60')
                              : (isLight ? 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200' : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800')
                          }`}
                          title={dc.active ? 'Desativar este CD' : 'Ativar este CD'}
                        >
                          {dc.active ? 'Ativo' : 'Inativo'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(dc)}
                          className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            isLight 
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                              : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-300 border-[#21372b]'
                          }`}
                          title="Editar CD"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {!dc.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDelete(dc.id, dc.code)}
                            className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              isLight 
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' 
                                : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border-rose-800/60'
                            }`}
                            title="Excluir CD"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className={`p-4 border-t flex justify-end ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
        }`}>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-md cursor-pointer transition-all"
          >
            Concluir
          </button>
        </div>

      </div>
    </div>
  );
};
