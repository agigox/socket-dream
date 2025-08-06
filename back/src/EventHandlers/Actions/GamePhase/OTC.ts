import {
  ActorId,
  BidChatMessage,
} from '../../../../../common/Types/ServerGameState';
import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from '../../../DataStore/GameStore';
import {
  GenericBidData,
  OtcBidData,
} from '../../../../../common/Types/ServerGameState';
import { updateOtcBalance } from '../../UserBalances';
import { dictionaySocketUserId } from '../../../stores';
import { EventChannels } from '../../../EventsBus';
import { notifyAllUsersGameUpdate } from '../GamePhaseTransition';

const Logger = console;

export const onBidUpsert =
  (socket: Socket | string) => (gameId, actorId, data, ackCallBack) => {
    // TODO: bug, fix me. change to implmentation of authz verifcation to check if the actor is a bot or a browser.
    // if the actor is a bot this information does not exist which make the game & server crash.

    const currentUserId: string =
      socket instanceof Socket ? socket.data.sessionId : 'bot';

    const game = StateStore.games[gameId];
    const userId = getUserIdFromActorId(StateStore)(gameId, actorId);

    const statusPlaying = game.status === 'PLAYING';

    Logger.log(
      `[game/phase_otc/bid_upsert] data_received: ${JSON.stringify(data)}`,
    );

    // If there is no game?
    if (!game) {
      Logger.error('The game is not exist');
      ackCallBack({
        status: 'failure',
        error: 'The game is not exist.',
      });
      return;
    }

    const isbot = currentUserId === 'bot';

    //Let's check if the userId session exists
    // if (!currentUserId || !isbot) {
    //   Logger.error(`socket has no userId`);
    //   ackCallBack({
    //     status: 'failure',
    //     error: 'socket has no userId.',
    //   });
    //   return;
    // }

    // check is good actorID execute params and verification data bids created.
    if (!game.players[currentUserId]?.actor && !isbot) {
      if (!game.phasesState?.otc) {
        Logger.error(`bid is not created.`);
        ackCallBack({ status: 'failure', error: 'bid is not created.' });
        return;
      }
      ackCallBack({
        status: 'failure',
        error: `userId ${userId} The actorId ${game.players[currentUserId]?.actor} is not recognised.`,
      });
      return;
    }

    // check whether the current user has the right to create an offer.
    if (!game.players) {
      Logger.error('You cannot create an bid');
      ackCallBack({
        status: 'failure',
        error: 'You cannot create an bid.',
      });
      return;
    }

    // If the current login exists among the connected players
    if (!game.players[currentUserId] && !isbot) {
      Logger.error(`The player is not known to create a bid.`);
      ackCallBack({
        status: 'failure',
        error: 'The player is not known to create a bid.',
      });
      return;
    }

    // verification if userId different from the current one can create an bid.
    if (currentUserId !== userId && !isbot) {
      Logger.error('You do not have the authorization to create bid');
      ackCallBack({
        status: 'failure',
        error: 'You do not have the authorization to create bid.',
      });
      return;
    }
    //Let's check if the game is PLAYING.
    if (!statusPlaying) {
      Logger.error(
        `This action is not allowed because the game is not thrown.`,
      );
      ackCallBack({
        status: 'failure',
        error: 'This action is not allowed because the game is not thrown.',
      });
      return;
    }

    // TODO: on what to upsert ? (the update part.) implement the update part.
    let bidData: OtcBidData;
    if (data.id) {
      bidData = game.phasesState.otc.bids.find((bid) => bid.id === data.id);
      if (!bidData) {
        ackCallBack({ status: 'failure', error: 'bid not found.' });
        return;
      }

      // TODO: add vefification logic to check if the user that sent the request has the authorization to make this action.
      if (data.status) bidData.status = data.status;
      if (data.bid_type) bidData.type = data.bid_type;
      if (data.bid_volume) bidData.volume = data.bid_volume;
      if (data.bid_price) bidData.price = data.bid_price;
    } else {
      // TODO: validate this data, things like the sender and target are valid Ids in the selected game, that the game exists, etc.
      bidData = {
        id: uuidv4(),
        creationDate: new Date().toISOString(),
        type: data.bid_type,
        sender: actorId,
        target: data.bid_target,
        volume: data.bid_volume,
        price: data.bid_price,
        status: 'pending',
      };
      StateStore.games[gameId].phasesState.otc.bids.push(bidData);
    }

    // TODO: see if there's a needs to replace this function by something more efficient.
    // (not very efficient since we're updataing evering single user here instead of jus the ones conserned by the change.)
    updateOtcBalance(gameId);

    const bids = StateStore.games[gameId].phasesState.otc.bids;
    notifyRegularUser(gameId, bidData.sender, bids);
    notifyRegularUser(gameId, bidData.target, bids);
    // Also send the update to the game GM.
    notifyGameMaster(gameId, bids);

    const gmActorId = getGameMasterActorId(StateStore)(gameId);
    const busChannel = EventChannels['game/phase_otc/bid_upsert'];
    busChannel.topic(`${gameId}/${bidData.target}`).emit();
    busChannel.topic(`${gameId}/${bidData.sender}`).emit();
    busChannel.topic(`${gameId}/${gmActorId}`).emit();

    ackCallBack({ status: 'success', bidInfo: bidData });
    return;
  };

