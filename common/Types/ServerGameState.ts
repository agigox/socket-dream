type Overwrite<T, NewT> = Omit<T, keyof NewT> & NewT;

export type GameId = string;
export type ActorId = string;
export type UserId = string;
export type ProductionId = string;
export type PhaseId = string;
export type BidId = string;
export type scenarioId = string;
export type phaseId = string;

export type PhaseStatus = 'not_started' | 'active' | 'paused' | 'finished';

export type GameStatus =
  | 'PLAYER_CHARACTER_SELECTION'
  | 'WAIT_GM_VALIDATION'
  | 'PLAYING'
  | 'PAUSED'
  | 'FINISHED'
  | 'INTERRUPTED';

export type StatusBeforStart = 'READY_TO_PLAY' | 'DOING_TUTORIAL';

type InjectionSoutirageData = {
  energy: Record<string, { id: string; name: string; value: number }>;
  price: Record<string, { id: string; name: string; value: number }>;
};

export type PlayerStateData = {
  actor: ActorId;
  readyStart: boolean;
  statusBeforStart?: StatusBeforStart;
};

export type ProductionUnitState = {
  id: ProductionId;
  started: boolean;
  planned_power: number;
  planned_power_adjusted?: number;
  is_in_maintenance?: boolean;
};

export type ProductionUnitType =
  | 'hydro'
  | 'coal'
  | 'nuclear'
  | 'wind'
  | 'solar';

export type ProductionUnitInfo = {
  id: ProductionId;
  name: string;
  type: ProductionUnitType;
  pmin: number;
  pmax: number;
  cost: number;
  pmax_alea?: number;
};

// type ActorTypeInfo = {
//   available: true;
// } | {
//   available: false;
//   actorType: 'user';
// } | {
//   available: false;
//   actorType: 'bot';
//   botTypeId: string;
// };

type ActorTypeInfo = {
  available: boolean;
  actorType: 'user' | 'bot';
  botType: string;
};

export type ActorState = ActorInfo & {
  // available: boolean;
  productionState: Record<ProductionId, ProductionUnitState>;
  productionState_init?: Record<ProductionId, ProductionUnitState>;
  predictedConsumption: Record<PhaseId, number>;
  injections: InjectionSoutirageData;
  soutirages: InjectionSoutirageData;
  predictedConsumption_init?: Record<PhaseId, number>;
  hasHazard?: boolean;
} & ActorTypeInfo;

type VolumeLimitArenh = {
  actorId: string;
  volumeMaxArenh: number;
};

type PhasesState = {
  otc: {
    status: PhaseStatus;
    bids: OtcBidData[];
    threads?: Record<string, BidChatMessage[]> | undefined;
  };
  ij: {
    status: PhaseStatus;
    bids: IjBidData[];
  };
  rp: {
    status: PhaseStatus;
    bids: RpBidData[];
    totalEnergyLosses: number;
  };
  ma: {
    status: PhaseStatus;
    bids: Record<BidId, MaBidData>;
    totalEnergyBalance: number;
  };
  ma_resolution: {
    status: PhaseStatus;
  };
  arenh: {
    status: PhaseStatus;
    bids: OtcBidData[];
    actorsArenhVolumesLimit?: VolumeLimitArenh[];
    totalVolumeAllowedSold: number;
  };
  enr: {
    status: PhaseStatus;
    soldUnits: Record<ActorId, Record<ProductionId, boolean>>;
  };
  spotJ_1: {
    status: PhaseStatus;
    bids: SpotJ_1BidData[];
    equiPriceCouplage: number;
    equiPriceSpotJ1: number;
    equiVolume: number;
    isInterconnectedMarket: boolean;
  };
};

export type HazardStateData = {
  id: string;
  hazardType: 'Global' | 'Cible';
  categorie: 'Production' | 'Consommation' | 'Marches';
  parameter: string;
  parameterValue: number;
  centraleType: string | null;
  sensTransaction: string | null;
  actor: { actorId: string; productionId: string } | undefined;
  actorIds?: string[] | undefined;
  comment?: string;
};

export type GameStateData = {
  // gameId: ReturnType<uuidv4>
  gameId: GameId;
  name: string;
  status: GameStatus;
  scenario: scenarioId;
  interconnection: boolean; //The player will choose if he want interco with foreign market
  current: {
    phaseId: PhaseId;
    phaseEndDate?: number; // Date
    phaseEndPausedTime?: number; // Date
    explanationEndDate?: number; // Date
    explanationPausedTime?: number; // Date
  };
  players: Record<UserId, PlayerStateData>; //this will be empty for bot
  actors: Record<ActorId, ActorState>;
  phasesState: PhasesState;
  hazardData: HazardStateData[] | null;
  isThereAnyHazard?: boolean;
  totalTargetLossVolume?: number;
  globalEnergySystemEquilibrium?: number;
  scenarioDataParams: {
    consumerEnergyPrice: number;
    consumerEnergyPriceInit?: number | undefined;
    solarPrice: number;
    solarPriceInit?: number;
    windPrice: number;
    windPriceInit?: number;
    consumerGreenEnergyPrice: number;
    consumerGreenEnergyPriceInit?: number;
  };
};

