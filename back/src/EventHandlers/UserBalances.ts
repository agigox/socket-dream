import { StateStore } from '../DataStore/GameStore';

/**
 * === functions related to updating the balance ===
 */

const updateBidsBalanceGeneric = (id: string, names: any) => (gameId: any) => {
  // TODO: put the correct values and logic in this function.
  const acceptedBids = StateStore.games[gameId].phasesState[id].bids.filter(
    (bid) => bid.status === 'accepted',
  );

  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    // TODO: check that this logic is correct.
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
    const filterBidsSoutirage = (bid) =>
      (bid.type === 'sell' && bid.sender === actorId) ||
      (bid.type === 'buy' && bid.target === actorId);
    const filterBidsInjections = (bid) =>
      (bid.type === 'buy' && bid.sender === actorId) ||
      (bid.type === 'sell' && bid.target === actorId);

    const soutirageBids = acceptedBids.filter(filterBidsSoutirage);
    const totalVolumeSoutirages = soutirageBids.reduce(
      (prev, curr) => prev + curr.volume,
      0,
    );
    const totalPriceSoutirages = soutirageBids.reduce(
      (prev, curr) => prev + curr.volume * curr.price,
      0,
    );

    const injectionsBids = acceptedBids.filter(filterBidsInjections);
    const totalVolumeInjections = injectionsBids.reduce(
      (prev, curr) => prev + curr.volume,
      0,
    );
    const totalPriceInjections = injectionsBids.reduce(
      (prev, curr) => prev + curr.volume * curr.price,
      0,
    );

    actorStateData.injections.energy[id] = {
      id: id,
      name: names.injections.energy,
      value: totalVolumeInjections,
    };
    actorStateData.injections.price[id] = {
      id: id,
      name: names.injections.price,
      value: totalPriceInjections,
    };
    actorStateData.soutirages.price[id] = {
      id: id,
      name: names.soutirages.price,
      value: totalPriceSoutirages,
    };
    actorStateData.soutirages.energy[id] = {
      id: id,
      name: names.soutirages.energy,
      value: totalVolumeSoutirages,
    };
  }
};

export const updateOtcBalance = updateBidsBalanceGeneric('otc', {
  soutirages: { energy: 'Ventes OTC', price: 'Ventes OTC' },
  injections: { energy: 'Achats OTC', price: 'Achats OTC' },
});

export const updateIjBalance = updateBidsBalanceGeneric('ij', {
  soutirages: { energy: 'Ventes IJ', price: 'Ventes IJ' },
  injections: { energy: 'Achats IJ', price: 'Achats IJ' },
});

export function updateConsumptionBalance(gameId: any) {
  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];
  const consumerEnergyPrice = scenario.consumerEnergyPrice; // Unit: eur/MWh.

  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
    if (actorStateData.role !== 'RE') continue;

    const phaseId = StateStore.games[gameId].current.phaseId;
    const consumerEnergyConsumption =
      phaseId !== 'begin' ? actorStateData.predictedConsumption[phaseId] : 0;

    actorStateData.soutirages.price.predicted_consumption = {
      id: 'predicted_consumption',
      name: 'Consomation Previsionel Clients',
      value: consumerEnergyConsumption * consumerEnergyPrice,
    };
    actorStateData.soutirages.energy.predicted_consumption = {
      id: 'predicted_consumption',
      name: 'Consomation Previsionel Clients',
      value: consumerEnergyConsumption,
    };
  }
}

export function updateProductionBalance(gameId: string) {
  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const playerId of playerIndexes) {
    const actorId = StateStore.games[gameId].players[playerId].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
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
          productionState[key].started,
      )
      .map(
        (key) =>
          productionState[key].planned_power_adjusted ||
          productionState[key].planned_power,
      )
      .reduce((a, b) => a + b, 0);

    const totalPriceProduction = productionIds
      .filter(
        (pId) =>
          productionState &&
          productionState[pId] &&
          productionState[pId].started,
      )
      .map(
        (pId) =>
          productionState[pId].planned_power_adjusted * production[pId].cost ||
          productionState[pId].planned_power * production[pId].cost,
      )
      .reduce((a, b) => a + b, 0);

    actorStateData.injections.energy.production = {
      id: 'production',
      name: 'Productions',
      value: totalVolumeProduction,
    };
    actorStateData.injections.price.production = {
      id: 'production',
      name: 'Productions',
      value: totalPriceProduction,
    };
  }
}

