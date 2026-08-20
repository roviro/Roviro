import React, { useState } from 'react';
import { 
  FileCode2, 
  Database, 
  Code2, 
  Copy, 
  Check, 
  Layers, 
  ShieldCheck, 
  Terminal 
} from 'lucide-react';
import { 
  SQL_SCHEMA_DDL, 
  JSON_SCHEMA_MODEL, 
  PSEUDOCODE_BUSINESS_LOGIC 
} from '../utils/technicalDocumentation';

export const TechnicalDocsModal: React.FC = () => {
  const [docTab, setDocTab] = useState<'SQL' | 'PSEUDOCODE' | 'JSON'>('SQL');
  const [copied, setCopied] = useState(false);

  const activeContent = docTab === 'SQL' 
    ? SQL_SCHEMA_DDL 
    : docTab === 'PSEUDOCODE' 
      ? PSEUDOCODE_BUSINESS_LOGIC 
      : JSON_SCHEMA_MODEL;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Cabeçalho */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Arquitetura de Dados & Lógica Estrutural de Transações
              </h2>
              <p className="text-xs text-slate-400">
                Especificação formal para Engenheiros de Software, DBAs e Analistas de Logística.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-all shadow-sm"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado!' : 'Copiar Código'}</span>
            </button>
          </div>
        </div>

        {/* Abas Técnicas */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => setDocTab('SQL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'SQL'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Database className="w-4 h-4" />
            Esquema SQL DDL (PostgreSQL)
          </button>

          <button
            onClick={() => setDocTab('PSEUDOCODE')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'PSEUDOCODE'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Code2 className="w-4 h-4" />
            Pseudocódigo de Transações & Regras
          </button>

          <button
            onClick={() => setDocTab('JSON')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              docTab === 'JSON'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            JSON Schema Model
          </button>
        </div>
      </div>

      {/* Bloco de Código Formatado */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            <span className="ml-2 font-bold text-slate-300">
              {docTab === 'SQL' ? 'schema_escala_motoristas.sql' : docTab === 'PSEUDOCODE' ? 'transaction_rules_engine.pseudo' : 'escala_schema.json'}
            </span>
          </div>

          <span className="text-[11px] font-mono text-slate-500">UTF-8 • Standalone Ready</span>
        </div>

        <div className="p-4 overflow-x-auto max-h-[600px] scrollbar-thin">
          <pre className="text-xs font-mono text-emerald-400/90 leading-relaxed">
            <code>{activeContent}</code>
          </pre>
        </div>
      </div>

    </div>
  );
};
