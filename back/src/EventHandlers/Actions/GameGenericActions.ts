import { Socket } from "socket.io";
import { flow } from "fp-ts/function";
// maybe use https://www.npmjs.com/package/short-unique-id for even shorter IDs.
// import { v4 as uuidv4 } from 'uuid';
import { generate } from "short-uuid";
import { StateStore } from "../../DataStore/GameStore";
import {
  AckCallBack,
  InitEventResponse,
} from "../../../../common/Types/ServerAPI";
import {
  ActorId,
  ActorInfo,
  ActorState,
  GameStateData,
  HazardStateData,
  PhaseStatus,
  ProductionUnitInfo,
  ScenarioUpdatePayload,
  StatusBeforStart,
} from "../../../../common/Types/ServerGameState";
import { dictionaySocketUserId } from "../../stores";
import { botStrategy1 } from "../../bots/botStrategy1";
import { hasMoreThanMaxRequiredActors } from "./GameTimerAndStatus";
import { getGameServerInstance } from "../../GameServer";
import { notifyAllUsersGameUpdate } from "./GamePhaseTransition";
import cloneDeep from "lodash/cloneDeep";
import { v4 as uuidv4 } from "uuid";
import {
  updateArenhBalance,
  updateBalanceMa,
  updateProductionBalance,
} from "../UserBalances";
import { onUserSignupTest } from "../Auth/Auth.handlers";
import { notifyUserGameUpdate } from "./notifyUserGameUpdate";

export const wait = (duration: number) =>
  new Promise<void>((resolve) => setTimeout(() => resolve(), duration));

export const Logger = console;

export const onDisconnect = (socket: Socket) => () => {
  // dictionaySocketUserId.delete(socket.id)
  const userId = socket.data.sessionId;
  dictionaySocketUserId.delete(userId);

  // THIS IS BUGGED, a page refresh breaks things.
  // const gameStateList = Object.values(StateStore.games);
  // gameStateList.map((game) => {
  //   kickUser(game, userId);
  // });

  notifyGameListUpdate();
};

function kickUser(game: GameStateData, userId: any) {
  if (!game.players[userId]) return;

  const actorId = game.players[userId].actor;
  delete game.players[userId];
  unselectActor(game, actorId);
}

function kickByActorId(game: GameStateData, actorId: string) {
  const userData = Object.entries(game.players)
    .map(([userId, obj]) => ({ userId, ...obj }))
    .find((user) => user.actor === actorId);

  const userId = userData?.userId;

  if (userId && game.players[userId]) {
    delete game.players[userId];
  }

  unselectActor(game, actorId);
}

function unselectActor(game: GameStateData, actorId: string) {
  if (!game?.actors[actorId]) return;

  // TODO: game.current.players--;
  game.actors[actorId].available = true;
  delete game.actors[actorId].botType;
  delete game.actors[actorId].actorType;
}

export function notifyGameListUpdate() {
  const socketIOServer = getGameServerInstance();
  if (!socketIOServer) {
    console.log(
      `ERROR game server instance not found, can't notify about game list update.`
    );
    return;
  }

  // broacasting this event to everyone listening to event of games
  socketIOServer
    .to("game_list_room")
    .emit("game/list/updated", Object.values(StateStore.games));
}

export const getGameStateInfo =
  (socket: Socket) => (gameId, userId, ackCallBack: AckCallBack) => {
    const targetGame = StateStore.games[gameId];
    // TODO: add filtering of private state.
    if (ackCallBack) ackCallBack(targetGame);
  };

export const listGames = (socket: Socket) => (ackCallBack: AckCallBack) => {
  // const gamesList = mockGamesList;
  const gamesList = Object.values(StateStore.games);
  // socket.emit('game/list/updated', gamesList);
  if (ackCallBack) ackCallBack(gamesList);
};

function canJoinGame(game, ackCallBack) {
  if (!game) {
    Logger.error("game not found");
    return false;
  }

  if (game.status !== "PLAYER_CHARACTER_SELECTION") {
    ackCallBack({
      status: "failure",
      error: "Game phase doens't allow joining",
    });
    return false;
  }

  const scenarioId = game.scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const maxExceeded = hasMoreThanMaxRequiredActors(
    Object.values(game.actors),
    scenario
  );

  if (maxExceeded) {
    if (!ackCallBack) {
      console.error("canJoinGame: No callback, error not reported to client.");
    }

    ackCallBack &&
      ackCallBack({
        status: "failure",
        error: "Game max number of players exceeded",
      });

    return false;
  }

  return true;
}

export const unjoinGame =
  (socket: Socket) => (gameId, actorId, ackCallBack) => {
    const game = StateStore.games[gameId];
    // TODO: add verification to see if the user emiting this request has the authz to do this.
    kickByActorId(game, actorId);
    notifyGameListUpdate();
    if (ackCallBack) ackCallBack({ status: "success" });
  };

export const joinGame =
  (socket: Socket) => (gameId, userId, actorId, ackCallBack) => {
    const game = StateStore.games[gameId];
    if (!canJoinGame(game, ackCallBack)) return;

    // TODO: maybe remove this from the data sent to clients, since the userId kinda works as an auth for each player.
    game.players[userId] = {
      actor: actorId,
      readyStart: true,
      statusBeforStart: undefined,
    };
    // TODO:game.current.players++;
    game.actors[actorId].available = false;
    game.actors[actorId].actorType = "user";
    game.actors[actorId].injections = {
      energy: {},
      price: {},
    };
    game.actors[actorId].soutirages = {
      energy: {},
      price: {},
    };

    // Save state after player joins
    const { saveGameState } = require("../../DataStore/GameStatePersistence");
    saveGameState(StateStore);

    notifyGameListUpdate();
    if (ackCallBack) ackCallBack({ status: "success" });
  };

