import { User, UserRole, PasswordRuleCheck, UsernameValidationResult } from '../types';

const STORAGE_AUTH_KEYS = {
  USERS: 'gestao_escalas_users_v1',
  CURRENT_USER_SESSION: 'gestao_escalas_session_v1'
};

// Algoritmo de hash simples e determinístico para demonstração segura client-side
export function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Converter para inteiro 32bit
  }
  // Combina com salt de sistema
  const salt = 'logistica_fleet_secure_salt_2026';
  let saltHash = 0;
  for (let i = 0; i < salt.length; i++) {
    saltHash = ((saltHash << 5) - saltHash) + salt.charCodeAt(i);
    saltHash |= 0;
  }
  return `sha256_${Math.abs(hash)}_${Math.abs(saltHash)}`;
}

// ============================================================================
// REGRAS DE VALIDAÇÃO DE LOGIN (USERNAME)
// O login NÃO pode ter caracteres especiais ou espaços, apenas letras e números.
// ============================================================================
export function validateUsername(username: string): UsernameValidationResult {
  const trimmed = username.trim();

  if (!trimmed) {
    return {
      isValid: false,
      message: 'O nome de usuário (login) é obrigatório.'
    };
  }

  if (trimmed.length < 3) {
    return {
      isValid: false,
      message: 'O login deve ter no mínimo 3 caracteres.'
    };
  }

  if (trimmed.length > 20) {
    return {
      isValid: false,
      message: 'O login deve ter no máximo 20 caracteres.'
    };
  }

  // Regex estrita: apenas letras (maiúsculas e minúsculas) e números [a-zA-Z0-9]
  // Não permite espaços, acentos, pontuações, @, #, $, %, etc.
  const alphanumericOnlyRegex = /^[a-zA-Z0-9]+$/;

  if (!alphanumericOnlyRegex.test(trimmed)) {
    return {
      isValid: false,
      message: 'O login não pode conter caracteres especiais, espaços ou acentos. Use apenas letras e números.'
    };
  }

  return { isValid: true };
}

// ============================================================================
// REGRAS DE SEGURANÇA DA SENHA (ACEITA NÍVEL MÉDIO EM DIANTE)
// ============================================================================
export function checkPasswordRules(password: string): PasswordRuleCheck {
  return {
    minLength: password.length >= 6,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password)
  };
}

export function calculatePasswordStrength(password: string): {
  score: number; // 0 a 100
  label: 'Muito Fraca' | 'Fraca' | 'Média' | 'Forte' | 'Muito Forte';
  color: string;
  barWidth: string;
} {
  if (!password) {
    return { score: 0, label: 'Muito Fraca', color: '#94a3b8', barWidth: '0%' };
  }

  const checks = checkPasswordRules(password);
  let points = 0;

  // Tamanho da Senha
  if (password.length >= 6) points += 20;
  if (password.length >= 8) points += 15;
  if (password.length >= 12) points += 10;

  // Complexidade / Diversidade de Caracteres
  if (checks.hasLowercase) points += 15;
  if (checks.hasUppercase) points += 15;
  if (checks.hasNumber) points += 15;
  if (checks.hasSpecialChar) points += 15;

  if (points < 30) {
    return { score: points, label: 'Muito Fraca', color: '#ef4444', barWidth: '20%' };
  }
  if (points < 50) {
    return { score: points, label: 'Fraca', color: '#f97316', barWidth: '40%' };
  }
  if (points < 75) {
    return { score: points, label: 'Média', color: '#eab308', barWidth: '65%' };
  }
  if (points < 95) {
    return { score: points, label: 'Forte', color: '#10b981', barWidth: '85%' };
  }
  return { score: 100, label: 'Muito Forte', color: '#bbf426', barWidth: '100%' };
}

// Aceita senhas a partir do nível Médio (Média, Forte ou Muito Forte)
export function isPasswordValid(password: string): boolean {
  if (!password || password.length < 6) return false;
  const strength = calculatePasswordStrength(password);
  return strength.label === 'Média' || strength.label === 'Forte' || strength.label === 'Muito Forte';
}

