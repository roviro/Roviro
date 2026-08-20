import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  User as UserIcon, 
  Lock, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  Briefcase, 
  Calendar, 
  Users, 
  KeyRound,
  Check,
  Shield,
  Crown,
  Cpu,
  UserPlus,
  Trash2,
  RefreshCw,
  Sliders
} from 'lucide-react';
import { User, UserRole } from '../types';
import { 
  checkPasswordRules, 
  calculatePasswordStrength, 
  isPasswordValid, 
  updateUserPassword, 
  getStoredUsers,
  updateUserRole,
  createUserByAdmin,
  adminResetUserPassword,
  deleteUser,
  getRoleDisplayName,
  canManageUsers
} from '../utils/auth';
import { useTheme } from '../context/ThemeContext';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onUserUpdated: (user: User) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated
}) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const isTI = currentUser.role === 'TI';
  const isAdmin = currentUser.role === 'ADMIN';
  const hasUserManagementAccess = canManageUsers(currentUser);

  const [activeTab, setActiveTab] = useState<'PERFIL' | 'SENHA' | 'USUARIOS'>('PERFIL');

  // Troca de Senha Própria
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmNewPass, setShowConfirmNewPass] = useState(false);

  // Feedbacks de Senha Própria
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  // Feedbacks de Gerenciamento de Acessos
  const [roleFeedback, setRoleFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Lista de todos os usuários em estado local
  const [usersList, setUsersList] = useState<User[]>(() => getStoredUsers());

  // Estado para Criar Novo Usuário (Modal/Formulário interno)
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('ANALISTA');
  const [newUserPass, setNewUserPass] = useState('');
  const [showNewUserPass, setShowNewUserPass] = useState(false);

  // Estado para Redefinir Senha de Outro Usuário
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUsersList(getStoredUsers());
      setPassError(null);
      setPassSuccess(null);
      setRoleFeedback(null);
      setIsCreatingUser(false);
      setResettingUserId(null);
    }
  }, [isOpen, activeTab]);

  // Checagem de Senha Nova do Perfil Ativo
  const passwordStrength = useMemo(() => calculatePasswordStrength(newPassword), [newPassword]);
  const isNewPassValid = useMemo(() => isPasswordValid(newPassword), [newPassword]);

  // Checagem de Senha do Novo Usuário sendo criado
  const newUserPassStrength = useMemo(() => calculatePasswordStrength(newUserPass), [newUserPass]);
  const isNewUserPassValid = useMemo(() => isPasswordValid(newUserPass), [newUserPass]);

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (newPassword !== confirmNewPassword) {
      setPassError('A nova senha e a confirmação não coincidem.');
      return;
    }

    if (!isNewPassValid) {
      setPassError('A nova senha não atende a todos os requisitos de segurança.');
      return;
    }

    const res = updateUserPassword(currentUser.id, currentPassword, newPassword);
    if (!res.success) {
      setPassError(res.message);
    } else {
      setPassSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      if (res.user) {
        onUserUpdated(res.user);
      }
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setRoleFeedback(null);

    const res = createUserByAdmin({
      username: newUsername,
      fullName: newFullName,
      email: newEmail,
      role: newUserRole,
      password: newUserPass
    }, currentUser);

    if (!res.success) {
      setRoleFeedback({ text: res.message, isError: true });
    } else {
      setRoleFeedback({ text: res.message, isError: false });
      if (res.users) {
        setUsersList(res.users);
      }
      setIsCreatingUser(false);
      setNewUsername('');
      setNewFullName('');
      setNewEmail('');
      setNewUserPass('');
      setNewUserRole('ANALISTA');
    }
  };

  const handleChangeRole = (targetUser: User, newRole: UserRole) => {
    setRoleFeedback(null);
    const res = updateUserRole(currentUser, targetUser.id, newRole);

    if (!res.success) {
      setRoleFeedback({ text: res.message, isError: true });
    } else {
      setRoleFeedback({ text: res.message, isError: false });
      if (res.users) {
        setUsersList(res.users);
      }
      if (targetUser.id === currentUser.id) {
        onUserUpdated({ ...currentUser, role: newRole });
      }
    }
  };

  const handleAdminResetPass = (targetUser: User) => {
    setRoleFeedback(null);
    if (!resetPassValue || !isPasswordValid(resetPassValue)) {
      setRoleFeedback({ text: 'A senha informada deve ter pelo menos 6 caracteres e nível médio de segurança.', isError: true });
      return;
    }

    const res = adminResetUserPassword(currentUser, targetUser.id, resetPassValue);
    if (!res.success) {
      setRoleFeedback({ text: res.message, isError: true });
    } else {
      setRoleFeedback({ text: res.message, isError: false });
      if (res.users) {
        setUsersList(res.users);
      }
      setResettingUserId(null);
      setResetPassValue('');
    }
  };

  const handleDeleteUser = (targetUser: User) => {
    if (!confirm(`Tem certeza que deseja excluir permanentemente o acesso de "${targetUser.fullName}" (@${targetUser.username})?`)) {
      return;
    }

    setRoleFeedback(null);
    const res = deleteUser(currentUser, targetUser.id);
    if (!res.success) {
      setRoleFeedback({ text: res.message, isError: true });
    } else {
      setRoleFeedback({ text: res.message, isError: false });
      if (res.users) {
        setUsersList(res.users);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className={`border rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-colors ${
        isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0b1411] border-[#17251e] text-slate-100'
      }`}>
        
        {/* Cabeçalho */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#070d0b] border-[#17251e]'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shadow-md ${
              isTI 
                ? 'bg-purple-600 text-white shadow-purple-600/20' 
                : isAdmin 
                  ? 'bg-amber-400 text-black shadow-amber-400/20' 
                  : 'bg-[#b7e800] text-black shadow-[#b7e800]/20'
            }`}>
              {isTI ? <Cpu className="w-5 h-5" /> : isAdmin ? <Crown className="w-5 h-5" /> : <UserIcon className="w-5 h-5" />}
            </div>
            <div>
              <h3 className={`text-base font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {currentUser.fullName}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  @{currentUser.username}
                </span>
                <span className="text-slate-400">•</span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${
                  isTI
                    ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30'
                    : isAdmin
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-800 dark:text-[#b7e800] border border-emerald-500/30'
                }`}>
                  {getRoleDisplayName(currentUser.role)}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isLight 
                ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900' 
                : 'bg-[#101b16] hover:bg-[#182921] border-[#1c2e25] text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className={`flex border-b px-6 pt-3 gap-2 ${
          isLight ? 'bg-slate-50/50 border-slate-200' : 'bg-[#070d0b]/50 border-[#17251e]'
        }`}>
          <button
            onClick={() => setActiveTab('PERFIL')}
            className={`pb-3 px-3 text-xs font-extrabold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'PERFIL'
                ? (isLight ? 'border-[#b7e800] text-slate-900' : 'border-[#b7e800] text-[#b7e800]')
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Dados da Conta</span>
          </button>

          <button
            onClick={() => setActiveTab('SENHA')}
            className={`pb-3 px-3 text-xs font-extrabold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'SENHA'
                ? (isLight ? 'border-[#b7e800] text-slate-900' : 'border-[#b7e800] text-[#b7e800]')
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Minha Senha</span>
          </button>

          {/* Aba de Usuários - VISÍVEL APENAS PARA T.I OU ADMIN (OCULTA PARA ANALISTA) */}
          {hasUserManagementAccess && (
            <button
              onClick={() => setActiveTab('USUARIOS')}
              className={`pb-3 px-3 text-xs font-extrabold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'USUARIOS'
                  ? (isLight ? 'border-[#b7e800] text-slate-900' : 'border-[#b7e800] text-[#b7e800]')
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Gerenciar Usuários & Perfis</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                isLight ? 'bg-slate-200 text-slate-800' : 'bg-[#182921] text-slate-300'
              }`}>
                {usersList.length}
              </span>
            </button>
          )}
        </div>

        {/* Conteúdo das Abas */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* Aba 1: Perfil */}
          {activeTab === 'PERFIL' && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#182a21]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Nome Completo</span>
                  <span className={`text-xs font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>{currentUser.fullName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Login de Acesso</span>
                  <span className="text-xs font-mono font-bold text-emerald-600 dark:text-[#b7e800]">@{currentUser.username}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Nível de Acesso</span>
                  <span className="text-xs font-extrabold">{getRoleDisplayName(currentUser.role)}</span>
                </div>
                {currentUser.email && (
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>E-mail Corporativo</span>
                    <span className={`text-xs font-mono ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{currentUser.email}</span>
                  </div>
                )}
                {currentUser.createdAt && (
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Data de Criação</span>
                    <span className={`text-xs font-mono ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      {new Date(currentUser.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}
              </div>

              {/* Matriz de Permissões do Perfil Atual */}
              <div className={`p-4 rounded-2xl border space-y-2.5 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#060c0a] border-[#182a21]'
              }`}>
                <span className="text-[11px] font-black uppercase tracking-wider block opacity-70">
                  Permissões Ativas do seu Perfil
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Planejamento & Escalas Semanais</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Integração de Rotas via PDF</span>
                  </div>
                  <div className={`flex items-center gap-2 font-medium ${
                    hasUserManagementAccess ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 opacity-60'
                  }`}>
                    {hasUserManagementAccess ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <X className="w-4 h-4 shrink-0" />}
                    <span>Criação & Gestão de Usuários</span>
                  </div>
                  <div className={`flex items-center gap-2 font-medium ${
                    isTI ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 opacity-60'
                  }`}>
                    {isTI ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <X className="w-4 h-4 shrink-0" />}
                    <span>Configuração de Mensagens WhatsApp</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Aba 2: Trocar Senha */}
          {activeTab === 'SENHA' && (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              {passError && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                  isLight ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-rose-950/70 border-rose-800 text-rose-200'
                }`}>
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{passError}</span>
                </div>
              )}

              {passSuccess && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                  isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
                }`}>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{passSuccess}</span>
                </div>
              )}

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Senha Atual
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite a senha atual"
                    className={`w-full rounded-xl px-4 pr-10 py-2 text-sm focus:outline-none focus:border-[#b7e800] ${
                      isLight 
                        ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Nova Senha
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite a nova senha segura"
                    className={`w-full rounded-xl px-4 pr-10 py-2 text-sm focus:outline-none focus:border-[#b7e800] ${
                      isLight 
                        ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span>Nível de Segurança: <strong>{passwordStrength.label}</strong></span>
                      <span className="font-mono">{passwordStrength.score}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full transition-all duration-300"
                        style={{ 
                          width: passwordStrength.barWidth, 
                          backgroundColor: passwordStrength.color 
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Confirmar Nova Senha
                </label>
                <div className="relative">
                  <input
                    type={showConfirmNewPass ? 'text' : 'password'}
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className={`w-full rounded-xl px-4 pr-10 py-2 text-sm focus:outline-none focus:border-[#b7e800] ${
                      isLight 
                        ? 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400' 
                        : 'bg-[#060c0a] border border-[#1d3027] text-slate-100 placeholder-slate-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNewPass(!showConfirmNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showConfirmNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={!isNewPassValid || newPassword !== confirmNewPassword}
                  className="px-6 py-2 rounded-xl text-xs font-black bg-[#b7e800] hover:bg-[#a5db1f] text-black shadow-md shadow-[#b7e800]/20 transition-all flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Atualizar Senha</span>
                </button>
              </div>
            </form>
          )}

          {/* Aba 3: Gerenciamento de Usuários (Somente T.I e Admin) */}
          {activeTab === 'USUARIOS' && hasUserManagementAccess && (
            <div className="space-y-4">
              
              {/* Feedback de alteração de permissão ou cadastro */}
              {roleFeedback && (
                <div className={`p-3.5 rounded-xl text-xs flex items-start gap-2 border animate-in fade-in ${
                  roleFeedback.isError
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-[#b7e800]'
                }`}>
                  {roleFeedback.isError ? (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#b7e800] shrink-0 mt-0.5" />
                  )}
                  <span>{roleFeedback.text}</span>
                </div>
              )}

              {/* Barra de Ação: Cadastrar Novo Usuário */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider">
                    Usuários Cadastrados ({usersList.length})
                  </h4>
                  <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {isTI ? 'Você possui permissão completa para gerenciar e criar usuários Suporte T.I, Administrador e Analista.' : 'Você pode criar e gerenciar usuários Administrador e Analista.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCreatingUser(!isCreatingUser)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    isCreatingUser
                      ? 'bg-slate-200 dark:bg-[#182921] text-slate-800 dark:text-slate-200'
                      : 'bg-[#b7e800] text-black hover:bg-[#a5db1f]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isCreatingUser ? 'Cancelar' : 'Novo Usuário'}</span>
                </button>
              </div>

              {/* Formulário de Criação de Novo Usuário */}
              {isCreatingUser && (
                <form onSubmit={handleCreateUser} className={`p-4 rounded-2xl border space-y-3 animate-in slide-in-from-top-2 ${
                  isLight ? 'bg-slate-50 border-emerald-300' : 'bg-[#081510] border-[#18362a]'
                }`}>
                  <div className="flex items-center gap-2 pb-2 border-b border-inherit">
                    <UserPlus className="w-4 h-4 text-emerald-600 dark:text-[#b7e800]" />
                    <span className="text-xs font-black uppercase tracking-wider">Cadastrar Novo Usuário</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold mb-1">Nome Completo *</label>
                      <input
                        type="text"
                        required
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        placeholder="Ex: João da Silva"
                        className={`w-full rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-[#b7e800] border ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold mb-1">Login (Username) * (Mínimo 3 caracteres)</label>
                      <input
                        type="text"
                        required
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="Ex: jsilva"
                        className={`w-full rounded-xl px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#b7e800] border ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold mb-1">E-mail Corporativo (Opcional)</label>
                      <input
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="Ex: joao@martinbrower.com"
                        className={`w-full rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-[#b7e800] border ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold mb-1">Perfil de Acesso *</label>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                        className={`w-full rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-[#b7e800] border cursor-pointer ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
                        }`}
                      >
                        <option value="ANALISTA">Analista de Escala (Programação & PDF)</option>
                        <option value="ADMIN">Administrador (Gestão de Usuários e Escalas)</option>
                        {isTI && <option value="TI">Suporte T.I (Acesso Completo & Mensagens)</option>}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold mb-1">Senha Inicial *</label>
                      <div className="relative">
                        <input
                          type={showNewUserPass ? 'text' : 'password'}
                          required
                          value={newUserPass}
                          onChange={(e) => setNewUserPass(e.target.value)}
                          placeholder="Mínimo 6 caracteres (nível Médio)"
                          className={`w-full rounded-xl px-3 pr-10 py-1.5 text-xs focus:outline-none focus:border-[#b7e800] border ${
                            isLight ? 'bg-white border-slate-200' : 'bg-[#060c0a] border-[#1d3027]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewUserPass(!showNewUserPass)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          {showNewUserPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      {newUserPass && (
                        <div className="mt-1.5 space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            <span>Força: {newUserPassStrength.label}</span>
                            <span>{newUserPassStrength.score}%</span>
                          </div>
                          <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full transition-all"
                              style={{ width: newUserPassStrength.barWidth, backgroundColor: newUserPassStrength.color }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingUser(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border hover:bg-slate-100 dark:hover:bg-[#182921] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={!isNewUserPassValid || !newFullName || !newUsername}
                      className="px-4 py-1.5 rounded-xl text-xs font-black bg-[#b7e800] hover:bg-[#a5db1f] text-black disabled:opacity-40 cursor-pointer shadow-sm"
                    >
                      Salvar Novo Usuário
                    </button>
                  </div>
                </form>
              )}

              {/* Lista de Usuários Existentes */}
              <div className={`divide-y border rounded-2xl overflow-hidden ${
                isLight ? 'divide-slate-200 border-slate-200' : 'divide-[#17251e] border-[#17251e]'
              }`}>
                {usersList.map((u) => {
                  const isYou = u.id === currentUser.id;
                  const isMasterTI = u.username.toLowerCase() === 'ti';
                  const isMasterAdmin = u.username.toLowerCase() === 'admin';
                  const isTargetTI = u.role === 'TI';
                  const isResettingThis = resettingUserId === u.id;

                  // Se o usuário logado for ADMIN, não pode editar usuários T.I
                  const canEditThisUser = isTI || (isAdmin && !isTargetTI);

                  return (
                    <div key={u.id} className={`p-4 transition-colors ${
                      isLight ? 'bg-white hover:bg-slate-50' : 'bg-[#060c0a] hover:bg-[#0f1d16]'
                    }`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center ${
                            u.role === 'TI'
                              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                              : u.role === 'ADMIN'
                                ? 'bg-amber-400 text-black shadow-md shadow-amber-400/20'
                                : 'bg-[#b7e800] text-black shadow-md shadow-[#b7e800]/20'
                          }`}>
                            {u.role === 'TI' ? <Cpu className="w-4 h-4" /> : u.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {u.fullName}
                              </span>
                              {isYou && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30">
                                  Você
                                </span>
                              )}
                              {(isMasterTI || isMasterAdmin) && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold border border-amber-500/30 flex items-center gap-0.5">
                                  <Crown className="w-2.5 h-2.5" />
                                  Padrão
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`text-[11px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                @{u.username}
                              </span>
                              {u.email && (
                                <>
                                  <span className="text-slate-400">•</span>
                                  <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                    {u.email}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Ações e Seletor de Perfil */}
                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          
                          {/* Seletor de Perfil ou Badge Fixo */}
                          {canEditThisUser && !isMasterTI && !isMasterAdmin ? (
                            <select
                              value={u.role}
                              onChange={(e) => handleChangeRole(u, e.target.value as UserRole)}
                              className={`text-[11px] px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                                u.role === 'TI'
                                  ? 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                                  : u.role === 'ADMIN'
                                    ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                                    : 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-[#182921] dark:text-slate-200 dark:border-[#223d30]'
                              }`}
                            >
                              <option value="ANALISTA">Normal (Analista)</option>
                              <option value="ADMIN">Admin (Key User)</option>
                              {isTI && <option value="TI">T.I (Master / API)</option>}
                            </select>
                          ) : (
                            <span className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border flex items-center gap-1 ${
                              u.role === 'TI'
                                ? 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                                : u.role === 'ADMIN'
                                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                                  : 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-[#182921] dark:text-slate-200 dark:border-[#223d30]'
                            }`}>
                              {getRoleDisplayName(u.role)}
                            </span>
                          )}

                          {/* Botão de Redefinir Senha */}
                          {canEditThisUser && (
                            <button
                              type="button"
                              onClick={() => {
                                setResettingUserId(isResettingThis ? null : u.id);
                                setResetPassValue('');
                              }}
                              className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                                isResettingThis
                                  ? 'bg-amber-500 text-black border-amber-600 font-bold'
                                  : isLight ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700' : 'bg-[#101e18] hover:bg-[#192f25] border-[#1d3529] text-slate-300'
                              }`}
                              title="Redefinir senha deste usuário"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Botão de Excluir Usuário */}
                          {canEditThisUser && !isMasterTI && !isMasterAdmin && !isYou && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 rounded-lg border border-rose-500/20 hover:bg-rose-500/10 text-rose-500 transition-colors cursor-pointer"
                              title="Excluir este usuário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                        </div>
                      </div>

                      {/* Caixa Inline de Redefinição de Senha */}
                      {isResettingThis && (
                        <div className={`mt-3 p-3 rounded-xl border flex flex-col sm:flex-row items-center gap-2 animate-in fade-in ${
                          isLight ? 'bg-amber-50/80 border-amber-200' : 'bg-[#1c160a] border-[#382a13]'
                        }`}>
                          <div className="flex-1 w-full">
                            <input
                              type="text"
                              value={resetPassValue}
                              onChange={(e) => setResetPassValue(e.target.value)}
                              placeholder="Digite a nova senha para este usuário..."
                              className={`w-full rounded-lg px-3 py-1.5 text-xs focus:outline-none border ${
                                isLight ? 'bg-white border-amber-300 text-slate-900' : 'bg-[#060c0a] border-amber-800 text-slate-100'
                              }`}
                            />
                          </div>
                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <button
                              type="button"
                              onClick={() => setResettingUserId(null)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold border hover:bg-slate-100 dark:hover:bg-[#2c220f] cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminResetPass(u)}
                              className="px-3 py-1 rounded-lg text-xs font-black bg-amber-500 hover:bg-amber-400 text-black cursor-pointer"
                            >
                              Confirmar Nova Senha
                            </button>
                          </div>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