export function updateEnrBalance(gameId: string) {
  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
    const actorName = actorStateData.name;
    const isEDF = actorName === 'EDF';

    if (isEDF) {
      const { enrEnergy, enrPrice } = computeEnrEdfActor(gameId);

      actorStateData.injections.energy.enr = enrEnergy;
      actorStateData.injections.price.enr = enrPrice;
    } else {
      const { enrEnergy, enrPrice } = computeEnrRegularActor(gameId, actorId);

      actorStateData.soutirages.energy.enr = enrEnergy;
      actorStateData.soutirages.price.enr = enrPrice;
    }
  }
}

function computeEnrEdfActor(gameId: string) {
  const currentGameData = StateStore.games[gameId];
  const enrPhaseStateUnits = currentGameData.phasesState.enr.soldUnits;

  const allRenewableProductionUnitsList = Object.entries(currentGameData.actors)
    .map(([actorId, actrd]) => ({ actorId, ...actrd }))
    .map((actrd) => {
      const soldUnits = enrPhaseStateUnits[actrd.actorId] || {};
      const unitsENR = Object.values(actrd.production).filter((unit) =>
        ['solar', 'wind'].includes(unit.type),
      );

      const startedUnitIds = Object.values(actrd.productionState)
        .filter((unit) => unit.started)
        .map((unit) => unit.id);

      return unitsENR
        .filter((unit) => soldUnits[unit?.id])
        .filter((unit) => startedUnitIds.includes(unit.id))
        .map((unit) => ({
          ...unit,
          state: actrd.productionState[unit.id],
          // tmp
          actorName: actrd.name,
          actorData: actrd,
        }));
    })
    .flat(1);

  const totalVolumeProduction = allRenewableProductionUnitsList
    .filter((unit) => unit.state.started)
    .map((unit) => unit.state.planned_power)
    .reduce((a, b) => a + b, 0);
  const totalPriceProduction = allRenewableProductionUnitsList
    .filter((unit) => unit.state.started)
    .map((unit) => unit.state.planned_power * unit.cost)
    .reduce((a, b) => a + b, 0);

  const enrEnergy = {
    id: 'enr',
    name: 'Ventes ENR',
    value: totalVolumeProduction,
  };

  const enrPrice = {
    id: 'enr',
    name: 'Ventes ENR',
    value: totalPriceProduction,
  };

  return { enrEnergy, enrPrice };
}

function computeEnrRegularActor(gameId: string, actorId: string) {
  const currentGameData = StateStore?.games[gameId];
  const scenarioId = StateStore.games[gameId].scenario;
  const { production, productionState } = currentGameData?.actors[actorId];
  const enrPhaseStateUnits = currentGameData?.phasesState?.enr?.soldUnits;
  const soldUnits = enrPhaseStateUnits[actorId] || {};
  const solarPrice = StateStore.scenarios[scenarioId].solarPrice;
  const windPrice = StateStore.scenarios[scenarioId].windPrice;

  const solarProductionSoldUnitIds = Object.values(production)
    .filter((unit) => soldUnits[unit?.id] && productionState[unit?.id].started)
    .filter((unit) => ['solar'].includes(unit.type))
    .map((unit) => unit.id);

  const windProductionSoldUnitIds = Object.values(production)
    .filter((unit) => soldUnits[unit?.id])
    .filter((unit) => ['wind'].includes(unit.type))
    .map((unit) => unit.id);

  const totalWindVolumeProduction = windProductionSoldUnitIds
    .filter(
      (key) =>
        productionState && productionState[key] && productionState[key].started,
    )
    .map((key) => productionState[key].planned_power)
    .reduce((a, b) => a + b, 0);

  const totalSolarVolumeProduction = solarProductionSoldUnitIds
    .filter(
      (key) =>
        productionState && productionState[key] && productionState[key].started,
    )
    .map((key) => productionState[key]?.planned_power * solarPrice)
    .reduce((a, b) => a + b, 0);

  const totalWindPriceProduction = windProductionSoldUnitIds
    .filter(
      (key) =>
        productionState && productionState[key] && productionState[key].started,
    )
    .map((key) => productionState[key]?.planned_power * windPrice)
    .reduce((a, b) => a + b, 0);

  const enrEnergy = {
    id: 'enr',
    name: 'Ventes ENR',
    value: totalSolarVolumeProduction + totalWindVolumeProduction,
  };

  const enrPrice = {
    id: 'enr',
    name: 'Ventes ENR',
    value: totalWindPriceProduction + totalSolarVolumeProduction,
  };
  return { enrEnergy, enrPrice };
}

