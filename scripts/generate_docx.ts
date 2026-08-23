import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  AlignmentType,
  ShadingType
} from "docx";
import * as fs from "fs";
import * as path from "path";

async function generateTechnicalSpecificationDocx() {
  const primaryColor = "1E3A8A"; // Dark blue
  const secondaryColor = "2563EB"; // Blue accent
  const lightBg = "F1F5F9";
  const darkTextColor = "0F172A";
  const borderColor = "CBD5E1";

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: "Calibri",
            size: 22, // 11pt
            color: darkTextColor,
          },
          paragraph: {
            spacing: { line: 276, before: 120, after: 120 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: [
          // Title
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 100 },
            children: [
              new TextRun({
                text: "ROVIRO SISTEMAS",
                bold: true,
                size: 32, // 16pt
                color: secondaryColor,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 300 },
            children: [
              new TextRun({
                text: "Documento de Especificação Técnica do Sistema",
                bold: true,
                size: 40, // 20pt
                color: primaryColor,
                font: "Calibri",
              }),
            ],
          }),

          // Metadata block
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: lightBg },
                    margins: { top: 120, bottom: 120, left: 160, right: 160 },
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({ text: "Sistema: ", bold: true }),
                          new TextRun("Plataforma Integrada de Gestão de Escalas Operacionais e Portal de Aplicações\n"),
                          new TextRun({ text: "Ambiente de Produção: ", bold: true }),
                          new TextRun("VPS Cloud Ubuntu Linux, Docker Engine, Nginx Reverse Proxy, PostgreSQL 16\n"),
                          new TextRun({ text: "Domínios Ativos: ", bold: true }),
                          new TextRun("https://roviro.com.br (Portal) | https://escala.roviro.com.br (Sistema de Escalas)\n"),
                          new TextRun({ text: "Data de Emissão: ", bold: true }),
                          new TextRun("Agosto de 2026"),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ spacing: { before: 300, after: 100 } }),

          // 1. Visão Geral da Arquitetura
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "1. Visão Geral da Arquitetura",
                bold: true,
                size: 28,
                color: primaryColor,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun(
                "O sistema é estruturado em uma arquitetura moderna orientada a microsserviços e contêineres Docker, operando sob uma rede interna isolada com proxy reverso e terminação SSL/TLS gerenciada pelo Nginx."
              ),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "• Entrada e Segurança (Host): ", bold: true }),
              new TextRun("O NGINX escuta nas portas 80 (HTTP) e 443 (HTTPS) com certificados criptográficos emitidos pelo Let's Encrypt, redirecionando o tráfego de acordo com o subdomínio requisitado.\n"),
              new TextRun({ text: "• Aplicação Principal (mb_escalas_app): ", bold: true }),
              new TextRun("Contêiner Node.js com Express e React servindo a interface reativa e a API REST na porta interna 3000.\n"),
              new TextRun({ text: "• Banco de Dados Relacional (mb_escalas_db): ", bold: true }),
              new TextRun("Contêiner PostgreSQL 16 Alpine operando na porta interna 5432 com volume persistente de dados.\n"),
              new TextRun({ text: "• Gateway de Mensagens (evolution_api): ", bold: true }),
              new TextRun("Contêiner de automação e integração de WhatsApp para notificação de escalas aos motoristas.\n"),
              new TextRun({ text: "• Portal Central Corporativo: ", bold: true }),
              new TextRun("Landing hub servido estaticamente em roviro.com.br para orquestração de múltiplos sistemas."),
            ],
          }),

          // 2. Stack Tecnológica
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "2. Stack Tecnológica Utilizada",
                bold: true,
                size: 28,
                color: primaryColor,
              }),
            ],
          }),

          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 180, after: 80 },
            children: [
              new TextRun({ text: "2.1 Frontend & Interface de Usuário", bold: true, size: 24, color: secondaryColor }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "• React 19 & TypeScript 5.8: ", bold: true }),
              new TextRun("Desenvolvimento de componentes reativos, fortemente tipados e seguros contra erros em tempo de execução.\n"),
              new TextRun({ text: "• Vite 6: ", bold: true }),
              new TextRun("Build tool de última geração com empacotamento otimizado de ativos e alta velocidade de carregamento.\n"),
              new TextRun({ text: "• Tailwind CSS v4: ", bold: true }),
              new TextRun("Design system contemporâneo com paleta refinada (tema Dark/Light), legibilidade AA e responsividade total.\n"),
              new TextRun({ text: "• Lucide React & Motion: ", bold: true }),
              new TextRun("Ícones vetoriais SVG nítidos e transições dinâmicas de estados e janelas modais.\n"),
              new TextRun({ text: "• PDF.js: ", bold: true }),
              new TextRun("Processador de documentos para extração e leitura direta de relatórios e romaneios em PDF."),
            ],
          }),

          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 180, after: 80 },
            children: [
              new TextRun({ text: "2.2 Backend, APIs & Servidor", bold: true, size: 24, color: secondaryColor }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "• Node.js & Express 4: ", bold: true }),
              new TextRun("Servidor HTTP RESTful projetado para alta concorrência e baixo consumo de memória.\n"),
              new TextRun({ text: "• Driver Nativo pg (PostgreSQL Client): ", bold: true }),
              new TextRun("Pool de conexões inteligente (pg.Pool) com suporte nativo a transações ACID e consultas parametrizadas.\n"),
              new TextRun({ text: "• Esbuild: ", bold: true }),
              new TextRun("Compilação do backend TypeScript em arquivo único otimizado para ambientes conteinerizados."),
            ],
          }),

          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 180, after: 80 },
            children: [
              new TextRun({ text: "2.3 Banco de Dados & Armazenamento", bold: true, size: 24, color: secondaryColor }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "• PostgreSQL 16 Alpine: ", bold: true }),
              new TextRun("Banco de dados relacional corporativo de alta confiabilidade, com suporte a tipos complexos (JSONB), índices btree e chaves estrangeiras com integridade cascata (ON DELETE CASCADE)."),
            ],
          }),

          // 3. Estrutura do Banco de Dados
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "3. Estrutura e Dicionário de Dados Relacional",
                bold: true,
                size: 28,
                color: primaryColor,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun("A base de dados mb_escalas_db é composta por 7 tabelas normalizadas:"),
            ],
          }),

          // Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: primaryColor },
                    children: [new Paragraph({ children: [new TextRun({ text: "Tabela", bold: true, color: "FFFFFF" })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: primaryColor },
                    children: [new Paragraph({ children: [new TextRun({ text: "Chave Primária", bold: true, color: "FFFFFF" })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: primaryColor },
                    children: [new Paragraph({ children: [new TextRun({ text: "Descrição e Campos Principais", bold: true, color: "FFFFFF" })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "drivers", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "id (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Cadastro dos motoristas: name, matricula, shift, categories (JSONB), operational_restrictions (JSONB), cnh_category, phone, active." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "schedules", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "slot_key (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Escalas diárias: driver_id (FK), date_key, route_code, status_key, start_time, return_time, break_minutes, deliveries (JSONB), notes." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "route_catalog", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "id (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Catálogo de rotas: code, description, vehicle_category, loading_time, total_boxes, total_volume_m3, total_weight_kg, deliveries." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "finalized_schedules", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "id (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Histórico congelado de semanas finalizadas com todos os dados da grade para consulta imutável." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "slot_audits", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "id (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Trilha de auditoria por célula: slot_key, changed_by, field_changed, old_value, new_value, created_at." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "status_configs", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "key (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Definição dinâmica de status operacionais (Escalado, Folga, Férias, Atestado, DSR) com cores e regras." })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "system_settings", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ text: "id (VARCHAR)" })] }),
                  new TableCell({ children: [new Paragraph({ text: "Parâmetros operacionais globais: credenciais do WhatsApp, parâmetros de interjornada e preferências." })] }),
                ],
              }),
            ],
          }),

          // 4. Funcionalidades do Sistema
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "4. Módulos e Funcionalidades Operacionais",
                bold: true,
                size: 28,
                color: primaryColor,
              }),
            ],
          }),

          new Paragraph({
            children: [
              new TextRun({ text: "1. Grade Semanal Interativa de Escalas:\n", bold: true }),
              new TextRun("• Visualização matricial de Segunda a Domingo com agrupamento de motoristas por categorias operacionais (Carreteiro, Truck, Toco, VUC).\n• Edição ágil de células com atualização imediata no banco de dados e suporte a atalhos de teclado.\n• Filtros rápidos por turno (Manhã, Tarde, Noite), status de escala e busca instantânea de motoristas.\n\n"),

              new TextRun({ text: "2. Validação de Regras Trabalhistas e Legislação (CLT / Lei 13.103):\n", bold: true }),
              new TextRun("• Auditoria de Interjornada: Validação do intervalo mínimo de descanso de 11 horas consecutivas entre duas jornadas de trabalho.\n• Controle de Fadiga e Dias Consecutivos: Alerta automático caso o motorista trabalhe 6 dias seguidos sem descanso semanal remunerado (DSR).\n• Prevenção de Conflitos: Notificação imediata de sobreposição de rotas ou horários inconsistentes.\n\n"),

              new TextRun({ text: "3. Importação Inteligente de Romaneios em PDF:\n", bold: true }),
              new TextRun("• Leitor inteligente de relatórios operacionais em PDF que identifica rotas, códigos de lojas, cubagem, peso e caixas e preenche automaticamente o catálogo de rotas.\n\n"),

              new TextRun({ text: "4. Automação de Disparos via WhatsApp (Evolution API):\n", bold: true }),
              new TextRun("• Envio individual da programação diária ou semanal diretamente para o número corporativo do motorista.\n• Disparo em lote de toda a escala semanal com relatório de entrega.\n• Painel de monitoramento do status da conexão da instância de WhatsApp.\n\n"),

              new TextRun({ text: "5. Auditoria de Modificações e Rastreabilidade:\n", bold: true }),
              new TextRun("• Registro completo de cada alteração em cada célula da escala com data/hora, autor da modificação, valor anterior e novo valor.\n\n"),

              new TextRun({ text: "6. Fechamento de Semanas e Exportação:\n", bold: true }),
              new TextRun("• Finalização de semana com congelamento do histórico para arquivo imutável.\n• Exportação da grade completa em formato Excel (.xlsx / .csv) e modo de impressão amigável para murais operacionais.\n\n"),

              new TextRun({ text: "7. Portal Central Corporativo (roviro.com.br):\n", bold: true }),
              new TextRun("• Hub de entrada moderno e responsivo com cartões dinâmicos direcionando para a Gestão de Escalas e preparado para futuras expansões (Gestão de Frota, Painel de Indicadores)."),
            ],
          }),

          // 5. Conclusão
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 300, after: 120 },
            children: [
              new TextRun({
                text: "5. Conclusão e Segurança",
                bold: true,
                size: 28,
                color: primaryColor,
              }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun(
                "A infraestrutura implementada confere alta disponibilidade, tolerância a falhas, conformidade com a legislação trabalhista brasileira e integridade transacional garantida pelo PostgreSQL. O isolamento dos serviços em contêineres Docker e a segurança SSL pelo Nginx proporcionam escalabilidade contínua para novas aplicações da organização Roviro."
              ),
            ],
          }),
        ],
      },
    ],
  });

  const outputDir = path.join(process.cwd(), "public");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const filePath = path.join(outputDir, "Especificacao_Tecnica_Sistema_Roviro.docx");
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);
  console.log(`Documento Word gerado com sucesso em: ${filePath}`);
}

generateTechnicalSpecificationDocx().catch(console.error);
