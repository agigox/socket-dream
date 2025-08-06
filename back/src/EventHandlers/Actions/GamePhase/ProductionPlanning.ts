import { Socket } from 'socket.io';
import { StateStore } from '../../../DataStore/GameStore';
import { updateProductionBalance } from '../../UserBalances';
import { updateGlobalEnergySystemEquilibrium } from '../GameGenericActions';
import { notifyAllUsersGameUpdate } from '../GamePhaseTransition';

const Logger = console;

export const onProductionUpdate =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(
      `[game/production/update] data_received: ${JSON.stringify(data)}`,
    );

    const { planned_power, started, predicted_consumption, is_in_maintenance } =
      data;
    const id = data.unitId;
    if (predicted_consumption && predicted_consumption.value) {
      StateStore.games[gameId].actors[
        actorId
      ].soutirages.energy.predicted_consumption.value =
        predicted_consumption.value;
    }
    // TODO: add verification that sender of this request has the authz to proceed with this request.
    StateStore.games[gameId].actors[actorId].productionState[id] = {
      id,
      planned_power,
      started,
      is_in_maintenance,
    };
    updateProductionBalance(gameId);
    updateGlobalEnergySystemEquilibrium(gameId, false, 0);
    notifyAllUsersGameUpdate(gameId);
    ackCallBack({
      status: 'success',
      productionUnitsState:
        StateStore.games[gameId].actors[actorId].productionState,
    });
  };
