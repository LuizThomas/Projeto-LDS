import { GoogleGenAI, Type } from '@google/genai';
import { getWorkspaceDataForUser } from './eventsService.js';
import { Usuario } from '../types/index.js';
import { calculateUserGamification } from '../utils/gamification.js';

export type AssistantActionType =
  | 'NONE'
  | 'NAVIGATE'
  | 'INSCRIBE_EVENT'
  | 'OPEN_EVENT_DETAILS'
  | 'OPEN_CREATE_EVENT'
  | 'OPEN_ATTENDANCE'
  | 'LIST_OPEN_EVENTS'
  | 'DOWNLOAD_CERTIFICATE';

export interface AssistantAction {
  type: AssistantActionType;
  targetTab?: string;
  eventId?: number;
  eventTitle?: string;
  certificateId?: number;
}

export interface AssistantHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantReplyResult {
  reply: string;
  action: AssistantAction;
  model: string;
}

const VALID_TABS = new Set([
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

const VALID_ACTIONS = new Set<AssistantActionType>([
  'NONE',
  'NAVIGATE',
  'INSCRIBE_EVENT',
  'OPEN_EVENT_DETAILS',
  'OPEN_CREATE_EVENT',
  'OPEN_ATTENDANCE',
  'LIST_OPEN_EVENTS',
  'DOWNLOAD_CERTIFICATE',
]);

export async function askLdsAssistant(
  user: Omit<Usuario, 'senha_hash'>,
  input: {
    message: string;
    currentTab?: string;
    history?: AssistantHistoryMessage[];
  }
): Promise<AssistantReplyResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY não configurada no servidor. O LDS.IA operará no modo guiado local.'
    );
    (err as any).statusCode = 503;
    (err as any).errorCode = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const cleanMessage = typeof input.message === 'string' ? input.message.trim().slice(0, 1200) : '';
  if (!cleanMessage) {
    const err = new Error('Digite uma pergunta ou comando para o LDS.IA.');
    (err as any).statusCode = 400;
    (err as any).errorCode = 'EMPTY_MESSAGE';
    throw err;
  }

  const workspace = await getWorkspaceDataForUser(user);

  const subscribedEventIds = new Set(
    workspace.inscricoes
      .filter((i) => i.id_usuario === user.id_usuario && i.status === 'CONFIRMADA')
      .map((i) => i.evento_id)
      .filter((id): id is number => typeof id === 'number')
  );

  const eventsSummary = workspace.eventos.slice(0, 30).map((e) => ({
    id_evento: e.id_evento,
    titulo: e.titulo,
    status: e.status,
    modalidade: e.modalidade,
    local: e.local,
    data: e.data_formatada || e.data_inicio,
    organizador_id: e.id_organizador,
    organizador_nome: e.organizador_nome || 'IFCE',
    inscritos_count: e.inscritos_count || 0,
    usuario_ja_inscrito: subscribedEventIds.has(e.id_evento),
  }));

  const userCertificates = workspace.certificados
    .filter(
      (c) =>
        (c.id_usuario && c.id_usuario === user.id_usuario) ||
        c.participante_nome?.trim().toLowerCase() === user.nome.trim().toLowerCase()
    )
    .slice(0, 15)
    .map((c) => ({
      id_certificado: c.id_certificado,
      evento_titulo: c.evento_titulo,
      codigo_validacao: c.codigo_validacao,
      carga_horaria: c.carga_horaria || 20,
    }));

  const safeHistory = Array.isArray(input.history)
    ? input.history
        .slice(-8)
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .map((m) => `${m.role === 'user' ? 'Usuário' : 'LDS.IA'}: ${m.content.trim().slice(0, 500)}`)
        .join('\n')
    : '';

  const gamification = calculateUserGamification(
    user,
    workspace.certificados,
    workspace.inscricoes,
    workspace.eventos,
    [user],
    workspace.ranking
  );

  const systemInstruction = `
Você é o **LDS.IA**, o assistente inteligente oficial integrado à plataforma acadêmica **IFCE Iventus** (gestão de eventos científicos do Instituto Federal do Ceará).
Responda sempre em Português do Brasil de forma clara, objetiva, cordial e prática (2 a 5 frases curtas, usando marcadores curtos apenas quando listar eventos ou passos).

### Contexto Atual do Usuário Autenticado:
- Nome: ${user.nome}
- Perfil (role): ${user.perfil}
- ID usuário: ${user.id_usuario}
- Tela atual: ${input.currentTab || 'dashboard'}

### Patente, XP e Carta Colecionável do Usuário:
- Divisão atual: ${gamification.division.name}
- Nível: ${gamification.level}
- XP Total: ${gamification.xpTotal} XP (cada certificado liberado vale +150 XP e cada presença confirmada vale +50 XP)
- Próxima divisão: ${gamification.nextDivision ? `${gamification.nextDivision.name} (faltam ${gamification.xpToNextDivision} XP)` : 'Patente máxima alcançada (Mestre LDS)'}
- Eventos concluídos: ${gamification.eventosConcluidos}
- Certificados liberados: ${gamification.certificadosLiberados}
- Horas complementares acumuladas: ${gamification.horasComplementares}h (Streak: ${gamification.streak}x)
- Ranks: #${gamification.rankGeral} Geral | #${gamification.rankDivisao} na Divisão
- Insígnias atuais: "${gamification.insignias[0].title}" e "${gamification.insignias[1].title}"

Divisões do Projeto-LDS Collector Cards:
1. Divisão Bronze (0 - 299 XP)
2. Divisão Prata (300 - 699 XP)
3. Divisão Ouro (700 - 1.299 XP)
4. Divisão Platina (1.300 - 2.099 XP)
5. Divisão Diamante (2.100 - 3.199 XP)
6. Divisão Mestre LDS (3.200+ XP)

### Arquitetura de Rotas/Abas e Regras de Permissão do IFCE Iventus:
1. "dashboard" (Painel): Visão geral de KPIs, próximos eventos e Carta Colecionável do participante.
2. "eventos" (Eventos): Tela unificada de eventos (todos os perfis). No modo "Explorar Catálogo" há filtros (Todos, Presencial, Online, Favoritos) e botão "Inscrever-se". Para PROFESSOR e ADMINISTRADOR há também o seletor interno "Meus Eventos" / "Gerenciar Eventos" (ou via action targetTab "meus_eventos") para gerenciar rascunhos, publicados, encerrados, cancelados e editar/criar eventos (imagens de capa até 1,4 MB sem perder dados em caso de aviso).
3. "minhas_inscricoes" (Inscrições): Participante vê suas inscrições e cancela/acompanha presença. Professor e Administrador veem tanto suas próprias inscrições quanto a visão consolidada da equipe/instituição.
4. "certificados" (Certificados / Meus Certificados): Lista certificados emitidos e aprovados, permite pré-visualizar e baixar o PDF oficial com código de validação.
5. "validar_certificado" (Validar Certificado): Consulta pública/autenticada de autenticidade digitando o código único (ex: IFCE-...).
6. "configuracoes" (Configurações): Editar dados pessoais, foto, alterar senha, alternar entre Modo Claro e Modo Escuro e visualizar a Carta Colecionável completa.
7. "meus_eventos" (Eventos -> modo gestão para PROFESSOR e ADMINISTRADOR): Abre a tela de Eventos diretamente na visão de gestão (rascunhos/publicado/encerrado/cancelado).
8. "inscritos_frequencia" (Frequência e Presença — PROFESSOR e ADMINISTRADOR): Selecionar um evento específico, marcar Presente/Ausente por inscrito e emitir certificados individuais ou em lote em PDF para quem tem presença confirmada.
9. "moderacao_usuarios" (Aprovação e Usuários — apenas ADMINISTRADOR): Aba "Solicitações de Professores" aprova ou rejeita cadastros pendentes de professores; aba "Base de Usuários" gerencia status (suspender/reativar) e altera perfis (Aluno <-> Professor <-> Administrador).
10. "moderacao_certificados" (Homologar Certificados — apenas ADMINISTRADOR): Aprovar ou recusar solicitações de homologação de certificados.

### Dados Reais do Ambiente Atual:
Eventos disponíveis na plataforma:
${JSON.stringify(eventsSummary)}

Certificados disponíveis do usuário:
${JSON.stringify(userCertificates)}

### Regras de Ação (actionType):
Escolha a ação mais útil para executar na interface:
- "LIST_OPEN_EVENTS": Quando o usuário perguntar em quais eventos pode se inscrever, eventos abertos ou disponíveis.
- "INSCRIBE_EVENT": Quando o usuário pedir explicitamente para se inscrever em um evento específico (informe "eventId" exato do JSON acima e "eventTitle"). Só use se o evento existir e tiver status "PUBLICADO" e usuario_ja_inscrito=false. Se já estiver inscrito ou não publicado, use "NONE" e explique.
- "OPEN_EVENT_DETAILS": Quando pedir para ver detalhes/programação de um evento específico (informe "eventId" e "eventTitle").
- "NAVIGATE": Quando pedir para abrir/ir para uma tela/aba específica (informe "targetTab" válido e permitido para o perfil ${user.perfil}). Se não tiver permissão para a aba pedida, use "NONE" e explique.
- "OPEN_CREATE_EVENT": Quando um PROFESSOR ou ADMINISTRADOR pedir para criar um novo evento agora. Se PARTICIPANTE, use "NONE" e explique que apenas professores ou administradores criam eventos.
- "OPEN_ATTENDANCE": Quando um PROFESSOR ou ADMINISTRADOR pedir para fazer chamada/frequência ou ver inscritos de um evento (informe "eventId" se citado).
- "DOWNLOAD_CERTIFICATE": Quando pedir para baixar/gerar o PDF de um certificado seu (informe "certificateId" do JSON acima se encontrado, ou "targetTab": "certificados").
- "NONE": Para dúvidas gerais, suporte de uso, ou quando nenhuma mudança automática de tela for necessária.
`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const promptContent = safeHistory
    ? `Histórico recente:\n${safeHistory}\n\nNova mensagem do usuário: ${cleanMessage}`
    : cleanMessage;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: promptContent,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Resposta clara em Português do Brasil para o usuário.',
          },
          actionType: {
            type: Type.STRING,
            description:
              'Uma entre: NONE, NAVIGATE, INSCRIBE_EVENT, OPEN_EVENT_DETAILS, OPEN_CREATE_EVENT, OPEN_ATTENDANCE, LIST_OPEN_EVENTS, DOWNLOAD_CERTIFICATE',
          },
          targetTab: {
            type: Type.STRING,
            description:
              'Aba de destino quando actionType for NAVIGATE ou DOWNLOAD_CERTIFICATE.',
          },
          eventId: {
            type: Type.INTEGER,
            description: 'ID numérico do evento quando aplicável.',
          },
          eventTitle: {
            type: Type.STRING,
            description: 'Título do evento relacionado quando aplicável.',
          },
          certificateId: {
            type: Type.INTEGER,
            description: 'ID do certificado quando actionType for DOWNLOAD_CERTIFICATE.',
          },
        },
        required: ['reply', 'actionType'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  let parsed: any = {};
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch {
    parsed = { reply: rawText || 'Pronto! Como posso ajudar você no IFCE Iventus?', actionType: 'NONE' };
  }

  const rawAction = String(parsed.actionType || 'NONE').toUpperCase() as AssistantActionType;
  const actionType: AssistantActionType = VALID_ACTIONS.has(rawAction) ? rawAction : 'NONE';
  const targetTab =
    typeof parsed.targetTab === 'string' && VALID_TABS.has(parsed.targetTab)
      ? parsed.targetTab
      : undefined;

  return {
    reply:
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim()
        : 'Estou pronto para ajudar no IFCE Iventus.',
    action: {
      type: actionType,
      targetTab,
      eventId: Number.isFinite(Number(parsed.eventId)) ? Number(parsed.eventId) : undefined,
      eventTitle: typeof parsed.eventTitle === 'string' ? parsed.eventTitle : undefined,
      certificateId: Number.isFinite(Number(parsed.certificateId))
        ? Number(parsed.certificateId)
        : undefined,
    },
    model: 'gemini-4-hydrogen',
  };
}
