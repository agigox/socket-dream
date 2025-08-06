import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { MaBidData } from '../../../../../common/Types/ServerGameState';
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from '../../../DataStore/GameStore';
import { notifyUserGameUpdate } from '../notifyUserGameUpdate';
import { maSet1, maSet2, maSet3 } from '../../../DataStore/DataMa';

const Logger = console;

export function algoBidSelection(
  totalEnergyBalance: number,
  bids: MaBidData[],
  gameId: string,
) {
  const isTrendDownwards = totalEnergyBalance > 0;
  const trend = isTrendDownwards ? 'down' : 'up';
  const outputBids: MaBidData[] = [];
  let volumeLeft = Math.abs(totalEnergyBalance);
  let sortedBids: MaBidData[] = bids
    //  .filter((bid) => bid[trend].volume > 0)
    .sort(
      (a, b) => (isTrendDownwards ? 1 : -1) * (b[trend].price - a[trend].price),
    );
  let isSharingNeeded = false;
  let lastPrice = 0;
  let listeBidesFiltred: MaBidData[];
  let totalVolumeAtLastPrice = 0;
  let volumeToDistribute = 0;
  let outputBidsAfterDepartage: MaBidData[];

  sortedBids.forEach((bid, index) => {
    const isVolumeLeft = volumeLeft > 0;
    const isMoreThanVolumeLeft = volumeLeft > bid[trend].volume;
    volumeLeft = volumeLeft - bid[trend].volume;

    if (isMoreThanVolumeLeft) {
      const affectedBid: MaBidData = {
        ...bid,
        status: 'accepted',
        received: {
          volume: bid[trend].volume,
          price: bid[trend].price,
        },
      };
      outputBids.push(affectedBid);
    } else if (isVolumeLeft) {
      isSharingNeeded = true;
      lastPrice = bid[trend].price;

      const affectedBid: MaBidData = {
        ...bid,
        status: 'partial',
        received: {
          volume: bid[trend].volume,
          price: bid[trend].price,
        },
      };
      volumeLeft = 0;
      outputBids.push(affectedBid);
    } else {
      const affectedBid: MaBidData = {
        ...bid,
        status: 'refused',
        received: {
          volume: 0,
          price: 0,
        },
      };
      outputBids.push(affectedBid);
    }
  });

  if (isSharingNeeded) {
    outputBidsAfterDepartage = departage(
      sortedBids,
      outputBids,
      lastPrice,
      //trend,
      totalEnergyBalance,
      gameId,
    );
  }

  if (!isSharingNeeded) {
    outputBids.forEach((bid) => {
      if (
        (bid.status === 'accepted' || bid.status === 'partial') &&
        trend === 'up'
      ) {
        bid.isPlannedPowerAdjusted = true;
        bid.planned_power_adjusted = bid.planned_power + bid.received.volume;
        StateStore.games[gameId].actors[bid.sender].productionState[
          bid.unitId
        ].planned_power_adjusted = bid.planned_power_adjusted;

        //StateStore.games[gameId].actors[bid.sender].productionState[bid.unitId].planned_power = bid.planned_power_adjusted;
        //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value += bid.received.volume;
      }

      if (
        (bid.status === 'accepted' || bid.status === 'partial') &&
        trend === 'down'
      ) {
        bid.isPlannedPowerAdjusted = true;
        bid.planned_power_adjusted = bid.planned_power - bid.received.volume;
        StateStore.games[gameId].actors[bid.sender].productionState[
          bid.unitId
        ].planned_power_adjusted = bid.planned_power_adjusted;
        //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value -= bid.received.volume;
      }
    });
  } else {
    outputBidsAfterDepartage.forEach((bid) => {
      if (
        (bid.status === 'accepted' || bid.status === 'partial') &&
        trend === 'up'
      ) {
        bid.isPlannedPowerAdjusted = true;
        bid.planned_power_adjusted = bid.planned_power + bid.received.volume;
        StateStore.games[gameId].actors[bid.sender].productionState[
          bid.unitId
        ].planned_power_adjusted = bid.planned_power_adjusted;
        //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value += bid.received.volume;
      }

      if (
        (bid.status === 'accepted' || bid.status === 'partial') &&
        trend === 'down'
      ) {
        bid.isPlannedPowerAdjusted = true;
        bid.planned_power_adjusted = bid.planned_power - bid.received.volume;
        StateStore.games[gameId].actors[bid.sender].productionState[
          bid.unitId
        ].planned_power_adjusted = bid.planned_power_adjusted;
        //StateStore.games[gameId].actors[bid.sender].productionState[bid.unitId].planned_power = bid.planned_power_adjusted;
        //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value -= bid.received.volume;
      }
    });
  }

  return !isSharingNeeded ? outputBids : outputBidsAfterDepartage;
}

