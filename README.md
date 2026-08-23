# Martin Brower — Sistema de Gestão de Escalas & Conformidade CLT

Sistema web de alta performance desenvolvido para o planejamento, remanejamento, auditoria e distribuição operacional de escalas de motoristas para a **Martin Brower**, em estrita conformidade com as exigências da Consolidação das Leis do Trabalho (**CLT**) e da **Lei do Motorista (Lei nº 13.103/2015)**.

---

## 🛠️ Stack Tecnológica & Linguagens

| Camada / Componente | Tecnologia Utilizada | Versão | Descrição |
| :--- | :--- | :--- | :--- |
| **Linguagem Principal** | **TypeScript** | `5.8+` | Tipagem estática rigorosa, interfaces de domínio e garantia de integridade em tempo de compilação. |
| **Biblioteca UI** | **React** | `19.0+` | Renderização orientada a componentes funcionais, hooks modernos e arquitetura reativa. |
| **Build & Bundler** | **Vite** | `6.2+` | Ferramenta de build ultrarrápida com Hot Module Replacement e otimização de bundle via esbuild. |
| **Estilização** | **Tailwind CSS** | `4.1+` | Framework de utilitários CSS de última geração com suporte nativo a Dark/Light Mode. |
| **Ícones Vetoriais** | **Lucide React** | `0.546+` | Biblioteca consistente de ícones SVG. |
| **Animações** | **Motion (Framer Motion)** | `12.2+` | Transições de estado, modais e feedback interativo. |
| **Processamento PDF** | **PDF.js (`pdfjs-dist`)** | `6.2+` | Motor de parsing e extração de texto para relatórios de Embarque Definitivo. |
| **Persistência & Nuvem** | **Firebase Firestore / Local Storage** | - | Sincronização em tempo real com fallback automático para persistência local segura. |
| **Infraestrutura** | **Netlify / Cloud Run / Docker** | - | Compatível com deploy estático em CDN e contêineres Linux. |

---

## 🏛️ Arquitetura & Características Técnicas

1. **Arquitetura Baseada em Componentes Modulares (Atomic Design Adaptado):**
   * `/src/components/`: Componentes visuais desacoplados (Navbar, Matriz Semanal, Linha do Tempo, Modais, Auditoria, Gestores).
   * `/src/utils/rulesEngine.ts`: Motor algorítmico puro e determinístico para validação das regras trabalhistas.
   * `/src/types.ts`: Definição centralizada de todas as interfaces e modelos de dados do sistema.

2. **Motor Algorítmico de Regras Trabalhistas (`rulesEngine.ts`):**
   * Processamento em tempo real (complexidade $O(N)$ em relação ao número de motoristas e jornadas).
   * Algoritmo de cálculo de **Interjornada (11h consecutivas)** considerando transições entre dias da semana.
   * Algoritmo de controle de **Descanso Semanal Remunerado (DSR)** monitorando janelas contínuas de 7 dias para prevenção de fadiga.
   * Contabilização precisa de horas de jornada, intervalo intrajornada (almoço/refeição) e saldo de horas extras (> 44h semanais).

3. **Sistema Interativo de Drag & Drop (HTML5 Drag and Drop API):**
   * Manipulação direta de tarefas e rotas entre motoristas e dias da semana sem recarregamento de página.
   * Validação reativa imediata após o remanejamento.

4. **Parser Inteligente de Relatórios PDF:**
   * Motor de extração de padrões via Expressões Regulares (Regex) especializadas para relatórios de "Embarque Definitivo" da Martin Brower.

5. **Responsividade & Acessibilidade:**
   * Layout otimizado para monitores de alta densidade (Full HD / 4K) em centrais operacionais de logística.
   * Temas de alto contraste com alternância instantânea entre **Dark Mode** e **Light Mode**.

---

## 📋 Módulos e Funcionalidades do Sistema