export const onBidDelete = (socket: Socket) => (gameId, bidId, ackCallBack) => {
  const bidFilter = (bid) => bid.id === bidId;
  const game = StateStore.games[gameId];
  const bids = StateStore.games[gameId].phasesState.otc.bids;
  const bidData = bids.find(bidFilter);
  const bidIndex = bids.findIndex((bid) => bid.id === bidId);
  const UserIdSession: string = socket.data.sessionId;
  const actorId = StateStore.games[gameId].players[UserIdSession].actor;
  const userId = getUserIdFromActorId(StateStore)(gameId, actorId);
  const statusGame = game.status === 'PLAYING';
  // check if game is not exist
  if (!game) {
    Logger.error('This game is not exist.');
    ackCallBack({
      status: 'failure',
      error: 'This game is not exist.',
    });
    return;
  }
  // check which has delete bid
  if (!UserIdSession) {
    Logger.error('This User not found');
    ackCallBack({
      status: 'failure',
      error: 'This User not found',
    });
    return;
  }

  // verification if the User has authorization delete bids
  if (!game.players[UserIdSession]) {
    Logger.error(`The player is not known to delete a bid.`);
    ackCallBack({
      status: 'failure',
      error: 'The player is not known to delete a bid.',
    });
    return;
  }

  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const senderActorId = game.players[UserIdSession].actor;
  const userHasAuthorizationToDeleteBid =
    scenario.actors[senderActorId].role === 'RTE' || UserIdSession === userId;
  // Check if admin why delete bid create.
  if (!userHasAuthorizationToDeleteBid) {
    Logger.error('You are not authorized to perfom this action.');
    ackCallBack({
      status: 'failure',
      error: 'You are not authorized to perfom this action.',
    });
    return;
  }

  // status verification of the game.
  // if (!statusGame) {
  //   Logger.error(`This the game is not ${game.status}`);
  //   ackCallBack({
  //     status: 'failure',
  //     error: `This the game is not ${game.status}`,
  //   });ls
  //   return;
  // }

  // verification if no bid is available.
  if (bidIndex < 0) {
    ackCallBack({ status: 'failure', error: 'bid not found.' });
    return;
  }

  bids.splice(bidIndex, 1);

  notifyRegularUser(gameId, bidData.sender, bids);
  notifyRegularUser(gameId, bidData.target, bids);
  // Also send the update to the game GM.
  notifyGameMaster(gameId, bids);

  const gmActorId = getGameMasterActorId(StateStore)(gameId);
  const busChannel = EventChannels['game/phase_otc/bid_delete'];
  busChannel.topic(`${gameId}/${bidData.target}`).emit();
  busChannel.topic(`${gameId}/${bidData.sender}`).emit();
  busChannel.topic(`${gameId}/${gmActorId}`).emit();

  ackCallBack({ status: 'success' });
  return;
};

