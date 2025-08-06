import { Socket } from 'socket.io';
import { phaseTransitionTimers, StateStore } from '../../DataStore/GameStore';
import {
  ScheduleTransitionToNextGamePhase,
  notifyAllUsersGameUpdate,
} from './GamePhaseTransition';
import {
  defineArenhLimiteVolumeForEachActor,
  updateConsumptionBalance,
  updateProductionBalance,
} from '../UserBalances';
import * as fs from 'fs';
import {
  notifyGameListUpdate,
  updateGlobalEnergySystemEquilibrium,
} from './GameGenericActions';
import {
  ActorState,
  GameScenarioInfo,
  GameStateData,
} from '../../../../common/Types/ServerGameState';

const Logger = console;

export const generateRandomBoolean = () => Math.round(Math.random() * 1);
export const generateRandomNumber = (mean: number, varr: number) =>
  mean + Math.trunc(varr * (0.5 - Math.random()));

export const onGameStartCommand = (socket: Socket) => (gameId, ackCallBack) => {
  Logger.debug(`message ${'game/admin/start'} gameId: ${gameId}.`);
  const game = StateStore?.games[gameId];

  const senderUserId: string = socket.data.sessionId;
  if (!senderUserId) {
    Logger.error(`socket has no userId`);
    ackCallBack({
      status: 'failure',
      error: 'Socket has no userId.',
    });
    return;
  }

  if (!game) {
    Logger.error(`Game not found cant be started.`);
    ackCallBack({
      status: 'failure',
      error: 'Game not found cant be started.',
    });
    return;
  }

  if (!game.players[senderUserId]) {
    Logger.error(`Player absent from the game.`);
    ackCallBack({
      status: 'failure',
      error: 'Player absent from the game.',
    });
    return;
  }

  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const senderActorId = game.players[senderUserId].actor;

  if (scenario.actors[senderActorId].role !== 'RTE') {
    Logger.warn(`Player not allowed to perform this action.`);
    ackCallBack({
      status: 'failure',
      error: 'Player not allowed to perform this action.',
    });
    return;
  }

  const minActorsNotReached = hasMinRequiredActors(
    Object.values(game.actors),
    scenario,
  );

  if (minActorsNotReached) {
    ackCallBack({
      status: 'failure',
      error: 'Game min number of players not met.',
    });
    return;
  }

  // generate consomation previsionel.
  generateUserConsumptions(scenario, gameId);
  defineArenhLimiteVolumeForEachActor(gameId);
  StateStore.games[gameId].status = 'PLAYING';
  notifyGameListUpdate();
  updateConsumptionBalance(gameId);
  updateProductionBalance(gameId);
  updateGlobalEnergySystemEquilibrium(gameId, false, 0);
  // fs.writeFileSync(
  //   '/tmp/gameState.json',
  //   JSON.stringify(StateStore.games[gameId], null, 2),
  // );

  // make the users transition to the next phase if not pause or altered by the game admin.
  ScheduleTransitionToNextGamePhase(gameId, true);
  // notifyAllUsersGameUpdate(gameId);
  ackCallBack({ status: 'success' });
};

export const onGamePhaseTimerPause =
  (socket: Socket) => (gameId, ackCallBack) => {
    Logger.debug(`[GameId: ${gameId}] Admin phase timer pause.`);

    const game = StateStore?.games[gameId];
    const senderUserId: string = socket.data.sessionId;
    // check if userId exist in session
    if (!senderUserId) {
      Logger.error(`socket has no userId`);
      ackCallBack({
        status: 'failure',
        error: 'Socket has no userId.',
      });
      return;
    }
    // check if players includes a userId
    if (!game.players[senderUserId]) {
      Logger.error(`socket has no userId.`);
      ackCallBack({
        status: 'failure',
        error: 'Socket has no userId.',
      });
      return;
    }
    // check if that only can pause the game.
    const scenarioId = StateStore.games[gameId].scenario;
    const scenario = StateStore.scenarios[scenarioId];
    const senderActorId = game.players[senderUserId].actor;

    if (scenario.actors[senderActorId].role !== 'RTE') {
      Logger.warn(`The player is not allowed to put a pause action.`);
      ackCallBack({
        status: 'failure',
        error: 'The player is not allowed to put a pause action.',
      });
      return;
    }

    gameTimerPauseFn(gameId);
    notifyAllUsersGameUpdate(gameId);
    if (ackCallBack) ackCallBack({ status: 'success' });
  };

