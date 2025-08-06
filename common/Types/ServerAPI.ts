import {
  GameStateData,
  OtcBidData,
  ScenarioUpdatePayload,
  SpotJ_1BidData,
  StatusBeforStart,
} from './ServerGameState';

export type AckCallBack = (...args: any[]) => void;

export type InitEventResponse = {
  userId: string;
};

export interface ServerToClientEvents {
  'game/list/updated': (gameState: GameStateData[]) => void;
  'game/phase_otc/bids/updated': (response: {
    gameId: string;
    bids: OtcBidData[];
  }) => void;
  'game/phase_arenh/bids/updated': (response: {
    gameId: string;
    bids: OtcBidData[];
  }) => void;
  'game/phase_spot_j_1/bids/updated': (response: {
    gameId: string;
    bids: SpotJ_1BidData[];
  }) => void;
}

export interface ClientToServerEvents {
  'game/admin/start': (gameId: string, ackCallBack: AckCallBack) => void;
  'game/admin/timer_pause': (gameId: string, ackCallBack: AckCallBack) => void;
  'game/admin/timer_start': (gameId: string, ackCallBack: AckCallBack) => void;
  'game/admin/game_pause': (gameId: string, ackCallBack: AckCallBack) => void;
  'game/admin/game_unpause': (gameId: string, ackCallBack: AckCallBack) => void;
  'game/init': (initData: InitEventResponse, ackCallBack: AckCallBack) => void;
  'game/create': (
    scenario: string,
    sessionName: string,
    interconnection: boolean,
    ackCallBack: AckCallBack,
  ) => void;
  'game/join': (
    gameId: string,
    userId: string,
    actorId: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/kick': (
    gameId: string,
    actorId: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/admin/bot_join': (
    gameId: string,
    userId: string,
    botType: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/get': (
    gameId: string,
    userId: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/stop': (
    gameId: string,
    actorId: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/list': (ackCallBack: AckCallBack) => void;
  'game/list/subscribe': () => void;
  'game/list/unsubscribe': () => void;
  'game/scenario/list': (ackCallBack: AckCallBack) => void;
  'game/phase_otc/bid_upsert': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_otc/bid_delete': (
    gamedId: string,
    bidId: string,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_ij/bid_upsert': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_ij/bid_delete': (
    gamedId: string,
    bidId: string,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_arenh/bid': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_spot_j_1/bid_upsert': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_spot_j_1/bid_delete': (
    gamedId: string,
    bidId: string,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_rp/bid_create': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_rp/bid_delete': (
    gamedId: string,
    bidId: string,
    ackCb: AckCallBack,
  ) => void;
  'game/production/update': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_ma/update': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/phase_enr/update': (
    gamedId: string,
    actorId: string,
    unitId: string,
    started: boolean,
    ackCb: AckCallBack,
  ) => void;
  'game/admin/hazards': (
    gamedId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/admin/createHazard': (
    gamedId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/admin/deleteHazard': (
    gamedId: string,
    hazardId: string,
    ackCb: AckCallBack,
  ) => void;
  'game/chat_message': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'game/chat_message/message_seen': (
    gamedId: string,
    actorId: string,
    data: any,
    ackCb: AckCallBack,
  ) => void;
  'server/reset': (ackCallBack: AckCallBack) => void;
  'server/ping': (ackCallBack: AckCallBack) => void;
  'server/setPhaseStatus': (
    gamedId: string,
    phaseId: string,
    status: string,
    ackCallBack: AckCallBack,
  ) => void;
  'game/scenario/update': (
    gameId: string,
    data: ScenarioUpdatePayload,
    ackCallBack: AckCallBack,
  ) => void;
  'user/login': (
    email: string,
    password: string,
    ackCallBack: AckCallBack,
  ) => void;
  'user/signup': (
    firstname: string,
    lastname: string,
    email: string,
    ackCallBack: AckCallBack,
  ) => void;
  'user/request-password-reset': (
    email: string,
    ackCallBack: AckCallBack,
  ) => void;

  'user/reset-password': (
    token: string,
    newPassword: string,
    ackCallBack: AckCallBack,
  ) => void;
  '/game/statusBeforStartGame/update': (
    gameId: string,
    userId: string,
    statusBeforStart: StatusBeforStart,
    ackCallBack: AckCallBack,
  ) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  sessionID: string;
  userID: number;
  username: string;
}
