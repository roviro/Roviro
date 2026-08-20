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
  Layers
} from 'lucide-react';
import { CatalogRoute, DriverCategory, CategoryConfig } from '../types';
import { isValidRouteCode } from '../utils/rulesEngine';
import { useTheme } from '../context/ThemeContext';
import { PdfRouteImportModal } from './PdfRouteImportModal';

interface CatalogManagerProps {
  catalog: CatalogRoute[];
  categoryConfigs?: CategoryConfig[];
  onSaveRoute: (route: CatalogRoute) => void;
  onSaveBatchRoutes: (routes: CatalogRoute[], mode?: 'merge' | 'append' | 'replace') => void;
  onDeleteRoute: (id: string) => void;
}

export const CatalogManager: React.FC<CatalogManagerProps> = ({
  catalog,
  categoryConfigs = [],
  onSaveRoute,
  onSaveBatchRoutes,
  onDeleteRoute
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [searchTerm, setSearchTerm] = useState('');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  
  const safeCategoryConfigs = Array.isArray(categoryConfigs) ? categoryConfigs : [];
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

  // Formulário individual
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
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
      vehicleCategory,
      estimatedHours: Number(estimatedHours),
      defaultStartTime,
      defaultReturnTime,
      active: true
    };

    onSaveRoute(newRoute);
    setCode('');
    setDescription('');
  };

  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  const filteredCatalog = safeCatalog.filter(r => {
    if (!r) return false;
    const term = searchTerm.toLowerCase();
    const matchesCode = r.code ? r.code.toLowerCase().includes(term) : false;
    const matchesDesc = r.description ? r.description.toLowerCase().includes(term) : false;
    return matchesCode || matchesDesc;
  });

  return (
    <div className="space-y-6">

      {/* Banner Principal: Importação de Rotas via PDF (Embarque Definitivo) */}
      <div className={`rounded-3xl p-6 border shadow-2xl transition-all relative overflow-hidden ${
        isLight 
          ? 'bg-gradient-to-r from-emerald-50 via-white to-slate-50 border-emerald-200/80 shadow-emerald-950/5' 
          : 'bg-gradient-to-r from-[#0d1c15] via-[#0b1611] to-[#08120e] border-[#1f3f2d] shadow-black/60'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold shadow-xl shrink-0 ${
              isLight 
                ? 'bg-emerald-600 text-white' 
                : 'bg-[#1b3b28] text-[#bbf426] border border-[#2b5d40]'
            }`}>
              <FileUp className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-base sm:text-lg font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Importação de Rotas por Arquivo PDF
                </h2>
                <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                  isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-[#152e20] text-[#bbf426] border-[#295c3f]'
                }`}>
                  Embarque Definitivo McDonald's / Martin-Brower
                </span>
              </div>
              <p className={`text-xs max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                Suba o PDF padronizado com até 95+ rotas para extrair automaticamente códigos (ex: NO791M, RP788M), roteiro de lojas (PDVs), carregamentos, tipos de veículo (Carreta, Truck, VUC), caixas e cubagem.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPdfModalOpen(true)}
              className="px-6 py-3 rounded-2xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-lg shadow-[#bbf426]/20 transition-all flex items-center gap-2 transform active:scale-95"
            >
              <FileUp className="w-4 h-4" />
              <span>Subir Arquivo PDF</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Cadastro de Rota Individual */}
      <div className={`rounded-2xl p-6 border shadow-xl transition-colors ${
        isLight 
          ? 'bg-white border-slate-200 shadow-slate-100' 
          : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`flex items-center justify-between pb-4 border-b ${
          isLight ? 'border-slate-200' : 'border-[#17251e]'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg ${
              isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#172c21] text-[#bbf426] border border-[#274b37]'
            }`}>
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Catálogo de Rotas Pré-definidas
              </h2>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Cadastre códigos de rota (ex: SP441M, RJ102D) para agilizar o lançamento na grade semanal.
              </p>
            </div>
          </div>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleAddSingleRoute} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Código da Rota *
              </label>
              <input
                type="text"
                placeholder="Ex: SP441M"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={`w-full rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            <div className="md:col-span-2">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Descrição / Destino
              </label>
              <input
                type="text"
                placeholder="Ex: Rota Noturna Sorocaba / Campinas"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Veículo Padrão
              </label>
              <select
                value={vehicleCategory}
                onChange={(e) => setVehicleCategory(e.target.value as DriverCategory)}
                className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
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
              className="px-6 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-md shadow-[#bbf426]/20 transition-all flex items-center gap-1.5"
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

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por código ou rota..."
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

        <div className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-[#17251e]'}`}>
          {filteredCatalog.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="text-sm font-semibold">Nenhuma rota cadastrada no catálogo.</p>
            </div>
          ) : (
            filteredCatalog.map(route => (
              <div key={route.id} className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'
              }`}>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black font-mono tracking-tight text-[#bbf426] bg-[#0c1a13] px-2 py-0.5 rounded border border-[#1b3828]">
                      {route.code}
                    </span>
                    <span className={`text-xs font-semibold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{route.description}</span>
                    {route.importedFromPdf && (
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                        isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-[#15281d] text-[#bbf426] border-[#254b34]'
                      }`}>
                        PDF
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {route.vehicleCategory && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                        isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-[#060c0a] text-slate-400 border-[#1d3027]'
                      }`}>
                        {categoryMap.get(route.vehicleCategory)?.name || route.vehicleCategory}
                        {route.rawVehicleType && ` (${route.rawVehicleType})`}
                      </span>
                    )}

                    {route.loadingTime && (
                      <span className={`text-[11px] font-mono ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                        Carregamento: {route.loadingDay && `${route.loadingDay} `}{route.loadingTime}
                      </span>
                    )}

                    {route.defaultStartTime && (
                      <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        Saída: {route.defaultStartTime} • Retorno: {route.defaultReturnTime}
                      </span>
                    )}

                    <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      Duração: {route.estimatedHours}h
                    </span>

                    {(route.totalBoxes || route.totalVolumeM3) && (
                      <span className={`text-[11px] font-mono text-[#bbf426] bg-[#0c1a13] px-1.5 py-0.2 rounded border border-[#1b3828]`}>
                        {route.totalBoxes ? `${route.totalBoxes} Cxs` : ''} 
                        {route.totalVolumeM3 ? ` • ${route.totalVolumeM3} m³` : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="self-end sm:self-center">
                  <button
                    onClick={() => {
                      if (confirm(`Deseja excluir a rota ${route.code} do catálogo?`)) {
                        onDeleteRoute(route.id);
                      }
                    }}
                    className={`p-2 rounded-xl text-xs font-bold border transition-colors ${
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
            ))
          )}
        </div>
      </div>

      {/* Modal de Importação de Rotas via PDF */}
      <PdfRouteImportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        existingCatalog={catalog}
        categoryConfigs={categoryConfigs}
        onImportRoutes={(routes, mode) => {
          onSaveBatchRoutes(routes, mode);
        }}
      />

    </div>
  );
};