export const onGamePhaseTimerStart =
  (socket: Socket) => (gameId, ackCallBack) => {
    Logger.debug(`[GameId: ${gameId}] Admin phase timer start.`);
    const game = StateStore?.games[gameId];
    const senderUserId: string = socket.data.sessionId;

    if (!senderUserId) {
      Logger.error(`socket has no userId`);
      ackCallBack({
        status: 'failure',
        error: 'Socket has no userId.',
      });
    }
    if (!game.players[senderUserId]) {
      Logger.error(`Player absent from the game.`);
      ackCallBack({
        status: 'failure',
        error: 'Player absent from the game.',
      });
    }

    const scenarioId = StateStore.games[gameId].scenario;
    const scenario = StateStore.scenarios[scenarioId];
    const senderActorId = game.players[senderUserId].actor;

    if (scenario.actors[senderActorId].role !== 'RTE') {
      Logger.warn(
        `The player is not allowed to put a paused phase timer action.`,
      );
      ackCallBack({
        status: 'failure',
        error: 'The player is not allowed to put a paused phase timer action.',
      });
      return;
    }
    gameTimerUnPauseFn(gameId);
    // TODO: find the source of the bug related to the value of predictedCOnsumption update.
  };

export const onGamePause = (socket: Socket) => (gameId, ackCallBack) => {
  StateStore.games[gameId].status = 'PAUSED';
  const game = StateStore?.games[gameId];
  const senderUserId: string = socket.data.sessionId;

  if (!senderUserId) {
    Logger.error(`socket has no userId`);
    ackCallBack({
      status: 'failure',
      error: 'Socket has no userId.',
    });
    return;
  }
  if (!game.players[senderUserId]) {
    Logger.error(`Player absent from the game.`);
    ackCallBack({
      status: 'failure',
      error: 'Player absent from the game.',
    });
    return;
  }

  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const senderActorId = game.players[senderUserId].actor;

  if (scenario.actors[senderActorId].role !== 'RTE') {
    Logger.warn(`The player is not allowed to put a paused action.`);
    ackCallBack({
      status: 'failure',
      error: 'The player is not allowed to put a paused action.',
    });
    return;
  }
  gameTimerPauseFn(gameId);
  notifyAllUsersGameUpdate(gameId);
  notifyGameListUpdate();
};

export const onGameUnPause = (socket: Socket) => (gameId, ackCallBack) => {
  StateStore.games[gameId].status = 'PLAYING';

  const game = StateStore?.games[gameId];
  const senderUserId: string = socket.data.sessionId;

  if (!senderUserId) {
    Logger.error(`socket has no userId`);
    ackCallBack({
      status: 'failure',
      error: 'socket has no userId.',
    });
    return;
  }
  if (!game.players[senderUserId]) {
    Logger.error(`Player absent from the game.`);
    ackCallBack({
      status: 'failure',
      error: 'Player absent from the game.',
    });
    return;
  }

  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const senderActorId = game.players[senderUserId].actor;

  if (scenario.actors[senderActorId].role !== 'RTE') {
    Logger.warn(
      `The player is not allowed to play the phase with this action.`,
    );
    ackCallBack({
      status: 'failure',
      error: 'The player is not allowed to play the phase with this action.',
    });
    return;
  }

  // this is done so that if the timer was paused before the game was paused it would go back into that state.
  const duration = StateStore.games[gameId].current.phaseEndPausedTime;
  if (duration) gameTimerUnPauseFn(gameId);

  notifyGameListUpdate();
  notifyAllUsersGameUpdate(gameId);
};

function hasMinRequiredActors(
  actorsList: ActorState[],
  scenario: GameScenarioInfo,
) {
  const currentActorsCount = countActiveActors(actorsList);
  const gameMinPlayers = scenario.playersCount.min;
  const minActorsNotReached = gameMinPlayers > currentActorsCount;
  return minActorsNotReached;
}

export function hasMoreThanMaxRequiredActors(
  actorsList: ActorState[],
  scenario: GameScenarioInfo,
) {
  const currentActorsCount = countActiveActors(actorsList);
  const gameMaxPlayers = scenario.playersCount.max;
  const maxActorsReached = currentActorsCount > gameMaxPlayers;
  return maxActorsReached;
}

function countActiveActors(actorsList: ActorState[]) {
  return actorsList
    .filter((actor) => actor.available === false)
    .filter((actor) => actor.role !== 'RTE').length;
}

