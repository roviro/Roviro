/**
 * Documentação Técnica de Banco de Dados e Pseudocódigo de Transações
 * Desenvolvido para Engenheiros de Software e Arquitetos de Dados em Logística
 */

export const SQL_SCHEMA_DDL = `-- ============================================================================
-- ESQUEMA DE BANCO DE DADOS RELACIONAL: GESTÃO DE ESCALAS DE MOTORISTAS
-- SGBD Recomendado: PostgreSQL 14+ / MySQL 8.0+
-- Padrão: 3FN, Integridade Referencial, Restrições Check e Índices de Performance
-- ============================================================================

-- 1. TABELA DE MOTORISTAS
CREATE TABLE tb_motorista (
    id_motorista UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome_completo VARCHAR(150) NOT NULL,
    matricula VARCHAR(20) NOT NULL UNIQUE, -- Matrícula Funcional (Substituição de CPF por conformidade LGPD)
    categorias VARCHAR(50)[] NOT NULL, -- Ex: ARRAY['CARRETEIRO', 'TRUCK']
    restricoes_operacionais TEXT[] DEFAULT '{}', -- Ex: ARRAY['Restrição de Horário', 'Exige Ajudante']
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    observacoes TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT chk_matricula_formato CHECK (length(trim(matricula)) >= 3),
    CONSTRAINT chk_nome_valido CHECK (length(trim(nome_completo)) >= 3)
);

CREATE INDEX idx_motorista_ativo ON tb_motorista(ativo);
CREATE INDEX idx_motorista_matricula ON tb_motorista(matricula);

-- 2. TABELA DE CATÁLOGO OPERACIONAL DE ROTAS
CREATE TABLE tb_catalogo_rota (
    id_rota UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_rota VARCHAR(10) NOT NULL UNIQUE, -- Ex: SP441M (2L + 3N + 1L)
    descricao VARCHAR(255) NOT NULL,
    categoria_veiculo VARCHAR(50),
    duracao_estimada_horas NUMERIC(4,2) NOT NULL DEFAULT 8.00,
    horario_padrao_saida TIME WITHOUT TIME ZONE,
    horario_padrao_retorno TIME WITHOUT TIME ZONE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_codigo_rota_padrao CHECK (codigo_rota ~ '^[A-Z]{2}[0-9]{3}[A-Z]$')
);

CREATE INDEX idx_rota_codigo ON tb_catalogo_rota(codigo_rota);

-- 3. TABELA DE STATUS OPERACIONAIS
CREATE TABLE tb_status_operacional (
    codigo_status VARCHAR(20) PRIMARY KEY, -- 'ROTA', 'FOLGA', 'PLANTÃO', 'FÉRIAS', etc.
    descricao VARCHAR(100) NOT NULL,
    eh_trabalho BOOLEAN NOT NULL DEFAULT TRUE, -- Se conta para fadiga semanal
    eh_descanso BOOLEAN NOT NULL DEFAULT FALSE, -- Se zera contagem de dias contínuos (DSR)
    cor_fundo VARCHAR(7) NOT NULL DEFAULT '#1e293b',
    cor_texto VARCHAR(7) NOT NULL DEFAULT '#ffffff',
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. TABELA TRANSACIONAL DE ESCALA DIÁRIA
CREATE TABLE tb_escala_diaria (
    id_escala UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_motorista UUID NOT NULL REFERENCES tb_motorista(id_motorista) ON DELETE CASCADE,
    data_escala DATE NOT NULL,
    codigo_status VARCHAR(20) NOT NULL REFERENCES tb_status_operacional(codigo_status),
    codigo_rota VARCHAR(10) REFERENCES tb_catalogo_rota(codigo_rota) ON DELETE SET NULL,
    horario_inicio TIME WITHOUT TIME ZONE, -- Horário de Saída
    horario_retorno_previsto TIME WITHOUT TIME ZONE, -- R.PR.
    intervalo_intrajornada_minutos INTEGER DEFAULT 60,
    observacoes TEXT,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Restrição de Unicidade: Um motorista só pode ter um registro de escala por data
    CONSTRAINT unq_motorista_data UNIQUE (id_motorista, data_escala),
    CONSTRAINT chk_intrajornada_positiva CHECK (intervalo_intrajornada_minutos >= 0)
);

-- Índices otimizados para busca semanal por data e motorista
CREATE INDEX idx_escala_data ON tb_escala_diaria(data_escala);
CREATE INDEX idx_escala_motorista_data ON tb_escala_diaria(id_motorista, data_escala);
CREATE INDEX idx_escala_rota_data ON tb_escala_diaria(codigo_rota, data_escala) WHERE codigo_rota IS NOT NULL;

-- 5. TABELA DE AUDITORIA E HISTÓRICO DE LOGS DE VALIDAÇÃO
CREATE TABLE tb_log_validacao_escala (
    id_log UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_escala UUID REFERENCES tb_escala_diaria(id_escala) ON DELETE CASCADE,
    id_motorista UUID NOT NULL REFERENCES tb_motorista(id_motorista),
    data_escala DATE NOT NULL,
    tipo_infracao VARCHAR(50) NOT NULL, -- 'INTERJORNADA', 'FADIGA_6_DIAS', 'INTRAJORNADA'
    severidade VARCHAR(10) NOT NULL, -- 'ERROR', 'WARNING'
    detalhes_infracao TEXT NOT NULL,
    registrado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const JSON_SCHEMA_MODEL = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "SistemaEscalaMotoristasSchema",
  "type": "object",
  "definitions": {
    "Motorista": {
      "type": "object",
      "required": ["id", "name", "matricula", "categories", "active"],
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string", "minLength": 3 },
        "matricula": { "type": "string", "minLength": 3, "maxLength": 20, "description": "Matrícula funcional para conformidade LGPD" },
        "categories": {
          "type": "array",
          "items": { "type": "string", "enum": ["CARRETEIRO", "TRUCK", "ENTREGA_C", "INSPEÇÃO", "VAN"] }
        },
        "operationalRestrictions": {
          "type": "array",
          "items": { "type": "string" }
        },
        "active": { "type": "boolean" }
      }
    },
    "EscalaDiaria": {
      "type": "object",
      "required": ["id", "driverId", "date", "status"],
      "properties": {
        "id": { "type": "string" },
        "driverId": { "type": "string" },
        "date": { "type": "string", "format": "date" },
        "status": { "type": "string" },
        "routeCode": { "type": "string" },
        "startTime": { "type": "string", "pattern": "^([01]\\\\d|2[0-3]):[0-5]\\\\d$" },
        "expectedReturnTime": { "type": "string", "pattern": "^([01]\\\\d|2[0-3]):[0-5]\\\\d$" },
        "breakMinutes": { "type": "integer", "minimum": 0 }
      }
    }
  }
}`;

