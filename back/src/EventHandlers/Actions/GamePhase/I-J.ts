import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { StateStore } from '../../../DataStore/GameStore';
import { IjBidData } from '../../../../../common/Types/ServerGameState';
import { dictionaySocketUserId } from '../../../stores';
import { updateIjBalance } from '../../../EventHandlers/UserBalances';

const Logger = console;

export const onBidUpsert =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(`[game/ij/bid_upsert] data_received: ${JSON.stringify(data)}`);

    if (StateStore.games[gameId].current.phaseId !== 'epex_ij') {
      ackCallBack({
        status: 'failure',
        error: `Bids are only accepted during the 'epex_ij' phase.`,
      });
      return;
    }

    // TODO: on what to upsert ? (the update part.) implement the update part.
    let bidData: IjBidData;
    if (data.id) {
      bidData = StateStore.games[gameId].phasesState.ij.bids.find(
        (bid) => bid.id === data.id,
      );
      if (!bidData) {
        ackCallBack({ status: 'failure', error: 'bid not found.' });
        return;
      }

      // TODO: add vefification logic to check if the user that sent the request has the authorization to make this action.
      if (data.status) bidData.status = data.status;
      if (data.bid_type) bidData.type = data.bid_type;
      if (data.bid_target) bidData.target = data.bid_target;
      if (data.bid_volume) bidData.volume = data.volume;
      if (data.bid_price) bidData.price = data.price;
    } else {
      // TODO: validate this data, things like the sender and target are valid Ids in the selected game, that the game exists, etc.
      bidData = {
        id: uuidv4(),
        creationDate: new Date().toISOString(),
        type: data.bid_type,
        sender: actorId,
        target: undefined,
        volume: data.volume,
        price: data.price,
        status: 'pending',
      };
      StateStore.games[gameId].phasesState.ij.bids.push(bidData);
    }

    // TODO: see if there's a needs to replace this function by something more efficient.
    // (not very efficient since we're updataing evering single user here instead of jus the ones conserned by the change.)
    // updateIjBalance(gameId);
    updateIjBalance(gameId);

    // const bids = StateStore.games[gameId].phasesState.ij.bids;

    const playerIds = Object.keys(StateStore.games[gameId].players);
    playerIds.forEach((userId) => {
      const userSocket = dictionaySocketUserId.get(userId);
      userSocket.emit('game/updated', StateStore.games[gameId]);
    });

    ackCallBack({ status: 'success' });
    return;
  };

export const onBidDelete = (socket: Socket) => (gameId, bidId, ackCallBack) => {
  const bids = StateStore.games[gameId].phasesState.ij.bids;
  const bidIndex = bids.findIndex((bid) => bid.id === bidId);
  // const bidFilter = (bid) => bid.id === bidId;
  // const bidData = bids.find(bidFilter);

  if (bidIndex < 0) {
    ackCallBack({ status: 'failure', error: 'bid not found.' });
    return;
  }

  bids.splice(bidIndex, 1);

  const playerIds = Object.keys(StateStore.games[gameId].players);
  playerIds.forEach((userId) => {
    const userSocket = dictionaySocketUserId.get(userId);
    userSocket.emit('game/updated', StateStore.games[gameId]);
  });

  ackCallBack({ status: 'success' });
  return;
};
