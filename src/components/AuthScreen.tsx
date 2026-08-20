import React, { useState } from 'react';
import { 
  Truck, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  ArrowRight, 
  AlertCircle, 
  Sun, 
  Moon, 
  Info 
} from 'lucide-react';
import { User } from '../types';
import { 
  loginUser, 
  validateUsername 
} from '../utils/auth';
import { useTheme } from '../context/ThemeContext';

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  // Campos do Formulário
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Estados de Validação e Feedback
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Handler de alteração no campo username com normalização
  const handleUsernameChange = (val: string) => {
    setUsername(val);
    setErrorMessage(null);
  };

  // Submissão do Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = validateUsername(username);
    if (!validation.isValid) {
      setErrorMessage(validation.message);
      return;
    }

    if (!password) {
      setErrorMessage('Por favor, informe a senha de acesso.');
      return;
    }

    setIsLoading(true);

    const result = loginUser(username, password);
    if (!result.success || !result.user) {
      setIsLoading(false);
      setErrorMessage(result.message);
      return;
    }

    setSuccessMessage(`Autenticado com sucesso! Bem-vindo, ${result.user.fullName}.`);
    setTimeout(() => {
      onLoginSuccess(result.user!);
    }, 400);
  };

  return (
    <div className={`min-h-screen flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden selection:bg-[#b7e800] selection:text-black transition-colors ${
      isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#070d0b] text-slate-100'
    }`}>
      
      {/* Botão de Trocar Tema no canto superior */}
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={toggleTheme}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
            isLight
              ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm'
              : 'bg-[#101b15] hover:bg-[#182920] text-slate-300 border-[#1c2f25]'
          }`}
          title={isLight ? 'Mudar para tema Escuro' : 'Mudar para tema Claro'}
        >
          {isLight ? (
            <>
              <Moon className="w-4 h-4 text-emerald-700" />
              <span>Tema Escuro</span>
            </>
          ) : (
            <>
              <Sun className="w-4 h-4 text-[#b7e800]" />
              <span>Tema Claro</span>
            </>
          )}
        </button>
      </div>

      {/* Elementos Sutis de Fundo Decorativo */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-[#b7e800]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[450px] h-[450px] bg-emerald-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg relative z-10">
        
        {/* Cabeçalho da Marca Martin Brower */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#b7e800] text-black font-black shadow-xl shadow-[#b7e800]/20 mb-4 ring-8 ring-[#b7e800]/10">
            <Truck className="w-8 h-8 stroke-[2.5]" />
          </div>
          <div className="flex items-center justify-center gap-2 mb-1">
            <span className={`text-xs font-black tracking-widest uppercase ${isLight ? 'text-emerald-800' : 'text-[#b7e800]'}`}>Martin Brower</span>
            <span className={isLight ? 'text-slate-300' : 'text-[#20362b]'}>•</span>
            <span className={`text-xs font-medium ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Impact for <strong className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Good</strong></span>
          </div>
          <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Gestão de Escalas de Motoristas
          </h1>
          <p className={`text-sm mt-1.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Acesse o sistema com suas credenciais operacionais autorizadas
          </p>
        </div>

        {/* Card Principal de Autenticação */}
        <div className={`border rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md transition-colors ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#0b1411] border-[#17251e]'
        }`}>

          {/* Mensagens de Alerta / Erro / Sucesso */}
          {errorMessage && (
            <div className={`mb-5 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-in fade-in duration-200 ${
              isLight 
                ? 'bg-rose-50 border-rose-200 text-rose-800' 
                : 'bg-rose-950/70 border-rose-800 text-rose-200'
            }`}>
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className={`mb-5 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-in fade-in duration-200 ${
              isLight 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
            }`}>
              <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isLight ? 'text-emerald-600' : 'text-[#b7e800]'}`} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Formulário de Login */}
          <form onSubmit={handleLogin} className="space-y-4">
            
            {/* Campo: Nome de Usuário (Login) */}
            <div>
              <label className={`block text-xs font-bold mb-1.5 flex items-center justify-between ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}>
                <span>Nome de Usuário (Login)</span>
                <span className={`text-[11px] font-normal ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>Mínimo 3 caracteres</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  placeholder="Informe seu usuário de acesso"
                  className={`w-full border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#b7e800] focus:ring-1 focus:ring-[#b7e800] transition-all font-mono ${
                    isLight 
                      ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400' 
                      : 'bg-[#060c0a] border-[#1d3027] text-slate-100 placeholder-slate-600'
                  }`}
                />
              </div>
            </div>

            {/* Campo: Senha */}
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                Senha de Acesso
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full border rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#b7e800] focus:ring-1 focus:ring-[#b7e800] transition-all ${
                    isLight 
                      ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400' 
                      : 'bg-[#060c0a] border-[#1d3027] text-slate-100 placeholder-slate-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Botão de Entrar */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-[#b7e800] hover:bg-[#a5db1f] text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#b7e800]/20 transition-all transform active:scale-[0.99] mt-2 cursor-pointer disabled:opacity-50"
            >
              <span>Entrar no Sistema</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Aviso de Gerenciamento de Acessos */}
            <div className={`p-3 rounded-xl border text-[11px] flex items-start gap-2.5 ${
              isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#060c0a] border-[#182a21] text-slate-400'
            }`}>
              <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                Acesso restrito e monitorado. Para novas credenciais, solicite ao <strong>Administrador</strong> ou equipe de <strong>T.I</strong>.
              </span>
            </div>

          </form>

        </div>

      </div>
    </div>
  );
};