export const bidFilterByActorId = (actorId) => (bid) =>
  bid.sender === actorId || bid.target === actorId;

function notifyRegularUser(
  gameId: any,
  actorId: string,
  bids: GenericBidData[],
) {
  const userId = getUserIdFromActorId(StateStore)(gameId, actorId);
  const userSocket = userId && dictionaySocketUserId.get(userId);

  if (userId && userSocket) {
    const userBids = bids.filter(bidFilterByActorId(actorId));
    userSocket.emit('game/phase_otc/bids/updated', {
      gameId,
      bids: userBids,
    });

    console.log(`[notifyBidUpsert] Actor's UserId ${userId}`);
  }
}

function notifyGameMaster(gameId: string, bids: GenericBidData[]) {
  const gmActorId = getGameMasterActorId(StateStore)(gameId);
  const gmUserId = getUserIdFromActorId(StateStore)(gameId, gmActorId);
  const gmUserSocket = dictionaySocketUserId.get(gmUserId);

  // console.debug(`gmUserId ${gmUserId}, gmActorId ${gmActorId}.`);
  if (gmUserSocket) {
    gmUserSocket.emit('game/phase_otc/bids/updated', {
      gameId,
      bids: bids,
    });
  }
}

// 🔧 Utilitaire pour créer une clé unique entre deux acteurs
const getThreadKey = (a: ActorId, b: ActorId): string => {
  return [a, b].sort().join('_');
};

export const onOChatMessage =
  (socket: Socket | string) => (gameId, actorId, data, ackCallBack) => {
    const game = StateStore.games[gameId];

    if (!game) {
      ackCallBack({ status: 'failure', error: 'Game not found.' });
      return;
    }

    const { to, content } = data;

    if (!to || !content?.trim()) {
      ackCallBack({
        status: 'failure',
        error: 'Missing or empty "to" or "content".',
      });
      return;
    }

    if (!game.phasesState?.otc) {
      ackCallBack({ status: 'failure', error: 'OTC phase not initialized.' });
      return;
    }

    // Initialise le champ threads si non présent
    if (!game.phasesState.otc.threads) {
      game.phasesState.otc.threads = {};
    }

    const threadKey = getThreadKey(actorId, to);

    if (!game.phasesState.otc.threads[threadKey]) {
      game.phasesState.otc.threads[threadKey] = [];
    }

    const newMessage: BidChatMessage = {
      id: uuidv4(),
      from: actorId,
      to,
      content: content.trim(),
      date: new Date().toISOString(),
      seenAt: undefined,
    };

    game.phasesState.otc.threads[threadKey].push(newMessage);

    notifyAllUsersGameUpdate(gameId);

    ackCallBack({
      status: 'success',
      threadKey,
      message: newMessage,
    });
  };

export const onSeenMessage =
  (socket: Socket) =>
  (
    gameId: string,
    actorId: string,
    data: { messageId: string },
    ackCallBack: Function,
  ) => {
    const game = StateStore.games[gameId];

    if (!game?.phasesState?.otc?.threads) {
      ackCallBack({ status: 'failure', error: 'No threads found.' });
      return;
    }

    const { messageId } = data;

    const threads = game.phasesState.otc.threads;

    const messageFound = Object.entries(threads).some(([threadKey, thread]) => {
      const message = thread.find((msg) => msg.id === messageId);
      if (message) {
        message.seenAt = new Date().toISOString();
        return true; // stoppe dès qu'on trouve
      }
      return false;
    });

    if (!messageFound) {
      ackCallBack({ status: 'failure', error: 'Message not found.' });
      return;
    }

    notifyAllUsersGameUpdate(gameId); // pour forcer la synchro

    ackCallBack({ status: 'success' });
  };
