import { Certificado, Evento, Inscricao, LeaderboardEntry, Usuario } from '../types/index.js';

export type DivisionId =
  | 'BRONZE'
  | 'PRATA'
  | 'OURO'
  | 'PLATINA'
  | 'DIAMANTE'
  | 'MESTRE_LDS';

export interface DivisionDefinition {
  id: DivisionId;
  name: string;
  shortName: string;
  minXp: number;
  maxXp: number | null;
  frameDescription: string;
  outerBorderGradient: string;
  innerSurfaceGradient: string;
  headerGradient: string;
  centralBandGradient: string;
  glowShadow: string;
  accentText: string;
  badgeText: string;
  progressBarColor: string;
  crestPrimary: string;
  crestSecondary: string;
  crestHighlight: string;
}

export interface InsigniaItem {
  title: string;
  subtitle: string;
  tier: 'emerald' | 'amber' | 'sky' | 'violet';
}

export interface GamificationSummary {
  xpTotal: number;
  xpFromCertificates: number;
  xpFromAttendance: number;
  level: number;
  xpInLevel: number;
  xpPerLevel: number;
  levelProgressPercent: number;
  division: DivisionDefinition;
  nextDivision: DivisionDefinition | null;
  progressPercent: number;
  xpToNextDivision: number;
  eventosConcluidos: number;
  certificadosLiberados: number;
  horasComplementares: number;
  streak: number;
  rankGeral: number;
  totalRankedUsers: number;
  rankDivisao: number;
  totalUsersInDivision: number;
  insignias: [InsigniaItem, InsigniaItem];
}

