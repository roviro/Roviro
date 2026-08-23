import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  FileUp, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Search, 
  Truck, 
  Clock, 
  Layers, 
  ArrowRight, 
  Sparkles, 
  RefreshCw,
  Eye,
  SlidersHorizontal,
  Package,
  Calendar,
  Building2,
  Users,
  UserCheck,
  ShieldCheck,
  Check,
  Filter
} from 'lucide-react';
import { CatalogRoute, Driver, DriverCategory, CategoryConfig, DailyScheduleEntry, DistributionCenter } from '../types';
import { useTheme } from '../context/ThemeContext';
import { parsePdfRoutesFile, parseEmbarqueDefinitivoText, PdfParsingResult } from '../utils/pdfRouteParser';
import { runSmartAutoAssignment, RouteAssignmentSuggestion, AutoAssignSummary } from '../utils/autoAssignEngine';

interface PdfRouteImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingCatalog: CatalogRoute[];
  categoryConfigs?: CategoryConfig[];
  distributionCenters?: DistributionCenter[];
  selectedCd?: string;
  drivers?: Driver[];
  schedule?: Record<string, DailyScheduleEntry>;
  currentMonday?: Date;
  onImportRoutes: (routes: CatalogRoute[], mode: 'merge' | 'append' | 'replace') => void;
  onApplyScheduleBatch?: (entries: Record<string, DailyScheduleEntry>) => void;
}