export function updateGameStateOnAdjustmentsMarketPhaseEnd(gameId: string) {
  const currentGameData = StateStore.games[gameId];
  const scenarioId = currentGameData.scenario;
  const scenarioInfo = StateStore.scenarios[scenarioId];

  // const playingActors = Object.values(currentGameData.players).map(p => p.actor);
  const actorsData =
    Object.values(currentGameData.actors).filter((a) => !a.available) || [];

  //prod + achat
  const totalInjections = actorsData
    .map((asd) =>
      Object.values(asd?.injections?.energy)
        .filter((obj) => obj?.value)
        .map((obj) => obj.value)
        .reduce((a, b) => a + b, 0),
    )
    .reduce((a, b) => a + b, 0);

  //conso + vente
  const totalSoutirages = actorsData
    .map((asd) =>
      Object.values(asd?.soutirages?.energy)
        .filter((obj) => obj?.value)
        .map((obj) => obj.value)
        .reduce((a, b) => a + b, 0),
    )
    .reduce((a, b) => a + b, 0);

  const globalEnergyEquilibrium = totalInjections - totalSoutirages;
  const globalEnergySystemEquilibrium =
    StateStore.games[gameId].globalEnergySystemEquilibrium;

  currentGameData.phasesState.ma.totalEnergyBalance = globalEnergyEquilibrium;

  const bids = Object.values(currentGameData.phasesState.ma.bids);

  const attribution = algoBidSelection(
    globalEnergySystemEquilibrium,
    bids,
    gameId,
  );

  const bidd: Record<string, MaBidData> = Object.fromEntries(
    attribution.map((bid) => [bid.id, bid]),
  );

  Object.values(bidd).forEach((bid) => {
    const b = bidd[bid.id];
    if (!b) return;

    bid.status = b.status;
    bid.received = b.received;
  });

  StateStore.games[gameId].phasesState.ma.bids = bidd;

  //todo: update planned power des production => nouvelles planned power = planned power + planned power adjusted
}

