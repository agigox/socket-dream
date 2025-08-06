import { dictionaySocketUserId } from '../../stores';
import { getUserIdFromActorId, StateStore } from '../../DataStore/GameStore';
import {
  BidId,
  GameStateData,
  MaBidData,
} from '../../../../common/Types/ServerGameState';
import { bidFilterByActorId } from './GamePhase/OTC';
import * as O from 'optics-ts';

const filterOtc =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'otc',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const filteredbids = O.get(gameOtcBidsLens)(currentGameData).filter(
      bidFilterByActorId(actorId),
    );
    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

const filterIj =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'ij',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const filteredbids = O.get(gameOtcBidsLens)(currentGameData).map((bid) => {
      const filteredBid = {
        ...bid,
        sender: bid.sender === actorId ? bid.sender : undefined,
        target: bid.target === actorId ? bid.target : undefined,
      };

      return filteredBid;
    });

    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

const filterRp =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'rp',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const bidFilter = (actorId) => (bid) => bid.sender === actorId;
    const filteredbids = O.get(gameOtcBidsLens)(currentGameData).filter(
      bidFilter(actorId),
    );
    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

const filterMa =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'ma',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const recordFilter = (
      record: Record<BidId, MaBidData>,
    ): Record<BidId, MaBidData> => {
      const recordRows = Object.entries(record);
      const recordFilteredRows = recordRows.filter(([key, val]) =>
        key.startsWith(actorId + '_'),
      );
      return Object.fromEntries(recordFilteredRows);
    };

    const filteredbids = recordFilter(O.get(gameOtcBidsLens)(currentGameData));
    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

const filterArenh =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'arenh',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const bids = O.get(gameOtcBidsLens)(currentGameData);
    const filteredbids = bids.filter(bidFilterByActorId(actorId));
    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

const filterEnr =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    return currentGameData;
  };

const filterJ1 =
  (currentGameData: GameStateData) =>
  (actorId: string): GameStateData => {
    const gameOtcBidsLens = O.optic<GameStateData>().path(
      'phasesState',
      'spotJ_1',
      'bids',
    );

    if (currentGameData.actors[actorId].role === 'RTE') return currentGameData;

    const bids = O.get(gameOtcBidsLens)(currentGameData);
    const filteredbids = bids.filter(bidFilterByActorId(actorId));
    return O.set(gameOtcBidsLens)(filteredbids)(currentGameData);
  };

export const filterGameState =
  (currentGameData: GameStateData) => (actorId: string) => {
    let filteredGameState: GameStateData = currentGameData;
    filteredGameState = filterOtc(filteredGameState)(actorId);
    filteredGameState = filterIj(filteredGameState)(actorId);
    filteredGameState = filterRp(filteredGameState)(actorId);
    filteredGameState = filterMa(filteredGameState)(actorId);
    filteredGameState = filterArenh(filteredGameState)(actorId);
    filteredGameState = filterEnr(filteredGameState)(actorId);
    filteredGameState = filterJ1(filteredGameState)(actorId);

    return filteredGameState;
  };

export function notifyUserGameUpdate(
  gameId: any,
  actorId: any,
  currentGameData: GameStateData,
) {
  const userId = getUserIdFromActorId(StateStore)(gameId, actorId);
  const userSocket = dictionaySocketUserId.get(userId);
  const filteredGameState = filterGameState(currentGameData)(actorId);
  userSocket && userSocket.emit('game/updated', filteredGameState);
}