export const joinGameBot =
  (socket: Socket) => (gameId, actorId, botType, ackCallBack) => {
    const game = StateStore.games[gameId];
    if (!canJoinGame(game, ackCallBack)) return;

    const senderUserId: string = socket.data.sessionId;

    if (!senderUserId) {
      Logger.error(`socket has no userId`);
      return;
    }
    if (!game.players[senderUserId]) {
      Logger.error(`Player absent from the game.`);
      return;
    }

    const scenarioId = StateStore.games[gameId].scenario;
    const scenario = StateStore.scenarios[scenarioId];
    const senderActorId = game.players[senderUserId].actor;

    if (scenario.actors[senderActorId].role !== "RTE") {
      Logger.warn(`checked if it was the game administrator who used the bot.`);
      ackCallBack({
        status: "failure",
        error: "checked if it was the game administrator who used the bot.",
      });
      return;
    }

    // TODO:game.current.bots++;
    game.actors[actorId].available = false;
    game.actors[actorId].actorType = "bot";
    game.actors[actorId].botType = botType;
    game.actors[actorId].injections = {
      energy: {},
      price: {},
    };
    game.actors[actorId].soutirages = {
      energy: {},
      price: {},
    };

    switch (botType) {
      case 1:
        botStrategy1(gameId, actorId);
        break;

      default:
        if (ackCallBack) ackCallBack({ status: "failure" });
        return;
        break;
    }

    notifyGameListUpdate();
    if (ackCallBack) ackCallBack({ status: "success" });
  };

export const createGame =
  (socket: Socket) =>
  (scenarioId, sessionName, interconnection, ackCallBack) => {
    // calling this function without a callback results in socket disconnection, to avoid the server from crashing.
    if (typeof ackCallBack !== "function") {
      // not an acknowledgement
      return socket.disconnect();
    }
    console.log(
      `SOCKET.IO - MSG:game/create - [Received]. Args: [scenario: ${sessionName}, sessionName: ${sessionName}].`
    );
    // TODO add logic to check if the scenario is a valid scenario.
    const scenarioInfo = StateStore.scenarios[scenarioId];
    const scenarioActors = scenarioInfo?.actors;
    // const scenarioActors = mockActors
    if (!scenarioInfo) {
      ackCallBack({
        status: "failure",
        error: "scenario doesn't exist",
      });
      return;
    }

    //const data = { firstname : "youcef", lastname: "toto", email: "toto@gmail.com" };
    //onUserSignupTest(data)

    type fntype = (
      a: Record<ActorId, ActorInfo | ActorState>
    ) => Record<ActorId, ActorState>;
    const addInitialActorAvailability: fntype = flow(
      Object.entries,
      (objs) =>
        objs.map(([k, v]) => [
          k,
          { ...v, productionState: {}, available: true },
        ]),
      Object.fromEntries
    );

    // enable renewable production units for actors in the game.
    const enableRenewableProductionUnits: fntype = flow(
      Object.entries,
      (objs) =>
        objs.map((obj) => {
          const k: ActorId = obj[0];
          const v: ActorState = obj[1];

          const unitsENR = Object.values(v.production).filter((unit) =>
            ["solar", "wind"].includes(unit.type)
          );

          unitsENR.forEach((unit) => {
            const coef = scenarioInfo.enrCoef;
            const id = unit.id;
            const power = coef * unit.pmax_alea || coef * unit.pmax;

            v.productionState[id] = {
              id,
              planned_power: power,
              started: true,
              is_in_maintenance: false,
            };
          });

          const out = [k, v];
          return out;
        }),
      Object.fromEntries
    );

    const newGame: GameStateData = {
      gameId: uuidv4().replace(/-/g, "").slice(0, 6).toUpperCase(),
      name: sessionName as any,
      scenario: scenarioId as any,
      status: "PLAYER_CHARACTER_SELECTION",
      interconnection: interconnection as boolean,
      current: {
        phaseId: StateStore.scenarios[scenarioId].initialPhase,
      },
      players: {},
      actors: flow(
        addInitialActorAvailability,
        enableRenewableProductionUnits
      )(scenarioActors),
      phasesState: {
        otc: { status: "not_started", bids: [] },
        rp: { status: "not_started", bids: [], totalEnergyLosses: -1 },
        ma: { status: "not_started", bids: {}, totalEnergyBalance: 0 },
        ma_resolution: { status: "not_started" },
        ij: { status: "not_started", bids: [] },
        spotJ_1: {
          status: "not_started",
          bids: [],
          equiVolume: 0,
          equiPriceCouplage: 0,
          equiPriceSpotJ1: 0,
          isInterconnectedMarket: false,
        },
        enr: { status: "not_started", soldUnits: {} },
        arenh: { status: "not_started", bids: [], totalVolumeAllowedSold: 0 },
      },
      hazardData: [],
      isThereAnyHazard: false,
      scenarioDataParams: {
        consumerEnergyPrice:
          StateStore.scenarios[scenarioId].consumerEnergyPrice,
        consumerGreenEnergyPrice:
          StateStore.scenarios[scenarioId].consumerGreenEnergyPrice,
        windPrice: StateStore.scenarios[scenarioId].windPrice,
        solarPrice: StateStore.scenarios[scenarioId].solarPrice,
      },
    };

    StateStore.games[newGame.gameId] = newGame;

    // Save state after game creation
    const { saveGameState } = require("../../DataStore/GameStatePersistence");
    saveGameState(StateStore);

    if (ackCallBack)
      ackCallBack({
        status: "success",
        // TODO: filter this before sending it to the client.
        gameInfo: StateStore.games[newGame.gameId],
      });
    notifyGameListUpdate();
  };

export const onGameListSubscribe =
  (socket: Socket) =>
  (...args) => {
    Logger.log(
      `SOCKET.IO - User: ${socket.data.sessionId} MSG:game/list/subscribe - [Received].`
    );
    socket.join("game_list_room");
  };

export const onGameListUnSubscribe =
  (socket: Socket) =>
  (...args) => {
    Logger.log(`SOCKET.IO - MSG:game/list/unsubscribe - [Received].`);
    socket.leave("game_list_room");
  };

