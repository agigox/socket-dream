import { StateStore } from '../DataStore/GameStore';
import { onBidUpsert } from '../EventHandlers/Actions/GamePhase/OTC';
import {
  generateRandomBoolean,
  generateRandomNumber,
} from '../EventHandlers/Actions/GameTimerAndStatus';
import { EventChannels } from '../EventsBus';
import { Logger, wait } from '../EventHandlers/Actions/GameGenericActions';

export const botStrategy1 = async (gameId, actorId) => {
  const game = StateStore.games[gameId];

  const generateRandomFromRange = (min: number, max: number) =>
    min + Math.floor(Math.random() * max);

  const ackCallBack = (...args) => {
    Logger.debug('BOT - ack fn -', ...args);
  };

  const destructors: Function[] = [];

  const botExecutionLoop = async () => {
    if (game.status === 'PLAYING') {
      const actorCandidateList = Object.entries(game.actors)
        .map(([k, v]) => ({ id: k, ...v }))
        .filter((a) => a.available === false)
        .filter((a) => a.id?.toString() !== actorId?.toString())
        .filter((a) => a.role !== 'RTE')
        .map((a) => a.id);

      if (actorCandidateList.length > 0) {
        const randomPick = generateRandomFromRange(
          0,
          actorCandidateList.length,
        );
        const bidTarget = actorCandidateList[randomPick];

        const data = {
          bid_type: generateRandomBoolean() ? 'buy' : 'sell',
          bid_target: parseInt(bidTarget),
          bid_volume: generateRandomNumber(100, 10),
          bid_price: generateRandomNumber(30, 10),
        };

        onBidUpsert('bot')(gameId, actorId, data, ackCallBack);
      }
    }

    await wait(15 * 1000);
    if (game.status !== 'FINISHED') await botExecutionLoop();
  };

  EventChannels['game/phase_otc/bid_upsert']
    .topic(`${gameId}/${actorId}`)
    .addListener((event) => {
      game.phasesState.otc.bids
        .filter((bid) => bid.status === 'pending')
        .filter((bid) => bid.sender !== actorId)
        .filter((bid) => bid.target === actorId)
        .map(async (bid) => {
          const data = {
            id: bid.id,
            status: generateRandomBoolean() ? 'accepted' : 'refused',
          };

          await wait(3 * 1000);
          onBidUpsert('bot')(gameId, actorId, data, ackCallBack);
        });
    });

  await botExecutionLoop();
  for (const fn of destructors) {
    await fn();
  }
};
