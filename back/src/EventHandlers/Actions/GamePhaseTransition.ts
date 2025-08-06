import { phaseTransitionTimers, StateStore } from '../../DataStore/GameStore';
import { setTimeout } from 'timers';
import {
  updateConsumptionBalance,
  updateArenhBalance,
  updateEnrBalance,
  updateSpotJ_1Balance,
  updateBalanceRp,
  updateBalanceMa,
  updateProductionBalance,
} from '../UserBalances';
import { dictionaySocketUserId } from '../../stores';
import { ArenhBidData } from '../../../../common/Types/ServerGameState';
import {
  marketBalancingOfSpot_j_1,
  couplagePrincipal,
} from './GamePhase/SPOTJ_1';
import { updateGameStateOnRpPhaseEnd } from './GamePhase/RachatPertes';
import { updateGameStateOnAdjustmentsMarketPhaseEnd } from './GamePhase/MarcheAjustement';
import {
  notifyGameListUpdate,
  updateGlobalEnergySystemEquilibrium,
} from './GameGenericActions';
import {
  //bidsMarketA,
  bidsMarketB,
  bidsMarketC,
  bidsMarketD,
  bidsMarketE,
  bidsMarketF,
  cint_market_A_B,
  cint_market_C_D,
  simpleMarket,
  set1,
  set1_1,
  set2,
  set4,
  set5,
  set5_1,
  set6,
  set6_1,
  set3,
  set7,
  set8,
  set9,
  set7_1,
  set2_1,
  set8_1,
  set10,
} from '../../DataStore/data';

const Logger = console;

export function notifyAllUsersGameUpdate(gameId: string) {
  Object.entries(StateStore.games[gameId].players)
    .map(([userId, obj]) => ({ userId, ...obj }))
    .filter((obj) => obj.readyStart === true)
    .forEach((obj) => {
      const targetSocket = dictionaySocketUserId.get(obj.userId);

      if (!targetSocket) {
        Logger.log(`target socket not found for userId ${obj.userId}`);
        return;
      }

      targetSocket.emit('game/updated', StateStore.games[gameId]);
    });
}

// const cbHandler =
//   (gameId: string, targetPhaseId: string, phaseDuration: number) => () => {
//     Logger.debug(
//       `[GameId: ${gameId}] Phase Transition to phaseId ${targetPhaseId} triggered.`,
//     );

//     const scenarioId = StateStore.games[gameId].scenario;
//     const scenarioInfo = StateStore.scenarios[scenarioId];
//     const lossCoef = (scenarioInfo as any).energyLossCoef;

//     const currentPhaseId = StateStore.games[gameId].current.phaseId;
//     const currentPhaseData =
//       currentPhaseId && StateStore?.games[gameId]?.phasesState[currentPhaseId];
//     const targetPhaseData =
//       targetPhaseId && StateStore?.games[gameId]?.phasesState[targetPhaseId];

//     const interactionWithForeignMarket =
//       StateStore.games[gameId].interconnection;
//     StateStore.games[gameId].phasesState.spotJ_1.isInterconnectedMarket =
//       interactionWithForeignMarket;
//     let istheExportMarket = false;
//     let resultCouplage_market_A_B;

//     if (currentPhaseData?.status) currentPhaseData.status = 'finished';
//     if (targetPhaseData?.status) targetPhaseData.status = 'active';

//     if (StateStore.games[gameId].phasesState.arenh.status === 'finished') {
//       const arenhBidsAccepted: ArenhBidData[] = StateStore.games[
//         gameId
//       ].phasesState.arenh.bids.map((bid) => ({ ...bid, status: 'accepted' }));
//       StateStore.games[gameId].phasesState.arenh.bids = arenhBidsAccepted;
//     }
//     //Update energyLoss
//     updateRpLosses(gameId, lossCoef);

//     // TODO: see if can be put elswere in a cleaner fashion.
//     updateConsumptionBalance(gameId);
//     if (currentPhaseId === 'enr') updateEnrBalance(gameId);
//     else if (currentPhaseId === 'arenh') updateArenhBalance(gameId);
//     else if (currentPhaseId === 'spotJ_1') {
//       //const bidsOfMarketA = StateStore.games[gameId].phasesState.spotJ_1.bids;
//       //const bidsOfMarketA = StateStore.games[gameId].phasesState.spotJ_1.bids;
//       const bidsOfMarketA = set2;
//       const bidsOfMarketB = set8;