export const onScenarioList = (socket: Socket) => (ackCallBack) => {
  if (ackCallBack)
    ackCallBack({
      status: "success",
      scenarios: StateStore.scenarios,
    });
  else {
    ackCallBack({
      status: "failure",
      error: "scenarios list problem.",
    });
  }
};

export const stopGame = (socket: Socket) => (gameId, actorId, ackCallBack) => {
  const game = StateStore.games[gameId];

  console.log(
    `SOCKET.IO - MSG:game/stop - [Received]. Args: [gameId: ${gameId}.`
  );

  if (!game) {
    if (ackCallBack)
      ackCallBack({ status: "error", message: "Game not found" });
    return;
  }

  const actor = game.actors[actorId];
  if (!actor || actor.role !== "RTE") {
    if (ackCallBack)
      ackCallBack({ status: "error", message: "Only RTE can stop the game" });
    return;
  }

  game.status = "INTERRUPTED";

  notifyAllUsersGameUpdate(gameId);

  if (ackCallBack)
    ackCallBack({ status: "success", message: "Game interrupted" });
};

export const getHazardsList =
  (socket: Socket) => (gameId, data, ackCallBack) => {
    Logger.log(`[game/admin/hazards: ${JSON.stringify(data)}`);
    if (!gameId) return;

    const hazardsList = StateStore.games[gameId].hazardData;
    if (ackCallBack) ackCallBack({ status: "success", data: hazardsList });
    return;
  };

