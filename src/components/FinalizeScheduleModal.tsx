import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  CheckCircle2, 
  Send, 
  Phone, 
  Copy, 
  Check, 
  AlertTriangle, 
  Search, 
  Settings, 
  ExternalLink, 
  RotateCcw, 
  Sparkles, 
  ShieldCheck, 
  MessageSquare, 
  Users, 
  Calendar, 
  Clock, 
  FileText, 
  Share2, 
  Eye, 
  EyeOff,
  Edit2,
  Save,
  CheckCheck,
  RefreshCw,
  Sliders,
  Smartphone,
  Radio
} from 'lucide-react';
import { 
  Driver, 
  DailyScheduleEntry, 
  StatusConfig, 
  CatalogRoute, 
  FinalizedScheduleRecord, 
  WhatsAppDriverDispatch, 
  WhatsAppWebhookConfig, 
  User, 
  RuleViolation 
} from '../types';
import { useTheme } from '../context/ThemeContext';
import { canConfigureAPI } from '../utils/auth';
import { 
  buildWeeklyWhatsAppDispatches, 
  getWhatsAppDirectUrl, 
  formatPhoneForWhatsApp, 
  sendWhatsAppViaWebhook 
} from '../utils/whatsappNotifier';

interface FinalizeScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMonday: Date;
  weekDays: Date[];
  weekNumber: number;
  dateRangeFormatted: string;
  drivers: Driver[];
  schedule: Record<string, DailyScheduleEntry>;
  statusConfigs: StatusConfig[];
  catalog: CatalogRoute[];
  violations: RuleViolation[];
  currentUser: User;
  finalizedRecord?: FinalizedScheduleRecord;
  onFinalizeSchedule: (record: FinalizedScheduleRecord) => void;
  onUnfinalizeSchedule: (weekKey: string) => void;
  onUpdateDriverPhone: (driverId: string, newPhone: string) => void;
  whatsappConfig: WhatsAppWebhookConfig;
  onSaveWhatsAppConfig: (config: WhatsAppWebhookConfig) => void;
  showToast: (text: string, type?: 'success' | 'info' | 'error') => void;
}