export function updateArenhBalance(gameId: any) {
  // TODO: put the correct values and logic in this function.
  const bids = StateStore.games[gameId].phasesState.arenh.bids;
  //  .filter(bid => bid.status === 'accepted');
  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    // TODO: check that this logic is correct.
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
    const actorName = actorStateData.name;
    const isEDF = actorName === 'EDF';

    const filterBidsSoutirage = (bid) =>
      (bid.type === 'sell' && bid.sender === actorId) ||
      (bid.type === 'buy' && bid.target === actorId);
    const filterBidsInjections = (bid) =>
      (bid.type === 'buy' && bid.sender === actorId) ||
      (bid.type === 'sell' && bid.target === actorId);
    const filterBids = isEDF ? filterBidsSoutirage : filterBidsInjections;
    const injectionsBids = bids.filter(filterBids);

    const totalVolumeInjection = injectionsBids.reduce(
      (prev, curr) => prev + curr.volume,
      0,
    );
    const totalPriceInjection = injectionsBids.reduce(
      (prev, curr) => prev + curr.volume * curr.price,
      0,
    );

    const priceArenh = {
      id: 'arenh',
      name: 'Achats ARENH',
      value: totalPriceInjection,
    };
    const energyArenh = {
      id: 'arenh',
      name: 'Achats ARENH',
      value: totalVolumeInjection,
    };

    if (isEDF) {
      actorStateData.soutirages.energy.arenh = energyArenh;
      actorStateData.soutirages.price.arenh = priceArenh;
    } else {
      actorStateData.injections.energy.arenh = energyArenh;
      actorStateData.injections.price.arenh = priceArenh;
    }
  }
}

export function defineArenhLimiteVolumeForEachActor(gameId: any) {
  const scenarioId = StateStore.games[gameId].scenario;
  const players = Object.values(StateStore.games[gameId].players).filter(
    (a) => a.actor !== '1' && a.actor !== '2',
  ); //RTE & EDF don't make arenh bids
  const nbPlayers: number = players.length;

  const edfTotalVolumeAllowed =
    StateStore.scenarios[scenarioId].edfTotalVolumeAllowed;

  StateStore.games[gameId].phasesState.arenh.actorsArenhVolumesLimit =
    Object.values(players).map((player) => ({
      actorId: player.actor,
      volumeMaxArenh: edfTotalVolumeAllowed / nbPlayers,
    }));
}