export const onProductionMaUpdate =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(
      `[game/phase_ma/update] actorId:${actorId} data_received: ${JSON.stringify(
        data,
      )}`,
    );

    if (StateStore.games[gameId].current.phaseId !== 'ma') {
      ackCallBack({
        status: 'failure',
        error: `action only accepted during the 'ma' phase.`,
      });
      return;
    }

    const currentGame = StateStore.games[gameId];
    const actorData = currentGame.actors[actorId];
    const bidId = actorId + '_' + data?.unitId;

    // check that the game is in the right phase to accept this request.
    // check that unit id exists and that it is started. if not fail.
    if (!actorData.production[data?.unitId]) {
      ackCallBack({
        status: 'failure',
        error: 'production unit does not exist.',
      });
      return;
    } else if (!actorData.productionState[data.unitId]?.started) {
      if (currentGame.phasesState.ma.bids[bidId]) {
        delete currentGame.phasesState.ma.bids[bidId];
      }

      ackCallBack({ status: 'failure', error: 'production unit not started.' });
      return;
    }

    const unitCost = actorData.production[data?.unitId].cost;
    const pmax =
      actorData.production[data?.unitId]?.pmax_alea ||
      actorData.production[data?.unitId].pmax;
    const pmin = actorData.production[data?.unitId].pmin;
    const pcur = actorData.productionState[data.unitId]?.planned_power;
    // TODO: validate this data.
    const bidData: MaBidData = {
      id: bidId,
      creationDate: new Date().toISOString(),
      status: 'pending',
      sender: actorId,
      unitId: data.unitId,
      received: null,
      planned_power: pcur,
      planned_power_adjusted: 0,
      isPlannedPowerAdjusted: false,
      up: {
        volume: pmax - pcur,
        price: data?.up?.price || unitCost,
      },
      down: {
        volume: pcur - pmin,
        price: data?.down?.price || unitCost,
      },
    };

    StateStore.games[gameId].phasesState.ma.bids = {
      ...StateStore.games[gameId].phasesState.ma.bids,
      [bidId]: bidData,
    };

    const gmActorId = getGameMasterActorId(StateStore)(gameId);

    notifyUserGameUpdate(gameId, gmActorId, currentGame);
    notifyUserGameUpdate(gameId, actorId, currentGame);
    ackCallBack({ status: 'success', bidInfo: bidData });
    return;
  };

function departage(
  sortedBids: MaBidData[],
  outputBids: MaBidData[],
  lastPrice: number,
  //trend: string,
  totalEnergyBalance: number,
  gameId: string,
) {
  const isTrendDownwards = totalEnergyBalance > 0;
  const trend = isTrendDownwards ? 'down' : 'up';

  const index = sortedBids.findIndex((b) => b[trend].price === lastPrice);
  const listeBidesFiltred = sortedBids.filter(
    (b) => b[trend].price === lastPrice,
  );

  const volumeAccepted = outputBids
    .filter((b) => b.status === 'accepted')
    .reduce((acc, bid) => acc + bid[trend].volume, 0);
  const totalVolumeAtLastPrice = listeBidesFiltred.reduce(
    (acc, bid) => acc + bid[trend].volume,
    0,
  );

  const volumeToDistribute = Math.abs(totalEnergyBalance) - volumeAccepted;

  outputBids.forEach((bid) => {
    const matchingBid = listeBidesFiltred.find(
      (b, index) => b[trend].price === bid[trend].price,
    );

    const index = listeBidesFiltred.findIndex(
      (b) => b[trend].price === bid[trend].price,
    );

    if (matchingBid) {
      bid.received = {
        volume: Math.round(
          (bid[trend].volume / totalVolumeAtLastPrice) * volumeToDistribute,
        ),
        price: matchingBid[trend].price,
      };

      listeBidesFiltred.filter((bid, i) => i != index);
    }

    // if (
    //   (bid.status === 'accepted' || bid.status === 'partial') &&
    //   trend === 'up'
    // ) {
    //   bid.isPlannedPowerAdjusted = true;
    //   bid.planned_power_adjusted = bid.planned_power + bid.received.volume;
    //   //StateStore.games[gameId].actors[bid.sender].productionState[bid.unitId].planned_power = bid.planned_power_adjusted;
    //   //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value += bid.received.volume;

    // }

    // if (
    //   (bid.status === 'accepted' || bid.status === 'partial') &&
    //   trend === 'down'
    // ) {
    //   bid.isPlannedPowerAdjusted = true;
    //   bid.planned_power_adjusted = bid.planned_power - bid.received.volume;
    //   //StateStore.games[gameId].actors[bid.sender].productionState[bid.unitId].planned_power = bid.planned_power_adjusted;
    //   //StateStore.games[gameId].actors[bid.sender].injections.energy.production.value -= bid.received.volume;
    // }
  });
  return outputBids;
}