export const PSEUDOCODE_BUSINESS_LOGIC = `// ============================================================================
// PSEUDOCÓDIGO FORMAL: MOTOR DE TRANSAÇÃO E VALIDAÇÕES TRABALHISTAS (CLT / LEI 13.103)
// ============================================================================

// ----------------------------------------------------------------------------
// 1. TRANSAÇÃO ATÔMICA COM VALIDAÇÃO PRÉVIA (SAVE_SCHEDULE_TRANSACTION)
// ----------------------------------------------------------------------------
FUNCAO SalvarEscalaComTransacao(motoristaId, dataAlvo, novoStatus, novaRota, horarioInicio, horarioRetornoPrevisto):
    INICIAR_TRANSACAO_MEMORIA()

    // 1. Validar se o motorista existe e se está ativo/apto
    motorista = ObterMotoristaPorId(motoristaId)
    SE motorista == NULO ENTAO
        CANCELAR_TRANSACAO("Motorista não encontrado no cadastro.")
        RETORNAR { sucesso: FALSO, erro: "Motorista inexistente" }
    FIM_SE

    SE motorista.ativo == FALSO OU motorista.possuiRestricao("Afastado") ENTAO
        SE novoStatus.ehTrabalho == VERDADEIRO ENTAO
            CANCELAR_TRANSACAO("Motorista inativo ou afastado não pode ser escalado para serviço.")
            RETORNAR { sucesso: FALSO, erro: "Motorista afastado/inativo" }
        FIM_SE
    FIM_SE

    // 2. Montar Objeto da Nova Entrada Provisória
    novaEntrada = {
        driverId: motoristaId,
        date: dataAlvo,
        status: novoStatus,
        routeCode: novaRota,
        startTime: horarioInicio,
        expectedReturnTime: horarioRetornoPrevisto
    }

    // 3. Executar Validação de Interjornada (Dia Anterior D-1 -> Dia Atual D)
    diaAnterior = DataSubtrairDias(dataAlvo, 1)
    entradaAnterior = ObterEscala(motoristaId, diaAnterior)
    SE entradaAnterior != NULO E entradaAnterior.expectedReturnTime != NULO E horarioInicio != NULO ENTAO
        minutosDescanso = CalcularDiferencaMinutos(entradaAnterior.expectedReturnTime, horarioInicio)
        SE minutosDescanso < 660 ENTAO // 11 horas = 660 minutos
            AdicionarAlerta("INTERJORNADA", "Descanso de apenas " + MinutosParaHoras(minutosDescanso) + " (mínimo exigido: 11h).")
        FIM_SE
    FIM_SE

    // 4. Executar Validação de Interjornada (Dia Atual D -> Dia Posterior D+1)
    diaPosterior = DataSomarDias(dataAlvo, 1)
    entradaPosterior = ObterEscala(motoristaId, diaPosterior)
    SE entradaPosterior != NULO E horarioRetornoPrevisto != NULO E entradaPosterior.startTime != NULO ENTAO
        minutosDescansoProx = CalcularDiferencaMinutos(horarioRetornoPrevisto, entradaPosterior.startTime)
        SE minutosDescansoProx < 660 ENTAO
            AdicionarAlerta("INTERJORNADA", "Descanso para o dia seguinte será de apenas " + MinutosParaHoras(minutosDescansoProx) + " (mínimo: 11h).")
        FIM_SE
    FIM_SE

    // 5. Executar Validação de Estouro Semanal / Fadiga (Limite de 6 dias consecutivos)
    SE novoStatus.ehTrabalho == VERDADEIRO ENTAO
        diasTrabalhoConsecutivos = 1 // Contando o dia atual
        
        PARA i DE 1 ATE 14 FACA:
            diaChecagem = DataSubtrairDias(dataAlvo, i)
            escalaPassada = ObterEscala(motoristaId, diaChecagem)
            
            SE escalaPassada == NULO ENTAO
                INTERROMPER_LOOP // Sem histórico contínuo
            FIM_SE
            
            SE escalaPassada.status.ehDescanso == VERDADEIRO ENTAO
                INTERROMPER_LOOP // Encontrou Folga/DSR quebrando o ciclo
            SENAO SE escalaPassada.status.ehTrabalho == VERDADEIRO ENTAO
                diasTrabalhoConsecutivos = diasTrabalhoConsecutivos + 1
            FIM_SE
        FIM_PARA

        SE diasTrabalhoConsecutivos > 6 ENTAO
            AdicionarAlertaSevero("FADIGA_6_DIAS", "Motorista atingiu " + diasTrabalhoConsecutivos + " dias consecutivos de trabalho sem descanso semanal.")
        FIM_SE
    FIM_SE

    // 6. Persistência Atômica no Armazenamento Local
    SE ExistemErrosImpeditivos() ENTAO
        ROLLBACK_TRANSACAO()
        RETORNAR { sucesso: FALSO, erros: ObterListaErros() }
    SENAO
        COMMIT_TRANSACAO_STORAGE(novaEntrada)
        RegistrarLogAuditoria(novaEntrada)
        RETORNAR { sucesso: VERDADEIRO, avisos: ObterListaAvisos() }
    FIM_SE
FIM_FUNCAO
`;