//       if (bidsOfMarketA && bidsOfMarketA.length > 0) {
//         /******** Hypothèse 1 ********/
//         const resultDataASpotJ_1 = marketBalancingOfSpot_j_1(bidsOfMarketA);
//         const resultB = marketBalancingOfSpot_j_1(bidsOfMarketB);
//         const bidsMarketA_AfterSpotJ1 = resultDataASpotJ_1[0];
//         const bidsMarketB_AfterSpotJ1 = resultB[0];
//         const VeqA = resultDataASpotJ_1[1];
//         const VeqB = resultB[1];
//         const equiPriceMarketA = resultDataASpotJ_1[2];
//         const equiPriceMarketB = resultB[2];
//         if (
//           equiPriceMarketA < equiPriceMarketB &&
//           interactionWithForeignMarket
//         ) {
//           istheExportMarket = true;
//           let cint = 3200;
//           console.log('couplage necessaire');
//           resultCouplage_market_A_B = couplagePrincipal(
//             cint,
//             bidsMarketA_AfterSpotJ1,
//             bidsMarketB_AfterSpotJ1,
//             VeqA,
//             VeqB,
//             equiPriceMarketA,
//             equiPriceMarketB,
//             istheExportMarket,
//           );
//           // console.log('cint  = ', cint);
//           console.log(
//             'prixEqCouple  = ',
//             resultCouplage_market_A_B.prixEqCouple,
//           );
//           console.log(
//             'volumeEchange  = ',
//             resultCouplage_market_A_B.volumeEchange,
//           );
//           console.log('vVentePlus  = ', resultCouplage_market_A_B.vVentePlus);
//           console.log('vAchatPlus  = ', resultCouplage_market_A_B.vAchatPlus);
//           console.log('PC1  = ', resultCouplage_market_A_B.pc1);
//           console.log('PC2  = ', resultCouplage_market_A_B.pc2);

//           /******** fin Hypothèse 1 ********/

//           StateStore.games[gameId].phasesState.spotJ_1.bids =
//             resultCouplage_market_A_B.bids;

//           //console.log("volume resultCouplage_market_A_B.bids : ", resultCouplage_market_A_B.bids)
//           StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
//             resultDataASpotJ_1[1];
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
//             resultCouplage_market_A_B.prixEqCouple;
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
//             resultCouplage_market_A_B.prixEqCouple
//               ? resultCouplage_market_A_B.prixEqCouple
//               : equiPriceMarketA;
//           updateSpotJ_1Balance(gameId);
//         } else if (
//           equiPriceMarketA > equiPriceMarketB &&
//           interactionWithForeignMarket
//         ) {
//           // inverse marches
//           let cint = 3600;
//           istheExportMarket = false;

//           resultCouplage_market_A_B = couplagePrincipal(
//             cint,
//             bidsMarketB_AfterSpotJ1,
//             bidsMarketA_AfterSpotJ1,
//             VeqB,
//             VeqA,
//             equiPriceMarketB,
//             equiPriceMarketA,
//             istheExportMarket,
//           );

//           StateStore.games[gameId].phasesState.spotJ_1.bids =
//             resultCouplage_market_A_B.bids;
//           StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
//             resultDataASpotJ_1[1];
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
//             resultCouplage_market_A_B.prixEqCouple;
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
//             resultCouplage_market_A_B.prixEqCouple
//               ? resultCouplage_market_A_B.prixEqCouple
//               : equiPriceMarketB;
//           updateSpotJ_1Balance(gameId);
//         } else {
//           console.log('pas de couplage');
//           StateStore.games[gameId].phasesState.spotJ_1.bids =
//             resultDataASpotJ_1[0];
//           StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
//             resultDataASpotJ_1[1];
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
//             resultDataASpotJ_1[2];
//           StateStore.games[gameId].phasesState.spotJ_1.isInterconnectedMarket =
//             false;
//           StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
//             equiPriceMarketA;
//           updateSpotJ_1Balance(gameId);
//         }
//       }
//     } else if (currentPhaseId === 'rp') {
//       updateGameStateOnRpPhaseEnd(gameId);
//       updateBalanceRp(gameId);
//     } else if (currentPhaseId === 'ma_resolution') {
//       updateGameStateOnAdjustmentsMarketPhaseEnd(gameId);
//       updateBalanceMa(gameId);
//       updateProductionBalance(gameId);
//     }

