import React, { useState, useMemo } from 'react';
import { 
  UserPlus, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  XCircle, 
  Search, 
  AlertCircle, 
  ShieldAlert, 
  Check, 
  Plus, 
  X,
  Phone,
  FileText,
  Tag,
  Settings2,
  SlidersHorizontal,
  ShieldCheck,
  BadgeCheck,
  IdCard,
  Building2,
  Building
} from 'lucide-react';
import { Driver, DriverCategory, CategoryConfig, DistributionCenter } from '../types';
import { isValidMatricula, formatMatricula } from '../utils/rulesEngine';
import { useTheme } from '../context/ThemeContext';
import { CategoriesManagerModal } from './CategoriesManagerModal';
import { DistributionCentersModal } from './DistributionCentersModal';

interface DriversManagerProps {
  drivers: Driver[];
  categoryConfigs: CategoryConfig[];
  distributionCenters?: DistributionCenter[];
  selectedCd?: string;
  onSaveDriver: (driver: Driver) => void;
  onDeleteDriver: (id: string) => void;
  onSaveCategoryConfigs: (configs: CategoryConfig[]) => void;
  onSaveDistributionCenters?: (dcs: DistributionCenter[]) => void;
}

const COMMON_RESTRICTIONS = [
  'Restrição de Horário (Apenas Diurno)',
  'Exige Ajudante Operacional',
  'Treinamento MOPP Pendente',
  'Afastado Temporário (Atestado)',
  'Em Período de Experiência',
  'Restrição de Viagem Noturna'
];