export const onCreateHazard =
  (socket: Socket) => (gameId, data, ackCallBack) => {
    Logger.log(`[game/admin/createHazard: ${JSON.stringify(data)}`);
    const game = StateStore.games[gameId];
    const gamePhase = StateStore.games[gameId].phasesState;
    const anyHazard = StateStore.games[gameId].isThereAnyHazard;

    const scenarioId = StateStore.games[gameId].scenario;

    //on clone la donnée une seule fois seulement pour garder l'historique
    if (!anyHazard) {
      cloneDataBeforeCreateHazard(game, gameId, scenarioId);
    }

    StateStore.games[gameId].isThereAnyHazard = true;

    const {
      hazardType,
      categorie,
      parameter,
      parameterValue,
      centraleType,
      sensTransaction,
      actorIdTarget,
      productionId,
      comment,
    } = formatInputData(data);

    const { isGlobal, isConsommation, isProduction, isMarket, isTargeted } =
      getHazardType(data);

    const hazardAlreadyCreated = StateStore.games[gameId].hazardData;
    let actorIds: string[];
    if (isGlobal) {
      actorIds = Object.values(StateStore.games[gameId].players)
        .map((player) => player.actor)
        .filter(
          (actorId) => StateStore.games[gameId].actors[actorId]?.role === "RE"
        );
      console.log(actorIds);
    }

    StateStore.games[gameId].actors[2].role;
    const hazard: HazardStateData = {
      id: uuidv4(),
      hazardType: hazardType,
      categorie: categorie,
      parameter: parameter,
      parameterValue: parameterValue,
      sensTransaction: sensTransaction,
      centraleType: centraleType,
      comment: comment,
      actor: actorIdTarget
        ? { actorId: actorIdTarget, productionId: productionId }
        : undefined,
      actorIds: isGlobal ? actorIds : undefined,
    };

    const hazardExists = hazardAlreadyCreated.find((h) => {
      if (
        hazard.hazardType.toLocaleLowerCase() === "global" &&
        hazard.hazardType.toLowerCase() === h.hazardType.toLowerCase() &&
        hazard.categorie === h.categorie &&
        hazard.parameter === h.parameter &&
        hazard.centraleType === h.centraleType
      ) {
        return true;
      } else if (
        hazard.hazardType.toLocaleLowerCase() === "cible" &&
        hazard.hazardType.toLowerCase() === h.hazardType.toLowerCase() &&
        hazard.categorie === h.categorie &&
        hazard.parameter === h.parameter &&
        hazard.actor.actorId === h.actor.actorId &&
        hazard.actor.productionId === h.actor.productionId
      ) {
        return true;
      } else return false;
    });
    console.log("hazardExists : ", hazardExists);
    if (hazardExists) {
      const index = StateStore.games[gameId].hazardData.findIndex(
        (h) => h.id === hazardExists.id
      );
      StateStore.games[gameId].hazardData[index].parameterValue =
        hazard.parameterValue;
      StateStore.games[gameId].hazardData[index].comment = hazard.comment;
      onUpdateHazard(gameId, hazard);
      notifyAllUsersGameUpdate(gameId);
      if (ackCallBack) ackCallBack({ status: "success" });
      return;
    }

    //done
    if (isGlobal && isConsommation) {
      if (parameter === "volume") {
        const ratio = parameterValue / 100;
        Object.entries(game?.actors).forEach(([actorId, actor]) => {
          let predictedConsumption = actor?.predictedConsumption;
          if (predictedConsumption) {
            const newPredictedConsumption = { ...predictedConsumption };
            Object.keys(newPredictedConsumption).forEach((prop) => {
              if (gamePhase[prop]?.status != "finished") {
                newPredictedConsumption[prop] = Math.round(
                  newPredictedConsumption[prop] +
                    newPredictedConsumption[prop] * ratio
                );
              }
            });
            game.actors[actorId].predictedConsumption = newPredictedConsumption;
            game.actors[actorId].hasHazard = true;
          }
        });
      } else if (parameter === "price") {
        StateStore.scenarios[scenarioId].consumerEnergyPrice = parameterValue;
        StateStore.games[gameId].scenarioDataParams.consumerEnergyPrice =
          parameterValue;
      }

      StateStore.games[gameId].hazardData.push(hazard);
    }
    //done
    else if (isGlobal && isProduction) {
      const uniqueProductionIds = new Set<string>();
      Object.entries(game.actors).forEach(([actorId, actor]) => {
        Object.entries(actor?.production)?.forEach(
          ([productionId, production]) => {
            if (production && !uniqueProductionIds.has(productionId)) {
              uniqueProductionIds.add(productionId);

              const newProductionUpdated = cloneDeep(production);

              if (
                (centraleType === "all" ||
                  newProductionUpdated.type === centraleType) &&
                (parameter === "volume" || parameter === "price")
              ) {
                if (parameter === "volume") {
                  const gameState = StateStore.games[gameId];
                  const productionState =
                    actor?.productionState?.[productionId];
                  if (productionState) {
                    newProductionUpdated.pmax_alea =
                      newProductionUpdated.pmax - parameterValue;
                    if (
                      productionState.planned_power >
                      newProductionUpdated.pmax_alea
                    )
                      productionState.planned_power =
                        newProductionUpdated.pmax_alea;
                  } else {
                    console.warn(
                      `productionState[${productionId}] is undefined for actorIdTarget=${actorIdTarget}`
                    );
                  }
                } else if (parameter === "price") {
                  newProductionUpdated.cost += parameterValue;
                }

                StateStore.games[gameId].actors[actorId].production[
                  productionId
                ] = newProductionUpdated;
              }
            }
          }
        );
      });

      // suppression des anciens hazards ciblés si 'all'
      if (centraleType === "all") {
        const types = ["wind", "coal", "hydro", "nuclear", "solar"];

        // supprime les hazards existants qui correspondent au critère
        StateStore.games[gameId].hazardData = StateStore.games[
          gameId
        ].hazardData.filter(
          (h) =>
            !(
              (
                h.hazardType.toLowerCase() === "global" &&
                h.categorie.toLowerCase() === "production" &&
                h.parameter.toLowerCase() === parameter.toLowerCase() &&
                types.includes(h.centraleType.toLowerCase())
              ) // on supprime ceux déjà enregistrés pour les types spécifiques
            )
        );

        // ajoute un hazard pour chaque type
        types.forEach((type) => {
          const hazardClone = cloneDeep(hazard);
          hazardClone.centraleType = type;
          StateStore.games[gameId].hazardData.push(hazardClone);
        });
      } else {
        // ajout normal s'il ne s'agit pas de 'all'
        StateStore.games[gameId].hazardData.push(hazard);
      }
    } else if (isGlobal && isMarket) {
      //StateStore.scenarios[scenarioId].edfRegulatedPrice = StateStore.scenarios[scenarioId].edfRegulatedPrice + parameterValue;

      if (
        sensTransaction.toLowerCase() === "decrease" ||
        sensTransaction.toLowerCase() === "increase"
      ) {
        const isDecrease = sensTransaction.toLowerCase() === "decrease";
        const adjustment = isDecrease ? -parameterValue : parameterValue;

        if (parameter === "enrWindPrice") {
          StateStore.scenarios[scenarioId].windPrice += adjustment;
        } else if (parameter === "enrSolarPrice") {
          StateStore.scenarios[scenarioId].solarPrice += adjustment;
        } else if (parameter === "arenhPrice") {
          StateStore.scenarios[scenarioId].edfRegulatedPrice += adjustment;
        }
      }
      StateStore.games[gameId].hazardData.push(hazard);
    } else if (isTargeted && isConsommation) {
      if (
        sensTransaction.toLowerCase() === "decrease" ||
        sensTransaction.toLowerCase() === "increase"
      ) {
        const isDecrease = sensTransaction.toLowerCase() === "decrease";
        const adjustment = isDecrease ? -parameterValue : parameterValue;

        if (parameter === "greenEnergyPrice") {
          StateStore.scenarios[scenarioId].consumerGreenEnergyPrice +=
            adjustment;
        } else if (parameter === "energyPrice") {
          StateStore.scenarios[scenarioId].consumerEnergyPrice += adjustment;
        }
      }
      StateStore.games[gameId].hazardData.push(hazard);
    }

    //done
    else if (isTargeted && isProduction && actorIdTarget && productionId) {
      const uniqueProductionIds = new Set<string>();
      if (parameter === "maintenance") {
        Object.entries(game.actors[actorIdTarget]?.production)?.forEach(
          ([pId, pst]) => {
            if (pId === productionId) {
              const newPst = cloneDeep(pst);

              newPst.is_in_maintenance = true;
              newPst.planned_power = 0;
              newPst.started = false;
              StateStore.games[gameId].actors[actorIdTarget].productionState[
                pId
              ] = newPst;
              StateStore.games[gameId].hazardData.push(hazard);
            }
          }
        );
      } else if (parameter === "volume" || parameter === "price") {
        Object.entries(game.actors[actorIdTarget].production).forEach(
          ([pId, production]) => {
            if (pId === productionId) {
              if (production && !uniqueProductionIds.has(productionId)) {
                uniqueProductionIds.add(productionId);

                const newProductionUpdated = cloneDeep(production);
                if (parameter === "volume") {
                  const gameState = StateStore.games[gameId];
                  const productionState =
                    StateStore.games[gameId].actors[actorIdTarget]
                      ?.productionState?.[productionId];
                  if (productionState) {
                    console.log(
                      "newProductionUpdated : ",
                      newProductionUpdated
                    );
                    console.log(
                      "newProductionUpdated : ",
                      newProductionUpdated
                    );
                    newProductionUpdated.pmax_alea =
                      newProductionUpdated.pmax - parameterValue;
                    if (
                      productionState.planned_power >
                      newProductionUpdated.pmax_alea
                    )
                      productionState.planned_power =
                        newProductionUpdated.pmax_alea;
                  } else {
                    console.warn(
                      `productionState[${productionId}] is undefined for actorIdTarget=${actorIdTarget}`
                    );
                  }
                }
                // if (parameter === 'volume') {
                //   const gameState = StateStore.games[gameId];
                //   const productionState =
                //     game.actors[actorIdTarget]?.productionState?.[productionId];
                //   if (productionState) {
                //     newProductionUpdated.pmax_alea =
                //       newProductionUpdated.pmax - parameterValue;
                //     newProductionUpdated.planned_power =
                //       newProductionUpdated.pmax_alea;
                //   } else {
                //     console.warn(
                //       `productionState[${productionId}] is undefined for actorIdTarget=${actorIdTarget}`,
                //     );
                //   }
                // }
                // if (parameter === 'volume') {
                //   newProductionUpdated.pmax -= parameterValue;
                // }
                else if (parameter === "price") {
                  newProductionUpdated.cost += parameterValue;
                }

                StateStore.games[gameId].actors[actorIdTarget].production[
                  productionId
                ] = newProductionUpdated;
              }
            }
          }
        );
        StateStore.games[gameId].hazardData.push(hazard);
      }
    }
    updateProductionBalance(gameId);
    updateGlobalEnergySystemEquilibrium(gameId, false, 0);
    notifyAllUsersGameUpdate(gameId);

    if (ackCallBack) ackCallBack({ status: "success", data: data });
    return;
  };

