import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  ClipboardList, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Info,
  FileUp,
  FileText,
  Truck,
  Sparkles,
  Package,
  Layers,
  Building2,
  Building
} from 'lucide-react';
import { CatalogRoute, DriverCategory, CategoryConfig, DistributionCenter } from '../types';
import { isValidRouteCode } from '../utils/rulesEngine';
import { useTheme } from '../context/ThemeContext';
import { PdfRouteImportModal } from './PdfRouteImportModal';

interface CatalogManagerProps {
  catalog: CatalogRoute[];
  categoryConfigs?: CategoryConfig[];
  distributionCenters?: DistributionCenter[];
  selectedCd?: string;
  onSaveRoute: (route: CatalogRoute) => void;
  onSaveBatchRoutes: (routes: CatalogRoute[], mode?: 'merge' | 'append' | 'replace') => void;
  onDeleteRoute: (id: string) => void;
}

export const CatalogManager: React.FC<CatalogManagerProps> = ({
  catalog,
  categoryConfigs = [],
  distributionCenters = [],
  selectedCd = 'ALL',
  onSaveRoute,
  onSaveBatchRoutes,
  onDeleteRoute
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [searchTerm, setSearchTerm] = useState('');
  const [cdFilter, setCdFilter] = useState<string>(selectedCd);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  
  const safeCategoryConfigs = Array.isArray(categoryConfigs) ? categoryConfigs : [];
  const safeDcs = Array.isArray(distributionCenters) ? distributionCenters : [];

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryConfig>();
    safeCategoryConfigs.forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    return map;
  }, [safeCategoryConfigs]);

  const defaultCategory = useMemo(() => {
    const first = safeCategoryConfigs.find(c => c.active);
    return first ? first.id : 'CARRETEIRO';
  }, [safeCategoryConfigs]);

  const defaultCd = useMemo(() => {
    if (selectedCd && selectedCd !== 'ALL') return selectedCd;
    const firstActive = safeDcs.find(d => d.active);
    return firstActive ? firstActive.code : 'CD FT';
  }, [safeDcs, selectedCd]);

  // Formulário individual
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [cd, setCd] = useState<string>(defaultCd);
  const [vehicleCategory, setVehicleCategory] = useState<DriverCategory>(defaultCategory);
  const [estimatedHours, setEstimatedHours] = useState(8.5);
  const [defaultStartTime, setDefaultStartTime] = useState('06:00');
  const [defaultReturnTime, setDefaultReturnTime] = useState('14:30');
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddSingleRoute = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setFormError('Informe o código da rota.');
      return;
    }

    if (!isValidRouteCode(cleanCode)) {
      if (!confirm(`O código "${cleanCode}" não segue o padrão comum de 2 Letras, 3 Números e 1 Letra (ex: SP441M). Deseja cadastrar mesmo assim?`)) {
        return;
      }
    }

    const safeCatalog = Array.isArray(catalog) ? catalog : [];
    const exists = safeCatalog.some(c => c && c.code && c.code.toUpperCase() === cleanCode);
    if (exists) {
      setFormError(`A rota ${cleanCode} já existe no catálogo.`);
      return;
    }

    const newRoute: CatalogRoute = {
      id: `rt_${cleanCode}_${Date.now()}`,
      code: cleanCode,
      description: description.trim() || `Rota Operacional ${cleanCode}`,
      cd: cd || 'CD FT',
      vehicleCategory,
      estimatedHours: Number(estimatedHours),
      defaultStartTime,
      defaultReturnTime,
      active: true
    };

    onSaveRoute(newRoute);
    setCode('');
    setDescription('');
    setCd(defaultCd);
  };

  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  const filteredCatalog = safeCatalog.filter(r => {
    if (!r) return false;
    if (cdFilter !== 'ALL') {
      const routeCd = r.cd || 'CD FT';
      if (routeCd.toUpperCase() !== cdFilter.toUpperCase()) return false;
    }
    const term = searchTerm.toLowerCase();
    const matchesCode = r.code ? r.code.toLowerCase().includes(term) : false;
    const matchesDesc = r.description ? r.description.toLowerCase().includes(term) : false;
    const matchesCd = (r.cd || 'CD FT').toLowerCase().includes(term);
    return matchesCode || matchesDesc || matchesCd;
  });

  return (
    <div className="space-y-6">

      {/* Banner Principal: Importação de Rotas via PDF (Embarque Definitivo) */}
      <div className={`rounded-3xl p-6 border shadow-2xl transition-all relative overflow-hidden ${
        isLight 
          ? 'bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 text-white border-emerald-600' 
          : 'bg-gradient-to-br from-[#0c1f17] via-[#0d281e] to-[#07130e] border-[#1d3d2c]'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm border border-white/10 text-xs font-bold text-[#bbf426]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Importador Inteligente de Embarque Definitivo</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight">
              Atualize o Catálogo e Entregas via PDF Oficial
            </h2>
            <p className="text-xs md:text-sm text-slate-200 leading-relaxed opacity-90">
              Faça o upload do arquivo em PDF das programações operacionais para sincronizar automaticamente rotas, horários de saída, janelas de entrega e paradas de cada veículo.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="px-5 py-3 rounded-2xl font-black text-xs bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-lg shadow-[#bbf426]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileUp className="w-4 h-4" />
              <span>Importar Embarque Definitivo (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Formulário de Cadastro Manual de Nova Rota */}
      <div className={`rounded-2xl p-6 border shadow-xl transition-colors ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`flex items-center gap-3 pb-4 border-b ${
          isLight ? 'border-slate-200' : 'border-[#17251e]'
        }`}>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg ${
            isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#172c21] text-[#bbf426] border border-[#274b37]'
          }`}>
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Cadastrar Rota Manualmente
            </h2>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Insira o código, CD de Atendimento, categoria do veículo e horários planejados de saída e retorno.
            </p>
          </div>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleAddSingleRoute} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            
            {/* Código da Rota */}
            <div className="md:col-span-3">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Código da Rota *
              </label>
              <input
                type="text"
                placeholder="Ex: SP441M"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={`w-full rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-[#bbf426] outline-none uppercase ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-[#bbf426] placeholder-slate-500'
                }`}
              />
            </div>

            {/* Descrição */}
            <div className="md:col-span-4">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Descrição / Região de Atendimento
              </label>
              <input
                type="text"
                placeholder="Ex: Zona Sul - Santo Amaro Express"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            {/* CD de Origem/Atendimento */}
            <div className="md:col-span-2">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                CD Atendimento *
              </label>
              <select
                value={cd}
                onChange={(e) => setCd(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-[#bbf426] outline-none cursor-pointer ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-[#bbf426]'
                }`}
              >
                {safeDcs.length === 0 ? (
                  <option value="CD FT">CD FT</option>
                ) : (
                  safeDcs.filter(d => d.active || d.code === cd).map(d => (
                    <option key={d.id} value={d.code}>
                      {d.code}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Categoria do Veículo */}
            <div className="md:col-span-3">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Categoria do Veículo *
              </label>
              <select
                value={vehicleCategory}
                onChange={(e) => setVehicleCategory(e.target.value as DriverCategory)}
                className={`w-full rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-[#bbf426] outline-none cursor-pointer ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white'
                }`}
              >
                {safeCategoryConfigs.filter(c => c.active).map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Horário Saída Padrão
              </label>
              <input
                type="time"
                value={defaultStartTime}
                onChange={(e) => setDefaultStartTime(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white'
                }`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Retorno Previsto (RPR)
              </label>
              <input
                type="time"
                value={defaultReturnTime}
                onChange={(e) => setDefaultReturnTime(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white'
                }`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Duração Estimada (Horas)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="24"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white'
                }`}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-md shadow-[#bbf426]/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Rota ao Catálogo</span>
            </button>
          </div>
        </form>
      </div>

      {/* Lista de Rotas */}
      <div className={`rounded-2xl border shadow-xl overflow-hidden transition-colors ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`p-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-2">
            <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-white'}`}>
              Rotas Registradas ({filteredCatalog.length})
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filtro por CD */}
            <div className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={cdFilter}
                onChange={(e) => setCdFilter(e.target.value)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold focus:ring-2 focus:ring-[#bbf426] outline-none cursor-pointer ${
                  isLight 
                    ? 'bg-white border border-slate-200 text-slate-900' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white'
                }`}
              >
                <option value="ALL">Todos os CDs</option>
                {safeDcs.map(dc => (
                  <option key={dc.id} value={dc.code}>
                    {dc.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código, rota ou CD..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-9 pr-3 py-1.5 rounded-xl text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-500'
                }`}
              />
            </div>
          </div>
        </div>

        <div className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-[#17251e]'}`}>
          {filteredCatalog.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="text-sm font-semibold">Nenhuma rota cadastrada no catálogo.</p>
            </div>
          ) : (
            filteredCatalog.map(route => {
              const routeCd = route.cd || 'CD FT';
              return (
                <div key={route.id} className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                  isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'
                }`}>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black font-mono tracking-tight text-[#bbf426] bg-[#0c1a13] px-2 py-0.5 rounded border border-[#1b3828]">
                        {route.code}
                      </span>

                      {/* Badge CD de Atendimento */}
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border flex items-center gap-1 ${
                        routeCd === 'CD FT'
                          ? (isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-[#14261d] text-[#bbf426] border-[#224032]')
                          : (isLight ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-[#132338] text-blue-300 border-[#1f385c]')
                      }`}>
                        <Building2 className="w-3 h-3" />
                        <span>{routeCd}</span>
                      </span>

                      <span className={`text-xs font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                        {route.description}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1 font-semibold text-emerald-400">
                        <Truck className="w-3.5 h-3.5" />
                        <span>{categoryMap.get(route.vehicleCategory)?.name || route.vehicleCategory}</span>
                      </span>
                      <span>•</span>
                      <span>Horário: <strong>{route.defaultStartTime} às {route.defaultReturnTime}</strong></span>
                      <span>•</span>
                      <span>Duração: <strong>{route.estimatedHours}h</strong></span>
                      {route.deliveries && route.deliveries.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-[#bbf426] font-bold flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            {route.deliveries.length} paradas cadastradas
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir a rota ${route.code} do catálogo?`)) {
                          onDeleteRoute(route.id);
                        }
                      }}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isLight 
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' 
                          : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border-rose-800/60'
                      }`}
                      title="Excluir rota"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal de Importação PDF de Rotas */}
      <PdfRouteImportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        existingCatalog={catalog}
        categoryConfigs={categoryConfigs}
        distributionCenters={safeDcs}
        selectedCd={selectedCd}
        onImportRoutes={(importedRoutes, mode) => {
          onSaveBatchRoutes(importedRoutes, mode);
          setIsPdfModalOpen(false);
        }}
      />

    </div>
  );
};
