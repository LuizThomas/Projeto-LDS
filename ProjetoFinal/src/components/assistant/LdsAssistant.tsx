import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  CalendarPlus,
  ExternalLink,
  Trash2,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { Certificado, Evento, Inscricao, LeaderboardEntry, Usuario } from '../../types';
import { ActiveTab } from '../layout/Sidebar';
import {
  LdsAction,
  LdsMessage,
  findMatchingEvento,
  getOpenAvailableEvents,
  resolveLocalLdsAssistant,
} from '../../services/ldsAssistantEngine';
import { gerarCertificadoPDF } from '../../utils/pdfGenerator';

interface LdsAssistantProps {
  currentUser: Usuario;
  currentTab: ActiveTab;
  eventos: Evento[];
  inscricoes: Inscricao[];
  certificados: Certificado[];
  allUsers?: Usuario[];
  ranking?: LeaderboardEntry[];
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
  onNavigateTab: (tab: ActiveTab) => void;
  onInscrever: (id_evento: number) => Promise<void> | void;
  onOpenDetails: (evento: Evento) => void;
  onOpenCreateModal: () => void;
  onOpenAttendanceForEvent: (eventoId: number) => void;
}

const VALID_TABS = new Set<ActiveTab>([
  'dashboard',
  'eventos',
  'minhas_inscricoes',
  'certificados',
  'meus_eventos',
  'inscritos_frequencia',
  'moderacao_usuarios',
  'moderacao_certificados',
  'configuracoes',
  'validar_certificado',
]);