//     StateStore.games[gameId].current.phaseId = targetPhaseId;
//     StateStore.games[gameId].current.phaseEndDate = phaseDuration
//       ? Date.now() + phaseDuration
//       : undefined;

//     //update totalEnergyLosses each phase

//     if (targetPhaseId === 'end') {
//       StateStore.games[gameId].status = 'FINISHED';
//       notifyGameListUpdate();
//     }

//     updateGlobalEnergySystemEquilibrium(
//       gameId,
//       istheExportMarket,
//       resultCouplage_market_A_B?.volumeEchange
//         ? resultCouplage_market_A_B?.volumeEchange
//         : 0,
//     );

//     notifyAllUsersGameUpdate(gameId);
//     ScheduleTransitionToNextGamePhase(gameId, false, phaseDuration);
//   };

const cbHandler =
  (gameId: string, targetPhaseId: string, phaseDuration: number) => () => {
    Logger.debug(
      `[GameId: ${gameId}] Phase Transition to phaseId ${targetPhaseId} triggered.`,
    );

    const scenarioId = StateStore.games[gameId].scenario;
    const scenarioInfo = StateStore.scenarios[scenarioId];
    const lossCoef = (scenarioInfo as any).energyLossCoef;

    const currentPhaseId = StateStore.games[gameId].current.phaseId;
    const currentPhaseData =
      currentPhaseId && StateStore.games[gameId].phasesState[currentPhaseId];
    const targetPhaseData =
      targetPhaseId && StateStore.games[gameId].phasesState[targetPhaseId];

    const interactionWithForeignMarket =
      StateStore.games[gameId].interconnection;
    StateStore.games[gameId].phasesState.spotJ_1.isInterconnectedMarket =
      interactionWithForeignMarket;
    let istheExportMarket = false;
    let resultCouplage_market_A_B;

    const explanationTime = 3000; // durée d'explication en ms
    let explanationPausedTime =
      StateStore.games[gameId].current.explanationPausedTime;

    // Fin de la phase courante
    if (currentPhaseData?.status) currentPhaseData.status = 'finished';

    // Traitements spécifiques (ARENH, bilans, etc.)
    if (StateStore.games[gameId].phasesState.arenh.status === 'finished') {
      const arenhBidsAccepted: ArenhBidData[] = StateStore.games[
        gameId
      ].phasesState.arenh.bids.map((bid) => ({ ...bid, status: 'accepted' }));
      StateStore.games[gameId].phasesState.arenh.bids = arenhBidsAccepted;
    }
    updateRpLosses(gameId, lossCoef);
    updateConsumptionBalance(gameId);
    if (currentPhaseId === 'enr') updateEnrBalance(gameId);
    else if (currentPhaseId === 'arenh') {
      updateArenhBalance(gameId);
    } else if (currentPhaseId === 'spotJ_1') {
      const bidsOfMarketA = StateStore.games[gameId].phasesState.spotJ_1.bids;
      //const bidsOfMarketA = StateStore.games[gameId].phasesState.spotJ_1.bids;
      //const bidsOfMarketA = set2;
      const bidsOfMarketB = set8;
      if (
        bidsOfMarketA &&
        bidsOfMarketA.length > 0 &&
        currentPhaseId === 'spotJ_1' &&
        targetPhaseId !== 'spotJ_1'
      ) {
        /******** Hypothèse 1 ********/
        const resultDataASpotJ_1 = marketBalancingOfSpot_j_1(bidsOfMarketA);
        const resultB = marketBalancingOfSpot_j_1(bidsOfMarketB);
        const bidsMarketA_AfterSpotJ1 = resultDataASpotJ_1[0];
        const bidsMarketB_AfterSpotJ1 = resultB[0];
        const VeqA = resultDataASpotJ_1[1];
        const VeqB = resultB[1];
        const equiPriceMarketA = resultDataASpotJ_1[2];
        const equiPriceMarketB = resultB[2];
        if (
          equiPriceMarketA < equiPriceMarketB &&
          interactionWithForeignMarket
        ) {
          istheExportMarket = true;
          let cint = 3200;
          console.log('couplage necessaire');
          resultCouplage_market_A_B = couplagePrincipal(
            cint,
            bidsMarketA_AfterSpotJ1,
            bidsMarketB_AfterSpotJ1,
            VeqA,
            VeqB,
            equiPriceMarketA,
            equiPriceMarketB,
            istheExportMarket,
          );
          // console.log('cint  = ', cint);
          console.log(
            'prixEqCouple  = ',
            resultCouplage_market_A_B.prixEqCouple,
          );
          console.log(
            'volumeEchange  = ',
            resultCouplage_market_A_B.volumeEchange,
          );
          console.log('vVentePlus  = ', resultCouplage_market_A_B.vVentePlus);
          console.log('vAchatPlus  = ', resultCouplage_market_A_B.vAchatPlus);
          console.log('PC1  = ', resultCouplage_market_A_B.pc1);
          console.log('PC2  = ', resultCouplage_market_A_B.pc2);

          /******** fin Hypothèse 1 ********/

          StateStore.games[gameId].phasesState.spotJ_1.bids =
            resultCouplage_market_A_B.bids;

          //console.log("volume resultCouplage_market_A_B.bids : ", resultCouplage_market_A_B.bids)
          StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
            resultDataASpotJ_1[1];
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
            resultCouplage_market_A_B.prixEqCouple;
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
            resultCouplage_market_A_B.prixEqCouple
              ? resultCouplage_market_A_B.prixEqCouple
              : equiPriceMarketA;
          updateSpotJ_1Balance(gameId);
        } else if (
          equiPriceMarketA > equiPriceMarketB &&
          interactionWithForeignMarket
        ) {
          // inverse marches
          let cint = 3600;
          istheExportMarket = false;

          resultCouplage_market_A_B = couplagePrincipal(
            cint,
            bidsMarketB_AfterSpotJ1,
            bidsMarketA_AfterSpotJ1,
            VeqB,
            VeqA,
            equiPriceMarketB,
            equiPriceMarketA,
            istheExportMarket,
          );

          StateStore.games[gameId].phasesState.spotJ_1.bids =
            resultCouplage_market_A_B.bids;
          StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
            resultDataASpotJ_1[1];
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
            resultCouplage_market_A_B.prixEqCouple;
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
            resultCouplage_market_A_B.prixEqCouple
              ? resultCouplage_market_A_B.prixEqCouple
              : equiPriceMarketB;
          updateSpotJ_1Balance(gameId);
        } else {
          console.log('pas de couplage');
          StateStore.games[gameId].phasesState.spotJ_1.bids =
            resultDataASpotJ_1[0];
          StateStore.games[gameId].phasesState.spotJ_1.equiVolume =
            resultDataASpotJ_1[1];
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceCouplage =
            resultDataASpotJ_1[2];
          StateStore.games[gameId].phasesState.spotJ_1.isInterconnectedMarket =
            false;
          StateStore.games[gameId].phasesState.spotJ_1.equiPriceSpotJ1 =
            equiPriceMarketA;
          updateSpotJ_1Balance(gameId);
        }
      }
    } else if (currentPhaseId === 'rp') {
      updateGameStateOnRpPhaseEnd(gameId);
      updateBalanceRp(gameId);
    } else if (currentPhaseId === 'ma_resolution') {
      updateGameStateOnAdjustmentsMarketPhaseEnd(gameId);
      updateBalanceMa(gameId);
      updateProductionBalance(gameId);
    }
    updateGlobalEnergySystemEquilibrium(gameId, false, 0);

    // Met à jour la phase actuelle et le timer global
    StateStore.games[gameId].current.phaseId = targetPhaseId;
    StateStore.games[gameId].current.phaseEndDate = phaseDuration
      ? Date.now() + phaseDuration
      : undefined;

    if (targetPhaseId !== currentPhaseId) {
      //quand targetPhaseId !== currentPhaseId changement de phase
      StateStore.games[gameId].current.explanationPausedTime = undefined;
      StateStore.games[gameId].current.explanationEndDate = undefined;
      explanationPausedTime = undefined;
    }

    console.log(
      'targetPhaseId : ',
      targetPhaseId,
      'currentPhaseId : ',
      currentPhaseId,
    );
    // Gestion du timer d'explication pour une nouvelle phase (sauf "begin")
    if (targetPhaseId !== 'begin' && targetPhaseData) {
      if (explanationPausedTime === undefined) {
        // Nouveau démarrage : initialisation du timer d'explication
        StateStore.games[gameId].current.explanationEndDate =
          Date.now() + explanationTime;
      } else if (explanationPausedTime === 0) {
        // L'explication est déjà terminée : on ne réinitialise pas le timer
        StateStore.games[gameId].current.explanationEndDate = undefined;
        targetPhaseData.status = 'active';
      }

      // Si un timer d'explication est actif (i.e. explanationEndDate est défini)
      if (StateStore.games[gameId].current.explanationEndDate) {
        targetPhaseData.status = 'explanation';
        const explanationTimer = setTimeout(() => {
          targetPhaseData.status = 'active';
          // Marquer la fin de l'explication
          StateStore.games[gameId].current.explanationEndDate = 0;
          StateStore.games[gameId].current.explanationPausedTime = 0;
          phaseTransitionTimers.delete(gameId + '_explanation');
          notifyAllUsersGameUpdate(gameId);
        }, explanationTime);
        phaseTransitionTimers.set(gameId + '_explanation', explanationTimer);
      }
    }
    // else if (targetPhaseData) {
    //   // Pour la phase "begin" ou si aucune explication n'est nécessaire
    //   targetPhaseData.status = 'active';
    // }

    if (targetPhaseId === 'end') {
      StateStore.games[gameId].status = 'FINISHED';
      notifyGameListUpdate();
    }

    updateGlobalEnergySystemEquilibrium(
      gameId,
      istheExportMarket,
      resultCouplage_market_A_B?.volumeEchange
        ? resultCouplage_market_A_B.volumeEchange
        : 0,
    );
    notifyAllUsersGameUpdate(gameId);

    // Planifie la prochaine transition (le timer global s'occupe de la suite)
    ScheduleTransitionToNextGamePhase(gameId, false, phaseDuration);
  };