### 1. Matriz Semanal de Escalas (Grade Principal)
* **Visão em Grade:** Visualização tabular de segunda a domingo com colunas de resumo e status de cada motorista.
* **Linha do Tempo 24h (Gráfico de Gantt):** Visualização gráfica contínua das 24 horas do dia para detecção visual de sobreposições de jornadas e lacunas operacionais.
* **Lançamento Ágil:** Definição de horários de saída, retorno, intervalo intrajornada, veículo/placa, rota e notas.
* **Navegador Interativo de Semanas:** Calendário popover com indicação do número da semana no ano (padrão ISO) e atalho "Hoje".
* **Filtros Dinâmicos:** Filtros instantâneos por Categoria de Motorista, Status Operacional e busca textual por Nome ou Matrícula.
* **Totalizadores:** Resumo diário de motoristas ativos/folgas e totalizador semanal de horas trabalhadas vs meta de 44h CLT.

### 2. Motor de Auditoria e Conformidade Legal
* **Interjornada Mínima (11h):** Alerta instantâneo quando o intervalo entre a jornada do dia anterior e a do dia seguinte for inferior a 11 horas.
* **Intrajornada (Refeição):** Verificação de intervalo obrigatório (mínimo de 1 hora para jornadas acima de 6h).
* **Limite de 6 Dias Consecutivos (DSR):** Bloqueio/alerta severo para jornadas de 7 ou mais dias ininterruptos sem folga.
* **Painel de Auditoria:** Indicador percentual de **Score de Conformidade**, totalizadores de não-conformidades e atalho de ajuste rápido direto na célula.

### 3. Importação de Rotas via PDF
* Leitura direta de relatórios operacionais em PDF ("Embarque Definitivo").
* Extração automatizada de rotas, códigos, horários e vínculo de motoristas.
* Mapeamento prévio antes de consolidar na grade ou no catálogo de rotas.

### 4. Efetivação & Disparo de Escalas via WhatsApp
* **Efetivação da Escala:** Registro de data, hora e responsável pela publicação oficial da semana.
* **Geração de Texto Formatado:** Criação de mensagens personalizadas contendo a escala semanal completa de cada condutor.
* **Disparo Individual (WhatsApp API Link):** Envio direto para o WhatsApp do motorista via link oficial `https://wa.me/`.

### 5. Gestão de Motoristas & Categorias
* Cadastro detalhado: Nome, Matrícula (*MB-XXXXX*), Telefone WhatsApp, Categoria CNH e Restrições operacionais.
* Gerenciador de Categorias: Configuração de títulos, identificadores e cores personalizadas para cada tipo de veículo.

### 6. Catálogo de Rotas Operacionais
* Cadastro de rotas com código, horários previstos de saída e retorno, categoria de veículo necessária e itinerário.

### 7. Gestão de Status Operacionais
* Configuração visual de status (*Rota, Coleta, Folga, Plantão, Férias, Retorno, INSS, Treinamento, Inspeção, Oficina, etc.*).
* Definição de regras de contabilização de jornada e exigência de rota.

### 8. Exportação & Relatórios
* Exportação da grade semanal em formato **CSV/Excel**.
* Impressão formatada em **PDF** otimizado para quadro de avisos.

---

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos:
* **Node.js** (versão 18 ou superior)
* **NPM**, **Yarn**, **PNPM** ou **Bun**

### Comandos:
```bash
# 1. Instalar as dependências do projeto
npm install

# 2. Iniciar o servidor de desenvolvimento
npm run dev

# 3. Executar a checagem de tipos (TypeScript Lint)
npm run lint

# 4. Gerar a compilação otimizada para produção
npm run build
```

---

## 🌐 Publicação (Deploy)

* **Netlify:** O projeto inclui `netlify.toml` e `public/_redirects` pré-configurados. Basta conectar o repositório Git ou fazer o upload da pasta `dist/`.
* **Vercel / Cloudflare Pages / AWS S3:** Totalmente compatível como Single Page Application (SPA).
* **Nginx Reverse Proxy (Subcaminho `/appescala`):**

Para servir a aplicação em `roviro.com.br/appescala`, adicione o seguinte bloco no arquivo de configuração do seu Nginx (ex: `/etc/nginx/sites-available/roviro.com.br`):

```nginx
# Redirecionamento sem barra
location = /appescala {
    return 301 /appescala/;
}

# Proxy reverso para a aplicação na porta 3000
location /appescala/ {
    proxy_pass http://127.0.0.1:3000/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_cache_bypass $http_upgrade;
}
```
Em seguida, recarregue o Nginx com `sudo nginx -t && sudo systemctl reload nginx`.

