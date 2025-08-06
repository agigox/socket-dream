import {
  GameScenarioInfo,
  GameStateData,
  MaBidData,
  OtcBidData,
  ProductionId,
  ProductionUnitInfo,
  RpBidData,
  SpotJ_1BidData,
} from './ServerGameState';

export type FailureResponse = {
  status: 'failure';
  error: string;
};

export type OTCBidUpsertResponse =
  | FailureResponse
  | {
      status: 'success';
      bidInfo: OtcBidData;
    };

export type OTCBidDeleteResponse = FailureResponse | { status: 'success' };

export type IjUpsertBidRespose = FailureResponse | { status: 'success' };

export type IjBidDeleteRespose = FailureResponse | { status: 'success' };

export type SeenChatRespose = FailureResponse | { status: 'success' };

export type ARENHBidUpsertResponse =
  | FailureResponse
  | {
      status: 'success';
      bidInfo: OtcBidData;
    };

export type SPOTJ_1BidUpsertResponse =
  | FailureResponse
  | {
      status: 'success';
      bidInfo: SpotJ_1BidData;
    };

export type SPOTJ_1BidDeleteRespose = FailureResponse | { status: 'success' };

export type RPCreateBidResponse =
  | FailureResponse
  | {
      status: 'success';
      bidInfo: RpBidData;
    };

export type RPBidDeleteRespose = FailureResponse | { status: 'success' };

export type UpdateProductionResponse =
  | FailureResponse
  | {
      status: 'success';
      productionUnitsState: Record<ProductionId, ProductionUnitInfo>;
    };

export type MaProductionUpdateResponse =
  | FailureResponse
  | {
      status: 'success';
      bidInfo: MaBidData;
    };

export type EnrUpdateResponse = FailureResponse | { status: 'success' };

export type GameCreationResponse =
  | FailureResponse
  | {
      status: 'success';
      gameInfo: GameStateData;
    };

export type StartGameResponse = FailureResponse | { status: 'success' };

export type ScenariosListResponse =
  | FailureResponse
  | {
      status: 'success';
      scenarios: Record<string, GameScenarioInfo>;
    };

export type JoinGameResponse = FailureResponse | { status: 'success' };
