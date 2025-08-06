import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { InitEventResponse } from '../../common/Types/ServerAPI';
import { dictionaySocketUserId } from './stores';
import { StateStore } from './DataStore/GameStore';
export const Logger = console;

// TODO: replace with an action done on socket connection, (the thing done in the middleware)
export const onGameInit =
  (socket: Socket) => (initData: InitEventResponse, ackCallBack) => {
    const { userId } = initData; // InitEventResponse
    const newUserId = !!userId ? userId : uuidv4();
    const response = { userId: newUserId };

    socket.data.sessionId = newUserId;
    dictionaySocketUserId.set(newUserId, socket);
    Logger.log(
      `SOCKET.IO - MSG:game/init - [Sent]: ${JSON.stringify(response)}.`,
    );
    ackCallBack(response);
  };

/*
resets the server state to a blank slate, used for testing code.
*/
export const onServerReset = (socket: Socket) => (ackCallBack) => {
  if (typeof ackCallBack !== 'function') {
    // not an acknowledgement
    return socket.disconnect();
  }

  dictionaySocketUserId.clear();
  StateStore.games = {};

  // Clear persisted state during development reset
  if (process.env.NODE_ENV === 'development') {
    const { clearPersistedState } = require('./DataStore/GameStatePersistence');
    clearPersistedState();
  }

  Logger.log(`SOCKET.IO - MSG:server/reset - [Sent].`);
  ackCallBack({ status: 'success' });
};

export const onServerPing = (socket: Socket) => (ackCallBack) => {
  if (typeof ackCallBack !== 'function') {
    // not an acknowledgement
    return socket.disconnect();
  }

  Logger.log(`SOCKET.IO - MSG:server/ping - [Sent].`);
  ackCallBack('pong');
};

//access to the store
export const setPhaseStatus =
  (socket: Socket) =>
  (gameId: string, phaseId: string, status: string, ackCallBack) => {
    if (typeof ackCallBack !== 'function') {
      // not an acknowledgement
      return socket.disconnect();
    }

    StateStore.games[gameId].phasesState[phaseId].status = status;
    const newStatusPhase = StateStore.games[gameId].phasesState[phaseId].status;
    if (ackCallBack)
      ackCallBack({ status: 'success', newStatusPhase: newStatusPhase });
  };