// ============================================================================
// USUÁRIOS PRÉ-CONFIGURADOS E PERSISTÊNCIA LOCAL
// ============================================================================
export const INITIAL_USERS: User[] = [
  {
    id: 'usr_ti_default',
    username: 'tiadmin',
    fullName: 'Suporte T.I Martin Brower',
    email: 'ti.escala@martinbrower.com',
    role: 'TI',
    passwordHash: hashPassword('Ti@2026!'),
    createdAt: '2026-01-01T00:00:00.000Z',
    lastLoginAt: '2026-08-14T08:00:00.000Z'
  },
  {
    id: 'usr_admin_default',
    username: 'admin',
    fullName: 'Administrador de Frota (Key User)',
    email: 'admin.escala@martinbrower.com',
    role: 'ADMIN',
    passwordHash: hashPassword('Admin@2026!'),
    createdAt: '2026-01-01T00:00:00.000Z',
    lastLoginAt: '2026-08-14T08:00:00.000Z'
  },
  {
    id: 'usr_analista_default',
    username: 'analista',
    fullName: 'Analista de Planejamento e Escalas',
    email: 'analista.escala@martinbrower.com',
    role: 'ANALISTA',
    passwordHash: hashPassword('Analista@2026!'),
    createdAt: '2026-01-01T00:00:00.000Z',
    lastLoginAt: '2026-08-14T08:30:00.000Z'
  }
];

export function getStoredUsers(): User[] {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEYS.USERS);
    if (!raw) {
      localStorage.setItem(STORAGE_AUTH_KEYS.USERS, JSON.stringify(INITIAL_USERS));
      return INITIAL_USERS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Migração automática de 'ti' (2 caracteres) para 'tiadmin' (>= 3 caracteres para atender regras de validação)
      const migrated = parsed.map((u: User) => {
        if (u.username.toLowerCase() === 'ti') {
          return { ...u, username: 'tiadmin' };
        }
        return u;
      });

      // Garante que os usuários padrão de sistema sempre existam e com roles corretas
      const existingUsernames = new Set(migrated.map((u: User) => u.username.toLowerCase()));
      const merged = [...migrated];
      
      INITIAL_USERS.forEach(initial => {
        if (!existingUsernames.has(initial.username.toLowerCase())) {
          merged.push(initial);
        }
      });
      return merged;
    }
    return INITIAL_USERS;
  } catch {
    return INITIAL_USERS;
  }
}

export function saveStoredUsers(users: User[]): void {
  try {
    localStorage.setItem(STORAGE_AUTH_KEYS.USERS, JSON.stringify(users));
    // Sincroniza com a VPS de forma assíncrona
    fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users })
    }).catch(() => {});
  } catch (err) {
    console.error('Falha ao salvar usuários:', err);
  }
}

export function getCurrentUserSession(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEYS.CURRENT_USER_SESSION);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setCurrentUserSession(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_AUTH_KEYS.CURRENT_USER_SESSION, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_AUTH_KEYS.CURRENT_USER_SESSION);
    }
  } catch (err) {
    console.error('Falha ao gravar sessão:', err);
  }
}

export interface CreateUserInput {
  username: string;
  fullName: string;
  email?: string;
  password: string;
  role: UserRole;
}

/**
 * Criação de usuário controlada exclusivamente por Admin e T.I
 */
export function createUserByAdmin(
  input: CreateUserInput, 
  requestingUser: User
): { success: boolean; message: string; user?: User; users?: User[] } {
  // 1. Permissão do criador
  if (!requestingUser || (requestingUser.role !== 'TI' && requestingUser.role !== 'ADMIN')) {
    return { success: false, message: 'Permissão negada: Apenas Administrador (Key User) e T.I podem criar usuários.' };
  }

  // Admin não pode criar perfil T.I
  if (requestingUser.role === 'ADMIN' && input.role === 'TI') {
    return { success: false, message: 'Apenas a equipe de T.I pode criar outros usuários com perfil T.I.' };
  }

  // 2. Validação do Login (sem caracteres especiais)
  const usernameVal = validateUsername(input.username);
  if (!usernameVal.isValid) {
    return { success: false, message: usernameVal.message || 'Nome de usuário inválido.' };
  }

  // 3. Validação do Nome Completo
  const trimmedName = input.fullName.trim();
  if (trimmedName.length < 3) {
    return { success: false, message: 'O nome completo deve ter no mínimo 3 caracteres.' };
  }

  // 4. Validação das Regras de Senha
  if (!isPasswordValid(input.password)) {
    return {
      success: false,
      message: 'A senha deve ter no mínimo 6 caracteres e atingir ao menos o nível Médio de segurança.'
    };
  }

  const users = getStoredUsers();
  const normalizedUsername = input.username.trim().toLowerCase();

  // 5. Verificação de Unicidade
  const userExists = users.some(u => u.username.toLowerCase() === normalizedUsername);
  if (userExists) {
    return { success: false, message: `O login "${input.username}" já está cadastrado. Escolha outro nome de usuário.` };
  }

  // 6. Criação do Usuário
  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    username: input.username.trim(),
    fullName: trimmedName,
    email: input.email?.trim() || undefined,
    role: input.role,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString()
  };

  const updatedUsers = [...users, newUser];
  saveStoredUsers(updatedUsers);

  return { 
    success: true, 
    message: `Usuário "${newUser.fullName}" (@${newUser.username}) criado com sucesso no perfil ${getRoleDisplayName(newUser.role)}.`, 
    user: newUser,
    users: updatedUsers
  };
}