export const LdsAssistant: React.FC<LdsAssistantProps> = ({
  currentUser,
  currentTab,
  eventos,
  inscricoes,
  certificados,
  allUsers = [],
  ranking = [],
  apiFetch,
  onNavigateTab,
  onInscrever,
  onOpenDetails,
  onOpenCreateModal,
  onOpenAttendanceForEvent,
}) => {
  const firstName = (currentUser.nome || 'Usuário').split(' ')[0];

  const getInitialWelcomeMessage = (): LdsMessage => ({
    id: `welcome-${currentUser.id_usuario}`,
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    content: `Olá, ${firstName}! Sou o LDS.IA, assistente inteligente do IFCE Iventus. Conheço todas as telas, permissões e posso executar ações para você, como listar eventos ou realizar sua inscrição. Como posso ajudar?`,
  });

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<LdsMessage[]>(() => [getInitialWelcomeMessage()]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Reset greeting subtly when switching account
  useEffect(() => {
    setMessages([getInitialWelcomeMessage()]);
  }, [currentUser.id_usuario]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, isOpen, isSending]);

  // Focus input on open + Escape to close
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 140);
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsOpen(false);
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', onKeyDown);
      };
    }
  }, [isOpen]);

  const subscribedEventIds = new Set(
    inscricoes
      .filter((i) => i.id_usuario === currentUser.id_usuario && i.status === 'CONFIRMADA')
      .map((i) => i.evento_id)
      .filter((id): id is number => typeof id === 'number')
  );

  const quickPrompts =
    currentUser.perfil === 'ADMINISTRADOR'
      ? [
          'Quais eventos posso me inscrever?',
          'Abrir aprovação de professores',
          'Qual minha patente e XP?',
          'Criar um novo evento',
        ]
      : currentUser.perfil === 'PROFESSOR'
      ? [
          'Quais eventos posso me inscrever?',
          'Abrir frequência dos meus eventos',
          'Qual minha patente e XP?',
          'Criar um novo evento',
        ]
      : [
          'Qual minha patente e XP?',
          'Quais eventos posso me inscrever?',
          'Abrir meus certificados',
          'Como validar um certificado?',
        ];

  const executeUiAction = async (
    action: LdsAction,
    promptText: string
  ): Promise<{ label?: string; suggestedEvents?: Evento[] }> => {
    const role = currentUser.perfil;

    switch (action.type) {
      case 'LIST_OPEN_EVENTS': {
        const open = getOpenAvailableEvents(eventos, inscricoes, currentUser.id_usuario).slice(0, 4);
        return {
          label: open.length > 0 ? `${open.length} evento(s) disponível(is)` : undefined,
          suggestedEvents: open,
        };
      }

      case 'INSCRIBE_EVENT': {
        const target =
          (action.eventId ? eventos.find((e) => e.id_evento === action.eventId) : null) ||
          (action.eventTitle ? findMatchingEvento(action.eventTitle, eventos) : null) ||
          findMatchingEvento(promptText, eventos);

        if (!target) return {};
        if (target.status !== 'PUBLICADO') return {};
        if (subscribedEventIds.has(target.id_evento)) {
          onNavigateTab('minhas_inscricoes');
          return { label: `Navegado para Inscrições (${target.titulo})` };
        }
        await onInscrever(target.id_evento);
        return { label: `Inscrição executada: ${target.titulo}` };
      }

      case 'OPEN_EVENT_DETAILS': {
        const target =
          (action.eventId ? eventos.find((e) => e.id_evento === action.eventId) : null) ||
          (action.eventTitle ? findMatchingEvento(action.eventTitle, eventos) : null);
        if (target) {
          onOpenDetails(target);
          return { label: `Detalhes abertos: ${target.titulo}` };
        }
        return {};
      }

      case 'OPEN_CREATE_EVENT': {
        if (role === 'PROFESSOR' || role === 'ADMINISTRADOR') {
          onOpenCreateModal();
          return { label: 'Modal de criação de evento aberto' };
        }
        return {};
      }

      case 'OPEN_ATTENDANCE': {
        if (role === 'PROFESSOR' || role === 'ADMINISTRADOR') {
          const target =
            (action.eventId ? eventos.find((e) => e.id_evento === action.eventId) : null) ||
            eventos.find((e) => e.id_organizador === currentUser.id_usuario) ||
            eventos[0];
          if (target) {
            onOpenAttendanceForEvent(target.id_evento);
            return { label: `Frequência aberta: ${target.titulo}` };
          }
          onNavigateTab('inscritos_frequencia');
          return { label: 'Aba Inscritos e Presença aberta' };
        }
        return {};
      }

      case 'DOWNLOAD_CERTIFICATE': {
        const myCerts = certificados.filter(
          (c) =>
            (c.id_usuario && c.id_usuario === currentUser.id_usuario) ||
            c.participante_nome?.trim().toLowerCase() === currentUser.nome.trim().toLowerCase()
        );
        const targetCert =
          (action.certificateId
            ? myCerts.find((c) => c.id_certificado === action.certificateId)
            : null) || myCerts[0];
        if (targetCert) {
          gerarCertificadoPDF(targetCert);
          onNavigateTab('certificados');
          return { label: `PDF gerado: ${targetCert.evento_titulo}` };
        }
        onNavigateTab('certificados');
        return { label: 'Aba Certificados aberta' };
      }

      case 'NAVIGATE': {
        if (!action.targetTab || !VALID_TABS.has(action.targetTab)) return {};
        if (
          (action.targetTab === 'moderacao_usuarios' ||
            action.targetTab === 'moderacao_certificados') &&
          role !== 'ADMINISTRADOR'
        ) {
          return {};
        }
        if (
          (action.targetTab === 'meus_eventos' || action.targetTab === 'inscritos_frequencia') &&
          role === 'PARTICIPANTE'
        ) {
          return {};
        }
        onNavigateTab(action.targetTab);
        return { label: 'Tela atualizada automaticamente' };
      }

      default:
        return {};
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const clean = (textOverride ?? inputText).trim();
    if (!clean || isSending) return;

    const userMsg: LdsMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    const historySnapshot = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInputText('');
    setIsSending(true);

    try {
      const response = await apiFetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          currentTab,
          history: historySnapshot,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data?.success) {
        const action: LdsAction = data.action || { type: 'NONE' };
        const execResult = await executeUiAction(action, clean);
        const assistantMsg: LdsMessage = {
          id: `lds-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          suggestedEvents: execResult.suggestedEvents,
          actionAppliedLabel: execResult.label,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        return;
      }

      // If GEMINI_API_KEY is not configured in environment yet, run built-in guided assistant engine
      if (data?.errorCode === 'GEMINI_NOT_CONFIGURED' || response.status === 404) {
        const local = resolveLocalLdsAssistant(clean, {
          currentUser,
          currentTab,
          eventos,
          inscricoes,
          certificados,
          allUsers,
          ranking,
        });
        const execResult = await executeUiAction(local.action, clean);
        const assistantMsg: LdsMessage = {
          id: `lds-${Date.now()}`,
          role: 'assistant',
          content: local.reply,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          suggestedEvents: local.suggestedEvents || execResult.suggestedEvents,
          actionAppliedLabel: execResult.label,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        return;
      }

      // Upstream Gemini failure when configured -> display server message clearly
      const errorMsg: LdsMessage = {
        id: `lds-err-${Date.now()}`,
        role: 'assistant',
        content:
          data?.message ||
          `Não foi possível obter resposta do serviço LDS.IA (HTTP ${response.status}). Tente novamente em instantes.`,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } catch {
      const local = resolveLocalLdsAssistant(clean, {
        currentUser,
        currentTab,
        eventos,
        inscricoes,
        certificados,
        allUsers,
        ranking,
      });
      const execResult = await executeUiAction(local.action, clean);
      setMessages((prev) => [
        ...prev,
        {
          id: `lds-${Date.now()}`,
          role: 'assistant',
          content: local.reply,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          suggestedEvents: local.suggestedEvents || execResult.suggestedEvents,
          actionAppliedLabel: execResult.label,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex flex-col items-end gap-3">
      {/* Compact Floating Drawer / Modal */}
      {isOpen && (
        <section
          aria-label="Janela do Assistente Inteligente LDS.IA"
          className="w-[calc(100vw-2rem)] sm:w-96 h-[500px] max-h-[calc(100vh-8rem)] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-3xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl flex flex-col overflow-hidden iv-modal-in"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 to-emerald-700 dark:from-emerald-700 dark:to-emerald-800 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-extrabold tracking-tight leading-none">LDS.IA</h2>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                </div>
                <p className="text-[11px] text-emerald-100 truncate mt-0.5">
                  Assistente IFCE Iventus · {currentUser.perfil.toLowerCase()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([getInitialWelcomeMessage()])}
                className="p-2 rounded-xl hover:bg-white/15 text-emerald-100 hover:text-white transition-all duration-300 hover:scale-105 cursor-pointer"
                title="Limpar conversa"
                aria-label="Limpar conversa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl hover:bg-white/15 text-emerald-100 hover:text-white transition-all duration-300 hover:scale-105 cursor-pointer"
                title="Fechar LDS.IA"
                aria-label="Fechar LDS.IA"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages History */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/60 dark:bg-slate-950/40"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5 iv-fade-up`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-br-md'
                        : msg.isError
                        ? 'bg-red-50/90 dark:bg-red-950/70 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800 rounded-bl-md'
                        : 'bg-white/90 dark:bg-slate-800/85 backdrop-blur-md text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-bl-md'
                    }`}
                  >
                    {msg.content}

                    {msg.actionAppliedLabel && (
                      <div className="mt-2 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{msg.actionAppliedLabel}</span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Suggested Event Cards inside Assistant Message */}
                  {msg.suggestedEvents && msg.suggestedEvents.length > 0 && (
                    <div className="w-full max-w-[92%] space-y-1.5 pt-0.5">
                      {msg.suggestedEvents.map((ev) => {
                        const alreadyEnrolled = subscribedEventIds.has(ev.id_evento);
                        return (
                          <div
                            key={`lds-ev-${msg.id}-${ev.id_evento}`}
                            className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex items-center justify-between gap-2 transition-all duration-300 hover:border-emerald-300 dark:hover:border-emerald-700"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                                {ev.titulo}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {ev.modalidade} · {ev.data_formatada || ev.data_inicio}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onOpenDetails(ev)}
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-200 transition-all duration-300 hover:scale-105 cursor-pointer"
                                title="Ver detalhes"
                                aria-label={`Ver detalhes de ${ev.titulo}`}
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                              {alreadyEnrolled ? (
                                <span className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                  Inscrito
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onInscrever(ev.id_evento)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
                                >
                                  <CalendarPlus className="w-3 h-3" />
                                  <span>Inscrever-se</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <span className="text-[10px] text-slate-400 dark:text-slate-500 px-1 tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2 py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                <span>LDS.IA está pensando...</span>
              </div>
            )}
          </div>

          {/* Quick Suggestion Strip */}
          <div className="px-3 py-2 border-t border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-slate-900/75 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSending}
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1 rounded-lg bg-emerald-50/90 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-semibold whitespace-nowrap transition-all duration-300 hover:scale-[1.03] cursor-pointer shrink-0 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Pergunte algo ou peça uma ação..."
              disabled={isSending}
              maxLength={1200}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-900 focus:border-emerald-500 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none transition-all min-h-[40px]"
            />
            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              aria-label="Enviar mensagem para LDS.IA"
              className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-sm transition-all duration-300 hover:scale-105 active:scale-95 disabled:opacity-45 disabled:hover:scale-100 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Pulsing Green Bubble Trigger (symbol-only circular button) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title={isOpen ? 'Fechar LDS.IA' : 'LDS.IA — Assistente Inteligente'}
        aria-label={isOpen ? 'Fechar assistente LDS.IA' : 'Abrir assistente inteligente LDS.IA'}
        aria-expanded={isOpen}
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-700/35 border border-emerald-500/70 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
      >
        {/* Smooth pulsing emerald halo */}
        {!isOpen && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-emerald-600 opacity-35 iv-pulse-ring pointer-events-none"
          />
        )}
        <span className="relative flex items-center justify-center">
          {isOpen ? <X className="w-5 h-5" /> : <Bot className="w-6 h-6" />}
        </span>
      </button>
    </div>
  );
};