export const DIVISIONS: DivisionDefinition[] = [
  {
    id: 'BRONZE',
    name: 'Divisão Bronze',
    shortName: 'Bronze',
    minXp: 0,
    maxXp: 299,
    frameDescription: 'Moldura cobre & bronze forjado',
    outerBorderGradient:
      'from-[#b46934] via-[#e29a5e] to-[#7c3f16]',
    innerSurfaceGradient:
      'from-[#26160d] via-[#1c120d] to-[#120b08]',
    headerGradient:
      'from-[#8d491e] via-[#b86f38] to-[#743914]',
    centralBandGradient:
      'from-[#170e09] via-[#2b180e] to-[#140b07]',
    glowShadow: 'shadow-[0_20px_50px_-15px_rgba(180,105,52,0.45)]',
    accentText: 'text-amber-300',
    badgeText: 'text-amber-200',
    progressBarColor: 'from-amber-700 via-orange-500 to-amber-400',
    crestPrimary: '#c9783e',
    crestSecondary: '#7c3c13',
    crestHighlight: '#f4ba82',
  },
  {
    id: 'PRATA',
    name: 'Divisão Prata',
    shortName: 'Prata',
    minXp: 300,
    maxXp: 699,
    frameDescription: 'Moldura metálica prateada escovada',
    outerBorderGradient:
      'from-[#64748b] via-[#f1f5f9] to-[#475569]',
    innerSurfaceGradient:
      'from-[#161e2b] via-[#101722] to-[#0b1018]',
    headerGradient:
      'from-[#475569] via-[#94a3b8] to-[#334155]',
    centralBandGradient:
      'from-[#0f172a] via-[#1e293b] to-[#090d16]',
    glowShadow: 'shadow-[0_20px_50px_-15px_rgba(148,163,184,0.45)]',
    accentText: 'text-slate-200',
    badgeText: 'text-slate-100',
    progressBarColor: 'from-slate-500 via-slate-300 to-white',
    crestPrimary: '#cbd5e1',
    crestSecondary: '#475569',
    crestHighlight: '#f8fafc',
  },
  {
    id: 'OURO',
    name: 'Divisão Ouro',
    shortName: 'Ouro',
    minXp: 700,
    maxXp: 1299,
    frameDescription: 'Moldura dourada solar brilhante',
    outerBorderGradient:
      'from-[#b45309] via-[#fde047] to-[#ca8a04]',
    innerSurfaceGradient:
      'from-[#241b08] via-[#1a1306] to-[#110c04]',
    headerGradient:
      'from-[#92400e] via-[#eab308] to-[#78350f]',
    centralBandGradient:
      'from-[#1a1204] via-[#2b1e06] to-[#120c02]',
    glowShadow: 'shadow-[0_20px_55px_-14px_rgba(234,179,8,0.48)]',
    accentText: 'text-yellow-300',
    badgeText: 'text-amber-100',
    progressBarColor: 'from-amber-500 via-yellow-300 to-amber-200',
    crestPrimary: '#facc15',
    crestSecondary: '#a16207',
    crestHighlight: '#fef9c3',
  },
  {
    id: 'PLATINA',
    name: 'Divisão Platina',
    shortName: 'Platina',
    minXp: 1300,
    maxXp: 2099,
    frameDescription: 'Moldura ciano-platinado cristalino',
    outerBorderGradient:
      'from-[#0891b2] via-[#a5f3fc] to-[#0f766e]',
    innerSurfaceGradient:
      'from-[#0d2229] via-[#091920] to-[#061117]',
    headerGradient:
      'from-[#0e7490] via-[#22d3ee] to-[#115e59]',
    centralBandGradient:
      'from-[#07181f] via-[#0d2934] to-[#051116]',
    glowShadow: 'shadow-[0_20px_55px_-14px_rgba(34,211,238,0.46)]',
    accentText: 'text-cyan-300',
    badgeText: 'text-cyan-100',
    progressBarColor: 'from-teal-500 via-cyan-300 to-sky-100',
    crestPrimary: '#22d3ee',
    crestSecondary: '#0e7490',
    crestHighlight: '#ecfeff',
  },
  {
    id: 'DIAMANTE',
    name: 'Divisão Diamante',
    shortName: 'Diamante',
    minXp: 2100,
    maxXp: 3199,
    frameDescription: 'Moldura azul-safira prismática',
    outerBorderGradient:
      'from-[#1d4ed8] via-[#93c5fd] to-[#4338ca]',
    innerSurfaceGradient:
      'from-[#0f1735] via-[#0b122a] to-[#070b1c]',
    headerGradient:
      'from-[#1e40af] via-[#3b82f6] to-[#312e81]',
    centralBandGradient:
      'from-[#090f24] via-[#141f45] to-[#070b1b]',
    glowShadow: 'shadow-[0_20px_60px_-14px_rgba(59,130,246,0.52)]',
    accentText: 'text-sky-300',
    badgeText: 'text-blue-100',
    progressBarColor: 'from-indigo-500 via-blue-400 to-sky-200',
    crestPrimary: '#60a5fa',
    crestSecondary: '#1e3a8a',
    crestHighlight: '#eff6ff',
  },
  {
    id: 'MESTRE_LDS',
    name: 'Divisão Mestre LDS',
    shortName: 'Mestre LDS',
    minXp: 3200,
    maxXp: null,
    frameDescription: 'Moldura roxo-real & ouro cósmico',
    outerBorderGradient:
      'from-[#7e22ce] via-[#fbbf24] to-[#581c87]',
    innerSurfaceGradient:
      'from-[#1d0f2e] via-[#140a22] to-[#0c0615]',
    headerGradient:
      'from-[#6b21a8] via-[#a855f7] to-[#b45309]',
    centralBandGradient:
      'from-[#130920] via-[#271141] to-[#1a0d16]',
    glowShadow: 'shadow-[0_22px_65px_-14px_rgba(168,85,247,0.58)]',
    accentText: 'text-amber-300',
    badgeText: 'text-purple-100',
    progressBarColor: 'from-purple-500 via-fuchsia-400 to-amber-300',
    crestPrimary: '#fbbf24',
    crestSecondary: '#6b21a8',
    crestHighlight: '#fef3c7',
  },
];

export const XP_PER_CERTIFICATE = 150;
export const XP_PER_CONFIRMED_ATTENDANCE = 50;

export function getDivisionForXp(xp: number): DivisionDefinition {
  for (let i = DIVISIONS.length - 1; i >= 0; i--) {
    if (xp >= DIVISIONS[i].minXp) {
      return DIVISIONS[i];
    }
  }
  return DIVISIONS[0];
}

function getNextDivision(current: DivisionDefinition): DivisionDefinition | null {
  const idx = DIVISIONS.findIndex((d) => d.id === current.id);
  if (idx >= 0 && idx < DIVISIONS.length - 1) {
    return DIVISIONS[idx + 1];
  }
  return null;
}

