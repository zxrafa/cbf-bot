import type { Club, Player } from '../types/wfcl';

export interface RankedPlayer {
  rank: number;
  player: Player;
  club: Club | null;
  metricValue: number;
  contributions: number;
  goalsPerGame: number;
  assistsPerGame: number;
}

export interface LeagueStatsSummary {
  totalClubs: number;
  totalPlayers: number;
  totalGoals: number;
  totalAssists: number;
  totalGamesPlayed: number;
  totalCleanSheets: number;
  avgGoalsPerGame: number;
  avgAssistsPerGame: number;
  goalkeepersCount: number;
}

export interface ClubAggregateStats {
  playerCount: number;
  totalGoals: number;
  totalAssists: number;
  totalGamesPlayed: number;
  totalCleanSheets: number;
  topScorer: Player | null;
}

export interface PlayerDerivedStats {
  contributions: number;
  goalsPerGame: number;
  assistsPerGame: number;
  contributionsPerGame: number;
  cleanSheetRate: number;
}

export function computePlayerDerivedStats(player: Player): PlayerDerivedStats {
  const gw = Math.max(0, player.gamesPlayed);
  const goals = Math.max(0, player.goals);
  const assists = Math.max(0, player.assists);
  const cleanSheets = Math.max(0, player.cleanSheets);
  const contributions = goals + assists;

  return {
    contributions,
    goalsPerGame: gw > 0 ? Number((goals / gw).toFixed(2)) : 0,
    assistsPerGame: gw > 0 ? Number((assists / gw).toFixed(2)) : 0,
    contributionsPerGame: gw > 0 ? Number((contributions / gw).toFixed(2)) : 0,
    cleanSheetRate: gw > 0 ? Number(((cleanSheets / gw) * 100).toFixed(1)) : 0,
  };
}

function buildClubMap(clubs: Club[]): Map<string, Club> {
  const map = new Map<string, Club>();
  for (const club of clubs) {
    map.set(club.id, club);
  }
  return map;
}

function toRanked(
  sorted: Player[],
  clubMap: Map<string, Club>,
  metricSelector: (player: Player) => number
): RankedPlayer[] {
  return sorted.map((player, index) => {
    const derived = computePlayerDerivedStats(player);
    return {
      rank: index + 1,
      player,
      club: clubMap.get(player.clubId) ?? null,
      metricValue: metricSelector(player),
      contributions: derived.contributions,
      goalsPerGame: derived.goalsPerGame,
      assistsPerGame: derived.assistsPerGame,
    };
  });
}

/**
 * Artilharia (Gols): goals DESC, gamesPlayed ASC, assists DESC, name ASC
 */
export function getTopScorers(players: Player[], clubs: Club[]): RankedPlayer[] {
  const clubMap = buildClubMap(clubs);
  const sorted = [...players].sort((a, b) => {
    if (b.goals !== a.goals) return b.goals - a.goals;
    if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
    if (b.assists !== a.assists) return b.assists - a.assists;
    return a.name.localeCompare(b.name);
  });
  return toRanked(sorted, clubMap, (p) => p.goals);
}

/**
 * Assistências: assists DESC, gamesPlayed ASC, goals DESC, name ASC
 */
export function getTopAssists(players: Player[], clubs: Club[]): RankedPlayer[] {
  const clubMap = buildClubMap(clubs);
  const sorted = [...players].sort((a, b) => {
    if (b.assists !== a.assists) return b.assists - a.assists;
    if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
    if (b.goals !== a.goals) return b.goals - a.goals;
    return a.name.localeCompare(b.name);
  });
  return toRanked(sorted, clubMap, (p) => p.assists);
}

/**
 * Goleiros (Partidas Invictas / Clean Sheets): position === 'GK', cleanSheets DESC, gamesPlayed ASC, name ASC
 */
export function getTopGoalkeepers(players: Player[], clubs: Club[]): RankedPlayer[] {
  const clubMap = buildClubMap(clubs);
  const goalkeepers = players.filter(
    (p) => p.position === 'GK' || p.position === 'DEF' || p.position === 'ALL',
  );
  const sorted = [...goalkeepers].sort((a, b) => {
    if (b.cleanSheets !== a.cleanSheets) return b.cleanSheets - a.cleanSheets;
    if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
    return a.name.localeCompare(b.name);
  });
  return toRanked(sorted, clubMap, (p) => p.cleanSheets);
}

/**
 * Participações em Gols (G + A): (goals + assists) DESC, goals DESC, gamesPlayed ASC, name ASC
 */
export function getTopContributions(players: Player[], clubs: Club[]): RankedPlayer[] {
  const clubMap = buildClubMap(clubs);
  const sorted = [...players].sort((a, b) => {
    const contribA = a.goals + a.assists;
    const contribB = b.goals + b.assists;
    if (contribB !== contribA) return contribB - contribA;
    if (b.goals !== a.goals) return b.goals - a.goals;
    if (a.gamesPlayed !== b.gamesPlayed) return a.gamesPlayed - b.gamesPlayed;
    return a.name.localeCompare(b.name);
  });
  return toRanked(sorted, clubMap, (p) => p.goals + p.assists);
}

export function computeLeagueStats(clubs: Club[], players: Player[]): LeagueStatsSummary {
  let totalGoals = 0;
  let totalAssists = 0;
  let totalGamesPlayed = 0;
  let totalCleanSheets = 0;
  let goalkeepersCount = 0;

  for (const p of players) {
    totalGoals += Math.max(0, p.goals);
    totalAssists += Math.max(0, p.assists);
    totalGamesPlayed += Math.max(0, p.gamesPlayed);
    if (p.position === 'GK') {
      totalCleanSheets += Math.max(0, p.cleanSheets);
      goalkeepersCount += 1;
    }
  }

  return {
    totalClubs: clubs.length,
    totalPlayers: players.length,
    totalGoals,
    totalAssists,
    totalGamesPlayed,
    totalCleanSheets,
    avgGoalsPerGame: totalGamesPlayed > 0 ? Number((totalGoals / totalGamesPlayed).toFixed(2)) : 0,
    avgAssistsPerGame: totalGamesPlayed > 0 ? Number((totalAssists / totalGamesPlayed).toFixed(2)) : 0,
    goalkeepersCount,
  };
}

export function computeClubStats(clubId: string, players: Player[]): ClubAggregateStats {
  const squad = players.filter((p) => p.clubId === clubId);
  let totalGoals = 0;
  let totalAssists = 0;
  let totalGamesPlayed = 0;
  let totalCleanSheets = 0;
  let topScorer: Player | null = null;

  for (const p of squad) {
    totalGoals += Math.max(0, p.goals);
    totalAssists += Math.max(0, p.assists);
    totalGamesPlayed += Math.max(0, p.gamesPlayed);
    if (p.position === 'GK') {
      totalCleanSheets += Math.max(0, p.cleanSheets);
    }
    if (
      !topScorer ||
      p.goals > topScorer.goals ||
      (p.goals === topScorer.goals && p.gamesPlayed < topScorer.gamesPlayed)
    ) {
      topScorer = p;
    }
  }

  return {
    playerCount: squad.length,
    totalGoals,
    totalAssists,
    totalGamesPlayed,
    totalCleanSheets,
    topScorer,
  };
}
