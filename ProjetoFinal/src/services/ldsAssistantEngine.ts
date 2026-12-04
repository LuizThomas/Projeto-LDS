import { Certificado, Evento, Inscricao, LeaderboardEntry, Usuario } from '../types';
import { ActiveTab } from '../components/layout/Sidebar';
import { calculateUserGamification } from '../utils/gamification';

export type LdsActionType =
  | 'NONE'
  | 'NAVIGATE'
  | 'INSCRIBE_EVENT'
  | 'OPEN_EVENT_DETAILS'
  | 'OPEN_CREATE_EVENT'
  | 'OPEN_ATTENDANCE'
  | 'LIST_OPEN_EVENTS'
  | 'DOWNLOAD_CERTIFICATE';

export interface LdsAction {
  type: LdsActionType;
  targetTab?: ActiveTab;
  eventId?: number;
  eventTitle?: string;
  certificateId?: number;
}

export interface LdsMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedEvents?: Evento[];
  actionAppliedLabel?: string;
  isError?: boolean;
}

export interface LdsLocalContext {
  currentUser: Usuario;
  currentTab: ActiveTab;
  eventos: Evento[];
  inscricoes: Inscricao[];
  certificados: Certificado[];
  allUsers?: Usuario[];
  ranking?: LeaderboardEntry[];
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function findMatchingEvento(query: string, eventos: Evento[]): Evento | null {
  const cleanQuery = normalizeText(query);
  if (!cleanQuery) return null;

  // Check explicit numeric ID like "#3" or "evento 3"
  const idMatch = cleanQuery.match(/(?:#|evento\s+)(\d+)\b/);
  if (idMatch) {
    const id = Number(idMatch[1]);
    const byId = eventos.find((e) => e.id_evento === id);
    if (byId) return byId;
  }

  // Exact or substring match against full title
  const exact = eventos.find((e) => cleanQuery.includes(normalizeText(e.titulo)));
  if (exact) return exact;

  // Token overlap scoring (handles partial names like "me inscreva no evento python" or "semana de computacao")
  const stopWords = new Set([
    'me',
    'inscreva',
    'inscrever',
    'inscricao',
    'fazer',
    'quero',
    'entrar',
    'participar',
    'no',
    'na',
    'em',
    'do',
    'da',
    'de',
    'o',
    'a',
    'os',
    'as',
    'evento',
    'eventos',
    'abrir',
    'detalhes',
    'ver',
    'frequencia',
    'presenca',
    'chamada',
    'por',
    'favor',
    'sobre',
    'para',
    'com',
  ]);

  const queryTokens = cleanQuery
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (queryTokens.length === 0) return null;

  let bestEvento: Evento | null = null;
  let bestScore = 0;

  for (const ev of eventos) {
    const titleNorm = normalizeText(ev.titulo);
    const localNorm = normalizeText(ev.local || '');
    let score = 0;
    for (const tok of queryTokens) {
      if (titleNorm.includes(tok)) score += 3;
      else if (localNorm.includes(tok)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestEvento = ev;
    }
  }

  return bestScore >= 3 ? bestEvento : null;
}

export function getOpenAvailableEvents(
  eventos: Evento[],
  inscricoes: Inscricao[],
  userId: number
): Evento[] {
  const subscribedIds = new Set(
    inscricoes
      .filter((i) => i.id_usuario === userId && i.status === 'CONFIRMADA')
      .map((i) => i.evento_id)
      .filter((id): id is number => typeof id === 'number')
  );

  return eventos.filter((e) => e.status === 'PUBLICADO' && !subscribedIds.has(e.id_evento));
}

export function resolveLocalLdsAssistant(
  rawPrompt: string,
  ctx: LdsLocalContext
): { reply: string; action: LdsAction; suggestedEvents?: Evento[] } {
  const q = normalizeText(rawPrompt);
  const role = ctx.currentUser.perfil;
  const openEvents = getOpenAvailableEvents(ctx.eventos, ctx.inscricoes, ctx.currentUser.id_usuario);
  const myCerts = ctx.certificados.filter(
    (c) =>
      (c.id_usuario && c.id_usuario === ctx.currentUser.id_usuario) ||
      c.participante_nome?.trim().toLowerCase() === ctx.currentUser.nome.trim().toLowerCase()
  );

  // 0. Gamification: Patente, XP, Nível, Divisão, Ranking, Carta Colecionável
  if (
    q.includes('patente') ||
    q.includes('divisao') ||
    q.includes('xp') ||
    q.includes('nivel') ||
    q.includes('carta') ||
    q.includes('rank') ||
    q.includes('insignia') ||
    q.includes('gamific') ||
    q.includes('horas complementares')
  ) {
    const g = calculateUserGamification(
      ctx.currentUser,
      ctx.certificados,
      ctx.inscricoes,
      ctx.eventos,
      ctx.allUsers || [],
      ctx.ranking || []
    );
    const nextInfo = g.nextDivision
      ? `Faltam ${g.xpToNextDivision.toLocaleString('pt-BR')} XP para alcançar a ${g.nextDivision.name}.`
      : 'Você já alcançou a patente máxima: Divisão Mestre LDS!';
    const targetCardTab: ActiveTab =
      q.includes('perfil') || role !== 'PARTICIPANTE' ? 'configuracoes' : 'dashboard';
    return {
      reply: `Seu status atual no Projeto-LDS:\n• Patente: ${g.division.name} (Nível ${g.level} • ${g.xpTotal.toLocaleString('pt-BR')} XP)\n• Ranks: #${g.rankGeral} Geral | #${g.rankDivisao} na Divisão\n• Conquistas: ${g.eventosConcluidos} evento(s), ${g.certificadosLiberados} certificado(s), ${g.horasComplementares}h\n• Insígnias: ${g.insignias[0].title} & ${g.insignias[1].title}\n${nextInfo}`,
      action:
        q.includes('abrir') || q.includes('ver carta') || q.includes('mostrar carta')
          ? { type: 'NAVIGATE', targetTab: targetCardTab }
          : { type: 'NONE' },
    };
  }

  // 1. Ask which events user can enroll in
  if (
    (q.includes('quais') || q.includes('qual') || q.includes('listar') || q.includes('disponiveis') || q.includes('abertos')) &&
    (q.includes('evento') || q.includes('inscrever') || q.includes('participar'))
  ) {
    if (openEvents.length === 0) {
      return {
        reply:
          'No momento você já está inscrito(a) em todos os eventos publicados ou não há novos eventos abertos. Você pode revisar suas participações na aba Inscrições.',
        action: { type: 'LIST_OPEN_EVENTS' },
      };
    }
    const lista = openEvents
      .slice(0, 5)
      .map((e) => `• ${e.titulo} (${e.modalidade} · ${e.data_formatada || e.data_inicio})`)
      .join('\n');
    return {
      reply: `Encontrei ${openEvents.length} evento(s) aberto(s) para você se inscrever agora:\n${lista}\nClique em "Inscrever-se" em qualquer card abaixo ou me peça "Me inscreva no evento [nome]".`,
      action: { type: 'LIST_OPEN_EVENTS' },
      suggestedEvents: openEvents.slice(0, 5),
    };
  }

  // 2. Enroll in specific event
  if (
    q.includes('inscrev') ||
    q.includes('fazer inscricao') ||
    q.includes('matricular') ||
    (q.includes('participar') && q.includes('evento'))
  ) {
    const matched = findMatchingEvento(rawPrompt, ctx.eventos);
    if (!matched) {
      if (openEvents.length > 0) {
        return {
          reply:
            'Não identifiquei exatamente o nome do evento no seu pedido. Veja abaixo os eventos abertos e clique em "Inscrever-se" no que desejar:',
          action: { type: 'LIST_OPEN_EVENTS' },
          suggestedEvents: openEvents.slice(0, 4),
        };
      }
      return {
        reply:
          'Não encontrei esse evento no catálogo. Abra a aba Eventos para conferir a programação publicada.',
        action: { type: 'NAVIGATE', targetTab: 'eventos' },
      };
    }

    const alreadyEnrolled = ctx.inscricoes.some(
      (i) =>
        i.id_usuario === ctx.currentUser.id_usuario &&
        i.status === 'CONFIRMADA' &&
        i.evento_id === matched.id_evento
    );

    if (alreadyEnrolled) {
      return {
        reply: `Você já está inscrito(a) no evento "${matched.titulo}". Vou abrir suas inscrições para você acompanhar os detalhes e sua frequência.`,
        action: { type: 'NAVIGATE', targetTab: 'minhas_inscricoes', eventId: matched.id_evento },
      };
    }

    if (matched.status !== 'PUBLICADO') {
      return {
        reply: `O evento "${matched.titulo}" está com status ${matched.status} e não aceita novas inscrições no momento.`,
        action: { type: 'OPEN_EVENT_DETAILS', eventId: matched.id_evento, eventTitle: matched.titulo },
      };
    }

    return {
      reply: `Inscrição solicitada para "${matched.titulo}" (${matched.modalidade} · ${matched.local}). Confirmando sua vaga na plataforma agora!`,
      action: { type: 'INSCRIBE_EVENT', eventId: matched.id_evento, eventTitle: matched.titulo },
    };
  }

  // 3. Attendance / Chamada
  if (q.includes('frequencia') || q.includes('presenca') || q.includes('chamada') || q.includes('lista de inscritos')) {
    if (role === 'PARTICIPANTE') {
      return {
        reply:
          'Como participante, você pode acompanhar seu status de presença na aba Inscrições. Apenas professores organizadores e administradores registram chamadas.',
        action: { type: 'NAVIGATE', targetTab: 'minhas_inscricoes' },
      };
    }
    const matched = findMatchingEvento(rawPrompt, ctx.eventos);
    if (role === 'PROFESSOR') {
      return {
        reply: matched
          ? `Abrindo o controle de inscritos e frequência para "${matched.titulo}". Selecione Presente ou Ausente para cada participante e depois emita os certificados em PDF.`
          : 'Para registrar presença: abra "Frequência e Presença", escolha o evento desejado no seletor superior e marque "Presente" ou "Ausente" em cada aluno. Estou levando você para lá.',
        action: matched
          ? { type: 'OPEN_ATTENDANCE', eventId: matched.id_evento, eventTitle: matched.titulo }
          : { type: 'NAVIGATE', targetTab: 'inscritos_frequencia' },
      };
    }
    return {
      reply:
        'Administradores podem acompanhar todas as inscrições em Inscrições ("Todas da Instituição") ou abrir o controle de presença por evento. Levando você à aba de frequência.',
      action: matched
        ? { type: 'OPEN_ATTENDANCE', eventId: matched.id_evento, eventTitle: matched.titulo }
        : { type: 'NAVIGATE', targetTab: 'inscritos_frequencia' },
    };
  }

  // 4. Certificates: validate, issue, download
  if (q.includes('certificado') || q.includes('pdf') || q.includes('validar') || q.includes('autenticidade')) {
    if (q.includes('validar') || q.includes('codigo') || q.includes('autenticidade')) {
      return {
        reply:
          'Para validar um certificado oficial, acesse "Validar Certificado" na barra lateral, informe o código único (ex: IFCE-...) e clique em "Verificar Certificado". Estou abrindo essa tela para você.',
        action: { type: 'NAVIGATE', targetTab: 'validar_certificado' },
      };
    }

    if (q.includes('baixar') || q.includes('download') || q.includes('gerar meu')) {
      if (myCerts.length > 0) {
        const matchedCert =
          myCerts.find((c) => q.includes(normalizeText(c.evento_titulo || ''))) || myCerts[0];
        return {
          reply: `Gerando o PDF oficial do seu certificado de "${matchedCert.evento_titulo}" (Chave ${matchedCert.codigo_validacao}). Você também pode visualizar todos na aba Certificados.`,
          action: {
            type: 'DOWNLOAD_CERTIFICATE',
            certificateId: matchedCert.id_certificado,
            targetTab: 'certificados',
          },
        };
      }
      return {
        reply:
          'Você ainda não possui certificados emitidos. Assim que tiver presença confirmada em um evento e o docente emitir seu certificado, ele ficará disponível na aba Certificados.',
        action: { type: 'NAVIGATE', targetTab: 'certificados' },
      };
    }

    if (role === 'ADMINISTRADOR' && (q.includes('homologar') || q.includes('aprovar'))) {
      return {
        reply:
          'Como Administrador, você homologa solicitações de certificados na aba "Homologar Certificados". Abrindo essa seção agora.',
        action: { type: 'NAVIGATE', targetTab: 'moderacao_certificados' },
      };
    }

    return {
      reply:
        role === 'PARTICIPANTE'
          ? 'Seus certificados ficam na aba "Certificados" após a confirmação de presença pelo professor. Lá você pode pré-visualizar e baixar o PDF oficial ou validar a chave única em "Validar Certificado".'
          : 'Professores emitem certificados individuais ou em lote na aba "Frequência e Presença" para participantes marcados como Presente. Seus certificados pessoais também ficam na aba "Meus Certificados".',
      action: { type: 'NAVIGATE', targetTab: 'certificados' },
    };
  }

  // 5. Create or Edit Event
  if (q.includes('criar evento') || q.includes('novo evento') || q.includes('editar evento') || q.includes('imagem') || q.includes('banner')) {
    if (role === 'PARTICIPANTE') {
      return {
        reply:
          'Apenas usuários com perfil Professor (aprovado) ou Administrador podem criar e editar eventos no IFCE Iventus.',
        action: { type: 'NONE' },
      };
    }
    if (q.includes('editar')) {
      return {
        reply:
          'Para editar um evento, acesse "Eventos" -> "Meus Eventos" (ou "Gerenciar Eventos" no Admin) e clique no ícone de lápis. Caso envie uma imagem acima de 1,4 MB, o sistema avisa sem apagar seus dados preenchidos.',
        action: { type: 'NAVIGATE', targetTab: 'meus_eventos' },
      };
    }
    return {
      reply:
        'Abrindo o formulário de criação de evento! Lembre-se: imagens de capa aceitam PNG, JPG ou WEBP com até 1,4 MB.',
      action: { type: 'OPEN_CREATE_EVENT' },
    };
  }

  // 6. Admin: approve professors / change user roles
  if (
    q.includes('aprovar') ||
    q.includes('professor') ||
    q.includes('perfil') ||
    q.includes('usuario') ||
    q.includes('transformar')
  ) {
    if (role === 'ADMINISTRADOR') {
      return {
        reply:
          'Na aba "Aprovação e Usuários", você encontra apenas solicitações de professores na guia "Solicitações de Professores", e na guia "Base de Usuários" pode alterar o perfil de qualquer conta (Aluno, Professor ou Administrador) ou suspender/reativar acessos.',
        action: { type: 'NAVIGATE', targetTab: 'moderacao_usuarios' },
      };
    }
    return {
      reply:
        'A aprovação de novos professores e alteração de perfis de usuários são funções exclusivas do Administrador em "Aprovação e Usuários".',
      action: { type: 'NONE' },
    };
  }

  // 7. Navigation commands
  if (q.includes('minhas inscricoes') || (q.includes('abrir') && q.includes('inscric'))) {
    return {
      reply: 'Abrindo a tela de Inscrições para você acompanhar suas vagas e frequências.',
      action: { type: 'NAVIGATE', targetTab: 'minhas_inscricoes' },
    };
  }

  if (q.includes('catalogo') || q.includes('ver eventos') || q.includes('ir para eventos')) {
    return {
      reply: 'Levando você para o catálogo completo de Eventos do IFCE Iventus.',
      action: { type: 'NAVIGATE', targetTab: 'eventos' },
    };
  }

  if (q.includes('configurac') || q.includes('perfil') || q.includes('tema') || q.includes('senha')) {
    return {
      reply: 'Abrindo Configurações onde você pode editar seus dados, foto, senha e alternar entre modo claro e escuro.',
      action: { type: 'NAVIGATE', targetTab: 'configuracoes' },
    };
  }

  if (q.includes('detalhe') || q.includes('sobre o evento')) {
    const matched = findMatchingEvento(rawPrompt, ctx.eventos);
    if (matched) {
      return {
        reply: `Abrindo os detalhes completos de "${matched.titulo}".`,
        action: { type: 'OPEN_EVENT_DETAILS', eventId: matched.id_evento, eventTitle: matched.titulo },
      };
    }
  }

  // Default contextual system guide
  const roleCapabilities =
    role === 'ADMINISTRADOR'
      ? 'Como Administrador, posso abrir a fila de professores/usuários, gerenciar eventos, homologar certificados ou inscrever você em eventos.'
      : role === 'PROFESSOR'
      ? 'Como Professor, posso abrir criação de eventos, levar você ao controle de presença por evento, listar eventos abertos ou fazer sua inscrição.'
      : 'Como Participante, posso listar eventos disponíveis, inscrever você em um evento, abrir seus certificados em PDF ou validar códigos.';

  return {
    reply: `Olá, ${ctx.currentUser.nome.split(' ')[0]}! Sou o LDS.IA, seu guia no IFCE Iventus. ${roleCapabilities}\nExperimente perguntar: "Qual minha patente e XP?" ou "Quais eventos posso me inscrever?".`,
    action: { type: 'NONE' },
  };
}