export const onDeleteHazard =
  (socket: Socket) => (gameId, hazardId, ackCallBack) => {
    Logger.log(`[game/admin/deleteHazard: ${JSON.stringify(hazardId)}`);

    const hazardFilter = (bid) => bid.id === hazardId;
    const game = StateStore.games[gameId];
    const scenarioId = StateStore.games[gameId].scenario;
    const gamePhase = StateStore.games[gameId].phasesState;
    const hazardsList = StateStore.games[gameId].hazardData;
    const hazard = hazardsList.find(hazardFilter);
    const hazardIndex = hazardsList.findIndex((h) => h.id === hazardId);

    const {
      parameter,
      parameterValue,
      sensTransaction,
      centraleType,
      actorIdTarget,
      productionId,
    } = formatInputData(hazard);
    const { isGlobal, isConsommation, isProduction, isMarket, isTargeted } =
      getHazardType(hazard);

    if (hazardIndex < 0) {
      ackCallBack({ status: "failure", error: "hazard not found." });
      return;
    }

    if (isGlobal && isProduction) {
      const uniqueProductionIds = new Set<string>();
      Object.entries(game.actors).forEach(([actorId, actor]) => {
        Object.entries(actor?.production)?.forEach(
          ([productionId, production]) => {
            if (production && !uniqueProductionIds.has(productionId)) {
              uniqueProductionIds.add(productionId);

              const newProductionUpdated = cloneDeep(production);

              if (
                (centraleType === "all" ||
                  newProductionUpdated.type === centraleType) &&
                (parameter === "volume" || parameter === "price")
              ) {
                if (parameter === "volume") {
                  const gameState = StateStore.games[gameId];
                  const actorObj = gameState?.actors?.[actorId];
                  const productionState =
                    actorObj?.productionState?.[productionId];

                  if (productionState) {
                    newProductionUpdated.pmax_alea = undefined;
                    newProductionUpdated.pmax =
                      StateStore.games[gameId].actors[actorId].production_init[
                        productionId
                      ].pmax;
                    //productionState.planned_power = StateStore.games[gameId].actors[actorId].productionState_init[productionId].planned_power;
                  } else {
                    console.warn(
                      `Impossible de modifier planned_power : productionState[${productionId}] est undefined pour actorId=${actorId}`
                    );
                  }
                } else if (parameter === "price") {
                  newProductionUpdated.cost -= parameterValue;
                }

                StateStore.games[gameId].actors[actorId].production[
                  productionId
                ] = newProductionUpdated;
              }
            }
          }
        );
      });
    } else if (isGlobal && isConsommation && !isTargeted) {
      const ratio = parameterValue / 100;
      Object.entries(game?.actors).forEach(([actorId, actor]) => {
        let initialPredictedConsumption = actor?.predictedConsumption_init;
        let consumerEnergyPrice =
          game?.scenarioDataParams.consumerEnergyPriceInit;
        if (parameter === "price" && initialPredictedConsumption) {
          const resetPredictedConsumption = { ...initialPredictedConsumption };
          game.actors[actorId].predictedConsumption = resetPredictedConsumption;
          game.actors[actorId].hasHazard = true;
        } else if (parameter === "price" && consumerEnergyPrice) {
          StateStore.scenarios[scenarioId].consumerEnergyPrice =
            consumerEnergyPrice;
          StateStore.games[gameId].scenarioDataParams.consumerEnergyPrice =
            consumerEnergyPrice;
        }
      });
    } else if (isGlobal && isMarket) {
      if (
        sensTransaction.toLowerCase() === "decrease" ||
        sensTransaction.toLowerCase() === "increase"
      ) {
        if (parameter === "enrWindPrice") {
          StateStore.scenarios[scenarioId].windPrice =
            StateStore.scenarios[scenarioId].windPriceInit;
        } else if (parameter === "enrSolarPrice") {
          StateStore.scenarios[scenarioId].solarPrice =
            StateStore.scenarios[scenarioId].solarPriceInit;
        } else if (parameter === "arenhPrice") {
          StateStore.scenarios[scenarioId].edfRegulatedPrice =
            StateStore.scenarios[scenarioId].edfRegulatedPriceInit;
        }
      }
    } else if (isTargeted && isProduction && actorIdTarget && productionId) {
      const uniqueProductionIds = new Set<string>();
      if (parameter === "maintenance") {
        Object.entries(game.actors[actorIdTarget]?.productionState)?.forEach(
          ([pId, pst]) => {
            if (pId === productionId) {
              const initialPst = cloneDeep(pst);

              initialPst.is_in_maintenance = false;
              initialPst.planned_power =
                StateStore.games[gameId].actors[
                  actorIdTarget
                ].productionState_init[pId]?.planned_power;

              if (
                ["solar", "wind"].includes(
                  game.actors[actorIdTarget]?.production_init[pId].type
                )
              ) {
                initialPst.started = true; //on remet à started la centrale
              } else {
                initialPst.started = false; // c'est à l'acteur de la mettre en start s'il souhaite
              }
              StateStore.games[gameId].actors[actorIdTarget].productionState[
                pId
              ] = initialPst;
            }
          }
        );
      } else if (parameter === "volume" || parameter === "price") {
        Object.entries(game.actors[actorIdTarget].production).forEach(
          ([pId, production]) => {
            if (pId === productionId) {
              if (production && !uniqueProductionIds.has(productionId)) {
                uniqueProductionIds.add(productionId);

                let newProductionUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorIdTarget].production[
                    productionId
                  ]
                );

                const gameState = StateStore.games[gameId];
                const actorObj = gameState?.actors?.[actorIdTarget];
                const productionState =
                  actorObj?.productionState?.[productionId];

                if (parameter === "volume") {
                  const gameState = StateStore.games[gameId];
                  const actorObj = gameState?.actors?.[actorIdTarget];
                  const productionState =
                    actorObj?.productionState?.[productionId];
                  if (productionState) {
                    newProductionUpdated.pmax_alea = undefined;
                    newProductionUpdated.pmax =
                      StateStore.games[gameId].actors[
                        actorIdTarget
                      ].production_init[productionId].pmax;
                  } else {
                    console.warn(
                      `Impossible de modifier planned_power : productionState[${productionId}] est undefined pour actorId=${actorIdTarget}`
                    );
                  }
                } else if (parameter === "price") {
                  newProductionUpdated.cost = newProductionUpdated.cost;
                }
                StateStore.games[gameId].actors[actorIdTarget].production[
                  productionId
                ] = newProductionUpdated;
              }
            }
          }
        );
      }
    } else if (isTargeted && isConsommation) {
      if (
        sensTransaction.toLowerCase() === "decrease" ||
        sensTransaction.toLowerCase() === "increase"
      ) {
        const isDecrease = sensTransaction.toLowerCase() === "decrease";
        const adjustment = isDecrease ? -parameterValue : parameterValue;

        if (parameter === "greenEnergyPrice") {
          StateStore.scenarios[scenarioId].consumerGreenEnergyPrice =
            StateStore.scenarios[scenarioId].consumerGreenEnergyPriceInit;
        } else if (parameter === "energyPrice") {
          StateStore.scenarios[scenarioId].consumerEnergyPrice =
            StateStore.scenarios[scenarioId].consumerEnergyPriceInit;
        }
      }
    }

    hazardsList.splice(hazardIndex, 1);
    notifyAllUsersGameUpdate(gameId);
  };

