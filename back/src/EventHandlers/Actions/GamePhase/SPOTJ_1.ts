import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from '../../../DataStore/GameStore';
import { SpotJ_1BidData } from '../../../../../common/Types/ServerGameState';
import { dictionaySocketUserId } from '../../../stores';

const Logger = console;

export const onBidUpsertSpotJ_1 =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(
      `[game/phase_spot_j_1/bid_upsert] data_received: ${JSON.stringify(data)}`,
    );
    if (StateStore.games[gameId].current.phaseId !== 'spotJ_1') {
      ackCallBack({
        status: 'failure',
        error: `Bids are only accepted during the 'spotJ_1' phase.`,
      });
      return;
    }
    // TODO: on what to upsert ? (the update part.) implement the update part.
    let bidData: SpotJ_1BidData;
    if (data.id) {
      bidData = StateStore.games[gameId].phasesState.spotJ_1.bids.find(
        (bid) => bid.id === data.id,
      );
      if (!bidData) {
        ackCallBack({ status: 'failure', error: 'bid not found.' });
        return;
      }

      // TODO: add vefification logic to check if the user that sent the request has the authorization to make this action.
      if (data.status) bidData.status = data.status;
      if (data.bid_type) bidData.type = data.bid_type;
      if (data.bid_volume) bidData.volume = data.bid_volume;
      if (data.bid_price) bidData.price = data.bid_price;
    } else {
      // TODO: validate this data, things like the sender and target are valid Ids in the selected game, that the game exists, etc.
      bidData = {
        id: uuidv4(),
        creationDate: new Date().toISOString(),
        type: data.bid_type,
        sender: actorId,
        target: data.bid_target,
        volume: data.bid_volume,
        retainedVolume: data.bid_volume,
        couplageVolume: 0,
        price: data.bid_price,
        status: 'pending',
      };
      StateStore.games[gameId].phasesState.spotJ_1.bids.push(bidData);
    }

    // TODO: see if there's a needs to replace this function by something more efficient.
    // (not very efficient since we're updataing evering single user here instead of jus the ones conserned by the change.)

    const bids = StateStore.games[gameId].phasesState.spotJ_1.bids;

    // there's no need for this lookup the source socket is the one we're using right now.
    const sourceUserId = getUserIdFromActorId(StateStore)(
      gameId,
      bidData.sender,
    );
    const sourceUserSocket = dictionaySocketUserId.get(sourceUserId);

    // const targetUserId = getUserIdFromActorId(StateStore)(
    //   gameId,
    //   bidData.target,
    // );
    // const targetUserSocket = dictionaySocketUserId.get(targetUserId);

    const bidFilterByActorId = (actorId) => (bid) =>
      bid.sender === actorId || bid.target === actorId;

    const sourceUserBids = bids.filter(bidFilterByActorId(bidData.sender));
    // const targetUserBids = bids.filter(bidFilterByActorId(bidData.target));
    sourceUserBids.map((bid) => console.log(`bid ${JSON.stringify(bid)}`));

    // if (targetUserSocket)
    //   targetUserSocket.emit('game/phase_spot_j_1/bids/updated', {
    //     gameId,
    //     bids: targetUserBids,
    //   });

    if (sourceUserSocket)
      sourceUserSocket.emit('game/phase_spot_j_1/bids/updated', {
        gameId,
        bids: sourceUserBids,
      });

    const gmActorId = getGameMasterActorId(StateStore)(gameId);
    const gmUserId = getUserIdFromActorId(StateStore)(gameId, gmActorId);
    const gmUserSocket = dictionaySocketUserId.get(gmUserId);
    // console.debug(`gmUserId ${gmUserId}, gmActorId ${gmActorId}.`);
    // Also send the update to the game GM.
    if (gmUserSocket) {
      gmUserSocket.emit('game/phase_spot_j_1/bids/updated', {
        gameId,
        bids: bids,
      });
    }

    ackCallBack({ status: 'success', bidInfo: bidData });
    return;
  };