export const FinalizeScheduleModal: React.FC<FinalizeScheduleModalProps> = ({
  isOpen,
  onClose,
  currentMonday,
  weekDays,
  weekNumber,
  dateRangeFormatted,
  drivers,
  schedule,
  statusConfigs,
  catalog,
  violations,
  currentUser,
  finalizedRecord,
  onFinalizeSchedule,
  onUnfinalizeSchedule,
  onUpdateDriverPhone,
  whatsappConfig,
  onSaveWhatsAppConfig,
  showToast
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const isTI = canConfigureAPI(currentUser);

  const weekKey = useMemo(() => {
    return `week_${currentMonday.getFullYear()}-W${String(weekNumber).padStart(2, '0')}_${currentMonday.toISOString().slice(0, 10)}`;
  }, [currentMonday, weekNumber]);

  const isFinalized = Boolean(finalizedRecord);

  // Filtros da Lista
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'WITH_SHIFTS' | 'PENDING' | 'SENT' | 'MISSING_PHONE'>('ALL');
  const [expandedPreviewDriverId, setExpandedPreviewDriverId] = useState<string | null>(null);

  // Edição rápida de telefone de motorista inline
  const [editingPhoneDriverId, setEditingPhoneDriverId] = useState<string | null>(null);
  const [tempPhoneValue, setTempPhoneValue] = useState('');

  // Estado de envio individual
  const [sendingDriverId, setSendingDriverId] = useState<string | null>(null);

  // Painel de Configurações de Mensagem / Webhook
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempConfig, setTempConfig] = useState<WhatsAppWebhookConfig>(whatsappConfig);
  const [testPhoneNumber, setTestPhoneNumber] = useState('5511986531134');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Estado local dos despachos
  const [dispatches, setDispatches] = useState<WhatsAppDriverDispatch[]>([]);
  const [isBatchSending, setIsBatchSending] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  // Recalcular lista de despachos sempre que os dados mudarem
  useEffect(() => {
    const list = buildWeeklyWhatsAppDispatches(
      drivers,
      weekDays,
      schedule,
      statusConfigs,
      catalog,
      weekNumber,
      dateRangeFormatted,
      finalizedRecord?.dispatches,
      {
        customHeader: whatsappConfig.customHeader,
        customFooter: whatsappConfig.customFooter
      }
    );
    setDispatches(list);
  }, [drivers, weekDays, schedule, statusConfigs, catalog, weekNumber, dateRangeFormatted, finalizedRecord, whatsappConfig]);

  // Estatísticas Rápidas
  const stats = useMemo(() => {
    const total = dispatches.length;
    const withShifts = dispatches.filter(d => d.shiftsCount > 0).length;
    const sent = dispatches.filter(d => d.status === 'SENT').length;
    const pending = dispatches.filter(d => d.status === 'PENDING').length;
    const missingPhone = dispatches.filter(d => !formatPhoneForWhatsApp(d.phone).isValid).length;
    const totalRoutes = dispatches.reduce((acc, d) => acc + d.routesCount, 0);

    return { total, withShifts, sent, pending, missingPhone, totalRoutes };
  }, [dispatches]);

  // Itens filtrados
  const filteredDispatches = useMemo(() => {
    return dispatches.filter(d => {
      const matchSearch = 
        d.driverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.matricula.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.phone && d.phone.includes(searchTerm));

      if (!matchSearch) return false;

      if (statusFilter === 'WITH_SHIFTS' && d.shiftsCount === 0) return false;
      if (statusFilter === 'PENDING' && d.status !== 'PENDING') return false;
      if (statusFilter === 'SENT' && d.status !== 'SENT') return false;
      if (statusFilter === 'MISSING_PHONE') {
        const p = formatPhoneForWhatsApp(d.phone);
        if (p.isValid) return false;
      }

      return true;
    });
  }, [dispatches, searchTerm, statusFilter]);

  // Ação de Efetivação (Salvar Status)
  const handleExecuteFinalization = (options?: { autoDispatch?: boolean }) => {
    const dispatchesMap: Record<string, { status: 'PENDING' | 'SENT' | 'FAILED'; sentAt?: string; phone?: string }> = {};
    dispatches.forEach(d => {
      dispatchesMap[d.driverId] = {
        status: d.status,
        sentAt: d.sentAt,
        phone: d.phone
      };
    });

    const activeCount = drivers.filter(d => d.active).length;
    const totalSlots = activeCount * 7;
    const complianceRate = totalSlots > 0 
      ? Math.max(0, Math.round(((totalSlots - violations.length) / totalSlots) * 100))
      : 100;

    const newRecord: FinalizedScheduleRecord = {
      weekKey,
      weekNumber,
      dateRangeFormatted,
      finalizedAt: new Date().toISOString(),
      finalizedBy: {
        userId: currentUser.id,
        userName: currentUser.fullName,
        userRole: currentUser.role
      },
      complianceRate,
      totalViolations: violations.length,
      dispatches: dispatchesMap
    };

    onFinalizeSchedule(newRecord);
    showToast(`Escala da Semana ${weekNumber} oficializada com sucesso!`);

    if (options?.autoDispatch) {
      handleBatchWebhookSend();
    }
  };

  // Envio Individual via Evolution API (Webhook)
  const handleSendSingleDriverWebhook = async (dispatch: WhatsAppDriverDispatch) => {
    if (!whatsappConfig.webhookUrl) {
      setIsSettingsOpen(true);
      showToast('Configure a URL da API do WhatsApp nas opções para envio automático.', 'error');
      return;
    }

    const phoneData = formatPhoneForWhatsApp(dispatch.phone);
    if (!phoneData.isValid) {
      showToast(`O motorista ${dispatch.driverName} não possui um número de telefone válido (${dispatch.phone || 'vazio'}).`, 'error');
      setEditingPhoneDriverId(dispatch.driverId);
      setTempPhoneValue(dispatch.phone || '');
      return;
    }

    setSendingDriverId(dispatch.driverId);
    const res = await sendWhatsAppViaWebhook(whatsappConfig, dispatch);
    setSendingDriverId(null);

    if (res.success) {
      handleMarkStatus(dispatch.driverId, 'SENT');
      showToast(`Escala enviada com sucesso para ${dispatch.driverName} via WhatsApp!`);
    } else {
      showToast(`Erro ao enviar para ${dispatch.driverName}: ${res.message}`, 'error');
    }
  };

  const handleReopenDraft = () => {
    if (window.confirm(`Deseja reabrir a escala da Semana ${weekNumber} para edição? O status voltará a ser Rascunho.`)) {
      onUnfinalizeSchedule(weekKey);
      showToast(`Escala da Semana ${weekNumber} reaberta para edição.`);
    }
  };

  // Envio Individual via WhatsApp Web
  const handleOpenWhatsAppWeb = (dispatch: WhatsAppDriverDispatch) => {
    const url = getWhatsAppDirectUrl(dispatch.phone, dispatch.messageText);
    if (!url) {
      showToast(`O motorista ${dispatch.driverName} não possui número de WhatsApp válido. Edite o telefone para continuar.`, 'error');
      setEditingPhoneDriverId(dispatch.driverId);
      setTempPhoneValue(dispatch.phone || '');
      return;
    }

    // Abre janela do WhatsApp Web / App
    window.open(url, '_blank', 'noopener,noreferrer');

    // Atualiza status para enviado
    handleMarkStatus(dispatch.driverId, 'SENT');
    showToast(`Conversa no WhatsApp aberta para ${dispatch.driverName}!`);
  };

  // Copiar mensagem para a área de transferência
  const handleCopyMessage = (dispatch: WhatsAppDriverDispatch) => {
    navigator.clipboard.writeText(dispatch.messageText);
    showToast(`Mensagem de ${dispatch.driverName} copiada para a área de transferência!`);
  };

  // Atualizar Status Manualmente
  const handleMarkStatus = (driverId: string, newStatus: 'PENDING' | 'SENT') => {
    setDispatches(prev => prev.map(d => {
      if (d.driverId === driverId) {
        return {
          ...d,
          status: newStatus,
          sentAt: newStatus === 'SENT' ? new Date().toISOString() : undefined
        };
      }
      return d;
    }));

    if (finalizedRecord) {
      const updatedDispatches = {
        ...finalizedRecord.dispatches,
        [driverId]: {
          status: newStatus,
          sentAt: newStatus === 'SENT' ? new Date().toISOString() : undefined,
          phone: drivers.find(drv => drv.id === driverId)?.phone
        }
      };
      onFinalizeSchedule({
        ...finalizedRecord,
        dispatches: updatedDispatches
      });
    }
  };

  // Copiar Todas as Mensagens da Semana
  const handleCopyAllMessages = () => {
    const withShifts = dispatches.filter(d => d.shiftsCount > 0);
    if (withShifts.length === 0) {
      showToast('Não há motoristas com rotas/escalas registradas nesta semana.', 'info');
      return;
    }

    const consolidated = withShifts.map(d => d.messageText).join('\n\n════════════════════════════════════════\n\n');
    navigator.clipboard.writeText(consolidated);
    showToast(`${withShifts.length} mensagens consolidadas copiadas com sucesso!`);
  };

  // Disparar Próximo da Fila WhatsApp Web
  const handleSendNextInQueue = () => {
    const nextPending = dispatches.find(d => d.status === 'PENDING' && d.shiftsCount > 0 && formatPhoneForWhatsApp(d.phone).isValid);
    if (!nextPending) {
      showToast('Todos os motoristas válidos da fila já foram enviados ou não têm telefone!', 'info');
      return;
    }
    handleOpenWhatsAppWeb(nextPending);
  };

  // Salvar Telefone Editado do Motorista
  const handleSavePhone = (driverId: string) => {
    onUpdateDriverPhone(driverId, tempPhoneValue);
    setEditingPhoneDriverId(null);
    showToast('Telefone do motorista atualizado com sucesso!');
  };

  // Disparo em lote via WhatsApp
  const handleBatchWebhookSend = async () => {
    if (!whatsappConfig.webhookUrl) {
      setIsSettingsOpen(true);
      showToast('Configure o endereço de envio nas opções para disparo automático.', 'info');
      return;
    }

    const targetList = dispatches.filter(d => d.shiftsCount > 0 && d.status === 'PENDING' && formatPhoneForWhatsApp(d.phone).isValid);
    if (targetList.length === 0) {
      showToast('Não há motoristas pendentes com telefone válido para envio automático.', 'info');
      return;
    }

    setIsBatchSending(true);
    setBatchProgress({ current: 0, total: targetList.length });

    let successCount = 0;

    for (let i = 0; i < targetList.length; i++) {
      const item = targetList[i];
      setBatchProgress({ current: i + 1, total: targetList.length });
      
      const res = await sendWhatsAppViaWebhook(whatsappConfig, item);
      if (res.success) {
        successCount++;
        handleMarkStatus(item.driverId, 'SENT');
      }
      
      // Delay suave de 600ms entre requisições para evitar rate limit
      await new Promise(resolve => setTimeout(resolve, 600));
    }

    setIsBatchSending(false);
    showToast(`Envio concluído! ${successCount} de ${targetList.length} mensagens enviadas com sucesso aos motoristas.`);
  };

  // Testar Conexão com a API (Evolution / Z-API / Webhook)
  const handleTestConnection = async () => {
    if (!tempConfig.webhookUrl) {
      setTestFeedback({ success: false, message: 'Insira a URL da instância antes de testar.' });
      return;
    }

    setIsTestingConnection(true);
    setTestFeedback(null);

    const targetPhone = testPhoneNumber.trim() || '5511986531134';

    const testItem: WhatsAppDriverDispatch = {
      driverId: 'test_driver',
      driverName: 'Motorista Teste (Jeferson)',
      matricula: 'MB-10492',
      phone: targetPhone,
      shiftsCount: 1,
      routesCount: 1,
      restCount: 6,
      messageText: `🧪 *TESTE DE INTEGRAÇÃO - EVOLUTION API*\n🚛 *Martin Brower - Gestão de Escalas*\n✅ Conexão estabelecida com sucesso via Cloudflare Tunnel!\n📅 Horário do teste: ${new Date().toLocaleTimeString('pt-BR')}`,
      status: 'PENDING'
    };

    const res = await sendWhatsAppViaWebhook(tempConfig, testItem);
    setIsTestingConnection(false);
    setTestFeedback(res);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className={`relative w-full max-w-5xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
        isLight ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-[#0f1b14] border-[#1f382a] text-slate-100'
      }`}>

        {/* CABEÇALHO DO MODAL */}
        <div className={`px-6 py-4.5 border-b flex items-center justify-between transition-colors ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#14261c] border-[#1d3527]'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-xs">
              <MessageSquare className="w-6 h-6 text-[#25D366]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                  Efetivação de Escala & Notificação WhatsApp
                </h2>
                {isFinalized ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Efetivada
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    Rascunho
                  </span>
                )}
              </div>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Semana {weekNumber} • {dateRangeFormatted} • Confirmação oficial e envio individual das rotas aos motoristas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isTI && (
              <button
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSettingsOpen 
                    ? (isLight ? 'bg-purple-100 text-purple-900 border-purple-300' : 'bg-purple-600 text-white font-black') 
                    : (isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#182e22] hover:bg-[#203d2e] border-[#2a4d3a] text-slate-300')
                }`}
                title="Configurações de Mensagens WhatsApp (Suporte T.I)"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Configurar Mensagens</span>
              </button>
            )}

            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isLight ? 'hover:bg-slate-100 text-slate-500' : 'hover:bg-[#1f382a] text-slate-400 hover:text-white'
              }`}
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PAINEL DE CONFIGURAÇÃO DE MENSAGENS (EXPANSÍVEL - APENAS T.I) */}
        {isSettingsOpen && isTI && (
          <div className={`p-5 border-b space-y-4 animate-in slide-in-from-top-3 duration-150 ${
            isLight ? 'bg-purple-50/70 border-purple-200 text-slate-800' : 'bg-[#181124] border-[#311f4a] text-slate-200'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-400" />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  Configurações de Mensagens & Envio Automático WhatsApp
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTempConfig(prev => ({
                      ...prev,
                      webhookUrl: 'http://54.20.72.134:8080/message/sendText/escala-mb',
                      apiToken: 'MB_ESCALAS_TOKEN_SECRETO_2026',
                      instanceName: 'escala-mb'
                    }));
                    showToast('Servidor padrão de mensagens configurado!', 'info');
                  }}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border border-purple-500/40 cursor-pointer transition-colors"
                  title="Conectar com o servidor oficial de envio automático"
                >
                  ⚡ Conectar Servidor Padrão
                </button>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Acesso: Suporte T.I
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1">
                  Endereço do Servidor de Mensagens:
                </label>
                <input
                  type="text"
                  value={tempConfig.webhookUrl || ''}
                  onChange={(e) => setTempConfig(prev => ({ ...prev, webhookUrl: e.target.value }))}
                  placeholder="Ex: http://servidor:8080/message/sendText/instancia"
                  className={`w-full text-xs rounded-xl p-2.5 border outline-none font-mono ${
                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0b140f] border-[#254232] text-slate-100'
                  }`}
                />
                <span className="text-[10px] opacity-60 mt-1 block">
                  Caminho do serviço de envio de mensagens.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1">
                  Chave de Conexão WhatsApp:
                </label>
                <input
                  type="text"
                  value={tempConfig.apiToken || ''}
                  onChange={(e) => setTempConfig(prev => ({ ...prev, apiToken: e.target.value }))}
                  placeholder="Cole a chave de segurança de envio"
                  className={`w-full text-xs rounded-xl p-2.5 border outline-none font-mono ${
                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0b140f] border-[#254232] text-slate-100'
                  }`}
                />
                <span className="text-[10px] opacity-60 mt-1 block">
                  Autenticação automática protegida.
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1">
                  Cabeçalho da Mensagem:
                </label>
                <input
                  type="text"
                  value={tempConfig.customHeader || ''}
                  onChange={(e) => setTempConfig(prev => ({ ...prev, customHeader: e.target.value }))}
                  placeholder="Ex: 🚛 *MARTIN BROWER - ESCALA OFICIAL*"
                  className={`w-full text-xs rounded-xl p-2.5 border outline-none font-mono ${
                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0b140f] border-[#254232] text-slate-100'
                  }`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider mb-1">
                  Rodapé / Lembretes de Segurança:
                </label>
                <textarea
                  rows={2}
                  value={tempConfig.customFooter || ''}
                  onChange={(e) => setTempConfig(prev => ({ ...prev, customFooter: e.target.value }))}
                  placeholder="Lembretes operacionais e de segurança..."
                  className={`w-full text-xs rounded-xl p-2.5 border outline-none font-mono ${
                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0b140f] border-[#254232] text-slate-100'
                  }`}
                />
              </div>
            </div>

            {/* Feedback do Teste */}
            {testFeedback && (
              <div className={`p-3 rounded-xl text-xs flex items-start gap-2.5 border ${
                testFeedback.success 
                  ? (isLight ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-emerald-950/40 border-emerald-800 text-emerald-300')
                  : (isLight ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-rose-950/40 border-rose-800 text-rose-300')
              }`}>
                {testFeedback.success ? (
                  <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="font-bold">{testFeedback.success ? 'Conexão Estabelecida com Sucesso!' : 'Falha na Conexão'}</p>
                  <p className="opacity-90">{testFeedback.message}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800/60">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">Número de Teste:</span>
                  <input
                    type="text"
                    value={testPhoneNumber}
                    onChange={(e) => setTestPhoneNumber(e.target.value)}
                    placeholder="5511986531134"
                    className={`text-xs rounded-lg px-2.5 py-1 border outline-none font-mono w-36 ${
                      isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#0b140f] border-[#254232] text-slate-100'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  disabled={isTestingConnection}
                  onClick={handleTestConnection}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isTestingConnection 
                      ? 'opacity-60 cursor-not-allowed' 
                      : (isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800' : 'bg-[#182e22] hover:bg-[#234231] border-[#274936] text-slate-200')
                  }`}
                >
                  <Radio className={`w-3.5 h-3.5 ${isTestingConnection ? 'animate-pulse text-amber-400' : 'text-emerald-500'}`} />
                  <span>{isTestingConnection ? 'Testando...' : 'Testar Conexão'}</span>
                </button>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveWhatsAppConfig(tempConfig);
                    setIsSettingsOpen(false);
                    showToast('Configurações de WhatsApp salvas!');
                  }}
                  className="px-4 py-1.5 rounded-xl text-xs font-black bg-[#25D366] text-black hover:bg-[#20b858] transition-colors cursor-pointer shadow-md shadow-[#25D366]/20"
                >
                  Salvar Configurações
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CORPO PRINCIPAL COM SCROLL */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* BANNER PRINCIPAL DE STATUS DE EFETIVAÇÃO */}
          <div className={`p-5 rounded-2xl border transition-all ${
            isFinalized 
              ? (isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-[#12281d] border-[#1d4730]')
              : (isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#121e17] border-[#1f382a]')
          }`}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {isFinalized ? (
                    <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                  ) : (
                    <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                      <Clock className="w-5 h-5 text-amber-400" />
                    </div>
                  )}
                  <h3 className="text-sm font-black tracking-tight">
                    {isFinalized 
                      ? `Escala Oficial Efetivada por ${finalizedRecord?.finalizedBy.userName}` 
                      : 'Efetivar Escala Semanal de Motoristas'}
                  </h3>
                </div>
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {isFinalized ? (
                    <span>
                      Efetivada em <strong>{new Date(finalizedRecord!.finalizedAt).toLocaleString('pt-BR')}</strong> com índice de conformidade de <strong>{finalizedRecord?.complianceRate}%</strong>.
                    </span>
                  ) : (
                    <span>
                      Ao efetivar, o sistema registra o fechamento oficial da semana e gera os disparos personalizados com horários, itinerários e folgas para cada motorista.
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                {isFinalized ? (
                  <>
                    <button
                      onClick={handleReopenDraft}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-[#182c21] hover:bg-[#224030] border-[#2b4c39] text-slate-300'
                      }`}
                      title="Permitir alterações na escala desta semana"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reabrir Escala
                    </button>

                    <button
                      disabled={isBatchSending}
                      onClick={handleBatchWebhookSend}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-md flex items-center gap-1.5 ${
                        isBatchSending
                          ? 'bg-slate-700 text-slate-300 opacity-60 cursor-not-allowed'
                          : 'bg-[#25D366] text-black hover:bg-[#20b858] shadow-[#25D366]/20'
                      }`}
                      title="Enviar mensagens via WhatsApp para todos os motoristas pendentes"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{isBatchSending ? `Enviando (${batchProgress.current}/${batchProgress.total})...` : 'Envio Automático WhatsApp'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleExecuteFinalization({ autoDispatch: false })}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-[#182c21] hover:bg-[#224030] border-[#294a37] text-slate-300'
                      }`}
                      title="Oficializar a escala no sistema sem enviar mensagens automaticamente"
                    >
                      <span>Apenas Efetivar</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBatchSending}
                      onClick={() => handleExecuteFinalization({ autoDispatch: true })}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] ${
                        isBatchSending
                          ? 'bg-slate-700 text-slate-300 opacity-60 cursor-not-allowed'
                          : 'bg-[#bbf426] text-black hover:bg-[#a6dc1d] shadow-[#bbf426]/20'
                      }`}
                      title="Efetivar a escala e enviar mensagens para os motoristas via WhatsApp"
                    >
                      <Sparkles className="w-4 h-4 text-black" />
                      <span>{isBatchSending ? `Enviando (${batchProgress.current}/${batchProgress.total})...` : 'Efetivar & Enviar WhatsApp'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* CARDS DE RESUMO DA SEMANA */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-inherit">
              <div className={`p-3 rounded-xl border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0c1610] border-[#1c3325]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Motoristas Ativos</span>
                  <Users className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div className="text-lg font-black mt-1">
                  {stats.total} <span className="text-xs font-normal text-slate-500">({stats.withShifts} escalados)</span>
                </div>
              </div>

              <div className={`p-3 rounded-xl border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0c1610] border-[#1c3325]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Rotas Vinculadas</span>
                  <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                </div>
                <div className="text-lg font-black mt-1 text-cyan-400">
                  {stats.totalRoutes} <span className="text-xs font-normal text-slate-500">rotas</span>
                </div>
              </div>

              <div className={`p-3 rounded-xl border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0c1610] border-[#1c3325]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Status de Envio</span>
                  <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                </div>
                <div className="text-lg font-black mt-1 text-[#25D366]">
                  {stats.sent} <span className="text-xs font-normal text-slate-500">/ {stats.total} enviados</span>
                </div>
              </div>

              <div className={`p-3 rounded-xl border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0c1610] border-[#1c3325]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Sem WhatsApp</span>
                  <AlertTriangle className={`w-3.5 h-3.5 ${stats.missingPhone > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
                </div>
                <div className={`text-lg font-black mt-1 ${stats.missingPhone > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                  {stats.missingPhone} <span className="text-xs font-normal text-slate-500">pendentes</span>
                </div>
              </div>
            </div>
          </div>

          {/* BARRA DE AÇÕES EM MASSA & FILTROS */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              
              {/* Barra de Busca */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar motorista por nome, matrícula ou telefone..."
                  className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border outline-none ${
                    isLight 
                      ? 'bg-white border-slate-300 text-slate-900 focus:ring-2 focus:ring-[#25D366]' 
                      : 'bg-[#122018] border-[#223d2e] text-slate-100 focus:ring-2 focus:ring-[#25D366]'
                  }`}
                />
              </div>

              {/* Botões de Ação em Massa */}
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button
                  type="button"
                  disabled={isBatchSending}
                  onClick={handleBatchWebhookSend}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-md ${
                    isBatchSending 
                      ? 'bg-slate-700 text-slate-300 opacity-60 cursor-not-allowed'
                      : 'bg-[#25D366] text-black hover:bg-[#20b858] shadow-[#25D366]/20'
                  }`}
                  title="Enviar mensagens via WhatsApp para todos os motoristas pendentes"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{isBatchSending ? `Enviando (${batchProgress.current}/${batchProgress.total})...` : 'Envio Automático WhatsApp'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyAllMessages}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-[#182e22] hover:bg-[#234231] border-[#274936] text-slate-300'
                  }`}
                  title="Copiar todas as escalas formatadas em um único texto consolidado"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Mensagens</span>
                </button>
              </div>
            </div>

            {/* Chips de Filtro */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  statusFilter === 'ALL'
                    ? (isLight ? 'bg-slate-900 text-white' : 'bg-slate-100 text-black')
                    : (isLight ? 'bg-slate-200/80 text-slate-700 hover:bg-slate-300' : 'bg-[#182a20] text-slate-300 hover:bg-[#213a2d]')
                }`}
              >
                Todos ({stats.total})
              </button>
              <button
                onClick={() => setStatusFilter('WITH_SHIFTS')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  statusFilter === 'WITH_SHIFTS'
                    ? (isLight ? 'bg-slate-900 text-white' : 'bg-slate-100 text-black')
                    : (isLight ? 'bg-slate-200/80 text-slate-700 hover:bg-slate-300' : 'bg-[#182a20] text-slate-300 hover:bg-[#213a2d]')
                }`}
              >
                Com Escala ({stats.withShifts})
              </button>
              <button
                onClick={() => setStatusFilter('PENDING')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  statusFilter === 'PENDING'
                    ? 'bg-amber-500 text-black font-black'
                    : (isLight ? 'bg-amber-100 text-amber-900 hover:bg-amber-200' : 'bg-amber-950/40 text-amber-300 border border-amber-800/40')
                }`}
              >
                Pendentes ({stats.pending})
              </button>
              <button
                onClick={() => setStatusFilter('SENT')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  statusFilter === 'SENT'
                    ? 'bg-[#25D366] text-black font-black'
                    : (isLight ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200' : 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/40')
                }`}
              >
                Enviados ({stats.sent})
              </button>
              <button
                onClick={() => setStatusFilter('MISSING_PHONE')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  statusFilter === 'MISSING_PHONE'
                    ? 'bg-rose-600 text-white font-black'
                    : (isLight ? 'bg-rose-100 text-rose-900 hover:bg-rose-200' : 'bg-rose-950/40 text-rose-300 border border-rose-800/40')
                }`}
              >
                Sem Telefone ({stats.missingPhone})
              </button>
            </div>
          </div>

          {/* LISTA DE DISPAROS POR MOTORISTA */}
          <div className="space-y-3">
            {filteredDispatches.length === 0 ? (
              <div className={`p-8 rounded-2xl border text-center ${
                isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-[#101b15] border-[#1d3326] text-slate-400'
              }`}>
                <Users className="w-8 h-8 mx-auto opacity-40 mb-2" />
                <p className="text-sm font-bold">Nenhum motorista corresponde aos filtros aplicados.</p>
              </div>
            ) : (
              filteredDispatches.map(item => {
                const phoneData = formatPhoneForWhatsApp(item.phone);
                const isExpanded = expandedPreviewDriverId === item.driverId;
                const isEditingPhone = editingPhoneDriverId === item.driverId;

                return (
                  <div 
                    key={item.driverId}
                    className={`rounded-2xl border transition-all ${
                      item.status === 'SENT'
                        ? (isLight ? 'bg-emerald-50/60 border-emerald-200' : 'bg-[#0e2217]/70 border-[#1c432d]')
                        : (isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#111e17] border-[#1d3527]')
                    }`}
                  >
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      
                      {/* Info do Motorista */}
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h4 className="text-sm font-black tracking-tight">
                            {item.driverName}
                          </h4>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            isLight ? 'bg-slate-100 text-slate-700' : 'bg-[#1a2e22] text-slate-300'
                          }`}>
                            {item.matricula}
                          </span>

                          {/* Status de Envio */}
                          {item.status === 'SENT' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/30 flex items-center gap-1">
                              <CheckCheck className="w-3 h-3" />
                              Enviado {item.sentAt ? `às ${new Date(item.sentAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Pendente
                            </span>
                          )}

                          {item.shiftsCount === 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                              Sem Escala
                            </span>
                          )}
                        </div>

                        {/* Telefone & Resumo */}
                        <div className="flex items-center gap-4 text-xs flex-wrap">
                          
                          {/* Campo de Telefone / Edição Rápida */}
                          <div className="flex items-center gap-1.5">
                            <Phone className={`w-3.5 h-3.5 ${phoneData.isValid ? 'text-[#25D366]' : 'text-rose-400'}`} />
                            
                            {isEditingPhone ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={tempPhoneValue}
                                  onChange={(e) => setTempPhoneValue(e.target.value)}
                                  placeholder="(11) 98765-4321"
                                  className={`w-36 px-2 py-0.5 text-xs rounded border outline-none font-mono ${
                                    isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-black border-slate-600 text-white'
                                  }`}
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSavePhone(item.driverId)}
                                  className="p-1 rounded bg-[#25D366] text-black hover:bg-[#20b858] cursor-pointer"
                                  title="Salvar Telefone"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPhoneDriverId(null)}
                                  className="p-1 rounded bg-slate-700 text-white hover:bg-slate-600 cursor-pointer"
                                  title="Cancelar"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className={`font-mono ${phoneData.isValid ? 'font-bold' : 'text-rose-400 font-semibold'}`}>
                                  {phoneData.displayFormatted}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPhoneDriverId(item.driverId);
                                    setTempPhoneValue(item.phone || '');
                                  }}
                                  className="text-slate-400 hover:text-slate-200 cursor-pointer p-0.5"
                                  title="Editar Telefone"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Resumo de Rotas */}
                          <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            <strong>{item.shiftsCount}</strong> dia(s) trab. | <strong>{item.routesCount}</strong> rota(s) | <strong>{item.restCount}</strong> folga(s)
                          </div>
                        </div>
                      </div>

                      {/* Botões de Ação do Motorista */}
                      <div className="flex items-center gap-2 flex-wrap">
                        
                        {/* Botão Envio WhatsApp */}
                        {whatsappConfig.webhookUrl && (
                          <button
                            type="button"
                            disabled={sendingDriverId === item.driverId || isBatchSending}
                            onClick={() => handleSendSingleDriverWebhook(item)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                              sendingDriverId === item.driverId
                                ? 'bg-amber-500 text-black animate-pulse'
                                : item.status === 'SENT'
                                  ? (isLight ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300' : 'bg-[#183624] hover:bg-[#204a32] text-emerald-300 border border-[#27573b]')
                                  : 'bg-[#bbf426] text-black hover:bg-[#a6dc1d] shadow-md shadow-[#bbf426]/20'
                            }`}
                            title="Enviar escala diretamente pelo WhatsApp do motorista"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{sendingDriverId === item.driverId ? 'Enviando...' : item.status === 'SENT' ? 'Reenviar WhatsApp' : 'Enviar WhatsApp'}</span>
                          </button>
                        )}

                        {/* Botão Enviar WhatsApp Web (wa.me) */}
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsAppWeb(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isLight ? 'bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800' : 'bg-[#182c21] hover:bg-[#224030] border border-[#294a37] text-slate-200'
                          }`}
                          title="Abrir conversa no WhatsApp Web com a mensagem pronta"
                        >
                          <Send className="w-3.5 h-3.5 text-[#25D366]" />
                          <span>WhatsApp Web</span>
                        </button>

                        {/* Botão Copiar */}
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(item)}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#182c21] hover:bg-[#224030] border-[#294a37] text-slate-300'
                          }`}
                          title="Copiar Mensagem Formatada"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {/* Toggle Status (Marcar/Desmarcar Enviado) */}
                        <button
                          type="button"
                          onClick={() => handleMarkStatus(item.driverId, item.status === 'SENT' ? 'PENDING' : 'SENT')}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            item.status === 'SENT'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30'
                              : (isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-500' : 'bg-[#182c21] hover:bg-[#224030] border-[#294a37] text-slate-400')
                          }`}
                          title={item.status === 'SENT' ? 'Marcar como Pendente' : 'Marcar como Enviado'}
                        >
                          {item.status === 'SENT' ? <CheckCheck className="w-3.5 h-3.5 text-[#25D366]" /> : <Check className="w-3.5 h-3.5" />}
                        </button>

                        {/* Botão Ver / Ocultar Prévia */}
                        <button
                          type="button"
                          onClick={() => setExpandedPreviewDriverId(isExpanded ? null : item.driverId)}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isExpanded
                              ? (isLight ? 'bg-slate-900 text-white' : 'bg-white text-black')
                              : (isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#182c21] hover:bg-[#224030] border-[#294a37] text-slate-300')
                          }`}
                          title="Pré-visualizar Mensagem Formatada"
                        >
                          {isExpanded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* PRÉVIA ESTILIZADA COMO CHAT DO WHATSAPP */}
                    {isExpanded && (
                      <div className={`p-4 border-t transition-colors ${
                        isLight ? 'bg-emerald-50/40 border-slate-200' : 'bg-[#09120c] border-[#182c20]'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#25D366] flex items-center gap-1.5">
                            <MessageSquare className="w-3 h-3" />
                            Pré-visualização do Balão de WhatsApp
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {item.messageText.length} caracteres
                          </span>
                        </div>

                        {/* Balão de Mensagem Estilo WhatsApp */}
                        <div className="max-w-2xl bg-[#075E54]/20 dark:bg-[#005c4b]/30 p-4 rounded-2xl border border-[#25D366]/30 shadow-inner">
                          <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-200">
                            {item.messageText}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RODAPÉ DO MODAL */}
        <div className={`px-6 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#14261c] border-[#1d3527]'
        }`}>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#25D366]" />
            <span>Integrado com WhatsApp Web & Mobile API</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700' : 'bg-[#182e22] hover:bg-[#234231] border-[#294a37] text-slate-300'
              }`}
            >
              Concluir & Fechar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