const onUpdateHazard = (gameId, hazard) => {
  const game = StateStore.games[gameId];
  const gamePhase = StateStore.games[gameId].phasesState;
  const hazardsList = StateStore.games[gameId].hazardData;
  const scenarioId = StateStore.games[gameId].scenario;

  const {
    parameter,
    parameterValue,
    sensTransaction,
    centraleType,
    actorIdTarget,
    productionId,
    comment,
  } = formatInputData(hazard);
  const { isGlobal, isConsommation, isProduction, isMarket, isTargeted } =
    getHazardType(hazard);

  if (isGlobal && isProduction) {
    const uniqueProductionIds = new Set<string>();
    Object.entries(game.actors).forEach(([actorId, actor]) => {
      Object.entries(actor?.production)?.forEach(
        ([productionId, production]) => {
          if (production && !uniqueProductionIds.has(productionId)) {
            uniqueProductionIds.add(productionId);

            const newProductionUpdated = cloneDeep(
              StateStore.games[gameId].actors[actorId].production[productionId]
            );

            if (
              (centraleType === "all" ||
                newProductionUpdated.type === centraleType) &&
              (parameter === "volume" || parameter === "price")
            ) {
              if (parameter === "volume") {
                let newProductionUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorId].production[
                    productionId
                  ]
                );
                let newProductionStateUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorId].productionState[
                    productionId
                  ]
                );
                const actor = StateStore.games[gameId]?.actors?.[actorId];
                const production = actor?.production?.[productionId];
                const productionState = actor?.productionState?.[productionId];

                if (production && productionState) {
                  newProductionUpdated.pmax_alea =
                    newProductionUpdated.pmax - parameterValue;
                  if (
                    newProductionUpdated.planned_power >
                    newProductionUpdated.pmax_alea
                  ) {
                    newProductionUpdated.planned_power =
                      newProductionUpdated.pmax_alea;
                  }

                  StateStore.games[gameId].actors[actorId].productionState[
                    productionId
                  ] = newProductionStateUpdated;

                  StateStore.games[gameId].actors[actorId].production[
                    productionId
                  ] = newProductionUpdated;
                } else {
                  console.warn(
                    `Impossible de modifier pmax_alea ou planned_power pour productionId=${productionId}, actorId=${actorId}`
                  );
                }
              } else if (parameter === "price") {
                let newProductionUpdatedPrice = cloneDeep(
                  StateStore.games[gameId].actors[actorId].production_init[
                    productionId
                  ]
                );
                newProductionUpdatedPrice.cost =
                  StateStore.games[gameId].actors[actorId].production_init[
                    productionId
                  ].cost + parameterValue;

                StateStore.games[gameId].actors[actorId].production[
                  productionId
                ] = newProductionUpdatedPrice;
              }
            }
          }
        }
      );
    });
  } else if (isGlobal && isConsommation) {
    if (parameter === "volume") {
      const ratio = parameterValue / 100;
      Object.entries(game?.actors).forEach(([actorId, actor]) => {
        let predictedConsumption = actor?.predictedConsumption;
        if (predictedConsumption) {
          const newPredictedConsumption = {
            ...actor?.predictedConsumption_init,
          };
          Object.keys(newPredictedConsumption).forEach((prop) => {
            if (gamePhase[prop]?.status != "finished") {
              newPredictedConsumption[prop] = Math.round(
                newPredictedConsumption[prop] +
                  newPredictedConsumption[prop] * ratio
              );
            }
          });
          game.actors[actorId].predictedConsumption = newPredictedConsumption;
          game.actors[actorId].hasHazard = true;
        }
      });
    } else if (parameter === "price") {
      StateStore.scenarios[scenarioId].consumerEnergyPrice = parameterValue;
    }
  } else if (isGlobal && isMarket) {
    if (
      sensTransaction.toLowerCase() === "decrease" ||
      sensTransaction.toLowerCase() === "increase"
    ) {
      const isDecrease = sensTransaction.toLowerCase() === "decrease";
      const adjustment = isDecrease ? -parameterValue : parameterValue;

      if (parameter === "enrWindPrice") {
        StateStore.scenarios[scenarioId].windPrice =
          StateStore.scenarios[scenarioId].windPriceInit + adjustment;
      } else if (parameter === "enrSolarPrice") {
        StateStore.scenarios[scenarioId].solarPrice =
          StateStore.scenarios[scenarioId].solarPriceInit + adjustment;
      } else if (parameter === "arenhPrice") {
        StateStore.scenarios[scenarioId].edfRegulatedPrice =
          StateStore.scenarios[scenarioId].edfRegulatedPriceInit + adjustment;
      }
    }
  } else if (isTargeted && isProduction && actorIdTarget && productionId) {
    const uniqueProductionIds = new Set<string>();
    if (parameter === "maintenance") {
      Object.entries(game.actors[actorIdTarget]?.production)?.forEach(
        ([pId, pst]) => {
          if (pId === productionId) {
            const initialPst = cloneDeep(pst);

            initialPst.is_in_maintenance = false;
            initialPst.planned_power =
              StateStore.games[gameId].actors[
                actorIdTarget
              ].productionState_init[pId].planned_power;
            initialPst.started = true;
            StateStore.games[gameId].actors[actorIdTarget].productionState[
              pId
            ] = initialPst;
          }
        }
      );
    } else if (parameter === "volume" || parameter === "price") {
      Object.entries(game.actors).forEach(([actorId, actor]) => {
        Object.entries(actor?.production)?.forEach(([pId, production]) => {
          if (pId === productionId) {
            if (production && !uniqueProductionIds.has(productionId)) {
              uniqueProductionIds.add(productionId);

              let newProductionUpdated = cloneDeep(
                StateStore.games[gameId].actors[actorId].production[
                  productionId
                ]
              );
              if (parameter === "volume") {
                let newProductionUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorId].production[
                    productionId
                  ]
                );
                let newProductionStateUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorId].productionState[
                    productionId
                  ]
                );
                const actor = StateStore.games[gameId]?.actors?.[actorId];
                const production = actor?.production?.[productionId];
                const productionState = actor?.productionState?.[productionId];

                console.log("production : ", production);
                console.log("productionState : ", productionState);
                console.log("newProductionUpdated : ", newProductionUpdated);
                if (production && productionState) {
                  newProductionUpdated.pmax_alea =
                    newProductionUpdated.pmax - parameterValue;
                  if (
                    newProductionUpdated.planned_power >
                    newProductionUpdated.pmax_alea
                  ) {
                    newProductionUpdated.planned_power =
                      newProductionUpdated.pmax_alea;
                  }

                  StateStore.games[gameId].actors[actorId].productionState[
                    productionId
                  ] = newProductionStateUpdated;

                  StateStore.games[gameId].actors[actorId].production[
                    productionId
                  ] = newProductionUpdated;
                } else {
                  console.warn(
                    `Impossible de modifier pmax_alea ou planned_power pour productionId=${productionId}, actorId=${actorId}`
                  );
                }
              } else if (parameter === "price") {
                let newProductionUpdated = cloneDeep(
                  StateStore.games[gameId].actors[actorId].production_init[
                    productionId
                  ]
                );

                newProductionUpdated.cost =
                  newProductionUpdated.cost + parameterValue;

                StateStore.games[gameId].actors[actorId].production[
                  productionId
                ] = newProductionUpdated;
              }
            }
          }
        });
      });
    }
  } else if (isTargeted && isConsommation) {
    if (
      sensTransaction.toLowerCase() === "decrease" ||
      sensTransaction.toLowerCase() === "increase"
    ) {
      const isDecrease = sensTransaction.toLowerCase() === "decrease";
      const adjustment = isDecrease ? -parameterValue : parameterValue;

      if (parameter === "greenEnergyPrice") {
        StateStore.scenarios[scenarioId].consumerGreenEnergyPrice =
          StateStore.scenarios[scenarioId].consumerGreenEnergyPriceInit +
          adjustment;
      } else if (parameter === "energyPrice") {
        StateStore.scenarios[scenarioId].consumerEnergyPrice =
          StateStore.scenarios[scenarioId].consumerEnergyPriceInit + adjustment;
      }
    }
  }
};