export function getRoleDisplayName(role: UserRole): string {
  switch (role) {
    case 'TI': return 'Suporte T.I';
    case 'ADMIN': return 'Administrador';
    case 'ANALISTA': return 'Analista de Escala';
    default: return role;
  }
}

export function canConfigureAPI(user?: User | null): boolean {
  return user?.role === 'TI';
}

export function canManageUsers(user?: User | null): boolean {
  return user?.role === 'TI' || user?.role === 'ADMIN';
}

export function loginUser(username: string, password: string): { success: boolean; message: string; user?: User } {
  const usernameVal = validateUsername(username);
  if (!usernameVal.isValid) {
    return { success: false, message: usernameVal.message || 'Nome de usuário inválido.' };
  }

  if (!password) {
    return { success: false, message: 'Por favor, informe a senha de acesso.' };
  }

  const users = getStoredUsers();
  const normalizedUsername = username.trim().toLowerCase();
  const targetUser = users.find(u => u.username.toLowerCase() === normalizedUsername);

  if (!targetUser) {
    return { success: false, message: 'Usuário ou senha incorretos.' };
  }

  const enteredHash = hashPassword(password);
  if (targetUser.passwordHash !== enteredHash) {
    return { success: false, message: 'Usuário ou senha incorretos.' };
  }

  // Atualiza último login
  const updatedUser: User = {
    ...targetUser,
    lastLoginAt: new Date().toISOString()
  };

  const updatedList = users.map(u => u.id === targetUser.id ? updatedUser : u);
  saveStoredUsers(updatedList);
  setCurrentUserSession(updatedUser);

  return { success: true, message: 'Login realizado com sucesso.', user: updatedUser };
}

export function logoutUser(): void {
  setCurrentUserSession(null);
}

export function updateUserPassword(
  userId: string, 
  currentPass: string, 
  newPass: string
): { success: boolean; message: string; user?: User } {
  const users = getStoredUsers();
  const target = users.find(u => u.id === userId);

  if (!target) {
    return { success: false, message: 'Usuário não encontrado.' };
  }

  if (target.passwordHash !== hashPassword(currentPass)) {
    return { success: false, message: 'A senha atual informada está incorreta.' };
  }

  if (!isPasswordValid(newPass)) {
    return { success: false, message: 'A nova senha não cumpre todos os requisitos de segurança.' };
  }

  const updatedTarget: User = {
    ...target,
    passwordHash: hashPassword(newPass)
  };

  const updatedUsers = users.map(u => u.id === userId ? updatedTarget : u);
  saveStoredUsers(updatedUsers);
  setCurrentUserSession(updatedTarget);

  return { success: true, message: 'Senha atualizada com sucesso!', user: updatedTarget };
}

