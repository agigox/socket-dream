import { Socket } from "socket.io";
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from "../../../DataStore/GameStore";
import { updateEnrBalance, updateProductionBalance } from "../../UserBalances";
import { notifyUserGameUpdate } from "../notifyUserGameUpdate";
import { updateGlobalEnergySystemEquilibrium } from "../GameGenericActions";
const Logger = console;

export const onEnrUpdate =
  (socket: Socket) => (gameId, actorId, unitId, started, ackCallBack) => {
    const game = StateStore.games[gameId];
    const currentUserId: string = socket.data.sessionId;

    Logger.log(
      `[game/production/update] data_received: ${JSON.stringify({
        gameId,
        actorId,
        unitId,
        started,
      })}`
    );

    if (!game.players[currentUserId]) {
      Logger.error(`The player is unknown.`);
      ackCallBack({
        status: "failure",
        error: "The player is unknown.",
      });
      return;
    }

    if (StateStore.games[gameId].phasesState.enr.status !== "active") {
      ackCallBack({
        status: "failure",
        error: "Phase not active, cant do this action.",
      });

      return;
    }

    // TODO: add verification that sender of this request has the authz to proceed with this request.

    const enrPhaseState = StateStore.games[gameId].phasesState.enr;
    if (!enrPhaseState.soldUnits[actorId])
      enrPhaseState.soldUnits[actorId] = {};
    enrPhaseState.soldUnits[actorId][unitId] = started;
    updateProductionBalance(gameId);
    updateGlobalEnergySystemEquilibrium(gameId, false, 0);
    // for testing now until I decide whether to keep this or not.
    updateEnrBalance(gameId);

    const currentGameData = StateStore.games[gameId];
    const scenarioId = currentGameData.scenario;
    const scenarioInfo = StateStore.scenarios[scenarioId];
    const edfActorId = scenarioInfo.edfActorId;
    const gmActorId = getGameMasterActorId(StateStore)(gameId);

    notifyUserGameUpdate(gameId, actorId, currentGameData);
    notifyUserGameUpdate(gameId, edfActorId, currentGameData);
    notifyUserGameUpdate(gameId, gmActorId, currentGameData);

    ackCallBack({
      status: "success",
    });
  };
