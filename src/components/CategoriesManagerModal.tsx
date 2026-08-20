import React, { useState } from 'react';
import { 
  X, 
  Truck, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  AlertCircle, 
  RotateCcw, 
  Search, 
  Tag, 
  CheckCircle2, 
  XCircle,
  Info,
  Layers,
  Users
} from 'lucide-react';
import { CategoryConfig, Driver } from '../types';
import { INITIAL_CATEGORIES } from '../utils/storage';
import { useTheme } from '../context/ThemeContext';

interface CategoriesManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryConfig[];
  drivers: Driver[];
  onSaveCategories: (updatedCategories: CategoryConfig[]) => void;
}

export const CategoriesManagerModal: React.FC<CategoriesManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  drivers,
  onSaveCategories
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [searchTerm, setSearchTerm] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const safeCategories = (Array.isArray(categories) ? categories : []).filter(Boolean);
  const safeDrivers = (Array.isArray(drivers) ? drivers : []).filter(Boolean);

  const resetForm = () => {
    setEditingCategoryId(null);
    setName('');
    setCode('');
    setDescription('');
    setActive(true);
    setFormError(null);
  };

  const handleStartEdit = (cat: CategoryConfig) => {
    if (!cat) return;
    setEditingCategoryId(cat.id || null);
    setName(cat.name || '');
    setCode(cat.code || cat.id || '');
    setDescription(cat.description || '');
    setActive(cat.active !== false);
    setFormError(null);
    setFormSuccess(null);
  };

  // Helper para gerar código a partir do nome
  const handleNameChange = (val: string) => {
    setName(val || '');
    if (!editingCategoryId) {
      // Auto-gera código se estiver criando nova
      const generated = (val || '')
        .trim()
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Z0-9]/g, '_')
        .slice(0, 16);
      setCode(generated);
    }
  };

  const handleToggleActive = (id: string) => {
    const updated = safeCategories.map(cat => {
      if (cat && cat.id === id) {
        return { ...cat, active: !cat.active };
      }
      return cat;
    });
    onSaveCategories(updated);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanName = (name || '').trim();
    const cleanCode = (code || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');

    if (!cleanName) {
      setFormError('Informe o nome da categoria.');
      return;
    }

    if (!cleanCode) {
      setFormError('Informe o código ou sigla identificadora.');
      return;
    }

    // Verificar duplicidade de código
    const exists = safeCategories.some(c => 
      c && c.id !== editingCategoryId && 
      ((c.code && c.code.toUpperCase() === cleanCode) || 
       (c.id && c.id.toUpperCase() === cleanCode) || 
       (c.name && c.name.toLowerCase() === cleanName.toLowerCase()))
    );

    if (exists) {
      setFormError(`Já existe uma categoria cadastrada com o código "${cleanCode}" ou nome "${cleanName}".`);
      return;
    }

    let updated: CategoryConfig[];

    if (editingCategoryId) {
      updated = safeCategories.map(cat => {
        if (cat && cat.id === editingCategoryId) {
          return {
            ...cat,
            name: cleanName,
            code: cleanCode,
            description: description.trim() || undefined,
            active
          };
        }
        return cat;
      });
      setFormSuccess(`Categoria "${cleanName}" atualizada com sucesso!`);
    } else {
      const newCat: CategoryConfig = {
        id: cleanCode,
        name: cleanName,
        code: cleanCode,
        description: description.trim() || undefined,
        active,
        isSystem: false,
        createdAt: new Date().toISOString()
      };
      updated = [...safeCategories, newCat];
      setFormSuccess(`Categoria "${cleanName}" criada e pronta para uso!`);
    }

    onSaveCategories(updated);
    resetForm();
  };

  const handleDelete = (id: string, catName: string) => {
    const countDrivers = safeDrivers.filter(d => d && Array.isArray(d.categories) && d.categories.includes(id)).length;
    let message = `Deseja realmente excluir a categoria "${catName}"?`;
    if (countDrivers > 0) {
      message = `Atenção: Existem ${countDrivers} motorista(s) com a categoria "${catName}" vinculada ao seu cadastro. Se você excluir, eles manterão o histórico, mas a categoria não estará mais no cadastro. Deseja prosseguir?`;
    }

    if (confirm(message)) {
      const updated = safeCategories.filter(c => c && c.id !== id);
      onSaveCategories(updated);
      if (editingCategoryId === id) {
        resetForm();
      }
    }
  };

  const handleRestoreDefaults = () => {
    if (confirm('Deseja restaurar as categorias padrão do sistema Martin Brower? As categorias personalizadas serão preservadas.')) {
      const systemMap = new Map<string, CategoryConfig>();
      INITIAL_CATEGORIES.forEach(c => {
        if (c && c.id) systemMap.set(c.id, c);
      });
      
      // Mantém categorias customizadas que não colidem
      const customOnes = safeCategories.filter(c => c && c.id && !systemMap.has(c.id));
      const merged = [...INITIAL_CATEGORIES, ...customOnes];
      
      onSaveCategories(merged);
    }
  };

  // Filtragem da lista
  const filteredCategories = safeCategories.filter(cat => {
    if (!cat) return false;
    const term = (searchTerm || '').toLowerCase();
    const catName = (cat.name || '').toLowerCase();
    const catCode = (cat.code || cat.id || '').toLowerCase();
    const catDesc = (cat.description || '').toLowerCase();
    return (
      catName.includes(term) ||
      catCode.includes(term) ||
      catDesc.includes(term)
    );
  });

  const activeCount = safeCategories.filter(c => c && c.active !== false).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className={`w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl border transition-colors overflow-hidden ${
        isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0a1410] border-[#1a2d24] text-slate-100'
      }`}>
        
        {/* Cabeçalho do Modal */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between ${
          isLight ? 'border-slate-200 bg-slate-50/80' : 'border-[#17251e] bg-[#070e0b]'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-md ${
              isLight ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-[#172c21] text-[#bbf426] border border-[#274b37]'
            }`}>
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base sm:text-lg font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Categorias Habilitadas & Veículos Autorizados
                </h2>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold border ${
                  isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-[#172c21] text-[#bbf426] border-[#274b37]'
                }`}>
                  {activeCount} de {safeCategories.length} ativas
                </span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Crie novas categorias de motoristas e veículos, habilite ou desabilite tipos de frota conforme a operação.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl border transition-colors ${
              isLight ? 'bg-white hover:bg-slate-100 text-slate-500 border-slate-200' : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-400 border-[#21372b]'
            }`}
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo com Scroll */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Mensagens de Feedback */}
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-500 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-500 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{formSuccess}</span>
            </div>
          )}

          {/* Formulário de Adicionar / Editar Categoria */}
          <div className={`p-4 sm:p-5 rounded-2xl border transition-colors ${
            isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#0d1813] border-[#1c3026]'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                isLight ? 'text-slate-800' : 'text-[#bbf426]'
              }`}>
                <Plus className="w-4 h-4" />
                {editingCategoryId ? 'Editar Categoria' : 'Criar Nova Categoria'}
              </h3>

              {editingCategoryId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                    isLight ? 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100' : 'bg-[#14261e] border-[#224032] text-slate-300 hover:bg-[#1b3328]'
                  }`}
                >
                  Cancelar Edição
                </button>
              )}
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* Nome da Categoria */}
                <div className="sm:col-span-2">
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>
                    Nome da Categoria *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Cavalo Mecânico, Bitrem, Toco, Van..."
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                    }`}
                  />
                </div>

                {/* Código / Sigla */}
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>
                    Sigla / Código *
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: CAVALO_MEC"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                    className={`w-full rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-[#bbf426] placeholder-slate-500'
                    }`}
                  />
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  Descrição Operacional / Tipo de Veículo
                </label>
                <input
                  type="text"
                  placeholder="Ex: Veículos articulados pesados de transferência interestadual ou distribuição urbana..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                    isLight 
                      ? 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400' 
                      : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                  }`}
                />
              </div>

              {/* Status Ativo e Botão de Salvar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 rounded text-[#bbf426] focus:ring-[#bbf426] accent-[#bbf426]"
                  />
                  <span className={`text-xs font-semibold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                    Habilitar imediatamente para novos cadastros de motoristas e rotas
                  </span>
                </label>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#bbf426] hover:bg-[#a6db20] text-black flex items-center justify-center gap-1.5 shadow-md shadow-[#bbf426]/20 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{editingCategoryId ? 'Salvar Alterações' : 'Cadastrar Categoria'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Lista de Categorias com Toggle Ativo/Inativo */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#bbf426]" />
                <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-white'}`}>
                  Quadro de Categorias ({filteredCategories.length})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar categoria..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                      isLight 
                        ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-500'
                    }`}
                  />
                </div>

                <button
                  onClick={handleRestoreDefaults}
                  className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    isLight 
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                      : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-300 border-[#21372b]'
                  }`}
                  title="Restaurar categorias padrão da Martin Brower"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Padrões</span>
                </button>
              </div>
            </div>

            {/* Grid/Lista de Categorias */}
            <div className={`rounded-2xl border divide-y overflow-hidden shadow-sm ${
              isLight ? 'bg-white border-slate-200 divide-slate-100' : 'bg-[#0b1411] border-[#17251e] divide-[#17251e]'
            }`}>
              {filteredCategories.length === 0 ? (
                <div className="py-8 text-center text-slate-500">
                  <p className="text-xs font-semibold">Nenhuma categoria encontrada com o termo pesquisado.</p>
                </div>
              ) : (
                filteredCategories.map(cat => {
                  if (!cat || !cat.id) return null;
                  const driversWithCat = safeDrivers.filter(d => d && Array.isArray(d.categories) && d.categories.includes(cat.id)).length;
                  const isCatActive = cat.active !== false;
                  
                  return (
                    <div 
                      key={cat.id} 
                      className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                        !isCatActive ? (isLight ? 'bg-slate-50/60 opacity-75' : 'bg-black/20 opacity-75') : ''
                      } ${isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'}`}
                    >
                      {/* Informações da Categoria */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                            isCatActive
                              ? isLight 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                                : 'bg-[#14261d] text-[#bbf426] border-[#213f30]'
                              : isLight
                                ? 'bg-slate-100 text-slate-500 border-slate-300'
                                : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}>
                            {cat.code || cat.id}
                          </span>

                          <span className={`text-sm font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {cat.name || cat.code || cat.id}
                          </span>

                          {Boolean(cat.isSystem) && (
                            <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold border ${
                              isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-[#111e18] text-slate-400 border-[#1f352a]'
                            }`}>
                              Padrão
                            </span>
                          )}

                          <span className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold ${
                            isCatActive
                              ? isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-950/60 text-emerald-300'
                              : isLight ? 'bg-slate-200 text-slate-600' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {isCatActive ? (
                              <>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Habilitada
                              </>
                            ) : (
                              <>
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                Desabilitada
                              </>
                            )}
                          </span>
                        </div>

                        {cat.description && (
                          <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            {cat.description}
                          </p>
                        )}

                        <div className={`text-[11px] flex items-center gap-1 font-medium ${
                          isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                          <Users className="w-3 h-3 text-[#bbf426]" />
                          <span>{driversWithCat} motorista(s) cadastrado(s) com esta categoria</span>
                        </div>
                      </div>

                      {/* Controles: Habilitar/Desabilitar + Editar + Excluir */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        
                        {/* Botão de Alternância Habilitar / Desabilitar */}
                        <button
                          type="button"
                          onClick={() => handleToggleActive(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                            isCatActive
                              ? isLight
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                : 'bg-[#172c21] text-[#bbf426] border-[#274b37] hover:bg-[#1e392b]'
                              : isLight
                                ? 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                                : 'bg-[#121f18] text-slate-400 border-[#21372b] hover:bg-[#1a2d24]'
                          }`}
                          title={isCatActive ? 'Clique para desabilitar esta categoria' : 'Clique para habilitar esta categoria'}
                        >
                          {isCatActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{isCatActive ? 'Habilitada' : 'Desabilitada'}</span>
                        </button>

                        {/* Editar */}
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cat)}
                          className={`p-1.5 rounded-xl text-xs font-bold border transition-colors ${
                            isLight 
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                              : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-300 border-[#21372b]'
                          }`}
                          title="Editar detalhes"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Excluir (somente personalizadas) */}
                        {!cat.isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDelete(cat.id, cat.name || cat.id)}
                            className={`p-1.5 rounded-xl text-xs font-bold border transition-colors ${
                              isLight 
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' 
                                : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border-rose-800/60'
                            }`}
                            title="Excluir categoria"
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

          {/* Dica Informativa */}
          <div className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
            isLight ? 'bg-amber-50/80 border-amber-200 text-amber-900' : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
          }`}>
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <div>
              <strong className="font-bold">Como funciona a habilitação de categorias:</strong>
              <p className="mt-0.5 text-[11px] opacity-90">
                Categorias <strong>habilitadas</strong> aparecem nos filtros da grade de escalas, na linha do tempo 24h, no cadastro de motoristas e no catálogo de rotas. Se você <strong>desabilitar</strong> uma categoria, motoristas que já a possuíam não perderão seus dados históricos, mas ela deixará de poluir os menus e novas seleções.
              </p>
            </div>
          </div>

        </div>

        {/* Rodapé do Modal */}
        <div className={`p-4 border-t flex items-center justify-end gap-2.5 ${
          isLight ? 'border-slate-200 bg-slate-50/80' : 'border-[#17251e] bg-[#070e0b]'
        }`}>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#bbf426] hover:bg-[#a6db20] text-black shadow-md shadow-[#bbf426]/20 transition-all cursor-pointer"
          >
            Concluir & Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
