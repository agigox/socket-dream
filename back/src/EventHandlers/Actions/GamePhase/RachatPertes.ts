import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from '../../../DataStore/GameStore';
import { dictionaySocketUserId } from '../../../stores';
import {
  BidId,
  RpBidData,
  rpBidStatus,
} from '../../../../../common/Types/ServerGameState';
import { set1 } from '../../../DataStore/data';
const Logger = console;

export type rpBidBase = {
  id: BidId;
  quantity: number;
  price: number;
};

export type rpBidAffected = rpBidBase & {
  status: rpBidStatus;
};

export function algoBidSelection(targetLossVolume: number, bids: rpBidBase[]) {
  const sortedBids = bids
    // to do: change this to a comparaison on timestamp of the bid.
    .sort((a, b) => a.id.localeCompare(b.id))
    .sort((a, b) => a.price - b.price);

  const outputBids: rpBidAffected[] = [];
  let volumeLeft = targetLossVolume;
  let lastPrice = 0;
  let listeBidesFiltred: rpBidBase[];
  let volumeToDistribute = 0;
  let totalVolumeAtLastPrice = 0;
  let isSharingNeeded = false;
  sortedBids.forEach((bid, i) => {
    const isVolumeLeft = volumeLeft > 0;
    const isMoreThanVolumeLeft = volumeLeft > bid.quantity;

    if (isMoreThanVolumeLeft) {
      const affectedBid: rpBidAffected = {
        ...bid,
        status: 'accepted',
        //  id: bid.id,
        //  quantity: bid.quantity,
        //  price: bid.price
      };
      volumeLeft = volumeLeft - bid.quantity;

      outputBids.push(affectedBid);
    } else if (isVolumeLeft) {
      isSharingNeeded = true;
      lastPrice = bid.price;
      volumeLeft = 0;

      const affectedBid: rpBidAffected = {
        ...bid,
        status: 'partial',
        quantity: volumeLeft,
        //  id: bid.id,
        //  price: bid.price
      };
      volumeLeft = 0;
      outputBids.push(affectedBid);
    } else {
      const affectedBid: rpBidAffected = {
        ...bid,
        status: 'refused',
        id: bid.id,
        quantity: volumeLeft,
        price: bid.price,
      };
      outputBids.push(affectedBid);
    }
  });

  if (isSharingNeeded) {
    const index = sortedBids.findIndex((b) => b.price === lastPrice);
    listeBidesFiltred = sortedBids.filter((b) => b.price === lastPrice);

    totalVolumeAtLastPrice = listeBidesFiltred.reduce(
      (acc, bid) => acc + bid.quantity,
      0,
    );
    let volumeAccepted;
    if (index === 1) {
      volumeAccepted = sortedBids[0].quantity;
    } else {
      volumeAccepted = sortedBids
        .slice(0, index)
        .reduce((acc, bid) => acc + bid.quantity, 0);
    }
    volumeToDistribute = targetLossVolume - volumeAccepted;
    outputBids.forEach((bid) => {
      const rightBid = listeBidesFiltred.find((b) => b.id === bid.id);
      if (rightBid) {
        bid.status = 'partial';
        bid.quantity = Math.round(
          (rightBid.quantity / totalVolumeAtLastPrice) * volumeToDistribute,
        );
      }
    });
  }
  return {
    original: sortedBids,
    attribution: outputBids,
  };
}

export function updateGameStateOnRpPhaseEnd(gameId) {
  const currentGameData = StateStore.games[gameId];
  const scenarioId = currentGameData.scenario;
  const scenarioInfo = StateStore.scenarios[scenarioId];
  const actorsData = Object.values(currentGameData.actors); //todo: acteurs de la partie seulement

  const sumClientPredictedConsuption = actorsData
    .map((ad) => ad?.predictedConsumption?.rp || 0)
    .reduce((acc, val) => acc + val, 0);

  const lossCoef = (scenarioInfo as any).energyLossCoef;
  const targetLossVolume = Math.round(lossCoef * sumClientPredictedConsuption);

  const bids = currentGameData.phasesState.rp?.bids.map((bid) => ({
    id: bid.id,
    quantity: bid.offered.volume,
    price: bid.offered.price,
  }));

  //when we use data from file
  const bidsFromDataFile = set1
    .filter((b) => b.type === 'sell')
    .map((bid) => ({
      id: bid.id,
      quantity: bid.volume,
      price: bid.price,
    }));

  const { original, attribution } = algoBidSelection(targetLossVolume, bids);

  const volumeTotalAchete = attribution.reduce(
    (acc, bid) => acc + bid.quantity,
    0,
  );

  const bidd = Object.fromEntries(attribution?.map((bid) => [bid.id, bid]));
  currentGameData.phasesState.rp.bids?.forEach((bid) => {
    const b = bidd[bid.id];
    bid.status = b.status;
    bid.received = {
      volume: b.quantity,
      price: b.price,
    };
  });
}

export const onBidCreate =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(
      `[game/phase_rp/bid_upsert] data_received: ${JSON.stringify(data)}`,
    );

    // TODO: validate this data.
    const bidData: RpBidData = {
      id: uuidv4(),
      creationDate: new Date().toISOString(),
      status: 'pending',
      sender: actorId,
      offered: {
        volume: data.volume,
        price: data.price,
      },
      received: null,
    };
    StateStore.games[gameId].phasesState.rp.bids.push(bidData);

    const bids = StateStore.games[gameId].phasesState.rp.bids;

    // there's no need for this lookup the source socket is the one we're using right now.
    notifyConcernedUsers(gameId, bidData.sender, bids);
    ackCallBack({ status: 'success', bidInfo: bidData });
    return;
  };

export const onBidDelete = (socket: Socket) => (gameId, bidId, ackCallBack) => {
  const bidFilter = (bid) => bid.id === bidId;
  const bids = StateStore.games[gameId].phasesState.rp.bids;
  const bidData = bids.find(bidFilter);
  const bidIndex = bids.findIndex((bid) => bid.id === bidId);

  if (bidIndex < 0) {
    ackCallBack({ status: 'failure', error: 'bid not found.' });
    return;
  }

  bids.splice(bidIndex, 1);

  notifyConcernedUsers(gameId, bidData.sender, bids);
  ackCallBack({ status: 'success' });
};

function notifyConcernedUsers(
  gameId: any,
  senderId: string,
  bids: RpBidData[],
) {
  const sourceUserId = getUserIdFromActorId(StateStore)(gameId, senderId);
  const sourceUserSocket = dictionaySocketUserId.get(sourceUserId);

  const bidFilterByActorId = (actorId) => (bid) =>
    bid.sender === actorId || bid.target === actorId;

  const sourceUserBids = bids.filter(bidFilterByActorId(senderId));

  if (sourceUserSocket)
    sourceUserSocket.emit('game/phase_rp/bids/updated', {
      gameId,
      bids: sourceUserBids,
    });

  const gmActorId = getGameMasterActorId(StateStore)(gameId);
  const gmUserId = getUserIdFromActorId(StateStore)(gameId, gmActorId);
  const gmUserSocket = dictionaySocketUserId.get(gmUserId);
  // console.debug(`gmUserId ${gmUserId}, gmActorId ${gmActorId}.`);

  // Also send the update to the game GM.
  if (gmUserSocket) {
    gmUserSocket.emit('game/phase_rp/bids/updated', {
      gameId,
      bids: bids,
    });
  }
}