export const PdfRouteImportModal: React.FC<PdfRouteImportModalProps> = ({
  isOpen,
  onClose,
  existingCatalog = [],
  categoryConfigs = [],
  distributionCenters = [],
  selectedCd = 'ALL',
  drivers = [],
  schedule = {},
  currentMonday = new Date(),
  onImportRoutes,
  onApplyScheduleBatch
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const targetCd = (selectedCd && selectedCd !== 'ALL') ? selectedCd : 'CD FT';
  
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState<{ current: number; total: number } | null>(null);
  const [parseResult, setParseResult] = useState<PdfParsingResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Abas do Modal: 'catalog' (conferência do catálogo) | 'assignment' (escalação inteligente aos motoristas)
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'assignment'>('catalog');

  // Seleção e Edição durante o Review de Catálogo
  const [selectedRouteCodes, setSelectedRouteCodes] = useState<Set<string>>(new Set());
  const [editedRoutes, setEditedRoutes] = useState<CatalogRoute[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [importMode, setImportMode] = useState<'merge' | 'append' | 'replace'>('merge');
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);

  // Escalação Inteligente aos Motoristas
  const [assignmentSuggestions, setAssignmentSuggestions] = useState<RouteAssignmentSuggestion[]>([]);
  const [applyToScheduleDirectly, setApplyToScheduleDirectly] = useState<boolean>(true);
  const [assignmentDayFilter, setAssignmentDayFilter] = useState<number | 'ALL'>('ALL');

  // Modo alternativo: Colar texto diretamente
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [rawPastedText, setRawPastedText] = useState('');

  const existingCodesSet = useMemo(() => {
    return new Set(existingCatalog.map(r => r.code.toUpperCase()));
  }, [existingCatalog]);

  const safeCategoryConfigs = Array.isArray(categoryConfigs) ? categoryConfigs : [];

  // Recalcula as sugestões de escalação inteligente sempre que as rotas editadas mudarem
  const recalculateAssignments = (routesToAssign: CatalogRoute[]) => {
    const safeRoutes = Array.isArray(routesToAssign) ? routesToAssign : [];
    const safeDrivers = Array.isArray(drivers) ? drivers : [];
    if (safeRoutes.length === 0 || safeDrivers.length === 0) return;
    const result = runSmartAutoAssignment(
      safeRoutes,
      safeDrivers,
      schedule || {},
      currentMonday || new Date(),
      safeCategoryConfigs
    );
    setAssignmentSuggestions(result.suggestions);
  };

  const handleManualDriverChange = (routeCode: string, driverId: string) => {
    setAssignmentSuggestions(prev => prev.map(s => {
      if (s.route.code === routeCode) {
        if (!driverId) {
          return { ...s, assignedDriver: null, status: 'UNASSIGNED', isSelected: false };
        }
        const targetDriver = drivers.find(d => d.id === driverId) || null;
        const candidate = s.candidateDrivers.find(c => c.driver.id === driverId);
        return {
          ...s,
          assignedDriver: targetDriver,
          status: candidate && candidate.isEligible ? 'OPTIMAL' : 'WARNING',
          notes: candidate ? candidate.reasons.join(' • ') : 'Alteração manual',
          isSelected: Boolean(targetDriver)
        };
      }
      return s;
    }));
  };

  const handleToggleAssignmentSelect = (routeCode: string) => {
    setAssignmentSuggestions(prev => prev.map(s => {
      if (s.route.code === routeCode) {
        return { ...s, isSelected: !s.isSelected };
      }
      return s;
    }));
  };

  const handleToggleAllAssignments = () => {
    const allSelected = assignmentSuggestions.every(s => s.isSelected);
    setAssignmentSuggestions(prev => prev.map(s => ({
      ...s,
      isSelected: !allSelected && Boolean(s.assignedDriver)
    })));
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setErrorMessage(null);
    setIsLoading(true);
    setLoadingProgress({ current: 0, total: 1 });

    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const result = await parsePdfRoutesFile(file, (current, total) => {
          setLoadingProgress({ current, total });
        });

        if (!result.success || result.routes.length === 0) {
          throw new Error('Nenhuma rota foi identificada no arquivo PDF. Verifique se o documento segue o padrão "Embarque Definitivo - McDonald\'s / Martin-Brower".');
        }

        setParseResult(result);
        setEditedRoutes(result.routes);
        setSelectedRouteCodes(new Set(result.routes.map(r => r.code)));
        recalculateAssignments(result.routes);
      } else if (file.name.toLowerCase().endsWith('.txt')) {
        const text = await file.text();
        const result = parseEmbarqueDefinitivoText(text, 1);
        if (!result.success || result.routes.length === 0) {
          throw new Error('Nenhuma rota encontrada no arquivo de texto.');
        }
        setParseResult(result);
        setEditedRoutes(result.routes);
        setSelectedRouteCodes(new Set(result.routes.map(r => r.code)));
        recalculateAssignments(result.routes);
      } else {
        throw new Error('Por favor, envie um arquivo no formato PDF (.pdf).');
      }
    } catch (err) {
      console.error('Erro ao processar PDF:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao processar o arquivo PDF.');
    } finally {
      setIsLoading(false);
      setLoadingProgress(null);
    }
  };

  const handleProcessPastedText = () => {
    if (!rawPastedText.trim()) {
      setErrorMessage('Por favor, cole o texto do relatório antes de processar.');
      return;
    }
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const result = parseEmbarqueDefinitivoText(rawPastedText, 1);
      if (!result.success || result.routes.length === 0) {
        throw new Error('Nenhuma rota foi identificada no texto colado. Verifique se copiou as linhas do Embarque Definitivo com os códigos de rota.');
      }
      setParseResult(result);
      setEditedRoutes(result.routes);
      setSelectedRouteCodes(new Set(result.routes.map(r => r.code)));
      recalculateAssignments(result.routes);
      setShowPasteArea(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao processar o texto.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedRouteCodes.size === filteredRoutes.length) {
      const newSet = new Set(selectedRouteCodes);
      filteredRoutes.forEach(r => newSet.delete(r.code));
      setSelectedRouteCodes(newSet);
    } else {
      const newSet = new Set(selectedRouteCodes);
      filteredRoutes.forEach(r => newSet.add(r.code));
      setSelectedRouteCodes(newSet);
    }
  };

  const handleToggleRoute = (code: string) => {
    const newSet = new Set(selectedRouteCodes);
    if (newSet.has(code)) {
      newSet.delete(code);
    } else {
      newSet.add(code);
    }
    setSelectedRouteCodes(newSet);
  };

  const handleRouteChange = (routeId: string, field: keyof CatalogRoute, value: any) => {
    setEditedRoutes(prev => {
      const updated = prev.map(r => {
        if (r.id === routeId) {
          return { ...r, [field]: value };
        }
        return r;
      });
      recalculateAssignments(updated);
      return updated;
    });
  };

  const handleConfirmImport = () => {
    const routesToImport = editedRoutes.filter(r => selectedRouteCodes.has(r.code));
    if (routesToImport.length === 0) {
      setErrorMessage('Selecione ao menos uma rota para importar.');
      return;
    }

    // 1. Salva no Catálogo de Rotas
    onImportRoutes(routesToImport, importMode);

    // 2. Se a vinculação automática estiver ativada, aplica na escala semanal dos motoristas
    if (applyToScheduleDirectly && onApplyScheduleBatch && assignmentSuggestions.length > 0) {
      const batchEntries: Record<string, DailyScheduleEntry> = {};
      
      assignmentSuggestions
        .filter(s => s.isSelected && s.assignedDriver)
        .forEach(s => {
          const driver = s.assignedDriver!;
          const key = `${s.targetDateKey}_${driver.id}`;
          batchEntries[key] = {
            id: key,
            driverId: driver.id,
            date: s.targetDateKey,
            status: 'ROTA',
            routeCode: s.route.code,
            startTime: s.route.defaultStartTime || '06:00',
            expectedReturnTime: s.route.defaultReturnTime || '14:30',
            observations: s.route.deliveries && s.route.deliveries.length > 0
              ? `Lojas: ${s.route.deliveries.map(d => d.storeCode).join(' ➔ ')} (${s.route.totalBoxes || 0} cxs, ${s.route.totalVolumeM3 || 0}m³)`
              : (s.route.description || ''),
            updatedAt: new Date().toISOString()
          };
        });

      if (Object.keys(batchEntries).length > 0) {
        onApplyScheduleBatch(batchEntries);
      }
    }

    onClose();
  };

  const filteredRoutes = useMemo(() => {
    return editedRoutes.filter(r => {
      const term = searchTerm.toLowerCase();
      const matchesSearch = !term || 
        r.code.toLowerCase().includes(term) || 
        r.description.toLowerCase().includes(term) ||
        (r.rawVehicleType && r.rawVehicleType.toLowerCase().includes(term));
      
      const matchesCategory = selectedCategoryFilter === 'ALL' || r.vehicleCategory === selectedCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [editedRoutes, searchTerm, selectedCategoryFilter]);

  // Estatísticas das rotas selecionadas
  const selectedStats = useMemo(() => {
    const selected = editedRoutes.filter(r => selectedRouteCodes.has(r.code));
    const totalBoxes = selected.reduce((acc, r) => acc + (r.totalBoxes || 0), 0);
    const totalVolume = Math.round(selected.reduce((acc, r) => acc + (r.totalVolumeM3 || 0), 0) * 10) / 10;
    const totalWeight = selected.reduce((acc, r) => acc + (r.totalWeightKg || 0), 0);
    const newRoutesCount = selected.filter(r => !existingCodesSet.has(r.code)).length;
    const updateRoutesCount = selected.filter(r => existingCodesSet.has(r.code)).length;

    return {
      count: selected.length,
      totalBoxes,
      totalVolume,
      totalWeight,
      newRoutesCount,
      updateRoutesCount
    };
  }, [editedRoutes, selectedRouteCodes, existingCodesSet]);

  // Estatísticas da Escalação Inteligente
  const assignmentStats = useMemo(() => {
    const total = assignmentSuggestions.length;
    const assigned = assignmentSuggestions.filter(s => s.assignedDriver && s.isSelected).length;
    const optimal = assignmentSuggestions.filter(s => s.status === 'OPTIMAL' && s.isSelected).length;
    const warning = assignmentSuggestions.filter(s => s.status === 'WARNING' && s.isSelected).length;
    const unassigned = total - assigned;
    const uniqueDrivers = new Set(
      assignmentSuggestions.filter(s => s.assignedDriver && s.isSelected).map(s => s.assignedDriver!.id)
    ).size;

    return { total, assigned, optimal, warning, unassigned, uniqueDrivers };
  }, [assignmentSuggestions]);

  const filteredAssignmentSuggestions = useMemo(() => {
    return assignmentSuggestions.filter(s => {
      const matchesDay = assignmentDayFilter === 'ALL' || s.dayIndex === assignmentDayFilter;
      const matchesSearch = !searchTerm || 
        s.route.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.assignedDriver && s.assignedDriver.name.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesDay && matchesSearch;
    });
  }, [assignmentSuggestions, assignmentDayFilter, searchTerm]);

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex flex-col w-full h-full min-h-screen overflow-hidden animate-fade-in ${
      isLight 
        ? 'bg-slate-100 text-slate-900' 
        : 'bg-[#060d09] text-slate-100'
    }`}>
      {/* Full-Screen Top Header Bar */}
      <div className={`px-6 py-3.5 border-b flex items-center justify-between shrink-0 shadow-sm ${
        isLight ? 'bg-white border-slate-200' : 'bg-[#0b1611] border-[#16291e]'
      }`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
              isLight 
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-700' 
                : 'bg-[#102018] hover:bg-[#162d22] border-[#1e3b2b] text-slate-300 hover:text-white'
            }`}
            title="Voltar para a Escala Semanal"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            <span className="hidden sm:inline">Voltar para a Grade</span>
          </button>

          <div className="h-6 w-px bg-inherit opacity-40 mx-1 hidden sm:block" />

          <div className="w-9 h-9 rounded-xl bg-[#bbf426] text-black flex items-center justify-center font-bold shadow-md shadow-[#bbf426]/20">
            <FileUp className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight">
                Importação de Rotas & Escalação Inteligente
              </h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#bbf426]/20 text-[#bbf426] border border-[#bbf426]/30">
                PDF Embarque Definitivo
              </span>
            </div>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Painel em tela cheia para extração de dados, conferência de itinerários e vinculação automática CLT
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              isLight 
                ? 'hover:bg-slate-100 border-slate-300 text-slate-700' 
                : 'hover:bg-[#162d22] border-[#1e3b2b] text-slate-300 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
            <span className="hidden md:inline">Fechar</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          
          {/* Mensagem de Erro */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setErrorMessage(null)} 
                className="text-rose-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Área de Upload Drag & Drop */}
          {!parseResult && !isLoading && (
            <>
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-10 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-4 ${
                dragActive
                  ? 'border-[#bbf426] bg-[#bbf426]/10 scale-[1.01]'
                  : isLight 
                    ? 'border-slate-300 hover:border-[#bbf426] bg-slate-50/50 hover:bg-slate-50' 
                    : 'border-[#1f3729] hover:border-[#bbf426]/60 bg-[#0d1813] hover:bg-[#102019]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="w-16 h-16 rounded-3xl bg-[#bbf426]/15 text-[#bbf426] flex items-center justify-center border border-[#bbf426]/30 shadow-lg">
                <FileText className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <p className="text-base font-extrabold">
                  Clique para selecionar ou arraste o arquivo PDF aqui
                </p>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Documentos padrão: <strong className="text-slate-200 font-mono">Embarque Definitivo - FT FOODTOWN / McDonald's</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] font-mono text-slate-400">
                <span className="px-2.5 py-1 rounded-lg bg-black/20 border border-white/5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#bbf426]" />
                  Códigos de Rota e Lojas
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-black/20 border border-white/5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#bbf426]" />
                  Tipo de Veículo (Carreta, Truck, VUC)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-black/20 border border-white/5 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#bbf426]" />
                  Horários de Carregamento & Retorno
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-black/20 border border-white/5 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#bbf426]" />
                  Alocação Inteligente aos Motoristas
                </span>
              </div>
            </div>

            {/* Alternativa: Colar Texto do Relatório Diretamente */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowPasteArea(!showPasteArea)}
                className={`text-xs font-semibold underline underline-offset-4 transition-colors cursor-pointer ${
                  isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {showPasteArea ? '▲ Ocultar entrada por texto' : '▼ Ou cole o texto do relatório diretamente aqui'}
              </button>

              {showPasteArea && (
                <div className={`mt-3 p-4 rounded-2xl border text-left space-y-3 animate-fade-in ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0a140f] border-[#182a20]'
                }`}>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300">
                      Cole o conteúdo do Embarque Definitivo (Ctrl+V):
                    </label>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Formato McDonald's / Martin-Brower
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={rawPastedText}
                    onChange={(e) => setRawPastedText(e.target.value)}
                    placeholder="Cole aqui o texto copiado do PDF (ex: NO791M KMs: 120 ... CD: FT FOODTOWN Faturamento: 01/08/26 ...)"
                    className={`w-full rounded-xl p-3 text-xs font-mono outline-none ${
                      isLight 
                        ? 'bg-slate-50 border border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#bbf426]' 
                        : 'bg-[#060d09] border border-[#1d3527] text-slate-100 focus:ring-2 focus:ring-[#bbf426]'
                    }`}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRawPastedText('')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        isLight ? 'border-slate-300 text-slate-600' : 'border-[#1d3527] text-slate-400'
                      }`}
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={handleProcessPastedText}
                      className="px-4 py-1.5 rounded-xl text-xs font-black bg-[#bbf426] text-black hover:bg-[#a4db1f] transition-colors shadow-md shadow-[#bbf426]/20 cursor-pointer"
                    >
                      Processar Texto Colado
                    </button>
                  </div>
                </div>
              )}
            </div>
            </>
          )}

          {/* Loading do Processamento */}
          {isLoading && (
            <div className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#bbf426]/20 text-[#bbf426] border border-[#bbf426]/40 flex items-center justify-center mx-auto animate-spin">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-200">
                  Lendo e interpretando o relatório PDF...
                </p>
                {loadingProgress && loadingProgress.total > 0 && (
                  <p className="text-xs font-mono text-slate-400">
                    Processando página {loadingProgress.current} de {loadingProgress.total}...
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Resultado do Parse & Configuração de Importação */}
          {parseResult && !isLoading && (
            <div className="space-y-6">
              
              {/* Barra de Metadados do Arquivo + Alternância de Abas */}
              <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f1d16] border-[#182a20]'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        {parseResult.routes.length} Rotas Extraídas do PDF
                      </span>
                      {parseResult.metadata?.billingDate && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/30 border border-white/10 text-slate-300">
                          Data: {parseResult.metadata.billingDate}
                        </span>
                      )}
                      {parseResult.metadata?.distributionCenter && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          {parseResult.metadata.distributionCenter}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Total: {parseResult.metadata?.totalBoxes || selectedStats.totalBoxes} caixas • {parseResult.metadata?.totalVolumeM3 || selectedStats.totalVolume} m³ • {parseResult.metadata?.totalWeightKg || selectedStats.totalWeight} kg
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setParseResult(null);
                      setEditedRoutes([]);
                      setAssignmentSuggestions([]);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      isLight ? 'hover:bg-slate-200 border-slate-300 text-slate-700' : 'hover:bg-[#182a20] border-[#20372a] text-slate-300'
                    }`}
                  >
                    Trocar Arquivo
                  </button>
                </div>
              </div>

              {/* SELETOR DE ABAS PRINCIPAL DO MODAL */}
              <div className="flex items-center gap-2 border-b border-inherit pb-2">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('catalog')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeSubTab === 'catalog'
                      ? 'bg-[#bbf426] text-black shadow-md shadow-[#bbf426]/20'
                      : isLight
                        ? 'text-slate-600 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-[#15261d] hover:text-white'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>1. Catálogo & Paradas ({selectedStats.count})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('assignment');
                    if (assignmentSuggestions.length === 0) {
                      recalculateAssignments(editedRoutes);
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    activeSubTab === 'assignment'
                      ? 'bg-[#bbf426] text-black shadow-md shadow-[#bbf426]/20'
                      : isLight
                        ? 'text-slate-600 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-[#15261d] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>2. Escalação Inteligente aos Motoristas</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/40">
                    CLT & Perfil
                  </span>
                </button>
              </div>

              {/* ABA 1: CATÁLOGO DE ROTAS & PARADAS */}
              {activeSubTab === 'catalog' && (
                <div className="space-y-4">
                  {/* Barra de Filtros e Busca */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <div className="relative flex-1 sm:w-64">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Buscar código, descrição ou veículo..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className={`w-full pl-9 pr-3 py-1.5 rounded-xl text-xs outline-none ${
                            isLight 
                              ? 'bg-slate-100 border border-slate-200 text-slate-900 focus:ring-2 focus:ring-[#bbf426]' 
                              : 'bg-[#0f1d16] border border-[#182a20] text-slate-200 focus:ring-2 focus:ring-[#bbf426]'
                          }`}
                        />
                      </div>

                      <select
                        value={selectedCategoryFilter}
                        onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                        className={`rounded-xl px-3 py-1.5 text-xs outline-none ${
                          isLight 
                            ? 'bg-slate-100 border border-slate-200 text-slate-900' 
                            : 'bg-[#0f1d16] border border-[#182a20] text-slate-200'
                        }`}
                      >
                        <option value="ALL">Todas as Categorias</option>
                        {safeCategoryConfigs.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleSelectAll}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300' : 'bg-[#15261d] hover:bg-[#1a3226] border-[#224430]'
                        }`}
                      >
                        {selectedRouteCodes.size === filteredRoutes.length ? 'Desmarcar Todos' : 'Marcar Todos'}
                      </button>
                    </div>
                  </div>

                  {/* Tabela de Conferência das Rotas */}
                  <div className={`rounded-2xl border overflow-hidden shadow-sm ${
                    isLight ? 'bg-white border-slate-200' : 'bg-[#0b1410] border-[#182a20]'
                  }`}>
                    <div className="overflow-x-auto max-h-[calc(100vh-360px)] min-h-[350px]">
                      <table className="w-full text-left text-xs border-collapse font-mono">
                        <thead className={`sticky top-0 z-10 text-[11px] font-black uppercase tracking-wider ${
                          isLight ? 'bg-slate-100 text-slate-700' : 'bg-[#112018] text-slate-300'
                        }`}>
                          <tr>
                            <th className="p-3 w-10 text-center">
                              <input
                                type="checkbox"
                                checked={filteredRoutes.length > 0 && selectedRouteCodes.size === filteredRoutes.length}
                                onChange={handleToggleSelectAll}
                                className="rounded accent-[#bbf426] cursor-pointer"
                              />
                            </th>
                            <th className="p-3">Código</th>
                            <th className="p-3">Descrição / Itinerário</th>
                            <th className="p-3">Dia / Carregamento</th>
                            <th className="p-3">Categoria</th>
                            <th className="p-3">Horários (Saída ➔ Retorno)</th>
                            <th className="p-3">Jornada</th>
                            <th className="p-3">Carga</th>
                            <th className="p-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-inherit">
                          {filteredRoutes.map((route) => {
                            const isSelected = selectedRouteCodes.has(route.code);
                            const isExisting = existingCodesSet.has(route.code);
                            const isExpanded = expandedRouteId === route.id;

                            return (
                              <React.Fragment key={route.id}>
                                <tr className={`transition-colors ${
                                  isSelected 
                                    ? (isLight ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'bg-[#11231a]/60 hover:bg-[#11231a]') 
                                    : (isLight ? 'hover:bg-slate-50 opacity-60' : 'hover:bg-[#0f1d16] opacity-60')
                                }`}>
                                  <td className="p-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleToggleRoute(route.code)}
                                      className="rounded accent-[#bbf426] cursor-pointer"
                                    />
                                  </td>

                                  <td className="p-3 font-bold text-slate-200">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-extrabold text-[#bbf426]">{route.code}</span>
                                    </div>
                                  </td>

                                  <td className="p-3 font-sans">
                                    <div className="space-y-0.5">
                                      <div className="font-semibold text-slate-200 max-w-[280px] truncate" title={route.description}>
                                        {route.description || 'Rota McDonald\'s'}
                                      </div>
                                      {route.deliveries && route.deliveries.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => setExpandedRouteId(isExpanded ? null : route.id)}
                                          className="text-[10px] text-emerald-400 hover:underline flex items-center gap-1 font-mono cursor-pointer"
                                        >
                                          <Eye className="w-3 h-3" />
                                          <span>{route.deliveries.length} parada(s) detalhada(s)</span>
                                        </button>
                                      )}
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    {route.loadingDay || route.loadingTime ? (
                                      <span className="text-[11px] font-bold text-slate-300">
                                        {route.loadingDay && `${route.loadingDay} `}
                                        {route.loadingTime || '—'}
                                      </span>
                                    ) : (
                                      <span className="text-slate-500">—</span>
                                    )}
                                  </td>

                                  <td className="p-3 font-sans">
                                    <div className="space-y-1">
                                      <select
                                        value={route.vehicleCategory || 'CARRETEIRO'}
                                        onChange={(e) => handleRouteChange(route.id, 'vehicleCategory', e.target.value)}
                                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold outline-none ${
                                          isLight 
                                            ? 'bg-slate-100 border border-slate-200 text-slate-800' 
                                            : 'bg-[#15281d] border border-[#224430] text-slate-200'
                                        }`}
                                      >
                                        {safeCategoryConfigs.filter(c => c.active).map(cat => (
                                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                      </select>
                                      {route.rawVehicleType && (
                                        <div className="text-[10px] font-mono text-slate-500 truncate max-w-[130px]" title={route.rawVehicleType}>
                                          {route.rawVehicleType}
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    <div className="flex items-center gap-1 text-[11px]">
                                      <input
                                        type="time"
                                        value={route.defaultStartTime || '06:00'}
                                        onChange={(e) => handleRouteChange(route.id, 'defaultStartTime', e.target.value)}
                                        className={`w-16 px-1.5 py-0.5 rounded text-[11px] font-mono outline-none ${
                                          isLight ? 'bg-slate-100 border border-slate-200' : 'bg-[#15281d] border border-[#224430]'
                                        }`}
                                      />
                                      <span className="text-slate-500">➔</span>
                                      <input
                                        type="time"
                                        value={route.defaultReturnTime || '14:30'}
                                        onChange={(e) => handleRouteChange(route.id, 'defaultReturnTime', e.target.value)}
                                        className={`w-16 px-1.5 py-0.5 rounded text-[11px] font-mono outline-none ${
                                          isLight ? 'bg-slate-100 border border-slate-200' : 'bg-[#15281d] border border-[#224430]'
                                        }`}
                                      />
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    <div className="flex items-center gap-1">
                                      <input
                                        type="number"
                                        step="0.5"
                                        min="1"
                                        max="24"
                                        value={route.estimatedHours}
                                        onChange={(e) => handleRouteChange(route.id, 'estimatedHours', Number(e.target.value))}
                                        className={`w-12 px-1.5 py-0.5 rounded text-[11px] font-mono outline-none ${
                                          isLight ? 'bg-slate-100 border border-slate-200' : 'bg-[#15281d] border border-[#224430]'
                                        }`}
                                      />
                                      <span className="text-slate-400 text-[10px]">h</span>
                                    </div>
                                  </td>

                                  <td className="p-3 text-[10px] text-slate-400">
                                    {route.totalBoxes ? (
                                      <div>
                                        <span className="font-bold text-slate-200">{route.totalBoxes}</span> cxs
                                        {route.totalVolumeM3 && ` • ${route.totalVolumeM3}m³`}
                                      </div>
                                    ) : (
                                      <span>—</span>
                                    )}
                                  </td>

                                  <td className="p-3 font-sans">
                                    {isExisting ? (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                        Atualização
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                        Nova
                                      </span>
                                    )}
                                  </td>
                                </tr>

                                {/* Detalhamento expandido das lojas e paradas da rota */}
                                {isExpanded && route.deliveries && (
                                  <tr className={isLight ? 'bg-slate-100/70' : 'bg-[#08100d]'}>
                                    <td colSpan={9} className="p-4">
                                      <div className="space-y-2 text-xs font-sans">
                                        <p className="font-bold text-slate-300 flex items-center gap-1.5">
                                          <Package className="w-3.5 h-3.5 text-[#bbf426]" />
                                          <span>Paradas de Entrega Programadas ({route.code}):</span>
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                          {route.deliveries.map((del, idx) => (
                                            <div key={idx} className={`p-2.5 rounded-xl border text-[11px] font-mono ${
                                              isLight ? 'bg-white border-slate-200' : 'bg-[#112018] border-[#1f3829]'
                                            }`}>
                                              <div className="flex items-center justify-between font-bold text-slate-200">
                                                <span>Loja: {del.storeCode}</span>
                                                <span className="text-[#bbf426]">{del.dayOfWeek} {del.deliveryTime}</span>
                                              </div>
                                              <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                                                <span>Lado: {del.side || '—'}</span>
                                                <span>{del.boxes} cxs | {del.volumeM3}m³ | {del.weightKg}kg</span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Opções de Modo de Importação */}
                  <div className={`p-4 rounded-2xl border space-y-3 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f1d16] border-[#182a20]'
                  }`}>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-300">
                      Modo de Importação no Catálogo:
                    </span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                        importMode === 'merge' 
                          ? 'border-[#bbf426] bg-[#bbf426]/10 text-white' 
                          : 'border-white/10 hover:bg-white/5 text-slate-400'
                      }`}>
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'merge'}
                          onChange={() => setImportMode('merge')}
                          className="mt-0.5 accent-[#bbf426]"
                        />
                        <div>
                          <span className="font-bold block text-slate-200">Mesclar Catálogo (Recomendado)</span>
                          <span className="text-[11px] text-slate-400">Atualiza rotas existentes e adiciona as novas.</span>
                        </div>
                      </label>

                      <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                        importMode === 'append' 
                          ? 'border-[#bbf426] bg-[#bbf426]/10 text-white' 
                          : 'border-white/10 hover:bg-white/5 text-slate-400'
                      }`}>
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="mt-0.5 accent-[#bbf426]"
                        />
                        <div>
                          <span className="font-bold block text-slate-200">Apenas Adicionar Novas</span>
                          <span className="text-[11px] text-slate-400">Preserva dados e rotas já cadastradas sem sobrescrever.</span>
                        </div>
                      </label>

                      <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                        importMode === 'replace' 
                          ? 'border-[#bbf426] bg-[#bbf426]/10 text-white' 
                          : 'border-white/10 hover:bg-white/5 text-slate-400'
                      }`}>
                        <input
                          type="radio"
                          name="importMode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="mt-0.5 accent-[#bbf426]"
                        />
                        <div>
                          <span className="font-bold block text-slate-200">Substituir Todo o Catálogo</span>
                          <span className="text-[11px] text-slate-400">Remove as rotas antigas e aplica apenas as do PDF.</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* ABA 2: ESCALAÇÃO INTELIGENTE AOS MOTORISTAS */}
              {activeSubTab === 'assignment' && (
                <div className="space-y-4">
                  
                  {/* Resumo da Escalação Inteligente */}
                  <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f1d16] border-[#182a20]'
                  }`}>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="px-3 py-2 rounded-xl bg-[#bbf426]/15 border border-[#bbf426]/30 text-[#bbf426]">
                        <span className="text-lg font-black font-mono block leading-none">{assignmentStats.assigned}</span>
                        <span className="text-[10px] uppercase font-bold text-slate-300">Rotas Escaladas</span>
                      </div>

                      <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                        <span className="text-lg font-black font-mono block leading-none">{assignmentStats.uniqueDrivers}</span>
                        <span className="text-[10px] uppercase font-bold text-slate-300">Motoristas Alocados</span>
                      </div>

                      <div className="px-3 py-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300">
                        <span className="text-lg font-black font-mono block leading-none">{assignmentStats.optimal}</span>
                        <span className="text-[10px] uppercase font-bold text-slate-300">100% Compatível CLT</span>
                      </div>

                      {assignmentStats.warning > 0 && (
                        <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                          <span className="text-lg font-black font-mono block leading-none">{assignmentStats.warning}</span>
                          <span className="text-[10px] uppercase font-bold text-slate-300">Requer Atenção</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => recalculateAssignments(editedRoutes)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800' : 'bg-[#15281d] hover:bg-[#1a3827] border-[#224430] text-slate-200'
                        }`}
                        title="Recalcular distribuição automática"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#bbf426]" />
                        <span>Recalcular Alocação</span>
                      </button>
                    </div>
                  </div>

                  {/* Filtro por Dia da Semana */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => setAssignmentDayFilter('ALL')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          assignmentDayFilter === 'ALL'
                            ? 'bg-[#bbf426] text-black font-extrabold'
                            : isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#122018] text-slate-400 hover:text-white'
                        }`}
                      >
                        Todos os Dias ({assignmentSuggestions.length})
                      </button>
                      {['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'].map((day, idx) => {
                        const count = assignmentSuggestions.filter(s => s.dayIndex === idx).length;
                        if (count === 0) return null;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setAssignmentDayFilter(idx)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              assignmentDayFilter === idx
                                ? 'bg-[#bbf426] text-black font-extrabold'
                                : isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#122018] text-slate-400 hover:text-white'
                            }`}
                          >
                            {day} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleAllAssignments}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#15261d] border-[#224430]'
                        }`}
                      >
                        {assignmentSuggestions.every(s => s.isSelected) ? 'Desmarcar Todas' : 'Marcar Todas'}
                      </button>
                    </div>
                  </div>

                  {/* Tabela de Escalação Proposta aos Motoristas */}
                  <div className={`rounded-2xl border overflow-hidden shadow-sm ${
                    isLight ? 'bg-white border-slate-200' : 'bg-[#0b1410] border-[#182a20]'
                  }`}>
                    <div className="overflow-x-auto max-h-[calc(100vh-360px)] min-h-[350px]">
                      <table className="w-full text-left text-xs border-collapse font-sans">
                        <thead className={`sticky top-0 z-10 text-[11px] font-black uppercase tracking-wider ${
                          isLight ? 'bg-slate-100 text-slate-700' : 'bg-[#112018] text-slate-300'
                        }`}>
                          <tr>
                            <th className="p-3 w-10 text-center">
                              <input
                                type="checkbox"
                                checked={assignmentSuggestions.length > 0 && assignmentSuggestions.every(s => s.isSelected)}
                                onChange={handleToggleAllAssignments}
                                className="rounded accent-[#bbf426] cursor-pointer"
                              />
                            </th>
                            <th className="p-3">Dia Alvo</th>
                            <th className="p-3">Código da Rota</th>
                            <th className="p-3">Categoria</th>
                            <th className="p-3">Horário Previsto</th>
                            <th className="p-3">Motorista Vinculado (Sugestão Inteligente)</th>
                            <th className="p-3">Análise de Regras / CLT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-inherit">
                          {filteredAssignmentSuggestions.map((s) => {
                            const isSelected = s.isSelected;
                            const isOptimal = s.status === 'OPTIMAL';
                            const isWarning = s.status === 'WARNING';
                            const isUnassigned = s.status === 'UNASSIGNED';

                            return (
                              <tr 
                                key={s.route.code} 
                                className={`transition-colors ${
                                  isSelected
                                    ? (isLight ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'bg-[#11231a]/60 hover:bg-[#11231a]')
                                    : (isLight ? 'hover:bg-slate-50 opacity-60' : 'hover:bg-[#0f1d16] opacity-60')
                                }`}
                              >
                                <td className="p-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => handleToggleAssignmentSelect(s.route.code)}
                                    disabled={!s.assignedDriver}
                                    className="rounded accent-[#bbf426] cursor-pointer disabled:opacity-30"
                                  />
                                </td>

                                <td className="p-3">
                                  <div className="font-bold text-slate-200">
                                    {s.dayOfWeekName}
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-400">
                                    {s.targetDateKey}
                                  </div>
                                </td>

                                <td className="p-3 font-mono">
                                  <div className="font-black text-[#bbf426] text-sm">
                                    {s.route.code}
                                  </div>
                                  <div className="text-[11px] text-slate-400 font-sans truncate max-w-[220px]" title={s.route.description}>
                                    {s.route.description || 'Rota McDonald\'s'}
                                  </div>
                                </td>

                                <td className="p-3">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#bbf426]/10 text-[#bbf426] border border-[#bbf426]/30">
                                    {s.route.vehicleCategory || 'CARRETEIRO'}
                                  </span>
                                </td>

                                <td className="p-3 font-mono text-[11px]">
                                  <span className="font-bold text-slate-200">{s.route.defaultStartTime || '06:00'}</span>
                                  <span className="text-slate-500 mx-1">➔</span>
                                  <span className="font-bold text-slate-200">{s.route.defaultReturnTime || '14:30'}</span>
                                </td>

                                <td className="p-3">
                                  {(() => {
                                    const routeCat = (s.route.vehicleCategory || 'CARRETEIRO').toUpperCase();
                                    const compatibleDrivers = drivers.filter(d => {
                                      if (!d.active) return false;
                                      const cats = (d.categories || []).map(c => c.toUpperCase());
                                      return cats.includes(routeCat) || cats.length === 0;
                                    });
                                    const otherDrivers = drivers.filter(d => {
                                      if (!d.active) return false;
                                      const cats = (d.categories || []).map(c => c.toUpperCase());
                                      return !cats.includes(routeCat) && cats.length > 0;
                                    });

                                    return (
                                      <select
                                        value={s.assignedDriver ? s.assignedDriver.id : ''}
                                        onChange={(e) => handleManualDriverChange(s.route.code, e.target.value)}
                                        className={`w-full max-w-[260px] rounded-xl px-3 py-2 text-xs font-bold outline-none cursor-pointer transition-all ${
                                          s.assignedDriver
                                            ? isLight 
                                              ? 'bg-emerald-50 border-2 border-emerald-500/40 text-emerald-950 shadow-sm' 
                                              : 'bg-[#12281b] border border-[#2e6844] text-[#bbf426] shadow-sm'
                                            : isLight
                                              ? 'bg-slate-100 border border-slate-300 text-slate-700'
                                              : 'bg-[#101c15] border border-[#1e3828] text-slate-300'
                                        }`}
                                      >
                                        <option 
                                          value="" 
                                          className={isLight ? 'bg-white text-slate-500 font-semibold' : 'bg-[#0a140f] text-slate-400 font-semibold'}
                                        >
                                          -- Não Escalar (Em Aberto) --
                                        </option>

                                        {compatibleDrivers.length > 0 && (
                                          <optgroup 
                                            label={`✓ Compatíveis (${routeCat})`}
                                            className={isLight ? 'bg-slate-100 text-emerald-800 font-black' : 'bg-[#16291e] text-[#bbf426] font-black'}
                                          >
                                            {compatibleDrivers.map(d => (
                                              <option 
                                                key={d.id} 
                                                value={d.id}
                                                className={isLight ? 'bg-white text-slate-900 font-bold py-1' : 'bg-[#0d1a13] text-white font-bold py-1'}
                                              >
                                                ✓ {d.name} ({d.categories?.join('/') || 'Geral'} • {d.matricula || d.id})
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}

                                        {otherDrivers.length > 0 && (
                                          <optgroup 
                                            label="⚠ Outras Categorias de Motorista"
                                            className={isLight ? 'bg-slate-100 text-slate-700 font-black' : 'bg-[#1c231e] text-slate-300 font-black'}
                                          >
                                            {otherDrivers.map(d => (
                                              <option 
                                                key={d.id} 
                                                value={d.id}
                                                className={isLight ? 'bg-white text-slate-700 py-1' : 'bg-[#0d1a13] text-slate-300 py-1'}
                                              >
                                                ⚠ {d.name} ({d.categories?.join('/') || 'Geral'} • {d.matricula || d.id})
                                              </option>
                                            ))}
                                          </optgroup>
                                        )}
                                      </select>
                                    );
                                  })()}
                                </td>

                                <td className="p-3">
                                  <div className="flex items-center gap-1.5">
                                    {isOptimal && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span>Compatível (Perfil & 11h CLT OK)</span>
                                      </span>
                                    )}
                                    {isWarning && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30" title={s.notes}>
                                        <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                                        <span className="truncate max-w-[180px]">{s.notes}</span>
                                      </span>
                                    )}
                                    {isUnassigned && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                                        <X className="w-3 h-3 text-rose-400" />
                                        <span>Sem motorista disponível</span>
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Card de Ativação da Aplicação na Grade */}
                  <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                    isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-[#0e2217] border-[#1d452f]'
                  }`}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-[#bbf426] text-black flex items-center justify-center font-bold shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-100 block">
                          Vincular Automaticamente à Grade Semanal ({assignmentStats.assigned} rotas)
                        </span>
                        <span className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                          Aplica os horários, código da rota e observações de lojas diretamente na escala dos motoristas selecionados.
                        </span>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={applyToScheduleDirectly}
                        onChange={(e) => setApplyToScheduleDirectly(e.target.checked)}
                        className="w-4 h-4 accent-[#bbf426] rounded cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-200">Aplicar na Escala</span>
                    </label>
                  </div>

                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className={`px-6 py-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f1d16] border-[#182a20]'
        }`}>
          <div className="text-xs text-slate-400">
            {parseResult ? (
              <span>
                <strong className="text-white font-mono">{selectedStats.count}</strong> rota(s) selecionada(s) 
                {applyToScheduleDirectly && assignmentStats.assigned > 0 && (
                  <span className="text-[#bbf426] font-bold"> • {assignmentStats.assigned} alocações para escala</span>
                )}
              </span>
            ) : (
              <span>Selecione um arquivo PDF para iniciar a extração das rotas.</span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isLight 
                  ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300' 
                  : 'bg-[#122018] hover:bg-[#182b20] text-slate-300 border-[#203a2a]'
              }`}
            >
              Cancelar
            </button>

            {parseResult && (
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={selectedStats.count === 0}
                className="px-6 py-2 rounded-xl text-xs font-black bg-[#bbf426] hover:bg-[#a5db1f] text-black shadow-lg shadow-[#bbf426]/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {applyToScheduleDirectly && assignmentStats.assigned > 0
                    ? `Importar & Escalar ${assignmentStats.assigned} Motoristas`
                    : `Importar ${selectedStats.count} Rotas`}
                </span>
              </button>
            )}
          </div>
        </div>

      </div>
    );
  };