export const onSpotJ_1BidDelete =
  (socket: Socket) => (gameId, bidId, ackCallBack) => {
    const bidFilter = (bid) => bid.id === bidId;
    const bids = StateStore.games[gameId].phasesState.spotJ_1.bids;
    const bidData = bids.find(bidFilter);
    const bidIndex = bids.findIndex((bid) => bid.id === bidId);

    if (bidIndex < 0) {
      ackCallBack({ status: 'failure', error: 'bid not found.' });
      return;
    }

    bids.splice(bidIndex, 1);

    // there's no need for this lookup the source socket is the one we're using right now.
    const sourceUserId = getUserIdFromActorId(StateStore)(
      gameId,
      bidData.sender,
    );
    const sourceUserSocket = dictionaySocketUserId.get(sourceUserId);

    const targetUserId = getUserIdFromActorId(StateStore)(
      gameId,
      bidData.target,
    );
    const targetUserSocket = dictionaySocketUserId.get(targetUserId);

    const bidFilterByActorId = (actorId) => (bid) =>
      bid.sender === actorId || bid.target === actorId;
    const sourceUserBids = bids.filter(bidFilterByActorId(bidData.sender));
    const targetUserBids = bids.filter(bidFilterByActorId(bidData.target));
    if (targetUserSocket)
      targetUserSocket.emit('game/phase_spot_j_1/bids/updated', {
        gameId,
        bids: targetUserBids,
      });

    if (sourceUserSocket)
      sourceUserSocket.emit('game/phase_spot_j_1/bids/updated', {
        gameId,
        bids: sourceUserBids,
      });

    const gmActorId = getGameMasterActorId(StateStore)(gameId);
    const gmUserId = getUserIdFromActorId(StateStore)(gameId, gmActorId);
    const gmUserSocket = dictionaySocketUserId.get(gmUserId);
    // console.debug(`gmUserId ${gmUserId}, gmActorId ${gmActorId}.`);
    // Also send the update to the game GM.
    if (gmUserSocket) {
      gmUserSocket.emit('game/phase_spot_j_1/bids/updated', {
        gameId,
        bids: bids,
      });
    }

    ackCallBack({ status: 'success' });
    return;
  };

function departage(bids: SpotJ_1BidData[], priceLevel: any, volume: any) {
  let vc_tot = 0;
  let newBids: SpotJ_1BidData[] = [];
  let vtres;
  const bidsAtLevelPrice = bids.filter((bid) => bid.price === priceLevel);
  const bidsNotToDepartage = bids.filter((bid) => bid.price != priceLevel);
  vtres = volume;
  vc_tot = bidsAtLevelPrice.map((a) => a.volume).reduce((a, b) => a + b);
  // (volume demandé /volume total) * vtvres
  newBids = bidsAtLevelPrice.map((bid) => {
    bid.retainedVolume = (bid.volume / vc_tot) * vtres;
    bid.status = 'partial';

    return bid;
  });

  return bidsNotToDepartage.concat(newBids);
}