export type BidStatus = 'pending' | 'accepted' | 'refused';
export type rpBidStatus = BidStatus | 'partial';
export type SpotJ_1BidStatus = BidStatus | 'partial';

type BidMetaData = {
  id: BidId;
  creationDate: string; // Date
  sender: ActorId;
  target: ActorId;
};

type BidValue = {
  volume: number;
  price: number;
};

export type BidChatThread = {
  id: string;
  participants: [ActorId, ActorId];
  messages: BidChatMessage[];
};

export type BidChatMessage = {
  id: string;
  from: ActorId;
  to: ActorId;
  content: string;
  date: string; // ISO string
  seenAt?: string; // facultatif tant que non vu
};

export type GenericBidData = BidValue &
  BidMetaData & {
    type: 'sell' | 'buy';
    status: BidStatus;
  };

export type ArenhBidData = GenericBidData;
export type IjBidData = GenericBidData;
export type OtcBidData = GenericBidData;
export type SpotJ_1BidData = BidValue &
  BidMetaData & {
    type: 'sell' | 'buy';
    status: SpotJ_1BidStatus;
    retainedVolume?: number;
    couplageVolume?: number;
  };

// export type RpBidData = Overwrite<GenericBidData, { status: rpBidStatus }>;

export type RpBidData = Omit<BidMetaData, 'target'> & {
  status: rpBidStatus;
  offered: BidValue;
  received: BidValue | null;
};

export type MaBidData = Omit<BidMetaData, 'target'> & {
  status: rpBidStatus;
  unitId: ProductionId;
  up: BidValue;
  down: BidValue;
  received: BidValue | null;
  planned_power: number;
  planned_power_adjusted?: number;
  isPlannedPowerAdjusted?: boolean;
};

export type ScenarioPhaseTransitionInfo = {
  currentPhaseId: PhaseId;
  nextPhaseId?: PhaseId;
  enabledPhases: Record<PhaseId, boolean>;
  defaultDuration?: number;
};

export type GameScenarioInfo = {
  id: scenarioId;
  name: string;
  description: string;
  initialPhase: PhaseId;
  playersCount: {
    min: number;
    max: number;
  };
  enrCoef: number;
  targetTimeSlot: string;
  // phaseCouranteId: any, // shouldn't be here but rather in the state of each game.
  epexPrice: number;
  solarPrice: number;
  solarPriceInit?: number;
  windPrice: number;
  windPriceInit?: number;
  consumerEnergyPrice: number;
  consumerEnergyPriceInit?: number;
  consumerGreenEnergyPrice: number;
  consumerGreenEnergyPriceInit?: number;
  maxPriceHazard: number;
  maxRatioHazard: number;
  edfRegulatedPrice: number;
  edfRegulatedPriceInit?: number;
  edfTotalVolumeAllowed: number;
  coefBaseConso: number;
  coefVariation: number;
  edfActorId: ActorId;
  phaseTransitions: Record<scenarioId, ScenarioPhaseTransitionInfo>;
  actors: Record<ActorId, ActorInfo>;
};

export type PhaseInfo = {
  id: PhaseId;
  name: string;
};

export type ActorRoles = 'RTE' | 'RE' | 'TRADER';

export type ActorInfo = {
  name: ActorId;
  role: ActorRoles;
  description: string;
  avatarIcon: any;
  production: Record<ProductionId, ProductionUnitInfo>;
  production_init?: Record<ProductionId, ProductionUnitInfo>;
};

export type GlobalState = {
  games: Record<GameId, GameStateData>;
  scenarios: Record<scenarioId, GameScenarioInfo>;
  phases: Record<phaseId, PhaseInfo>;
};

type PhaseOrder = {
  phase: string;
  index: number;
};

export enum Season {
  // Hiver
  Winter = 'Winter',
  // Printemps
  Spring = 'Spring',
  // Été
  Summer = 'Summer',
  // Automne
  Autumn = 'Autumn',
}

export enum NetworkSituation {
  // Tendu
  Strained = 'Strained',
  // Stable
  Stable = 'Stable',
  // Surchargé
  Overloaded = 'Overloaded',
  // Sous-tension
  Undervoltage = 'Undervoltage',
}

export enum Weather {
  // Canicule
  Heatwave = 'Heatwave',
  // Ensoleillé
  Sunny = 'Sunny',
  // Tempête
  Storm = 'Storm',
  // Vent
  Wind = 'Wind',
  // Neige
  Snow = 'Snow',
  // Pluie
  Rain = 'Rain',
}

export interface ScenarioUpdatePayload {
  scenarioId: string;
  phasesOrder: PhaseOrder[];
  targetDate: string;
  startTime: string;
  endTime: string;
  season: Season;
  networkSituation: NetworkSituation;
  weather: Weather;
}