export function updateSpotJ_1Balance(gameId: any) {
  // TODO: put the correct values and logic in this function.
  const acceptedSpotJ_1Bids = StateStore.games[
    gameId
  ].phasesState.spotJ_1.bids.filter(
    (bid) => bid.status === 'accepted' || bid.status === 'partial',
  );

  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    // TODO: check that this logic is correct.
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];
    const filterSpotJ_1BidsSoutirage = (bid) =>
      (bid.type === 'sell' && bid.sender === actorId) ||
      (bid.type === 'buy' && bid.target === actorId);
    const filterSpotJ_1BidsInjections = (bid) =>
      (bid.type === 'buy' && bid.sender === actorId) ||
      (bid.type === 'sell' && bid.target === actorId);

    const equiPriceSpoJ1 =
      StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1;
    const equiPriceCouplage =
      StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage;
    const interconnection = StateStore.games[gameId].interconnection;
    const spotJ_1SoutirageBids = acceptedSpotJ_1Bids.filter(
      filterSpotJ_1BidsSoutirage,
    );
    const totalVolumeSoutirageSpotJ_1 = interconnection
      ? spotJ_1SoutirageBids.reduce(
          (prev, curr) => prev + curr.couplageVolume,
          0,
        )
      : spotJ_1SoutirageBids.reduce(
          (prev, curr) => prev + curr.retainedVolume,
          0,
        );

    const totalPriceSoutirageSpotJ_1 = interconnection
      ? spotJ_1SoutirageBids.reduce(
          (prev, curr) =>
            prev + curr.couplageVolume * equiPriceCouplage ||
            prev + curr.couplageVolume * curr.price,
          0,
        )
      : spotJ_1SoutirageBids.reduce(
          (prev, curr) =>
            prev + curr.retainedVolume * equiPriceSpoJ1 ||
            prev + curr.retainedVolume * curr.price,
          0,
        );

    const spotJ_1InjectionsBids = acceptedSpotJ_1Bids.filter(
      filterSpotJ_1BidsInjections,
    );
    const totalVolumeInjectionSpotJ_1 = interconnection
      ? spotJ_1InjectionsBids.reduce(
          (prev, curr) => prev + curr.couplageVolume,
          0,
        )
      : spotJ_1InjectionsBids.reduce(
          (prev, curr) => prev + curr.retainedVolume,
          0,
        );
    const totalPriceInjectionSpotJ_1 = interconnection
      ? spotJ_1InjectionsBids.reduce(
          (prev, curr) =>
            prev + curr.couplageVolume * equiPriceCouplage ||
            prev + curr.retainedVolume * curr.price,
          0,
        )
      : spotJ_1InjectionsBids.reduce(
          (prev, curr) =>
            prev + curr.retainedVolume * equiPriceSpoJ1 ||
            prev + curr.retainedVolume * curr.price,
          0,
        );

    actorStateData.injections.energy.spotJ_1 = {
      id: 'spotJ_1',
      name: 'Achats spot j-1',
      value: totalVolumeInjectionSpotJ_1,
    };
    actorStateData.injections.price.spotJ_1 = {
      id: 'spotJ_1',
      name: 'Achats spot j-1',
      value: totalPriceInjectionSpotJ_1,
    };
    actorStateData.soutirages.price.spotJ_1 = {
      id: 'spotJ_1',
      name: 'Ventes spot j-1',
      value: totalPriceSoutirageSpotJ_1,
    };
    actorStateData.soutirages.energy.spotJ_1 = {
      id: 'spotJ_1',
      name: 'Ventes spot j-1',
      value: totalVolumeSoutirageSpotJ_1,
    };
  }
}

export function updateBalanceRp(gameId: any) {
  const currentGame = StateStore.games[gameId];
  const bids = currentGame.phasesState.rp.bids.filter((bid) =>
    ['accepted', 'partial'].includes(bid.status),
  );

  // TODO: add injections / soutirages for RTE, since all these transactions have as target RTE.

  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];

    if (actorStateData.role !== 'RE') continue;
    const bidsActor = bids.filter((bid) => bid.sender === actorId);

    const totalVolumeSoutirages = bidsActor
      .map((bid) => bid?.received?.volume | 0)
      .reduce((prev, curr) => prev + curr, 0);

    const totalPriceSoutirages = bidsActor
      .map((bid) => (bid?.received?.volume | 0) * (bid?.received?.price | 0))
      .reduce((prev, curr) => prev + curr, 0);

    actorStateData.soutirages.energy.rp = {
      id: 'rp',
      name: 'Rachat des pertes',
      value: totalVolumeSoutirages,
    };
    actorStateData.soutirages.price.rp = {
      id: 'rp',
      name: 'Rachat des pertes',
      value: totalPriceSoutirages,
    };
  }
}