export function marketBalancingOfSpot_j_1(
  bids: SpotJ_1BidData[],
): [SpotJ_1BidData[], number, number] | [] {
  let i = 0;
  let j = 0;
  let equilibre = false;
  let vtv = 0;
  let vta = 0;
  let veq = 0;

  let sellBids = bids
    .filter((bid) => bid.type === 'sell')
    .sort((a, b) => (a.price > b.price ? 1 : -1));
  let buyBids = bids
    .filter((bid) => bid.type === 'buy')
    .sort((a, b) => (a.price > b.price ? -1 : 1));

  const volumeVente = sellBids.reduce((acc, bid) => acc + bid.volume, 0);
  const volumeAchat = buyBids.reduce((acc, bid) => acc + bid.volume, 0);

  let pca = 0;
  let pcv = 0;

  let vta_c = 0;
  let vtv_c = 0;

  let prix_eq = 0;
  let vtvres = 0; //volume résiduel disponible à la vente
  let vtares = 0; //volume résiduel disponible à l'achat
  let equiPrice = 0;
  let equiVolume = 0;

  let volumeARetenue = 0;
  let volumeVRetenue = 0;
  if (bids.length <= 0) {
    //return [[], equiVolume, equiPrice];
    return [[], veq, prix_eq];
  } else {
    pca = buyBids.length > 0 ? buyBids[0].price : 0;
    pcv = sellBids.length > 0 ? sellBids[0].price : 0;

    while (!equilibre && (i < sellBids.length || j < buyBids.length)) {
      const sellBidExists = i < sellBids.length;
      const buyBidExists = j < buyBids.length;

      if (pcv > pca) {
        //sans meme regarder les volumes total
        equilibre = true;
        for (let k = i; k < sellBids.length; k++) {
          sellBids[k].status = 'refused';
          sellBids[k].retainedVolume = 0;
        }
        for (let m = j; m < buyBids.length; m++) {
          buyBids[m].status = 'refused';
          buyBids[m].retainedVolume = 0;
        }
        return [buyBids.concat(sellBids), 0, 0];
      }
      if (vtv <= vta && i < sellBids.length) {
        if (sellBids[i] && sellBids[i].price > pca) {
          //compare prix vente et achat
          //trop cher pour le marché
          veq = vtv;
          vtares = veq - vta_c;
          equilibre = true;
          for (let k = i; k < sellBids.length; k++) {
            sellBids[k].status = 'refused';
            sellBids[k].retainedVolume = 0;
          }
          for (let m = j; m < buyBids.length; m++) {
            buyBids[m].status = 'refused';
            buyBids[m].retainedVolume = 0;
          }
        } else {
          if (sellBids[i] && sellBids[i].price > pcv) {
            pcv = sellBids[i].price;
            vtv_c = vtv;
          }
          vtv += sellBids[i]?.volume;
          volumeVRetenue = sellBids[i]?.volume;
          if (sellBids[i]) sellBids[i].status = 'accepted';
          i++;
        }
        //i++;
      } else if (vtv <= vta && i === sellBids.length) {
        veq = vtv;
        vtares = veq - vta_c;
        equilibre = true;
      } else if (vtv > vta && j < buyBids.length) {
        if (buyBids[j] && buyBids[j].price < pcv) {
          //condit 1
          //prix trop bas donc refusée
          veq = vta;

          vtvres = veq - vtv_c;
          equilibre = true;
          for (let m = j; m < buyBids.length; m++) {
            buyBids[m].status = 'refused';
            buyBids[m].retainedVolume = 0;
          }
          for (let k = i; k < sellBids.length; k++) {
            sellBids[k].status = 'refused';
            sellBids[k].retainedVolume = 0;
          }
        } else {
          if (buyBids[j] && buyBids[j].price < pca) {
            //condit 2
            pca = buyBids[j].price;
            vta_c = vta;
          }
          if (buyBids[j] && buyBids[j].volume) {
            vta += buyBids[j].volume;
            volumeARetenue = buyBids[j]!.volume;
          }
          buyBids[j]!.status = 'accepted';
          j++;
        }
      } else if (vtv > vta && j === buyBids.length) {
        veq = vta;
        vtvres = veq - vtv_c;
        equilibre = true;
      }
    }

    for (let m = j; m < buyBids.length; m++) {
      buyBids[m].status = 'refused';
      buyBids[m].retainedVolume = 0;
    }
    for (let k = i; k < sellBids.length; k++) {
      sellBids[k].status = 'refused';
      sellBids[k].retainedVolume = 0;
    }

    // vente i - achat j
    let sellDepartage;
    let buyDepartage;

    prix_eq = (pcv + pca) / 2;

    if (
      prix_eq > 0 &&
      veq === 0 &&
      i === sellBids.length &&
      j === buyBids.length
    ) {
      veq = Math.min(vtv, vta);
      if (vtv < vta) {
        vtares = veq - vta_c;
        buyDepartage = departage(buyBids, pca, vtares);
      } else if (vta < vtv) {
        vtvres = veq - vtv_c;
        sellDepartage = departage(sellBids, pcv, vtvres);
      }
    } else {
      if (vtvres > 0) {
        sellDepartage = departage(sellBids, pcv, vtvres);
      } else if (vtares > 0) {
        //ok
        buyDepartage = departage(buyBids, pca, vtares);
      } else if (vtvres === 0 && i >= 2) {
        prix_eq = (sellBids[i - 2].price + pca) / 2;
        sellBids[i - 1].status = 'refused';
        sellBids[i - 1].retainedVolume = 0;
      }
    }

    if (sellDepartage) {
      return [buyBids.concat(sellDepartage), veq, prix_eq];
    } else if (buyDepartage) {
      return [buyDepartage.concat(sellBids), veq, prix_eq];
    } else {
      return [buyBids.concat(sellBids), veq, prix_eq];
    }
  }
}