export const DriversManager: React.FC<DriversManagerProps> = ({
  drivers,
  categoryConfigs,
  distributionCenters = [],
  selectedCd = 'ALL',
  onSaveDriver,
  onDeleteDriver,
  onSaveCategoryConfigs,
  onSaveDistributionCenters
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [searchTerm, setSearchTerm] = useState('');
  const [cdFilter, setCdFilter] = useState<string>(selectedCd);
  const [editingDriverId, setEditingDriverId] = useState<string | null>(null);
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);
  const [isDcModalOpen, setIsDcModalOpen] = useState(false);

  const safeCategoryConfigs = Array.isArray(categoryConfigs) ? categoryConfigs : [];
  const safeDcs = Array.isArray(distributionCenters) ? distributionCenters : [];

  // Mapeamento rápido de categorias para labels legíveis
  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryConfig>();
    safeCategoryConfigs.forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    return map;
  }, [safeCategoryConfigs]);

  // Primeira categoria ativa como padrão
  const defaultCategory = useMemo(() => {
    const firstActive = safeCategoryConfigs.find(c => c.active);
    return firstActive ? firstActive.id : 'CARRETEIRO';
  }, [safeCategoryConfigs]);

  // Primeiro CD ativo como padrão
  const defaultCd = useMemo(() => {
    if (selectedCd && selectedCd !== 'ALL') return selectedCd;
    const firstActive = safeDcs.find(d => d.active);
    return firstActive ? firstActive.code : 'CD FT';
  }, [safeDcs, selectedCd]);

  // Campos do formulário
  const [name, setName] = useState('');
  const [matricula, setMatricula] = useState('');
  const [cd, setCd] = useState<string>(defaultCd);
  const [categories, setCategories] = useState<DriverCategory[]>([defaultCategory]);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [customRestriction, setCustomRestriction] = useState('');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingDriverId(null);
    setName('');
    setMatricula('');
    setCd(defaultCd);
    setCategories([defaultCategory]);
    setRestrictions([]);
    setCustomRestriction('');
    setPhone('');
    setActive(true);
    setFormError(null);
  };

  const handleStartEdit = (driver: Driver) => {
    setEditingDriverId(driver.id);
    setName(driver.name);
    setMatricula(driver.matricula || driver.cpf || '');
    setCd(driver.cd || 'CD FT');
    setCategories(driver.categories && driver.categories.length > 0 ? driver.categories : [defaultCategory]);
    setRestrictions(driver.operationalRestrictions || []);
    setPhone(driver.phone || '');
    setActive(driver.active);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCategory = (catId: DriverCategory) => {
    if (categories.includes(catId)) {
      if (categories.length === 1) return; // manter ao menos uma
      setCategories(categories.filter(c => c !== catId));
    } else {
      setCategories([...categories, catId]);
    }
  };

  const toggleRestriction = (r: string) => {
    if (restrictions.includes(r)) {
      setRestrictions(restrictions.filter(item => item !== r));
    } else {
      setRestrictions([...restrictions, r]);
    }
  };

  const handleAddCustomRestriction = () => {
    if (customRestriction.trim() && !restrictions.includes(customRestriction.trim())) {
      setRestrictions([...restrictions, customRestriction.trim()]);
      setCustomRestriction('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Informe o nome do motorista.');
      return;
    }

    if (!matricula.trim()) {
      setFormError('Informe a matrícula funcional do motorista.');
      return;
    }

    if (!isValidMatricula(matricula)) {
      setFormError('A matrícula deve conter entre 3 e 20 caracteres (letras, números ou traço).');
      return;
    }

    if (categories.length === 0) {
      setFormError('Selecione ao menos uma categoria de veículo para o motorista.');
      return;
    }

    const driverToSave: Driver = {
      id: editingDriverId || `drv_${Date.now()}`,
      name: name.trim(),
      matricula: formatMatricula(matricula),
      cd: cd || 'CD FT',
      categories,
      operationalRestrictions: restrictions,
      phone: phone.trim() || undefined,
      active,
      createdAt: editingDriverId 
        ? (drivers.find(d => d.id === editingDriverId)?.createdAt || new Date().toISOString())
        : new Date().toISOString()
    };

    onSaveDriver(driverToSave);
    resetForm();
  };

  const safeDrivers = Array.isArray(drivers) ? drivers : [];
  const filteredDrivers = safeDrivers.filter(d => {
    if (!d) return false;
    // Filtro por CD
    if (cdFilter !== 'ALL') {
      const driverCd = d.cd || 'CD FT';
      if (driverCd.toUpperCase() !== cdFilter.toUpperCase()) return false;
    }
    const term = searchTerm.toLowerCase();
    const matchesName = d.name ? d.name.toLowerCase().includes(term) : false;
    const matchesMatricula = (d.matricula || d.cpf || '').toLowerCase().includes(term);
    const matchesCd = (d.cd || 'CD FT').toLowerCase().includes(term);
    return matchesName || matchesMatricula || matchesCd;
  });

  return (
    <div className="space-y-6">
      
      {/* Formulário de Cadastro / Edição */}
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
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {editingDriverId ? 'Editar Motorista' : 'Cadastrar Novo Motorista'}
                </h2>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 ${
                  isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-[#14261d] text-[#bbf426] border-[#224032]'
                }`}>
                  <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-[#bbf426]" />
                  Conformidade LGPD
                </span>
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Gestão da equipe por CD de Atendimento, Matrícula Funcional e categorias autorizadas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSaveDistributionCenters && (
              <button
                type="button"
                onClick={() => setIsDcModalOpen(true)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300' : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-200 border-[#21372b]'
                }`}
                title="Cadastrar e gerenciar Centros de Distribuição"
              >
                <Building2 className="w-3.5 h-3.5 text-[#bbf426]" />
                <span>Gerenciar CDs</span>
              </button>
            )}

            {editingDriverId && (
              <button
                type="button"
                onClick={resetForm}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  isLight ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-[#121f18] text-slate-300 hover:bg-[#1a2d24]'
                }`}
              >
                Cancelar Edição
              </button>
            )}
          </div>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            
            {/* Nome */}
            <div className="md:col-span-6">
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}>
                Nome Completo *
              </label>
              <input
                type="text"
                placeholder="Ex: Carlos Eduardo Silva"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            {/* Matrícula Funcional (Substituição de CPF por LGPD) */}
            <div className="md:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className={`block text-xs font-bold uppercase tracking-wider ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  Nº de Matrícula *
                </label>
                <span className="text-[10px] text-slate-400 font-medium">LGPD</span>
              </div>
              <input
                type="text"
                placeholder="Ex: MB-10492"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value.toUpperCase())}
                className={`w-full rounded-xl px-3.5 py-2 text-xs font-mono uppercase focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            {/* CD de Atendimento */}
            <div className="md:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className={`block text-xs font-bold uppercase tracking-wider ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}>
                  CD de Atendimento *
                </label>
                <button
                  type="button"
                  onClick={() => setIsDcModalOpen(true)}
                  className="text-[10px] text-[#bbf426] hover:underline font-bold flex items-center gap-0.5"
                >
                  <Plus className="w-2.5 h-2.5" /> Novo CD
                </button>
              </div>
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
                  <option value="CD FT">CD FT - Franco da Rocha</option>
                ) : (
                  safeDcs.filter(d => d.active || d.code === cd).map(d => (
                    <option key={d.id} value={d.code}>
                      {d.code} - {d.name} {!d.active ? '(Inativo)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Categorias de Veículo */}
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <label className={`block text-xs font-bold uppercase tracking-wider ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}>
                Categorias Habilitadas / Veículos Autorizados *
              </label>

              <button
                type="button"
                onClick={() => setIsCategoriesModalOpen(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  isLight 
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300' 
                    : 'bg-[#14261e] hover:bg-[#1b3429] text-[#bbf426] border-[#224032]'
                }`}
                title="Configurar, criar novas categorias ou habilitar/desabilitar categorias existentes"
              >
                <Tag className="w-3.5 h-3.5 text-[#bbf426]" />
                <span>Gerenciar Categorias</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                  isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-[#1e3d2f] text-[#bbf426]'
                }`}>
                  {safeCategoryConfigs.filter(c => c.active).length} ativas
                </span>
              </button>
            </div>

            {/* Chips de Categorias Selecionáveis */}
            <div className="flex flex-wrap gap-2">
              {safeCategoryConfigs.filter(cat => cat.active || categories.includes(cat.id)).map(cat => {
                const isChecked = categories.includes(cat.id);
                const isInactive = !cat.active;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border cursor-pointer ${
                      isChecked
                        ? 'bg-[#bbf426] text-black border-[#bbf426] shadow-sm'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          : 'bg-[#060c0a] text-slate-400 border-[#1d3027] hover:border-slate-600'
                    }`}
                    title={cat.description || cat.name}
                  >
                    {isChecked ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{cat.name}</span>
                    {isInactive && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-amber-200 text-amber-900 dark:bg-amber-900/80 dark:text-amber-200 font-semibold">
                        Inativo
                      </span>
                    )}
                  </button>
                );
              })}

              {safeCategoryConfigs.filter(c => c.active).length === 0 && (
                <div className={`p-3 rounded-xl border text-xs flex items-center justify-between w-full ${
                  isLight ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-amber-950/30 border-amber-800/50 text-amber-300'
                }`}>
                  <span>Nenhuma categoria está habilitada atualmente.</span>
                  <button
                    type="button"
                    onClick={() => setIsCategoriesModalOpen(true)}
                    className="font-bold underline ml-2"
                  >
                    Habilitar categorias agora
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Restrições Operacionais Pré-definidas */}
          <div>
            <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${
              isLight ? 'text-slate-700' : 'text-slate-300'
            }`}>
              Restrições Operacionais (Alertas Automáticos na Escala)
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_RESTRICTIONS.map(r => {
                const isSelected = restrictions.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRestriction(r)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
                      isSelected
                        ? (isLight ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold' : 'bg-amber-950/60 border-amber-800 text-amber-300 font-bold')
                        : (isLight ? 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200' : 'bg-[#060c0a] border-[#1d3027] text-slate-400 hover:border-slate-600')
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {r}
                  </button>
                );
              })}
            </div>

            {/* Restrição Personalizada */}
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                placeholder="Outra restrição específica (ex: Atestado médico até dia 15/08)..."
                value={customRestriction}
                onChange={(e) => setCustomRestriction(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomRestriction(); }}}
                className={`flex-1 rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-500'
                }`}
              />
              <button
                type="button"
                onClick={handleAddCustomRestriction}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border cursor-pointer ${
                  isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-200 border-[#21372b]'
                }`}
              >
                Adicionar
              </button>
            </div>
          </div>

          {/* Telefone e Status Ativo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1 ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}>
                Telefone de Contato
              </label>
              <input
                type="text"
                placeholder="(11) 98765-4321"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-[#bbf426] outline-none ${
                  isLight 
                    ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                    : 'bg-[#060c0a] border border-[#1d3027] text-white placeholder-slate-500'
                }`}
              />
            </div>

            <div className="flex items-center gap-3 pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded bg-[#060c0a] border-[#1d3027] text-[#bbf426] focus:ring-0 w-4 h-4"
                />
                <span className={isLight ? 'text-slate-800' : 'text-slate-200'}>Motorista Ativo na Escala Operacional</span>
              </label>
            </div>
          </div>

          <div className={`pt-3 border-t flex justify-end gap-2.5 ${
            isLight ? 'border-slate-200' : 'border-[#17251e]'
          }`}>
            {editingDriverId && (
              <button
                type="button"
                onClick={resetForm}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-300 border-[#21372b]'
                }`}
              >
                Cancelar
              </button>
            )}

            <button
              type="submit"
              className="px-6 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-md shadow-[#bbf426]/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingDriverId ? 'Salvar Alterações' : 'Cadastrar Motorista'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Lista de Motoristas */}
      <div className={`rounded-2xl border shadow-xl overflow-hidden transition-colors ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
      }`}>
        <div className={`p-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-2">
            <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-white'}`}>
              Quadro de Condutores ({filteredDrivers.length})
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

            {/* Busca por texto */}
            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nome, matrícula ou CD..."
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
          {filteredDrivers.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="text-sm font-semibold">Nenhum motorista encontrado.</p>
            </div>
          ) : (
            filteredDrivers.map(driver => {
              const displayMatricula = driver.matricula || driver.cpf || 'S/M';
              const driverCd = driver.cd || 'CD FT';

              return (
                <div key={driver.id} className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                  isLight ? 'hover:bg-slate-50' : 'hover:bg-[#101c17]'
                }`}>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {driver.name}
                      </span>
                      <span className={`text-xs font-mono px-2 py-0.5 rounded border flex items-center gap-1 font-bold ${
                        isLight 
                          ? 'bg-slate-100 text-slate-700 border-slate-300' 
                          : 'bg-[#060c0a] text-[#bbf426] border-[#1d3027]'
                      }`}>
                        <IdCard className="w-3 h-3 text-slate-400" />
                        <span>{displayMatricula}</span>
                      </span>

                      {/* Badge CD de Atendimento */}
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border flex items-center gap-1 ${
                        driverCd === 'CD FT'
                          ? (isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-[#14261d] text-[#bbf426] border-[#224032]')
                          : (isLight ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-[#132338] text-blue-300 border-[#1f385c]')
                      }`}>
                        <Building2 className="w-3 h-3" />
                        <span>{driverCd}</span>
                      </span>

                      {!driver.active && (
                        <span className="text-[9px] font-bold bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800 px-1.5 py-0.2 rounded">
                          Inativo
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {driver.categories.map((c, i) => {
                        const catConfig = categoryMap.get(c);
                        const displayName = catConfig ? catConfig.name : c;
                        const isInactive = catConfig && !catConfig.active;

                        return (
                          <span key={i} className={`text-[10px] font-bold px-2 py-0.5 rounded border flex items-center gap-1 ${
                            isInactive
                              ? (isLight ? 'bg-slate-100 text-slate-500 border-slate-300' : 'bg-slate-900 text-slate-400 border-slate-700')
                              : (isLight 
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                                  : 'bg-[#14261d] text-[#bbf426] border-[#213f30]')
                          }`}>
                            <span>{displayName}</span>
                            {isInactive && (
                              <span className="text-[8px] opacity-75 font-normal">(Inativo)</span>
                            )}
                          </span>
                        );
                      })}

                      {driver.operationalRestrictions.map((r, i) => (
                        <span key={i} className={`text-[10px] px-2 py-0.5 rounded border font-medium ${
                          isLight 
                            ? 'bg-amber-50 text-amber-800 border-amber-200' 
                            : 'bg-amber-950/40 text-amber-300 border-amber-800/60'
                        }`}>
                          {r}
                        </span>
                      ))}
                    </div>

                    {driver.phone && (
                      <div className={`text-[11px] flex items-center gap-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        <Phone className="w-3 h-3" />
                        <span>{driver.phone}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => handleStartEdit(driver)}
                      className={`p-2 rounded-xl text-xs font-bold border flex items-center gap-1 transition-colors cursor-pointer ${
                        isLight 
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                          : 'bg-[#121f18] hover:bg-[#1a2d24] text-slate-300 border-[#21372b]'
                      }`}
                      title="Editar motorista"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`Deseja remover o cadastro do motorista ${driver.name}?`)) {
                          onDeleteDriver(driver.id);
                        }
                      }}
                      className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isLight 
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' 
                          : 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 border-rose-800/60'
                      }`}
                      title="Excluir motorista"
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

      {/* Modal de Gerenciamento de Categorias */}
      <CategoriesManagerModal
        isOpen={isCategoriesModalOpen}
        onClose={() => setIsCategoriesModalOpen(false)}
        categories={categoryConfigs}
        drivers={drivers}
        onSaveCategories={onSaveCategoryConfigs}
      />

      {/* Modal de Gerenciamento de Centros de Distribuição (Multi-CD) */}
      {onSaveDistributionCenters && (
        <DistributionCentersModal
          isOpen={isDcModalOpen}
          onClose={() => setIsDcModalOpen(false)}
          distributionCenters={safeDcs}
          drivers={drivers}
          onSaveDistributionCenters={onSaveDistributionCenters}
        />
      )}

    </div>
  );
};