function doesCertificateBelongToUser(
  cert: Certificado,
  user: Pick<Usuario, 'id_usuario' | 'nome'>
): boolean {
  if (cert.status_aprovacao === 'RECUSADO') return false;
  if (cert.id_usuario && cert.id_usuario === user.id_usuario) return true;
  if (
    cert.participante_nome &&
    user.nome &&
    cert.participante_nome.trim().toLowerCase() === user.nome.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

function computeRawStatsForUser(
  user: Pick<Usuario, 'id_usuario' | 'nome'>,
  certificados: Certificado[],
  inscricoes: Inscricao[],
  eventos: Evento[]
) {
  const userCerts = certificados.filter((c) => doesCertificateBelongToUser(c, user));
  const confirmedAttendances = inscricoes.filter(
    (i) => i.id_usuario === user.id_usuario && i.status === 'CONFIRMADA' && i.presente === true
  );

  const certificadosLiberados = userCerts.length;
  const xpFromCertificates = certificadosLiberados * XP_PER_CERTIFICATE;
  const xpFromAttendance = confirmedAttendances.length * XP_PER_CONFIRMED_ATTENDANCE;
  const xpTotal = xpFromCertificates + xpFromAttendance;

  // Deduplicate completed events from both certificates and confirmed attendance
  const completedKeys = new Set<string>();
  userCerts.forEach((c) => {
    if (c.id_evento) {
      completedKeys.add(`id:${c.id_evento}`);
    } else if (c.evento_titulo) {
      completedKeys.add(`title:${c.evento_titulo.trim().toLowerCase()}`);
    } else {
      completedKeys.add(`cert:${c.id_certificado}`);
    }
  });
  confirmedAttendances.forEach((i) => {
    if (i.evento_id) {
      completedKeys.add(`id:${i.evento_id}`);
    } else if (i.evento_titulo) {
      completedKeys.add(`title:${i.evento_titulo.trim().toLowerCase()}`);
    } else {
      completedKeys.add(`insc:${i.id_inscricao}`);
    }
  });

  const eventosConcluidos = completedKeys.size;

  const certHours = userCerts.reduce((acc, c) => acc + (c.carga_horaria || 20), 0);
  const attendanceOnlyBonusHours =
    confirmedAttendances.length > userCerts.length
      ? (confirmedAttendances.length - userCerts.length) * 4
      : 0;
  const horasComplementares = certHours + attendanceOnlyBonusHours;

  // Consecutive attendance/certification streak across chronological user inscriptions
  const userInscriptions = inscricoes
    .filter((i) => i.id_usuario === user.id_usuario && i.status === 'CONFIRMADA')
    .sort((a, b) => a.id_inscricao - b.id_inscricao);

  let streak = 0;
  for (let idx = userInscriptions.length - 1; idx >= 0; idx--) {
    const insc = userInscriptions[idx];
    if (insc.presente === true) {
      streak += 1;
    } else if (insc.presente === false) {
      break;
    }
  }
  if (streak === 0 && eventosConcluidos > 0) {
    streak = eventosConcluidos;
  }

  // Also ensure any known organizer activity doesn't break if needed; XP stays participant-focused
  void eventos;

  return {
    xpTotal,
    xpFromCertificates,
    xpFromAttendance,
    eventosConcluidos,
    certificadosLiberados,
    horasComplementares,
    streak,
  };
}

function buildInsignias(
  user: Pick<Usuario, 'perfil'>,
  xpTotal: number,
  certificadosLiberados: number,
  eventosConcluidos: number,
  horasComplementares: number
): [InsigniaItem, InsigniaItem] {
  let primary: InsigniaItem;
  if (xpTotal >= 3200) {
    primary = {
      title: 'Mestre Científico',
      subtitle: 'Elite Projeto-LDS',
      tier: 'violet',
    };
  } else if (xpTotal >= 2100) {
    primary = {
      title: 'Pesquisador Diamante',
      subtitle: 'Alta Excelência',
      tier: 'sky',
    };
  } else if (xpTotal >= 1300) {
    primary = {
      title: 'Acadêmico Platina',
      subtitle: 'Trilha Consolidada',
      tier: 'sky',
    };
  } else if (xpTotal >= 700) {
    primary = {
      title: 'Explorador Ouro',
      subtitle: 'Domínio Científico',
      tier: 'amber',
    };
  } else if (xpTotal >= 300) {
    primary = {
      title: 'Explorador Acadêmico II',
      subtitle: 'Avanço em Extensão',
      tier: 'emerald',
    };
  } else {
    primary = {
      title: 'Explorador Acadêmico I',
      subtitle: 'Trilha Inicial IFCE',
      tier: 'emerald',
    };
  }

  let secondary: InsigniaItem;
  if (user.perfil === 'PROFESSOR') {
    secondary = {
      title: 'Docente Organizador',
      subtitle: 'Coordenação IFCE',
      tier: 'amber',
    };
  } else if (user.perfil === 'ADMINISTRADOR') {
    secondary = {
      title: 'Guardião Institucional',
      subtitle: 'Gestão Iventus',
      tier: 'violet',
    };
  } else if (certificadosLiberados >= 5) {
    secondary = {
      title: 'Colecionador de Saberes',
      subtitle: `${certificadosLiberados} Certificados`,
      tier: 'amber',
    };
  } else if (eventosConcluidos >= 2 || horasComplementares >= 40) {
    secondary = {
      title: 'Participante Assíduo',
      subtitle: `${horasComplementares}h Acumuladas`,
      tier: 'emerald',
    };
  } else if (certificadosLiberados >= 1 || eventosConcluidos >= 1) {
    secondary = {
      title: 'Primeira Conquista',
      subtitle: 'Presença Validada',
      tier: 'amber',
    };
  } else {
    secondary = {
      title: 'Participante Assíduo',
      subtitle: 'Pronto para Eventos',
      tier: 'sky',
    };
  }

  return [primary, secondary];
}

export const XP_PER_LEVEL = 120;

export function calculateUserGamification(
  user: Pick<Usuario, 'id_usuario' | 'nome' | 'perfil'>,
  certificados: Certificado[],
  inscricoes: Inscricao[],
  eventos: Evento[],
  allUsers: Usuario[] = [],
  globalRanking: LeaderboardEntry[] = []
): GamificationSummary {
  const stats = computeRawStatsForUser(user, certificados, inscricoes, eventos);
  const division = getDivisionForXp(stats.xpTotal);
  const nextDivision = getNextDivision(division);
  const level = Math.floor(stats.xpTotal / XP_PER_LEVEL) + 1;
  const xpInLevel = stats.xpTotal % XP_PER_LEVEL;
  const levelProgressPercent = Math.round((xpInLevel / XP_PER_LEVEL) * 100);

  let progressPercent = 100;
  let xpToNextDivision = 0;
  if (nextDivision) {
    const span = nextDivision.minXp - division.minXp;
    const gained = stats.xpTotal - division.minXp;
    progressPercent = Math.max(0, Math.min(100, Math.round((gained / span) * 100)));
    xpToNextDivision = Math.max(0, nextDivision.minXp - stats.xpTotal);
  }

  let leaderboard: Array<{
    id_usuario: number;
    nome: string;
    xp: number;
    divisionId: DivisionId;
  }> = [];

  if (globalRanking.length > 0) {
    const mergedMap = new Map<
      number,
      { id_usuario: number; nome: string; xp: number; divisionId: DivisionId }
    >();
    globalRanking.forEach((r) => {
      mergedMap.set(r.id_usuario, {
        id_usuario: r.id_usuario,
        nome: r.nome,
        xp: r.xpTotal,
        divisionId: r.divisionId,
      });
    });
    mergedMap.set(user.id_usuario, {
      id_usuario: user.id_usuario,
      nome: user.nome,
      xp: stats.xpTotal,
      divisionId: division.id,
    });
    leaderboard = Array.from(mergedMap.values()).sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp;
      return a.id_usuario - b.id_usuario;
    });
  } else {
    // Compute competitive ranking across available users
    const candidateMap = new Map<number, Pick<Usuario, 'id_usuario' | 'nome' | 'perfil'>>();
    allUsers.forEach((u) => {
      if (u.id_usuario) candidateMap.set(u.id_usuario, u);
    });
    candidateMap.set(user.id_usuario, user);

    leaderboard = Array.from(candidateMap.values())
      .map((candidate) => {
        const candidateStats = computeRawStatsForUser(
          candidate,
          certificados,
          inscricoes,
          eventos
        );
        return {
          id_usuario: candidate.id_usuario,
          nome: candidate.nome,
          xp: candidateStats.xpTotal,
          divisionId: getDivisionForXp(candidateStats.xpTotal).id,
        };
      })
      .sort((a, b) => {
        if (b.xp !== a.xp) return b.xp - a.xp;
        return a.id_usuario - b.id_usuario;
      });
  }

  const generalIndex = leaderboard.findIndex((entry) => entry.id_usuario === user.id_usuario);
  const rankGeral = generalIndex >= 0 ? generalIndex + 1 : 1;

  const sameDivision = leaderboard.filter((entry) => entry.divisionId === division.id);
  const divisionIndex = sameDivision.findIndex((entry) => entry.id_usuario === user.id_usuario);
  const rankDivisao = divisionIndex >= 0 ? divisionIndex + 1 : 1;

  const insignias = buildInsignias(
    user,
    stats.xpTotal,
    stats.certificadosLiberados,
    stats.eventosConcluidos,
    stats.horasComplementares
  );

  return {
    ...stats,
    level,
    xpInLevel,
    xpPerLevel: XP_PER_LEVEL,
    levelProgressPercent,
    division,
    nextDivision,
    progressPercent,
    xpToNextDivision,
    rankGeral,
    totalRankedUsers: Math.max(1, leaderboard.length),
    rankDivisao,
    totalUsersInDivision: Math.max(1, sameDivision.length),
    insignias,
  };
}
