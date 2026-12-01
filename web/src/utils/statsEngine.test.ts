import test from 'node:test';
import assert from 'node:assert/strict';
import type { Club, Player } from '../types/wfcl';
import {
  computeClubStats,
  computeLeagueStats,
  computePlayerDerivedStats,
  getTopAssists,
  getTopContributions,
  getTopGoalkeepers,
  getTopScorers,
} from './statsEngine';

const sampleClubs: Club[] = [
  {
    id: 'c1',
    name: 'Club Alpha',
    shortCode: 'ALP',
    country: 'Brazil',
    countryCode: 'BR',
    crestUrl: null,
    managerName: 'Coach One',
    managerPhotoUrl: null,
    foundedInfo: '',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'c2',
    name: 'Club Beta',
    shortCode: 'BET',
    country: 'Spain',
    countryCode: 'ES',
    crestUrl: null,
    managerName: 'Coach Two',
    managerPhotoUrl: null,
    foundedInfo: '',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const samplePlayers: Player[] = [
  {
    id: 'p1',
    clubId: 'c1',
    name: 'Forward A',
    nickname: 'FA',
    position: 'FWD',
    shirtNumber: 9,
    nationality: 'BR',
    photoUrl: null,
    goals: 10,
    assists: 2,
    gamesPlayed: 8,
    cleanSheets: 0,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'p2',
    clubId: 'c2',
    name: 'Forward B',
    nickname: 'FB',
    position: 'FWD',
    shirtNumber: 10,
    nationality: 'ES',
    photoUrl: null,
    goals: 10,
    assists: 4,
    gamesPlayed: 6,
    cleanSheets: 0,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'p3',
    clubId: 'c1',
    name: 'Midfielder C',
    nickname: 'MC',
    position: 'MID',
    shirtNumber: 8,
    nationality: 'AR',
    photoUrl: null,
    goals: 3,
    assists: 9,
    gamesPlayed: 7,
    cleanSheets: 0,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'p4',
    clubId: 'c1',
    name: 'Keeper One',
    nickname: 'K1',
    position: 'GK',
    shirtNumber: 1,
    nationality: 'BR',
    photoUrl: null,
    goals: 0,
    assists: 0,
    gamesPlayed: 8,
    cleanSheets: 5,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'p5',
    clubId: 'c2',
    name: 'Keeper Two',
    nickname: 'K2',
    position: 'GK',
    shirtNumber: 1,
    nationality: 'ES',
    photoUrl: null,
    goals: 0,
    assists: 0,
    gamesPlayed: 6,
    cleanSheets: 5,
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

test('getTopScorers orders by goals DESC, gamesPlayed ASC, assists DESC', () => {
  const ranked = getTopScorers(samplePlayers, sampleClubs);
  assert.equal(ranked[0]?.player.id, 'p2');
  assert.equal(ranked[0]?.rank, 1);
  assert.equal(ranked[1]?.player.id, 'p1');
  assert.equal(ranked[2]?.player.id, 'p3');
});

test('getTopAssists orders by assists DESC, gamesPlayed ASC, goals DESC', () => {
  const ranked = getTopAssists(samplePlayers, sampleClubs);
  assert.equal(ranked[0]?.player.id, 'p3');
  assert.equal(ranked[0]?.metricValue, 9);
  assert.equal(ranked[1]?.player.id, 'p2');
});

test('getTopGoalkeepers filters GK only and breaks ties by fewer gamesPlayed', () => {
  const ranked = getTopGoalkeepers(samplePlayers, sampleClubs);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0]?.player.id, 'p5');
  assert.equal(ranked[1]?.player.id, 'p4');
});

test('getTopContributions orders by goals + assists DESC', () => {
  const ranked = getTopContributions(samplePlayers, sampleClubs);
  assert.equal(ranked[0]?.player.id, 'p2');
  assert.equal(ranked[0]?.contributions, 14);
  assert.equal(ranked[1]?.player.id, 'p1');
  assert.equal(ranked[2]?.player.id, 'p3');
});

test('computeLeagueStats handles empty and populated datasets safely', () => {
  const empty = computeLeagueStats([], []);
  assert.equal(empty.totalClubs, 0);
  assert.equal(empty.totalPlayers, 0);
  assert.equal(empty.avgGoalsPerGame, 0);

  const populated = computeLeagueStats(sampleClubs, samplePlayers);
  assert.equal(populated.totalClubs, 2);
  assert.equal(populated.totalPlayers, 5);
  assert.equal(populated.totalGoals, 23);
  assert.equal(populated.totalAssists, 15);
  assert.equal(populated.totalGamesPlayed, 35);
  assert.equal(populated.goalkeepersCount, 2);
  assert.equal(populated.totalCleanSheets, 10);
});

test('computeClubStats and computePlayerDerivedStats compute accurate averages', () => {
  const clubStats = computeClubStats('c1', samplePlayers);
  assert.equal(clubStats.playerCount, 3);
  assert.equal(clubStats.totalGoals, 13);
  assert.equal(clubStats.totalAssists, 11);
  assert.equal(clubStats.topScorer?.id, 'p1');

  const derived = computePlayerDerivedStats(samplePlayers[1]);
  assert.equal(derived.contributions, 14);
  assert.equal(derived.goalsPerGame, 1.67);
  assert.equal(derived.assistsPerGame, 0.67);

  const gkDerived = computePlayerDerivedStats(samplePlayers[4]);
  assert.equal(gkDerived.cleanSheetRate, 83.3);
});