export function updateBalanceMa(gameId: any) {
  const currentGame = StateStore.games[gameId];
  const bids = Object.values(currentGame.phasesState.ma.bids).filter((bid) =>
    ['accepted', 'partial'].includes(bid.status),
  );

  const totalVolumeAcceptedOrPartial = bids
    .map((bid) => bid.received.volume)
    .reduce((total, volume) => total + volume, 0);

  const trend =
    currentGame.phasesState.ma.totalEnergyBalance > 0 ? 'down' : 'up';

  if (trend === 'down') {
    currentGame.phasesState.ma.totalEnergyBalance -=
      totalVolumeAcceptedOrPartial;
  }
  if (trend === 'up') {
    currentGame.phasesState.ma.totalEnergyBalance +=
      totalVolumeAcceptedOrPartial;
  }

  // TODO: add injections / soutirages for RTE, since all these transactions have as target RTE.

  const playerIndexes = Object.keys(StateStore.games[gameId].players);
  for (const player of playerIndexes) {
    const actorId = StateStore.games[gameId].players[player].actor;
    const actorStateData = StateStore.games[gameId].actors[actorId];

    if (actorStateData.role !== 'RE') continue;
    const bidsActor = bids.filter((bid) => bid.sender === actorId);
    const totalVolumeInjections = bidsActor
      .map((bid) => {
        return bid?.received?.volume || 0;
      })
      .reduce((prev, curr) => prev + curr, 0);

    const totalPriceWithdrawal = bidsActor
      .map((bid) => (bid?.received?.volume || 0) * (bid?.received?.price || 0))
      .reduce((prev, curr) => prev + curr, 0);

    const totalProdActor = bidsActor
      .map((bid) => {
        return (
          actorStateData.productionState[bid?.unitId].planned_power_adjusted ||
          actorStateData.productionState[bid?.unitId].planned_power
        );
      })
      .reduce((prev, curr) => prev + curr, 0);

    const totalPriceInjections = bidsActor
      .map((bid) => bid?.received?.volume * bid?.received?.price)
      .reduce((prev, curr) => prev + curr, 0);

    if (trend === 'down') {
      actorStateData.injections.energy.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: totalVolumeInjections,
      };
      actorStateData.injections.price.ma = {
        id: 'ma',
        name: 'Ajustement  MA ' + trend,
        value: totalPriceInjections,
      };

      actorStateData.soutirages.energy.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: 0,
      };
      actorStateData.soutirages.price.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: 0,
      };
    }

    if (trend === 'up') {
      actorStateData.injections.energy.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: 0,
      };
      actorStateData.injections.price.ma = {
        id: 'ma',
        name: 'Ajustement  MA ' + trend,
        value: 0,
      };

      actorStateData.soutirages.energy.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: totalVolumeInjections,
      };
      actorStateData.soutirages.price.ma = {
        id: 'ma',
        name: 'Ajustement MA ' + trend,
        value: totalPriceWithdrawal,
      };
    }

    //Youcef
    // actorStateData.injections.energy.ma = {
    //   id: 'ma',
    //   name: 'Ajustement MA ' + trend,
    //   value: trend === 'up'? totalVolumeInjections: - totalVolumeInjections//totalProdActor - totalVolumeInjections,
    // };
    // actorStateData.injections.price.ma = {
    //   id: 'ma',
    //   name: 'Ajustement  MA ' + trend,
    //   value: totalPriceInjections,
    // };

    // actorStateData.soutirages.energy.ma = {
    //   id: 'ma',
    //   name: 'Ajustement MA ' + trend,
    //   value: totalVolumeInjections,
    // };
    // actorStateData.soutirages.price.ma = {
    //   id: 'ma',
    //   name: 'Ajustement MA ' + trend,
    //   value: trend==='up' ? totalPriceWithdrawal: 0,
    // };

    //Younes
    // actorStateData.injections.energy.ma = {
    //   id: 'ma',
    //   name: 'Ajustement a la baisse',
    //   value: trend === 'down' ? totalVolumeInjections : 0,
    // };
    // actorStateData.injections.price.ma = {
    //   id: 'ma',
    //   name: 'Ajustement a la baisse',
    //   value: trend === 'down' ? totalPriceInjections : 0,
    // };

    // actorStateData.soutirages.energy.ma = {
    //   id: 'ma',
    //   name: 'Ajustement a la hausse',
    //   value: trend === 'up' ? totalVolumeInjections : 0,
    // };
    // actorStateData.soutirages.price.ma = {
    //   id: 'ma',
    //   name: 'Ajustement a la hausse',
    //   value: trend === 'up' ? totalPriceInjections : 0,
    // };
  }
}
