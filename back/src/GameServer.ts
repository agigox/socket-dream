import {
  IncomingMessage,
  ServerResponse,
  Server as httpServerType,
} from 'http';
import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '../../common/Types/ServerAPI';
import { onArenhBid } from './EventHandlers/Actions/GamePhase/ARENH';
import { onEnrUpdate } from './EventHandlers/Actions/GamePhase/ENR';
import {
  onBidDelete as onBidDeleteIJ,
  onBidUpsert as onBidUpsertIJ,
} from './EventHandlers/Actions/GamePhase/I-J';
import {
  onBidDelete,
  onBidUpsert,
  onOChatMessage,
  onSeenMessage,
} from './EventHandlers/Actions/GamePhase/OTC';
import { onProductionUpdate } from './EventHandlers/Actions/GamePhase/ProductionPlanning';
import {
  onBidCreate as onBidCreateRp,
  onBidDelete as onBidDeleteRp,
} from './EventHandlers/Actions/GamePhase/RachatPertes';
import {
  onBidUpsertSpotJ_1,
  onSpotJ_1BidDelete,
} from './EventHandlers/Actions/GamePhase/SPOTJ_1';
import {
  onGamePause,
  onGamePhaseTimerPause,
  onGamePhaseTimerStart,
  onGameStartCommand,
  onGameUnPause,
} from './EventHandlers/Actions/GameTimerAndStatus';

import {
  listGames,
  onGameListSubscribe,
  onGameListUnSubscribe,
  createGame,
  joinGame,
  getGameStateInfo,
  onScenarioList,
  onDisconnect,
  joinGameBot,
  unjoinGame,
  onCreateHazard,
  getHazardsList,
  onDeleteHazard,
  updateScenarioParams,
  onUpdateStatusBeforStartGame,
  stopGame,
} from './EventHandlers/Actions/GameGenericActions';
import { onProductionMaUpdate } from './EventHandlers/Actions/GamePhase/MarcheAjustement';
import { MemorySessionStoreMethods } from './DataStore/SessionStore';
import { sessionStore } from './stores';
import {
  onRequestPasswordReset,
  onResetPassword,
  onUserLogin,
  onUserSignup,
} from './EventHandlers/Auth/Auth.handlers';
import {
  onGameInit,
  onServerPing,
  onServerReset,
  setPhaseStatus,
} from './onGameInit';

export type GameServer = ReturnType<typeof createGameServer>;
let gameServerInstance: GameServer;

const sessionIdMiddleware = (socket, next) => {
  const sessionID = socket.handshake.auth.sessionID;
  console.log(`[Session MiddleWare] Socket Session Id: ${sessionID}`);

  if (sessionID) {
    // find existing session
    const session =
      MemorySessionStoreMethods(sessionStore).findSession(sessionID);

    if (session) {
      socket.data.sessionId = sessionID;
      return next();
    }
  }

  // create new session
  socket.data.sessionId = uuidv4();
  return next();
};

export function createGameServer(
  serverConf:
    | number
    | httpServerType<typeof IncomingMessage, typeof ServerResponse>,
) {
  const socketConfig = {
    path: '/api',
    cors: {
      origin: '*',
    },
  };

  const socketIOServer = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(serverConf, socketConfig);

  socketIOServer.use(sessionIdMiddleware);

  socketIOServer.on('connection', (socket) => {
    socket.on('disconnect', onDisconnect(socket));
    // TODO: replace this init message with auth middleware.
    socket.on('game/init', onGameInit(socket));
    socket.on('game/list', listGames(socket));
    socket.on('game/list/subscribe', onGameListSubscribe(socket));
    socket.on('game/list/unsubscribe', onGameListUnSubscribe(socket));
    socket.on('game/create', createGame(socket));
    socket.on('game/join', joinGame(socket));
    socket.on('game/kick', unjoinGame(socket));
    socket.on('game/get', getGameStateInfo(socket));
    socket.on('game/stop', stopGame(socket));
    socket.on('game/scenario/list', onScenarioList(socket));
    socket.on('game/phase_otc/bid_upsert', onBidUpsert(socket));
    socket.on('game/phase_otc/bid_delete', onBidDelete(socket));
    socket.on('game/phase_rp/bid_create', onBidCreateRp(socket));
    socket.on('game/phase_rp/bid_delete', onBidDeleteRp(socket));
    socket.on('game/phase_ij/bid_upsert', onBidUpsertIJ(socket));
    socket.on('game/phase_ij/bid_delete', onBidDeleteIJ(socket));
    socket.on('game/phase_spot_j_1/bid_upsert', onBidUpsertSpotJ_1(socket));
    socket.on('game/phase_spot_j_1/bid_delete', onSpotJ_1BidDelete(socket));
    socket.on('game/phase_enr/update', onEnrUpdate(socket));
    socket.on('game/phase_arenh/bid', onArenhBid(socket));
    socket.on('game/phase_ma/update', onProductionMaUpdate(socket));
    socket.on('game/production/update', onProductionUpdate(socket));
    socket.on('game/admin/start', onGameStartCommand(socket));
    socket.on('game/admin/timer_pause', onGamePhaseTimerPause(socket));
    socket.on('game/admin/timer_start', onGamePhaseTimerStart(socket));
    socket.on('game/admin/game_pause', onGamePause(socket));
    socket.on('game/admin/game_unpause', onGameUnPause(socket));
    socket.on('game/admin/bot_join', joinGameBot(socket));
    socket.on('game/admin/hazards', getHazardsList(socket));
    socket.on('game/admin/createHazard', onCreateHazard(socket));
    socket.on('game/admin/deleteHazard', onDeleteHazard(socket));
    socket.on('server/reset', onServerReset(socket));
    socket.on('server/ping', onServerPing(socket));
    socket.on('server/setPhaseStatus', setPhaseStatus(socket));
    socket.on('game/chat_message', onOChatMessage(socket));
    socket.on('game/chat_message/message_seen', onSeenMessage(socket));
    socket.on(
      '/game/statusBeforStartGame/update',
      onUpdateStatusBeforStartGame(socket),
    );

    socket.on('game/scenario/update', updateScenarioParams(socket));

    socket.on('user/login', onUserLogin(socket));
    socket.on('user/signup', onUserSignup(socket));
    socket.on('user/request-password-reset', onRequestPasswordReset(socket));
    socket.on('user/reset-password', onResetPassword(socket));
    socket.on('game/chat_message/message_seen', onSeenMessage(socket));

    socket.on('game/scenario/update', updateScenarioParams(socket));

    socket.on('user/login', onUserLogin(socket));
    socket.on('user/signup', onUserSignup(socket));
  });

  return socketIOServer;
}

export function setGameServerInstance(server: GameServer) {
  gameServerInstance = server;
}

export function getGameServerInstance() {
  if (gameServerInstance) return gameServerInstance;
  else return undefined;
}