function generateUserConsumptions(scenario: GameScenarioInfo, gameId: any) {
  const phases = Object.keys(scenario?.phaseTransitions);
  const scenarioId = StateStore.games[gameId].scenario;
  const coefBaseConso = StateStore.scenarios[scenarioId].coefBaseConso;
  const coefVariation = StateStore.scenarios[scenarioId].coefVariation;
  const actorsData = StateStore.games[gameId].actors;
  const actorIds = Object.keys(actorsData);
  actorIds.forEach((actorId) => {
    if (actorsData[actorId].role !== 'RE') {
      return;
    }

    //somme pmax pour chaque actor
    const totalProductionPmaxEachActor = Object.values(
      StateStore.games[gameId].actors[actorId].production,
    )
      .map((p) => p.pmax)
      .reduce((a, b) => a + b, 0);

    const valueBaseConso = totalProductionPmaxEachActor * coefBaseConso;
    const variation = valueBaseConso * coefVariation;

    const predictedConsumption = Object.fromEntries(
      phases.map((phase) => [
        phase,
        Math.round(generateRandomNumber(valueBaseConso, variation)),
      ]),
    );
    StateStore.games[gameId].actors[actorId].predictedConsumption =
      predictedConsumption;

    StateStore.games[gameId].actors[actorId].predictedConsumption_init =
      predictedConsumption;
  });
}

// function gameTimerUnPauseFn(gameId: any) {
//   const duration = StateStore.games[gameId].current.phaseEndPausedTime;
//   StateStore.games[gameId].current.phaseEndPausedTime = undefined;
//   ScheduleTransitionToNextGamePhase(gameId, true, duration);
// }

// function gameTimerPauseFn(gameId: any) {
//   const timerRef = phaseTransitionTimers.get(gameId);
//   clearTimeout(timerRef);
//   phaseTransitionTimers.delete(gameId);

//   StateStore.games[gameId].current.phaseEndPausedTime =
//     StateStore.games[gameId].current.phaseEndDate - Date.now();
//   StateStore.games[gameId].current.phaseEndDate = undefined;
// }

function gameTimerPauseFn(gameId: any) {
  // Pause du timer global
  const timerRef = phaseTransitionTimers.get(gameId);
  if (timerRef) {
    clearTimeout(timerRef);
    phaseTransitionTimers.delete(gameId);
    StateStore.games[gameId].current.phaseEndPausedTime =
      StateStore.games[gameId].current.phaseEndDate - Date.now();
    StateStore.games[gameId].current.phaseEndDate = undefined;
  }

  // Pause du timer d'explication
  const explanationTimerRef = phaseTransitionTimers.get(
    gameId + '_explanation',
  );
  if (explanationTimerRef) {
    clearTimeout(explanationTimerRef);
    phaseTransitionTimers.delete(gameId + '_explanation');
    if (
      StateStore.games[gameId].current.explanationEndDate &&
      StateStore.games[gameId].current.explanationEndDate !== 0
    ) {
      const remaining =
        StateStore.games[gameId].current.explanationEndDate - Date.now();
      StateStore.games[gameId].current.explanationPausedTime =
        remaining > 0 ? remaining : 0;
    }
    // else {
    //   StateStore.games[gameId].current.explanationPausedTime = 0;
    // }
    StateStore.games[gameId].current.explanationEndDate = undefined;
  }
}

function gameTimerUnPauseFn(gameId: any) {
  // Reprise du timer global
  const duration = StateStore.games[gameId].current.phaseEndPausedTime;
  StateStore.games[gameId].current.phaseEndPausedTime = undefined;

  const targetPhaseId = StateStore.games[gameId].current.phaseId;
  const explanationPausedTime =
    StateStore.games[gameId].current.explanationPausedTime;

  if (explanationPausedTime && explanationPausedTime > 0) {
    StateStore.games[gameId].phasesState[targetPhaseId].status = 'explanation';
    StateStore.games[gameId].current.explanationEndDate =
      Date.now() + explanationPausedTime;
    const explanationTimer = setTimeout(() => {
      StateStore.games[gameId].phasesState[targetPhaseId].status = 'active';
      StateStore.games[gameId].current.explanationEndDate = 0;
      StateStore.games[gameId].current.explanationPausedTime = 0;
      phaseTransitionTimers.delete(gameId + '_explanation');
      notifyAllUsersGameUpdate(gameId);
    }, explanationPausedTime);
    phaseTransitionTimers.set(gameId + '_explanation', explanationTimer);
  } else if (explanationPausedTime === 0) {
    StateStore.games[gameId].phasesState[targetPhaseId].status = 'active';
  }

  ScheduleTransitionToNextGamePhase(gameId, true, duration);
  notifyAllUsersGameUpdate(gameId);
}