function getHazardType(data: any) {
  const isGlobal = data.hazardType.toLowerCase() === "global";
  const isTargeted = data.hazardType.toLowerCase() === "cible";

  const isProduction = data.categorie.toLowerCase() === "production";
  const isConsommation = data.categorie.toLowerCase() === "consommation";
  const isMarket = data.categorie.toLowerCase() === "marches";
  return { isGlobal, isConsommation, isProduction, isMarket, isTargeted };
}

function formatInputData(data: any) {
  const hazardType = data.hazardType;
  const categorie = data.categorie;
  const actorIdTarget = data?.actor?.actorId;
  const productionId = data?.actor?.actorPlant || data?.actor?.productionId;
  const parameter = data?.parameter;
  const parameterValue = Number(data?.parameterValue);
  const centraleType = data?.centraleType;
  const sensTransaction = data?.sensTransaction;
  const comment = data?.comment || "";
  return {
    hazardType,
    categorie,
    parameter,
    parameterValue,
    sensTransaction,
    centraleType,
    actorIdTarget,
    productionId,
    comment,
  };
}

function cloneDataBeforeCreateHazard(
  game: GameStateData,
  gameId: any,
  scenarioId: string
) {
  Object.entries(game.actors).forEach(([actorId, actor]) => {
    const clone = cloneDeep(
      StateStore.games[gameId].actors[actorId].production
    );
    StateStore.games[gameId].actors[actorId].production_init = clone;
  });

  Object.entries(game.actors).forEach(([actorId, actor]) => {
    const clone = cloneDeep(
      StateStore.games[gameId].actors[actorId].productionState
    );
    StateStore.games[gameId].actors[actorId].productionState_init = clone;
  });

  StateStore.scenarios[scenarioId].windPriceInit =
    StateStore.scenarios[scenarioId].windPrice;
  StateStore.scenarios[scenarioId].solarPriceInit =
    StateStore.scenarios[scenarioId].solarPrice;
  StateStore.scenarios[scenarioId].edfRegulatedPriceInit =
    StateStore.scenarios[scenarioId].edfRegulatedPrice;
  StateStore.scenarios[scenarioId].consumerEnergyPriceInit =
    StateStore.scenarios[scenarioId].consumerEnergyPrice;
  StateStore.scenarios[scenarioId].consumerGreenEnergyPriceInit =
    StateStore.scenarios[scenarioId].consumerGreenEnergyPrice;

  StateStore.games[gameId].scenarioDataParams.consumerEnergyPriceInit =
    StateStore.games[gameId].scenarioDataParams.consumerEnergyPrice;

  StateStore.games[gameId].scenarioDataParams.solarPriceInit =
    StateStore.games[gameId].scenarioDataParams.solarPrice;

  StateStore.games[gameId].scenarioDataParams.windPriceInit =
    StateStore.games[gameId].scenarioDataParams.windPrice;

  StateStore.games[gameId].scenarioDataParams.consumerGreenEnergyPriceInit =
    StateStore.games[gameId].scenarioDataParams.consumerGreenEnergyPrice;

  notifyAllUsersGameUpdate(gameId);
}

