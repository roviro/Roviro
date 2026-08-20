import React, { useState, useMemo } from 'react';
import { 
  Palette, 
  RotateCcw, 
  Info, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  Power, 
  PowerOff,
  Briefcase,
  Coffee,
  FileText,
  Sliders,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { StatusConfig } from '../types';
import { INITIAL_STATUS_CONFIGS } from '../utils/storage';
import { useTheme } from '../context/ThemeContext';

interface StatusColorsManagerProps {
  statusConfigs: StatusConfig[];
  onUpdateStatusConfig: (configs: StatusConfig[]) => void;
}

// Paletas pré-definidas harmoniosas para seleção rápida
const PRESET_PALETTES = [
  { name: 'Verde Floresta', bg: '#14532d', text: '#bbf7d0' },
  { name: 'Esmeralda', bg: '#047857', text: '#a7f3d0' },
  { name: 'Azul CD Base', bg: '#1e3a8a', text: '#bfdbfe' },
  { name: 'Ciano Expresso', bg: '#0e7490', text: '#cffafe' },
  { name: 'Teal Retorno', bg: '#115e59', text: '#99f6e4' },
  { name: 'Ouro Férias', bg: '#713f12', text: '#fef08a' },
  { name: 'Âmbar Alerta', bg: '#78350f', text: '#fde68a' },
  { name: 'Vinho Exame', bg: '#991b1b', text: '#fee2e2' },
  { name: 'Vermelho INSS', bg: '#7f1d1d', text: '#fecaca' },
  { name: 'Roxo Inspeção', bg: '#581c87', text: '#f3e8ff' },
  { name: 'Índigo Pernoite', bg: '#312e81', text: '#c7d2fe' },
  { name: 'Ardósia Folga', bg: '#334155', text: '#f1f5f9' },
  { name: 'Grafite Noturno', bg: '#1e293b', text: '#cbd5e1' }
];

export const StatusColorsManager: React.FC<StatusColorsManagerProps> = ({
  statusConfigs,
  onUpdateStatusConfig
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const safeConfigs: StatusConfig[] = useMemo(() => {
    return Array.isArray(statusConfigs) ? statusConfigs : [];
  }, [statusConfigs]);

  // Filtros e Busca
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [natureFilter, setNatureFilter] = useState<'ALL' | 'WORK' | 'REST' | 'NEUTRAL'>('ALL');

  // Estado do Modal de Cadastro / Edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null); // null = cadastrando novo

  // Campos do formulário
  const [formKey, setFormKey] = useState('');
  const [formLabel, setFormLabel] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formBg, setFormBg] = useState('#14532d');
  const [formText, setFormText] = useState('#bbf7d0');
  const [formNature, setFormNature] = useState<'WORK' | 'REST' | 'NEUTRAL'>('WORK');
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Filtragem da lista
  const filteredConfigs = useMemo(() => {
    return safeConfigs.filter(cfg => {
      const activeState = cfg.active !== false;
      
      // Filtro de Ativo / Desabilitado
      if (statusFilter === 'ACTIVE' && !activeState) return false;
      if (statusFilter === 'INACTIVE' && activeState) return false;

      // Filtro de Natureza Operacional
      if (natureFilter === 'WORK' && !cfg.isWork) return false;
      if (natureFilter === 'REST' && !cfg.isRest) return false;
      if (natureFilter === 'NEUTRAL' && (cfg.isWork || cfg.isRest)) return false;

      // Filtro de Busca por texto
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesKey = cfg.key.toLowerCase().includes(q);
        const matchesLabel = cfg.label.toLowerCase().includes(q);
        const matchesDesc = (cfg.description || '').toLowerCase().includes(q);
        return matchesKey || matchesLabel || matchesDesc;
      }

      return true;
    });
  }, [safeConfigs, searchTerm, statusFilter, natureFilter]);

  // Contadores estatísticos
  const stats = useMemo(() => {
    const total = safeConfigs.length;
    const active = safeConfigs.filter(c => c.active !== false).length;
    const inactive = total - active;
    const work = safeConfigs.filter(c => c.isWork).length;
    const rest = safeConfigs.filter(c => c.isRest).length;
    return { total, active, inactive, work, rest };
  }, [safeConfigs]);

  // Ação de Toggle Rápido (Habilitar / Desabilitar)
  const handleToggleActive = (key: string) => {
    const updated = safeConfigs.map(s => {
      if (s.key === key) {
        return { ...s, active: s.active === false ? true : false };
      }
      return s;
    });
    onUpdateStatusConfig(updated);
  };

  // Alteração direta de cor nos cards
  const handleColorChange = (key: string, field: 'bg' | 'text', val: string) => {
    const updated = safeConfigs.map(s => {
      if (s.key === key) {
        return { ...s, [field]: val };
      }
      return s;
    });
    onUpdateStatusConfig(updated);
  };

  // Abrir modal para novo cadastro
  const handleOpenCreateModal = () => {
    setEditingKey(null);
    setFormKey('');
    setFormLabel('');
    setFormDescription('');
    setFormBg('#14532d');
    setFormText('#bbf7d0');
    setFormNature('WORK');
    setFormActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Abrir modal para edição
  const handleOpenEditModal = (status: StatusConfig) => {
    setEditingKey(status.key);
    setFormKey(status.key);
    setFormLabel(status.label);
    setFormDescription(status.description || '');
    setFormBg(status.bg);
    setFormText(status.text);
    if (status.isWork) {
      setFormNature('WORK');
    } else if (status.isRest) {
      setFormNature('REST');
    } else {
      setFormNature('NEUTRAL');
    }
    setFormActive(status.active !== false);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Salvar formulário (criar ou editar)
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanKey = formKey.trim().toUpperCase();
    const cleanLabel = formLabel.trim();

    if (!cleanKey) {
      setFormError('A sigla / identificador do status é obrigatória.');
      return;
    }

    if (!cleanLabel) {
      setFormError('O nome / rótulo de exibição é obrigatório.');
      return;
    }

    // Se estiver cadastrando novo, verifica duplicidade de chave
    if (!editingKey) {
      const exists = safeConfigs.some(s => s.key.toUpperCase() === cleanKey);
      if (exists) {
        setFormError(`Já existe um status com a sigla "${cleanKey}". Escolha outra sigla.`);
        return;
      }
    }

    const isWork = formNature === 'WORK';
    const isRest = formNature === 'REST';

    const newConfig: StatusConfig = {
      key: cleanKey,
      label: cleanLabel,
      description: formDescription.trim() || cleanLabel,
      bg: formBg,
      text: formText,
      isWork,
      isRest,
      active: formActive,
      isSystem: editingKey ? safeConfigs.find(s => s.key === editingKey)?.isSystem : false,
      createdAt: editingKey ? safeConfigs.find(s => s.key === editingKey)?.createdAt : new Date().toISOString()
    };

    let updated: StatusConfig[];
    if (editingKey) {
      // Se a chave mudou no modo de edição
      updated = safeConfigs.map(s => (s.key === editingKey ? newConfig : s));
    } else {
      updated = [...safeConfigs, newConfig];
    }

    onUpdateStatusConfig(updated);
    setIsModalOpen(false);
  };

  // Excluir status
  const handleDeleteStatus = (key: string) => {
    const target = safeConfigs.find(s => s.key === key);
    if (!target) return;

    if (target.isSystem) {
      if (confirm(`"${target.label}" é um status padrão do sistema. Em vez de excluir, recomendamos desabilitá-lo. Deseja desabilitá-lo agora?`)) {
        handleToggleActive(key);
      }
      return;
    }

    if (confirm(`Tem certeza que deseja excluir permanentemente o status "${target.label}" (${target.key})?`)) {
      const updated = safeConfigs.filter(s => s.key !== key);
      onUpdateStatusConfig(updated);
    }
  };

  // Restaurar padrões
  const handleResetDefaults = () => {
    if (confirm('Deseja restaurar as cores e a lista padrão de fábrica de todos os status? Suas customizações serão substituídas pelas configurações padrão.')) {
      onUpdateStatusConfig(INITIAL_STATUS_CONFIGS);
    }
  };

  return (
    <div className={`rounded-2xl p-4 sm:p-6 border shadow-xl space-y-6 transition-colors ${
      isLight 
        ? 'bg-white border-slate-200 shadow-slate-100' 
        : 'bg-[#0b1411] border-[#17251e]'
    }`}>
      
      {/* Cabeçalho com Título, Estatísticas e Ações Principais */}
      <div className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b ${
        isLight ? 'border-slate-200' : 'border-[#17251e]'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold border shadow-sm shrink-0 ${
            isLight 
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
              : 'bg-[#172c21] text-[#bbf426] border-[#274b37]'
          }`}>
            <Palette className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-base sm:text-lg font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Cadastro & Gestão de Status Operacionais
              </h2>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                isLight ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-[#13221b] text-[#bbf426] border-[#223f30]'
              }`}>
                {stats.total} cadastrados
              </span>
            </div>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Cadastre novos status, habilite ou desabilite tipos de atividade e personalize as cores de visualização na grade semanal.
            </p>
          </div>
        </div>

        {/* Botões de Ação do Topo */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            onClick={handleResetDefaults}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm ${
              isLight 
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' 
                : 'bg-[#122019] hover:bg-[#1a2d24] text-slate-200 border-[#21382b]'
            }`}
            title="Restaura os status e cores de fábrica"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrões</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a6db20] text-black flex items-center gap-1.5 shadow-md shadow-[#bbf426]/20 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Cadastrar Novo Status</span>
          </button>
        </div>
      </div>

      {/* Cards de Resumo Rápido */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0c] border-[#162920]'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Habilitados
              </span>
              <span className={`text-sm font-black font-mono ${isLight ? 'text-emerald-700' : 'text-[#bbf426]'}`}>
                {stats.active} ativos
              </span>
            </div>
          </div>
          <Power className="w-4 h-4 text-emerald-500 opacity-60" />
        </div>

        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0c] border-[#162920]'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-400 opacity-60" />
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Desabilitados
              </span>
              <span className={`text-sm font-black font-mono ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                {stats.inactive} inativos
              </span>
            </div>
          </div>
          <PowerOff className="w-4 h-4 text-slate-400 opacity-60" />
        </div>

        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0c] border-[#162920]'
        }`}>
          <div className="flex items-center gap-2.5">
            <Briefcase className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Jornada Ativa
              </span>
              <span className={`text-sm font-black font-mono ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                {stats.work} tipos
              </span>
            </div>
          </div>
        </div>

        <div className={`p-3 rounded-xl border flex items-center justify-between ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070e0c] border-[#162920]'
        }`}>
          <div className="flex items-center gap-2.5">
            <Coffee className={`w-3.5 h-3.5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
            <div>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Descanso / DSR
              </span>
              <span className={`text-sm font-black font-mono ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                {stats.rest} tipos
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className={`p-3 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
      }`}>
        
        {/* Campo de Busca */}
        <div className="relative flex-1 max-w-md">
          <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
          <input
            type="text"
            placeholder="Buscar por sigla, nome ou descrição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-9 pr-3 py-1.5 rounded-lg text-xs outline-none focus:ring-2 focus:ring-[#bbf426] ${
              isLight 
                ? 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400' 
                : 'bg-[#0b1411] border border-[#1b3127] text-white placeholder-slate-500'
            }`}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filtros de Estado e Natureza */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Filtro de Habilitação */}
          <div className={`flex items-center rounded-lg p-0.5 border ${
            isLight ? 'bg-slate-200/70 border-slate-300' : 'bg-[#0e1b15] border-[#1c3527]'
          }`}>
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? (isLight ? 'bg-white text-slate-900 shadow-sm' : 'bg-[#bbf426] text-black font-extrabold')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white')
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                statusFilter === 'ACTIVE'
                  ? (isLight ? 'bg-white text-emerald-800 shadow-sm font-extrabold' : 'bg-[#bbf426] text-black font-extrabold')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white')
              }`}
            >
              Habilitados
            </button>
            <button
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                statusFilter === 'INACTIVE'
                  ? (isLight ? 'bg-white text-slate-900 shadow-sm font-extrabold' : 'bg-[#bbf426] text-black font-extrabold')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white')
              }`}
            >
              Desabilitados
            </button>
          </div>

          {/* Filtro de Natureza */}
          <select
            value={natureFilter}
            onChange={(e) => setNatureFilter(e.target.value as any)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold outline-none focus:ring-1 focus:ring-[#bbf426] cursor-pointer ${
              isLight 
                ? 'bg-white border border-slate-200 text-slate-700' 
                : 'bg-[#0b1411] border border-[#1b3127] text-slate-200'
            }`}
          >
            <option value="ALL">Todas as Naturezas</option>
            <option value="WORK">Jornada de Trabalho (Trabalho)</option>
            <option value="REST">Descanso Regulamentar (DSR / Folga)</option>
            <option value="NEUTRAL">Administrativo / Neutro</option>
          </select>
        </div>

      </div>

      {/* Grid de Cards de Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredConfigs.length === 0 ? (
          <div className="col-span-full py-12 text-center space-y-3">
            <Info className="w-8 h-8 mx-auto text-slate-400 opacity-60" />
            <p className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              Nenhum status encontrado para os filtros selecionados.
            </p>
            <button
              onClick={() => { setSearchTerm(''); setStatusFilter('ALL'); setNatureFilter('ALL'); }}
              className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
            >
              Limpar filtros de busca
            </button>
          </div>
        ) : (
          filteredConfigs.map((status) => {
            const isActive = status.active !== false;

            return (
              <div 
                key={status.key}
                className={`rounded-2xl p-4 border space-y-3.5 transition-all relative group ${
                  !isActive ? 'opacity-70 border-dashed' : ''
                } ${
                  isLight 
                    ? 'bg-slate-50 hover:bg-white border-slate-200 hover:border-emerald-300 hover:shadow-md' 
                    : 'bg-[#060c0a] hover:bg-[#09130f] border-[#17251e] hover:border-[#294c39]'
                }`}
              >
                {/* Linha Superior: Sigla, Rótulo e Switch de Habilitar / Desabilitar */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-black uppercase tracking-tight ${
                        isLight ? 'text-slate-900' : 'text-white'
                      }`}>
                        {status.label}
                      </span>
                      {status.isSystem && (
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                          isLight ? 'bg-slate-200 text-slate-700' : 'bg-[#15271e] text-slate-400'
                        }`}>
                          Sistema
                        </span>
                      )}
                    </div>
                    <p className={`text-xs line-clamp-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {status.description || 'Sem descrição cadastrada.'}
                    </p>
                  </div>

                  {/* Switch / Toggle de Ativação Direta */}
                  <button
                    onClick={() => handleToggleActive(status.key)}
                    className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-[#bbf426] border border-emerald-500/30 hover:bg-emerald-500/25'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700 hover:bg-slate-300'
                    }`}
                    title={isActive ? 'Clique para desabilitar este status' : 'Clique para habilitar este status'}
                  >
                    {isActive ? (
                      <>
                        <Power className="w-3 h-3 text-emerald-500 dark:text-[#bbf426]" />
                        <span>Habilitado</span>
                      </>
                    ) : (
                      <>
                        <PowerOff className="w-3 h-3 text-slate-400" />
                        <span>Desabilitado</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Linha do Meio: Tag de Pré-visualização + Badges de Natureza */}
                <div className="flex items-center justify-between pt-1 border-t border-inherit/40">
                  
                  {/* Badge de Natureza Operacional */}
                  <div className="flex items-center gap-1.5">
                    {status.isWork ? (
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-emerald-950/50 text-emerald-400 border-emerald-800/60'
                      }`}>
                        <Briefcase className="w-2.5 h-2.5" /> Trabalho
                      </span>
                    ) : status.isRest ? (
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        isLight ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-amber-950/50 text-amber-300 border-amber-800/60'
                      }`}>
                        <Coffee className="w-2.5 h-2.5" /> Descanso / DSR
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800/60 text-slate-300 border-slate-700'
                      }`}>
                        <FileText className="w-2.5 h-2.5" /> Neutro
                      </span>
                    )}
                  </div>

                  {/* Pré-visualização fiel na escala */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold text-right hidden sm:inline">Preview:</span>
                    <div 
                      style={{ backgroundColor: status.bg, color: status.text }}
                      className="px-2.5 py-1 rounded-lg text-xs font-black font-mono shadow-sm border border-black/10 flex items-center gap-1"
                    >
                      <span>{status.key}</span>
                    </div>
                  </div>
                </div>

                {/* Seletores Rápidos de Cor (Fundo / Texto) */}
                <div className={`grid grid-cols-2 gap-2 pt-2 border-t ${
                  isLight ? 'border-slate-200' : 'border-[#15271e]'
                }`}>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={status.bg}
                      onChange={(e) => handleColorChange(status.key, 'bg', e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"
                      title="Alterar cor de fundo"
                    />
                    <div className="leading-tight">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Fundo</span>
                      <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        {status.bg}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={status.text}
                      onChange={(e) => handleColorChange(status.key, 'text', e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"
                      title="Alterar cor do texto"
                    />
                    <div className="leading-tight">
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Texto</span>
                      <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        {status.text}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação do Card: Editar / Excluir */}
                <div className={`flex items-center justify-end gap-2 pt-2 border-t ${
                  isLight ? 'border-slate-200' : 'border-[#15271e]'
                }`}>
                  <button
                    onClick={() => handleOpenEditModal(status)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                      isLight 
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' 
                        : 'bg-[#101d17] hover:bg-[#182c23] text-slate-200'
                    }`}
                  >
                    <Edit2 className="w-3 h-3 text-emerald-500" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => handleDeleteStatus(status.key)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isLight 
                        ? 'hover:bg-rose-50 text-slate-400 hover:text-rose-600' 
                        : 'hover:bg-rose-950/40 text-slate-500 hover:text-rose-400'
                    }`}
                    title={status.isSystem ? 'Desabilitar status padrão' : 'Excluir status'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>

      {/* MODAL DE CADASTRO E EDIÇÃO DE STATUS */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className={`w-full max-w-xl rounded-3xl border p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0b1411] border-[#1f382a] text-white'
          }`}>
            
            {/* Cabeçalho do Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-inherit">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#bbf426] text-black flex items-center justify-center font-bold">
                  {editingKey ? <Edit2 className="w-4 h-4 stroke-[2.5]" /> : <Plus className="w-4 h-4 stroke-[3]" />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {editingKey ? `Editar Status: ${editingKey}` : 'Cadastrar Novo Status'}
                  </h3>
                  <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Preencha a sigla, regras operacionais e estilização da atividade.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mensagem de Erro de Validação */}
            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveForm} className="space-y-4">
              
              {/* Chave/Sigla e Rótulo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-80">
                    Sigla / Código (Chave Única) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: MANUTENÇÃO, TREINAMENTO"
                    value={formKey}
                    onChange={(e) => setFormKey(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-mono font-bold uppercase outline-none focus:ring-2 focus:ring-[#bbf426] ${
                      isLight ? 'bg-slate-50 border border-slate-200 text-slate-900' : 'bg-[#060c0a] border border-[#1d3027] text-white'
                    }`}
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Identificador exibido no bloco da grade.</span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-80">
                    Nome / Rótulo de Exibição *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Manutenção Preventiva"
                    value={formLabel}
                    onChange={(e) => setFormLabel(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-[#bbf426] ${
                      isLight ? 'bg-slate-50 border border-slate-200 text-slate-900' : 'bg-[#060c0a] border border-[#1d3027] text-white'
                    }`}
                  />
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1 opacity-80">
                  Descrição Operacional
                </label>
                <input
                  type="text"
                  placeholder="Ex: Acompanhamento de serviços na oficina ou apoio operacional"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#bbf426] ${
                    isLight ? 'bg-slate-50 border border-slate-200 text-slate-900' : 'bg-[#060c0a] border border-[#1d3027] text-white'
                  }`}
                />
              </div>

              {/* Natureza Operacional (Trabalho / Descanso / Neutro) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-2 opacity-80">
                  Natureza Operacional & Regras CLT
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFormNature('WORK')}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all cursor-pointer ${
                      formNature === 'WORK'
                        ? 'ring-2 ring-[#bbf426] bg-emerald-500/10 border-[#bbf426]'
                        : isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100' : 'bg-[#060c0a] border-[#1d3027] hover:bg-[#0c1612]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-[#bbf426]">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>Jornada de Trabalho</span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Conta para limite de 6 dias consecutivos e horas de jornada.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormNature('REST')}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all cursor-pointer ${
                      formNature === 'REST'
                        ? 'ring-2 ring-[#bbf426] bg-amber-500/10 border-[#bbf426]'
                        : isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100' : 'bg-[#060c0a] border-[#1d3027] hover:bg-[#0c1612]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-500">
                      <Coffee className="w-3.5 h-3.5" />
                      <span>Descanso / DSR</span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Folga que zera a contagem de dias trabalhados consecutivos.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormNature('NEUTRAL')}
                    className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all cursor-pointer ${
                      formNature === 'NEUTRAL'
                        ? 'ring-2 ring-[#bbf426] bg-purple-500/10 border-[#bbf426]'
                        : isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100' : 'bg-[#060c0a] border-[#1d3027] hover:bg-[#0c1612]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-400">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Neutro / Outros</span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Licenças, exames ou cursos sem impacto em escala direta.
                    </span>
                  </button>
                </div>
              </div>

              {/* Seção de Cores & Paletas Pré-definidas */}
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#17251e]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-80 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-emerald-500" />
                    Cores & Aparência Visual
                  </span>
                  
                  {/* Pré-visualização em tempo real */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">Pré-visualização:</span>
                    <div
                      style={{ backgroundColor: formBg, color: formText }}
                      className="px-3 py-1 rounded-lg text-xs font-bold font-mono shadow-sm border border-black/10"
                    >
                      {formKey || 'EXEMPLO'}
                    </div>
                  </div>
                </div>

                {/* Seletores manuais de cor */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
                      Cor de Fundo (HEX)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formBg}
                        onChange={(e) => setFormBg(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                      />
                      <input
                        type="text"
                        value={formBg}
                        onChange={(e) => setFormBg(e.target.value)}
                        className={`w-full px-2.5 py-1 rounded-lg text-xs font-mono font-semibold uppercase ${
                          isLight ? 'bg-white border border-slate-200 text-slate-800' : 'bg-[#0b1411] border border-[#1b3127] text-slate-200'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
                      Cor do Texto (HEX)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={formText}
                        onChange={(e) => setFormText(e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                      />
                      <input
                        type="text"
                        value={formText}
                        onChange={(e) => setFormText(e.target.value)}
                        className={`w-full px-2.5 py-1 rounded-lg text-xs font-mono font-semibold uppercase ${
                          isLight ? 'bg-white border border-slate-200 text-slate-800' : 'bg-[#0b1411] border border-[#1b3127] text-slate-200'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Paletas Prontas Sugeridas */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Sugestões de Paletas Harmoniosas:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_PALETTES.map((pal, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => { setFormBg(pal.bg); setFormText(pal.text); }}
                        style={{ backgroundColor: pal.bg, color: pal.text }}
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono transition-transform hover:scale-105 cursor-pointer shadow-xs"
                        title={pal.name}
                      >
                        {pal.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status Habilitado / Ativo */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-inherit">
                <div>
                  <span className="text-xs font-bold block">Habilitar Status para Uso</span>
                  <span className="text-[10px] text-slate-400">
                    Se desmarcado, não aparecerá para novas escalas no modal de lançamento.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormActive(!formActive)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formActive ? 'bg-[#bbf426]' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formActive ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Botões do Rodapé */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-inherit">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-[#101d17] hover:bg-[#182c23] text-slate-300'
                  }`}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a6db20] text-black shadow-md shadow-[#bbf426]/20 transition-all cursor-pointer hover:scale-[1.02]"
                >
                  {editingKey ? 'Atualizar Status' : 'Cadastrar Status'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