export function couplagePrincipal(
  Cint: number,
  bidsMarketA_AfterSpotJ1: SpotJ_1BidData[],
  bidsMarketB_AfterSpotJ1: SpotJ_1BidData[],
  VeqA: number,
  VeqB: number,
  peqA: number,
  peqB: number,
  istheExportMarket,
): any {
  let Vexp = 0;
  let Vimp = 0;
  let Vimp_c = 0;

  let cres_e = Cint;
  let cres_i = Cint;
  let Vexp_res = 0;
  let Vimp_res = 0;
  let Veq1_coup = VeqA;
  let Veq2_coup = VeqB;

  let Vech = 0;
  let Vexp_c = Vexp;
  let v_vente_plus = 0;
  Vimp_c = Vimp;
  let v_achat_plus = 0;

  let sellBidsA = bidsMarketA_AfterSpotJ1
    .filter((bid) => bid.type === 'sell')
    .sort((a, b) => (a.price > b.price ? 1 : -1));
  let buyBidsA = bidsMarketA_AfterSpotJ1
    .filter((bid) => bid.type === 'buy')
    .sort((a, b) => (a.price > b.price ? -1 : 1));

  let sellBidsB = bidsMarketB_AfterSpotJ1
    .filter((bid) => bid.type === 'sell')
    .sort((a, b) => (a.price > b.price ? 1 : -1));
  let buyBidsB = bidsMarketB_AfterSpotJ1
    .filter((bid) => bid.type === 'buy')
    .sort((a, b) => (a.price > b.price ? -1 : 1));

  let i = sellBidsA.findIndex((bid) => bid.retainedVolume < bid.volume);
  let j = buyBidsA.filter((bid) => bid.retainedVolume > 0).length;
  let k = sellBidsB.filter((bid) => bid.retainedVolume > 0).length;
  let l = buyBidsB.findIndex((bid) => bid.retainedVolume < bid.volume);

  let i_departage = i; // pour la partie departage
  let j_departage = j;
  let k_departage = k;
  let l_departage = l;

  for (let m = 0; m < i; m++) {
    sellBidsA[m].couplageVolume = sellBidsA[m].volume;
  }
  for (let m = 0; m < j; m++) {
    buyBidsA[m].couplageVolume = buyBidsA[m].volume;
  }
  for (let m = 0; m < k; m++) {
    sellBidsB[m].couplageVolume = sellBidsB[m].volume;
  }
  for (let m = 0; m < l; m++) {
    buyBidsB[m].couplageVolume = buyBidsB[m].volume;
  }

  const i_prime = sellBidsA.length - i;
  const j_prime = buyBidsA.length - j;
  const k_prime = sellBidsB.length - k;
  const l_prime = buyBidsB.length - l;

  let pc1 = 0;
  let pc2 = 0;

  if (i < 0 && sellBidsA.length > 0) {
    pc1 = peqA;
    i = sellBidsA.length - 1;
  } else if (i >= 0 && sellBidsA[i] && sellBidsA[i].price) {
    pc1 = Math.min(peqA, sellBidsA[i].price);
  }

  if (l < 0 && buyBidsB.length > 0) {
    pc2 = peqB;
    l = buyBidsB.length - 1;
  } else if (i >= 0 && buyBidsB[l] && buyBidsB[l].price) {
    pc2 = Math.max(peqB, buyBidsB[l].price);
  }

  let exp_suiv = true; // on commence par regarder une offre du marché exportateur
  let exp_vente_suiv =
    sellBidsA[i] && buyBidsA[j] && sellBidsA[i].price <= buyBidsA[j].price; // au sein du marché exportateur, savoir si on commence à regarder
  let imp_achat_suiv =
    buyBidsB[l] && sellBidsB[k] && buyBidsB[l].price >= sellBidsB[k].price; // au sein du marché importateur, savoir si on commence à regarder
  let exp_vente_prec = false;
  let imp_achat_prec = false;

  let congestion = false;
  let couplage = false;
  let prix_eq_coupl = 0;

  while (
    !couplage &&
    (i < sellBidsA.length || j >= 0 || k >= 0 || l < buyBidsB.length)
  ) {
    //modif 11
    if (i >= sellBidsA.length && j < 0 && k < 0 && l >= buyBidsB.length) {
      break;
    }
    if (exp_suiv && cres_e > 0 && (i < sellBidsA.length || j >= 0)) {
      //modif 7
      if (exp_vente_suiv) {
        if (
          (sellBidsA[i] && sellBidsA[i].price > pc2) ||
          (sellBidsA[i]?.price === pc2 && imp_achat_prec == false)
        ) {
          if (exp_vente_prec) {
            v_vente_plus = v_vente_plus + Vexp - Vexp_c;
          }
          Vech = Vexp;
          Vexp_res = 0;
          Vimp_res = Vech - Vimp_c;
          if (imp_achat_prec) {
            v_achat_plus = v_achat_plus + Vimp_res;
            if (cres_i > 0) {
              l = l - 1;
            }
          } else if (cres_i > 0 && !imp_achat_prec) {
            k = k + 1;
          }
          Veq1_coup = VeqA + v_vente_plus;
          Veq2_coup = VeqB + v_achat_plus;
          couplage = true;
        } else {
          if (sellBidsA[i] && sellBidsA[i].price > pc1) {
            if (exp_vente_prec) {
              v_vente_plus = v_vente_plus + Vexp - Vexp_c;
            }
            pc1 = sellBidsA[i].price;
            Vexp_c = Vexp;
          }
          exp_vente_prec = true;
          sellBidsA[i]
            ? (Vexp =
                Vexp +
                Math.min(
                  cres_e,
                  sellBidsA[i].volume - sellBidsA[i].retainedVolume,
                ))
            : null;
          sellBidsA[i]
            ? (sellBidsA[i].couplageVolume = Math.min(
                sellBidsA[i].volume,
                sellBidsA[i].retainedVolume + cres_e,
              ))
            : null;
          cres_e = Cint - Vexp;
          if (cres_e > 0) {
            i = i + 1;
            if (
              // modif 1
              i === sellBidsA.length ||
              (sellBidsA[i] &&
                j >= 0 &&
                buyBidsA[j] &&
                sellBidsA[i].price > buyBidsA[j].price)
            ) {
              exp_vente_suiv = false;
            }
          }
        }
      } else {
        if (exp_vente_prec) {
          v_vente_plus = v_vente_plus + Vexp - Vexp_c;
        }
        exp_vente_prec = false;
        if (buyBidsA[j] && buyBidsA[j]?.price >= pc2) {
          Vech = Vexp;
          Vexp_res = 0;
          Vimp_res = Vech - Vimp_c;
          if (imp_achat_prec) {
            v_achat_plus = v_achat_plus + Vimp_res;
            if (cres_i > 0) {
              l = l - 1;
            }
          } else if (cres_i > 0 && !imp_achat_prec) {
            k = k + 1;
          }
          Veq1_coup = VeqA + v_vente_plus;
          Veq2_coup = VeqB + v_achat_plus;
          couplage = true;
        } else {
          if (
            j === buyBidsA.length || // modif 2
            (buyBidsA && buyBidsA[j]?.price > buyBidsA[j + 1]?.price)
          ) {
            pc1 = buyBidsA[j]?.price;
            Vexp_c = Vexp;
          }
          buyBidsA[j]
            ? (Vexp = Vexp + Math.min(cres_e, buyBidsA[j].retainedVolume))
            : null;
          buyBidsA[j]
            ? (buyBidsA[j].couplageVolume = Math.max(
                buyBidsA[j].retainedVolume - cres_e,
                0,
              ))
            : null;
          cres_e = Cint - Vexp;
          if (cres_e > 0) {
            j = j - 1;
            if (
              j === -1 ||
              (i < sellBidsA.length && // modif 3
                buyBidsA[j] &&
                sellBidsA[i] &&
                buyBidsA[j].price >= sellBidsA[i].price)
            ) {
              exp_vente_suiv = true;
            }
          }
        }
      }
      if (Vexp > Vimp) {
        exp_suiv = false;
      }
    }
    // bloc crée pour la modif 8
    else if (exp_suiv && cres_e > 0 && i === sellBidsA.length && j === -1) {
      //modif 8
      if (exp_vente_prec) {
        v_vente_plus = v_vente_plus + Vexp - Vexp_c;
      }
      Vech = Vexp;
      Vexp_res = 0;
      Vimp_res = Vech - Vimp_c;
      if (imp_achat_prec) {
        v_achat_plus = v_achat_plus + Vimp_res;
        if (cres_i > 0) {
          l = l - 1;
        }
      } else if (cres_i > 0 && !imp_achat_prec) {
        k = k + 1;
      }
      Veq1_coup = VeqA + v_vente_plus;
      Veq2_coup = VeqB + v_achat_plus;
      couplage = true;
    } // fin bloc crée pour la modif 8
    else if (!exp_suiv && (l < buyBidsB.length || k >= 0)) {
      if (imp_achat_suiv) {
        if (
          (buyBidsB[l] && buyBidsB[l].price < pc1) ||
          (buyBidsB[l]?.price === pc1 && exp_vente_prec == false)
        ) {
          if (imp_achat_prec) {
            v_achat_plus = v_achat_plus + Vimp - Vimp_c;
          }
          Vech = Vimp;
          Vimp_res = 0;
          Vexp_res = Vech - Vexp_c;
          if (exp_vente_prec) {
            v_vente_plus = v_vente_plus + Vexp_res;
            if (cres_e > 0) {
              i = i - 1;
            }
          } else if (cres_e > 0 && !exp_vente_prec) {
            j = j + 1;
          }
          if (Vimp === Vexp_c) {
            sellBidsA[i - 1] && buyBidsA[j - 1]
              ? (pc1 = Math.max(sellBidsA[i - 1].price, buyBidsA[j - 1].price))
              : null;
          }
          Veq1_coup = VeqA + v_vente_plus;
          Veq2_coup = VeqB + v_achat_plus;
          couplage = true;
        } else {
          if (buyBidsB[l] && buyBidsB[l].price < pc2) {
            if (imp_achat_prec) {
              v_achat_plus = v_achat_plus + Vimp - Vimp_c;
            }
            pc2 = buyBidsB[l].price;
            Vimp_c = Vimp;
          }
          imp_achat_prec = true;
          buyBidsB[l]
            ? (Vimp =
                Vimp +
                Math.min(
                  cres_i,
                  buyBidsB[l].volume - buyBidsB[l].retainedVolume,
                ))
            : null;
          buyBidsB[l]
            ? (buyBidsB[l].couplageVolume = Math.min(
                buyBidsB[l].volume,
                buyBidsB[l].retainedVolume + cres_i,
              ))
            : null;
          cres_i = Cint - Vimp;
          if (cres_i > 0) {
            l = l + 1;
            if (
              l === buyBidsB.length || // modif 4
              (k >= 0 &&
                buyBidsB[l] &&
                sellBidsB[k] &&
                buyBidsB[l].price < sellBidsB[k].price)
            ) {
              imp_achat_suiv = false;
            }
          }
        }
      } else {
        if (imp_achat_prec) {
          v_achat_plus = v_achat_plus + Vimp - Vimp_c;
        }
        imp_achat_prec = false;
        if (sellBidsB[k] && sellBidsB[k]?.price <= pc1) {
          Vech = Vimp;
          Vimp_res = 0;
          Vexp_res = Vech - Vexp_c;
          if (exp_vente_prec) {
            v_vente_plus = v_vente_plus + Vexp_res;
            if (cres_e > 0) {
              i = i - 1;
            }
          } else if (cres_e > 0 && !exp_vente_prec) {
            j = j + 1;
          }
          if (j + 1 < buyBidsA.length && Vimp === Vexp_c) {
            pc1 = Math.max(sellBidsA[i - 1].price, buyBidsA[j + 1].price);
          }
          Veq1_coup = VeqA + v_vente_plus;
          Veq2_coup = VeqB + v_achat_plus;
          couplage = true;
        } else {
          if (
            k === sellBidsB.length - 1 || // modif 5
            (sellBidsB[k] &&
              sellBidsB[k + 1] &&
              sellBidsB[k].price < sellBidsB[k + 1].price)
          ) {
            pc2 = sellBidsB[k]?.price;
            Vimp_c = Vimp;
          }
          sellBidsB[k]
            ? (Vimp = Vimp + Math.min(cres_i, sellBidsB[k].retainedVolume))
            : null;
          sellBidsB[k]
            ? (sellBidsB[k].couplageVolume = Math.max(
                sellBidsB[k].retainedVolume - cres_i,
                0,
              ))
            : null;
          cres_i = Cint - Vimp;
          if (cres_i > 0) {
            k = k - 1;
            if (
              k === -1 || // modif 6
              (l < buyBidsB.length &&
                sellBidsB[k] &&
                buyBidsB[l] &&
                sellBidsB[k].price <= buyBidsB[l].price)
            ) {
              imp_achat_suiv = true;
            }
          }
        }
      }
      if (Vexp <= Vimp) {
        exp_suiv = true;
      }
    }
    //bloc crée pour la modif 10
    else if (!exp_suiv && l === buyBidsB.length && k == -1) {
      // modif 10
      if (imp_achat_prec) {
        v_achat_plus = v_achat_plus + Vimp - Vimp_c;
        Vech = Vimp;
        Vimp_res = 0;
        Vexp_res = Vech - Vexp_c;
      }
      if (exp_vente_prec) {
        v_vente_plus = v_vente_plus + Vexp_res;
        if (cres_e > 0) i = i - 1;
      } else if (cres_e > 0 && exp_vente_prec == false) {
        j = j + 1;
      }
      if ((Vimp = Vexp_c)) {
        pc1 = Math.max(sellBidsA[i - 1].price, buyBidsA[j + 1].price);
      }
      Veq1_coup = VeqA + v_vente_plus;
      Veq2_coup = VeqB + v_achat_plus;
      couplage = true;
    } // fin bloc crée pour la modif 10
    else {
      // ici, cela équivaut à "if cres_e == 0 and cres_i == 0"
      Vech = Cint;

      Vexp_res = Cint - Vexp_c;
      Vimp_res = Cint - Vimp_c;
      if (exp_vente_prec) {
        v_vente_plus = v_vente_plus + Vexp_res;
      }
      if (imp_achat_prec) {
        v_achat_plus = v_achat_plus + Vimp_res;
      }
      congestion = true; // utilisé plus tard pour départage
      couplage = true; // sortie de la boucle
    }
  }

  console.log('les index fin boucle : ', i, j, k, l);

  let i_coup,
    j_coup,
    k_coup,
    l_coup = 0;
  let i_cong,
    j_cong,
    k_cong,
    l_cong = 0;

  let price_echA = 0;
  let price_echB = 0;

  /**debut rajout**/
  if (!congestion || pc1 === pc2) {
    i_coup = Math.max(
      ...sellBidsA.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    j_coup = Math.max(
      ...buyBidsA.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    k_coup = Math.max(
      ...sellBidsB.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    l_coup = Math.max(
      ...buyBidsB.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );

    if (j_coup == -1 && k_coup >= 0)
      prix_eq_coupl =
        (Math.max(sellBidsA[i_coup]?.price, sellBidsB[k_coup]?.price) +
          buyBidsB[l_coup]?.price) /
        2;
    else if (k_coup == -1 && j_coup >= 0)
      prix_eq_coupl =
        (sellBidsA[i_coup]?.price +
          Math.min(buyBidsA[j_coup]?.price, buyBidsB[l_coup]?.price)) /
        2;
    else if (k_coup == -1 && j_coup == -1)
      prix_eq_coupl = (sellBidsA[i_coup]?.price + buyBidsB[l_coup]?.price) / 2;
    else
      prix_eq_coupl =
        (Math.max(sellBidsA[i_coup]?.price, sellBidsB[k_coup]?.price) +
          Math.min(buyBidsA[j_coup]?.price, buyBidsB[l_coup]?.price)) /
        2;
    console.log(
      'i_coup, j_coup, k_coup, l_coup',
      i_coup,
      j_coup,
      k_coup,
      l_coup,
    );
    console.log('new prix_eq_coupl ', prix_eq_coupl, 'pour CINT ', Cint);
  }

  console.log('congestion', congestion);
  if (congestion) {
    // capa interco tres faible
    i_cong = Math.max(
      ...sellBidsA.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    j_cong = Math.max(
      ...buyBidsA.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    k_cong = Math.max(
      ...sellBidsB.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );
    l_cong = Math.max(
      ...buyBidsB.map((bid, idx) => (bid.couplageVolume > 0 ? idx : -1)),
    );

    if (j_cong == -1) price_echA = sellBidsA[i_cong]?.price;
    else price_echA = (sellBidsA[i_cong]?.price + buyBidsA[j_cong]?.price) / 2;

    if (k_cong == -1) price_echB = buyBidsB[l_cong]?.price;
    else price_echB = (sellBidsB[k_cong]?.price + buyBidsB[l_cong]?.price) / 2;

    console.log(
      'sellBidsA[i_cong]?.price, buyBidsA[j_cong]?.price',
      sellBidsA[i_cong]?.price,
      buyBidsA[j_cong]?.price,
    );
    console.log(
      'sellBidsB[k_cong]?.price, buyBidsB[l_cong]?.price',
      sellBidsB[k_cong]?.price,
      buyBidsB[l_cong]?.price,
    );

    console.log(
      'i_cong, j_cong, k_cong, l_cong',
      i_cong,
      j_cong,
      k_cong,
      l_cong,
    );

    console.log('new price_echA', price_echA, 'pour CINT ', Cint);
    console.log('new price_echB', price_echB, 'pour CINT ', Cint);

    //return le prix de notre marche
  }

  /**fin rajout**/

  if (Vexp_res > 0) {
    if (exp_vente_prec) {
      sellBidsA = departage_c(sellBidsA, pc1, Vexp_res);
    } else {
      buyBidsA = departage_c(buyBidsA, pc1, -Vexp_res);
    }
  }

  if (Vimp_res > 0) {
    if (imp_achat_prec) {
      buyBidsB = departage_c(buyBidsB, pc2, Vimp_res);
    } else {
      sellBidsB = departage_c(sellBidsB, pc2, -Vimp_res);
    }
  }

  const sellBidsA_updated: SpotJ_1BidData[] = updateStatus(
    sellBidsA,
    i_departage - 1,
  );
  const buyBidsA_updated: SpotJ_1BidData[] = updateStatus(
    buyBidsA,
    j_departage - 1,
  );

  const sellBidsB_updated: SpotJ_1BidData[] = updateStatus(
    sellBidsB,
    k_departage - 1,
  );
  const buyBidsB_updated: SpotJ_1BidData[] = updateStatus(
    buyBidsB,
    l_departage - 1,
  );

  return {
    bids: istheExportMarket
      ? sellBidsA_updated.concat(buyBidsA_updated)
      : sellBidsB_updated.concat(buyBidsB_updated), //l'utilisateur s'interesse uniquement aux offres de son marché
    prixEqCouple: prix_eq_coupl,
    volumeEchange: Vech,
    vVentePlus: v_vente_plus,
    vAchatPlus: v_achat_plus,
    pc1: pc1,
    pc2: pc2,
  };
}

function departage_c(
  bids: SpotJ_1BidData[],
  pc: number,
  volume: number,
): SpotJ_1BidData[] {
  let m = -1; // Initialize m to an invalid value

  let vol_init = bids.reduce((sum, bid) => {
    if (bid.price === pc) {
      return sum + bid.retainedVolume;
    }
    return sum;
  }, 0);

  let vol_tot = bids.reduce((sum, bid) => {
    if (bid.price === pc) {
      return sum + bid.volume;
    }
    return sum;
  }, 0);

  let vol_departage = vol_init + volume;

  // Mise à jour de vol_couplage

  for (let i = 0; i < bids.length; i++) {
    if (bids[i].price === pc) {
      bids[i].couplageVolume = Math.round(
        (bids[i].volume / vol_tot) * vol_departage,
      );
      //on peut eventuellement mettre le volumeRetenu = couplageVolume si on a pas besoin de l'info apres spotj1
    }
  }
  return bids;
}

function updateStatus(bids: SpotJ_1BidData[], index): SpotJ_1BidData[] {
  for (let i = 0; i < bids.length; i++) {
    // Mise à jour des statuts
    if (bids[i].couplageVolume === 0) {
      bids[i].status = 'refused';
    } else if (
      bids[i].couplageVolume < bids[i].volume &&
      bids[i].couplageVolume > 0
    ) {
      bids[i].status = 'partial';
      //bids[i].couplageVolume = bids[i].volume;
    } else if (bids[i].couplageVolume === bids[i].volume) {
      bids[i].status = 'accepted';
    }
  }
  return bids;
}

function roundAt10(nombre: number): number {
  const reste = nombre % 10; // Trouver le reste de la division par 10

  if (nombre % 10 >= 5) {
    return nombre + (10 - reste); // Arrondir à 10 si le reste est supérieur ou égal à 5
  } else {
    return nombre - reste; // Arrondir à 0 sinon
  }
}
