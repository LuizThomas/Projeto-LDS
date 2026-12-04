import React from 'react';
import { Award, Crown, Medal, Trophy, User as UserIcon } from 'lucide-react';
import { LeaderboardEntry } from '../../types';
import { DIVISIONS, DivisionId } from '../../utils/gamification';

interface LeaderboardPodiumProps {
  ranking: LeaderboardEntry[];
  currentUserId: number;
  currentUserRank: number;
}

const getDivisionShortName = (divisionId: DivisionId): string => {
  return DIVISIONS.find((d) => d.id === divisionId)?.shortName || 'Bronze';
};

const getDivisionPillClasses = (divisionId: DivisionId): string => {
  switch (divisionId) {
    case 'MESTRE_LDS':
      return 'bg-purple-500/20 text-purple-200 border-purple-400/50';
    case 'DIAMANTE':
      return 'bg-blue-500/20 text-sky-200 border-sky-400/50';
    case 'PLATINA':
      return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50';
    case 'OURO':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/60';
    case 'PRATA':
      return 'bg-slate-400/20 text-slate-200 border-slate-300/50';
    default:
      return 'bg-orange-700/25 text-amber-200 border-orange-500/50';
  }
};

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({
  ranking,
  currentUserId,
  currentUserRank,
}) => {
  const topThree = ranking.slice(0, 3);
  const runnersUp = ranking.slice(3, 6);

  // Order for visual desktop podium: #2 Left | #1 Center (elevated) | #3 Right
  const podiumSlots: Array<{
    rank: 1 | 2 | 3;
    entry: LeaderboardEntry | null;
    mobileOrder: string;
    desktopOrder: string;
    heightClass: string;
    ringGradient: string;
    cardSurface: string;
    rankBadgeBg: string;
    label: string;
  }> = [
    {
      rank: 2,
      entry: topThree[1] || null,
      mobileOrder: 'order-2 md:order-1',
      desktopOrder: '',
      heightClass: 'md:mt-6',
      ringGradient: 'from-slate-200 via-slate-400 to-slate-600',
      cardSurface:
        'bg-gradient-to-b from-slate-100/90 via-white/85 to-slate-50/90 dark:from-slate-800/85 dark:via-slate-900/85 dark:to-slate-900/95 border-slate-300/80 dark:border-slate-600/70 shadow-md',
      rankBadgeBg: 'bg-slate-300 text-slate-900 border-white',
      label: '2° Lugar',
    },
    {
      rank: 1,
      entry: topThree[0] || null,
      mobileOrder: 'order-1 md:order-2',
      desktopOrder: '',
      heightClass: 'md:pb-7',
      ringGradient: 'from-yellow-300 via-amber-400 to-yellow-600',
      cardSurface:
        'bg-gradient-to-b from-amber-50/95 via-white/90 to-amber-50/60 dark:from-amber-950/45 dark:via-slate-900/90 dark:to-slate-900/95 border-amber-400/75 dark:border-amber-500/60 shadow-xl shadow-amber-500/15',
      rankBadgeBg: 'bg-amber-400 text-slate-950 border-yellow-200',
      label: '1° Lugar',
    },
    {
      rank: 3,
      entry: topThree[2] || null,
      mobileOrder: 'order-3 md:order-3',
      desktopOrder: '',
      heightClass: 'md:mt-10',
      ringGradient: 'from-amber-600 via-orange-400 to-amber-900',
      cardSurface:
        'bg-gradient-to-b from-orange-50/85 via-white/85 to-orange-50/50 dark:from-orange-950/35 dark:via-slate-900/85 dark:to-slate-900/95 border-amber-700/45 dark:border-orange-700/50 shadow-md',
      rankBadgeBg: 'bg-amber-700 text-white border-orange-300/70',
      label: '3° Lugar',
    },
  ];

  return (
    <section
      id="podium-lideres"
      aria-label="Pódio de Líderes Global"
      className="bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800/80 shadow-lg p-5 sm:p-6 space-y-6 transition-all duration-300"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/35 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              Pódio de Líderes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Classificação global por XP acumulado em certificados e presenças confirmadas.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0 w-fit">
          <Medal className="w-4 h-4 shrink-0" />
          <span>Sua posição: #{currentUserRank} Geral</span>
        </div>
      </div>

      {/* Top 3 Visual Podium Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
        {podiumSlots.map((slot) => {
          const entry = slot.entry;
          const isMe = entry?.id_usuario === currentUserId;
          const initials = entry
            ? entry.nome
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join('')
            : '';

          return (
            <div
              key={`podium-slot-${slot.rank}`}
              className={`${slot.mobileOrder} ${slot.heightClass} relative rounded-2xl border p-5 flex flex-col items-center text-center transition-all duration-300 hover:scale-[1.01] ${slot.cardSurface} ${
                isMe ? 'ring-2 ring-emerald-500/70 dark:ring-emerald-400/70' : ''
              }`}
            >
              {/* Floating Crown for Top 1 */}
              {slot.rank === 1 && (
                <div className="mb-2 inline-flex items-center justify-center w-9 h-9 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-500 dark:text-amber-300 shadow-sm">
                  <Crown className="w-5 h-5" />
                </div>
              )}

              {/* Avatar + Position Number Badge */}
              <div className="relative">
                <div
                  className={`${
                    slot.rank === 1 ? 'w-20 h-20' : 'w-16 h-16'
                  } rounded-full p-[3px] bg-gradient-to-br ${slot.ringGradient} shadow-lg`}
                >
                  <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
                    {entry?.foto_perfil ? (
                      <img
                        src={entry.foto_perfil}
                        alt={entry.nome}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : initials ? (
                      <span className="text-lg font-extrabold text-white">{initials}</span>
                    ) : (
                      <UserIcon className="w-7 h-7 text-slate-500" />
                    )}
                  </div>
                </div>

                <span
                  className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full border text-[10px] font-black tabular-nums shadow-xs ${slot.rankBadgeBg}`}
                >
                  #{slot.rank}
                </span>
              </div>

              {entry ? (
                <>
                  <div className="mt-4 w-full">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {entry.nome}
                    </p>
                    {isMe && (
                      <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                        Você está no pódio
                      </p>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider bg-slate-900/85 ${getDivisionPillClasses(
                        entry.divisionId
                      )}`}
                    >
                      {getDivisionShortName(entry.divisionId)}
                    </span>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      Nv. {entry.level}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-800/80 w-full flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="tabular-nums">{entry.certificadosLiberados} cert.</span>
                    </span>
                    <span className="font-black tabular-nums text-slate-900 dark:text-white">
                      {entry.xpTotal.toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                </>
              ) : (
                <div className="mt-4 space-y-1">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {slot.label} em aberto
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Participe de eventos para conquistar esta posição.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Compact Runners-up List (4th–6th) */}
      {runnersUp.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Demais Classificados
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {runnersUp.map((entry, idx) => {
              const rankPos = idx + 4;
              const isMe = entry.id_usuario === currentUserId;
              return (
                <div
                  key={`runner-${entry.id_usuario}`}
                  className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all duration-300 hover:scale-[1.01] ${
                    isMe
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-400/70 dark:border-emerald-700'
                      : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-black tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      #{rankPos}
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {entry.nome}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    {entry.xpTotal.toLocaleString('pt-BR')} XP
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