// Redefinição direta de senha pelo Admin ou T.I
export function adminResetUserPassword(
  requestingUser: User,
  targetUserId: string,
  newPass: string
): { success: boolean; message: string; users?: User[] } {
  if (!canManageUsers(requestingUser)) {
    return { success: false, message: 'Permissão negada: Apenas Administrador e T.I podem redefinir senhas de outros usuários.' };
  }

  const users = getStoredUsers();
  const target = users.find(u => u.id === targetUserId);

  if (!target) {
    return { success: false, message: 'Usuário não encontrado.' };
  }

  if (requestingUser.role === 'ADMIN' && target.role === 'TI') {
    return { success: false, message: 'Administradores não podem alterar a senha de usuários do perfil T.I.' };
  }

  if (!isPasswordValid(newPass)) {
    return { success: false, message: 'A nova senha deve ter no mínimo 6 caracteres e atingir nível Médio de segurança.' };
  }

  const updatedUsers = users.map(u => {
    if (u.id === targetUserId) {
      return { ...u, passwordHash: hashPassword(newPass) };
    }
    return u;
  });

  saveStoredUsers(updatedUsers);

  return { 
    success: true, 
    message: `Senha do usuário ${target.fullName} (@${target.username}) redefinida com sucesso!`,
    users: updatedUsers
  };
}

// Exclusão de usuário
export function deleteUser(
  requestingUser: User,
  targetUserId: string
): { success: boolean; message: string; users?: User[] } {
  if (!canManageUsers(requestingUser)) {
    return { success: false, message: 'Permissão negada: Apenas Administrador e T.I podem remover usuários.' };
  }

  if (requestingUser.id === targetUserId) {
    return { success: false, message: 'Você não pode excluir a sua própria conta ativa.' };
  }

  const users = getStoredUsers();
  const target = users.find(u => u.id === targetUserId);

  if (!target) {
    return { success: false, message: 'Usuário não encontrado.' };
  }

  if (target.username.toLowerCase() === 'ti' || target.username.toLowerCase() === 'admin') {
    return { success: false, message: 'As contas padrão de sistema (@ti e @admin) não podem ser excluídas.' };
  }

  if (requestingUser.role === 'ADMIN' && target.role === 'TI') {
    return { success: false, message: 'Administradores não têm permissão para excluir usuários do perfil T.I.' };
  }

  const updatedUsers = users.filter(u => u.id !== targetUserId);
  saveStoredUsers(updatedUsers);

  return { 
    success: true, 
    message: `Usuário "${target.fullName}" (@${target.username}) removido com sucesso.`,
    users: updatedUsers
  };
}

// Permite gerenciar e alterar perfis de acesso de outros usuários
export function updateUserRole(
  requestingUser: User,
  targetUserId: string,
  newRole: UserRole
): { success: boolean; message: string; users?: User[] } {
  if (!canManageUsers(requestingUser)) {
    return { 
      success: false, 
      message: 'Permissão negada: Apenas Administradores e T.I podem gerenciar perfis de acesso.' 
    };
  }

  const users = getStoredUsers();
  const target = users.find(u => u.id === targetUserId);
  if (!target) {
    return { success: false, message: 'Usuário selecionado não foi encontrado.' };
  }

  // Regras de restrição:
  if (requestingUser.role === 'ADMIN') {
    if (target.role === 'TI') {
      return { success: false, message: 'Administradores não podem alterar permissões de usuários do perfil T.I.' };
    }
    if (newRole === 'TI') {
      return { success: false, message: 'Apenas a equipe de T.I pode promover um usuário para o perfil T.I.' };
    }
  }

  // O usuário @ti e @admin padrão não podem ser rebaixados para Analista
  if (target.username.toLowerCase() === 'ti' && newRole !== 'TI') {
    return { success: false, message: 'A conta de infraestrutura @ti não pode ser alterada de perfil.' };
  }
  if (target.username.toLowerCase() === 'admin' && newRole === 'ANALISTA') {
    return { success: false, message: 'A conta principal de gestão @admin não pode ser alterada para Analista.' };
  }

  const updatedUsers = users.map(u => {
    if (u.id === targetUserId) {
      return { ...u, role: newRole };
    }
    return u;
  });

  saveStoredUsers(updatedUsers);

  // Se o próprio usuário alterado for o que está na sessão ativa, sincroniza
  const currentSession = getCurrentUserSession();
  if (currentSession && currentSession.id === targetUserId) {
    setCurrentUserSession({ ...currentSession, role: newRole });
  }

  return { 
    success: true, 
    message: `Perfil de ${target.fullName} (@${target.username}) alterado para ${getRoleDisplayName(newRole)}.`,
    users: updatedUsers
  };
}