export function updateGlobalEnergySystemEquilibrium(
  gameId: any,
  istheExportMarket: any,
  exchangedVolume: number
) {
  const currentPhase = StateStore.games[gameId].current.phaseId;
  const interactionWithForeignMarket = StateStore.games[gameId].interconnection;

  console.log("currentPhase : ", currentPhase);
  const rpTotalTargetLossVolume =
    StateStore.games[gameId].totalTargetLossVolume;
  let totalPredictionSum = Object.entries(StateStore.games[gameId].actors)
    .filter(([actorId, actor]) => {
      // Inclure seulement les acteurs qui sont dans la liste des players
      return Object.keys(StateStore.games[gameId].players).some(
        (playerId) =>
          StateStore.games[gameId].players[playerId].actor === actorId
      );
    })
    .map(([actorId, actor]) => {
      if (actor.predictedConsumption) {
        return Object.entries(actor.predictedConsumption)
          .filter(([phase, value]) => {
            return phase === currentPhase;
          })
          .reduce((sum, [phase, value]) => sum + value, 0);
      }
      return 0;
    })
    .reduce((total, actorSum) => total + actorSum, 0);

  const totalProductionOfSystem = Object.entries(
    StateStore.games[gameId].actors
  )
    .filter(([actorId, actor]) => {
      // Inclure seulement les acteurs qui sont dans la liste des players
      return Object.keys(StateStore.games[gameId].players).some(
        (playerId) =>
          StateStore.games[gameId].players[playerId].actor === actorId
      );
    })
    .map(([actorId, actor]) => {
      const { production, productionState } =
        StateStore?.games[gameId]?.actors[actorId];
      // const nonRenewableProductionUnits = production.
      const productionIds = Object.values(production)
        // .filter((unit) => !['solar', 'wind'].includes(unit.type))
        .map((unit) => unit.id);

      const totalVolumeProduction = productionIds
        .filter(
          (key) =>
            productionState &&
            productionState[key] &&
            productionState[key].started
        )
        .map(
          (key) =>
            productionState[key].planned_power_adjusted ||
            productionState[key].planned_power
        )
        .reduce((a, b) => a + b, 0);
      return totalVolumeProduction;
    })
    .reduce((a, b) => a + b, 0);

  let globalEnergySystemEquilibrium =
    totalProductionOfSystem - totalPredictionSum - rpTotalTargetLossVolume;
  console.log(
    globalEnergySystemEquilibrium,
    totalProductionOfSystem,
    totalPredictionSum,
    rpTotalTargetLossVolume
  );

  if (
    StateStore.games[gameId].phasesState.spotJ_1.status === "finished" &&
    interactionWithForeignMarket
  ) {
    globalEnergySystemEquilibrium = istheExportMarket
      ? globalEnergySystemEquilibrium - exchangedVolume
      : globalEnergySystemEquilibrium + exchangedVolume;
  }

  StateStore.games[gameId].globalEnergySystemEquilibrium =
    globalEnergySystemEquilibrium;
}

export const updateScenarioParams =
  (socket: Socket) =>
  (gameId: string, data: ScenarioUpdatePayload, ackCallBack?: AckCallBack) => {
    Logger.log(`[game/scenario/update]: ${JSON.stringify(data)}`);

    if (!gameId) {
      if (ackCallBack)
        ackCallBack({ status: "error", message: "Missing gameId" });
      return;
    }

    // TODO: appliquer les updates avec les parametres scenario

    if (ackCallBack)
      ackCallBack({ status: "success", message: "Scenario updated" });
    notifyAllUsersGameUpdate(gameId);
  };

export const onUpdateStatusBeforStartGame =
  (socket: Socket) =>
  (gameId, userId, statusBeforStart: StatusBeforStart, ackCallBack) => {
    if (!gameId) {
      if (ackCallBack)
        ackCallBack({ status: "error", message: "Invalid gameId" });
      return;
    }

    if (!userId) {
      if (ackCallBack)
        ackCallBack({ status: "error", message: "Invalid userId" });
      return;
    }

    if (!statusBeforStart) {
      if (ackCallBack)
        ackCallBack({ status: "error", message: "Invalid statusBeforStart" });
      return;
    }

    const game = StateStore.games[gameId];

    if (!game.players[userId]) {
      if (ackCallBack)
        ackCallBack({ status: "error", message: "User not found in game" });
      return;
    }

    game.players[userId].statusBeforStart = statusBeforStart;

    notifyGameListUpdate();
    if (ackCallBack) ackCallBack({ status: "success" });
  };