function updateRpLosses(gameId: string, lossCoef: any) {
  const phasesState = StateStore.games[gameId].phasesState;
  const currentPhaseId = StateStore.games[gameId].current.phaseId;

  let totalPredictionSum = Object.entries(StateStore.games[gameId].actors)
    .filter(([actorId, actor]) => {
      // Inclure seulement les acteurs qui sont dans la liste des players
      return Object.keys(StateStore.games[gameId].players).some(
        (playerId) =>
          StateStore.games[gameId].players[playerId].actor === actorId,
      );
    })
    .map(([actorId, actor]) => {
      if (actor.predictedConsumption) {
        return Object.entries(actor.predictedConsumption)
          .filter(([phase, value]) => {
            return phase === currentPhaseId;
          })
          .reduce((sum, [phase, value]) => sum + value, 0);
      }
      return 0;
    })
    .reduce((total, actorSum) => total + actorSum, 0);

  StateStore.games[gameId].totalTargetLossVolume = Math.round(
    totalPredictionSum * lossCoef,
  );
}

export function ScheduleTransitionToNextGamePhase(
  gameId: string,
  init: boolean = false,
  customDuration?: number,
) {
  const scenarioId = StateStore.games[gameId].scenario;
  const scenario = StateStore.scenarios[scenarioId];

  const phaseId = StateStore.games[gameId].current.phaseId;
  const phaseInfo =
    scenario?.phaseTransitions && scenario.phaseTransitions[phaseId];
  const currentPhaseDuration = customDuration
    ? customDuration
    : phaseInfo.defaultDuration * 1000;

  // start the transitions if not started already.
  if (init) {
    cbHandler(gameId, phaseId, currentPhaseDuration)();
    return;
  }

  const targetPhaseId = phaseInfo.nextPhaseId;
  const nextPhaseInfo =
    scenario?.phaseTransitions && scenario.phaseTransitions[targetPhaseId];
  const nextPhaseDuration =
    nextPhaseInfo &&
    nextPhaseInfo.defaultDuration &&
    nextPhaseInfo.defaultDuration * 1000;

  if (!currentPhaseDuration) {
    phaseTransitionTimers.delete(gameId);
    return;
  }

  const timerCanceller = setTimeout(
    cbHandler(gameId, targetPhaseId, nextPhaseDuration),
    currentPhaseDuration,
  );
  phaseTransitionTimers.set(gameId, timerCanceller);
}
