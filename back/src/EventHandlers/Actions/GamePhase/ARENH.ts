import { Socket } from "socket.io";
import { v4 as uuidv4 } from "uuid";
import {
  getGameMasterActorId,
  getUserIdFromActorId,
  StateStore,
} from "../../../DataStore/GameStore";
import { ArenhBidData } from "../../../../../common/Types/ServerGameState";
import { dictionaySocketUserId } from "../../../stores";
const Logger = console;

export const onArenhBid =
  (socket: Socket) => (gameId, actorId, data, ackCallBack) => {
    Logger.log(
      `[game/phase_otc/bid_upsert] data_received1: ${JSON.stringify(data)}`
    );

    //On récupère la limite pour cet acteur
    const actorArenhData = StateStore.games[
      gameId
    ].phasesState.arenh.actorsArenhVolumesLimit.find(
      (e) => e.actorId === actorId
    );

    if (data.bid_volume && data.bid_volume > actorArenhData.volumeMaxArenh) {
      ackCallBack({
        status: "failure",
        error: `Le volume ne doit pas dépasser ${actorArenhData.volumeMaxArenh}`,
      });
      return;
    }

    let bidData: ArenhBidData;
    if (data.id) {
      // Recherche de l'offre à mettre à jour par son id
      bidData = StateStore.games[gameId].phasesState.arenh.bids.find(
        (bid) => bid.id === data.id
      );
      if (!bidData) {
        ackCallBack({ status: "failure", error: "bid not found." });
        return;
      }

      // TODO: ajouter la logique de vérification d'autorisation de l'acteur
      if (data.status) bidData.status = data.status;
      if (data.bid_type) bidData.type = data.bid_type;
      if (data.bid_volume) bidData.volume = data.bid_volume;
      if (data.bid_price) bidData.price = data.bid_price;
    } else {
      // Vérification si l'acteur possède déjà une offre
      const existingBid = StateStore.games[gameId].phasesState.arenh.bids.find(
        (bid) => bid.sender === actorId
      );
      if (existingBid) {
        // Modification de l'offre existante plutôt que de créer une nouvelle
        if (data.bid_volume) existingBid.volume = data.bid_volume;

        bidData = existingBid;
      } else {
        // Création d'une nouvelle offre si aucune n'existe pour cet acteur
        bidData = {
          id: uuidv4(),
          creationDate: new Date().toISOString(),
          type: data.bid_type,
          sender: actorId,
          target: data.bid_target,
          volume: data.bid_volume,
          price: data.bid_price,
          status: "pending",
        };
        StateStore.games[gameId].phasesState.arenh.bids.push(bidData);
      }
    }

    const bids = StateStore.games[gameId].phasesState.arenh.bids;

    // Envoi de la mise à jour aux sockets des utilisateurs concernés
    const sourceUserId = getUserIdFromActorId(StateStore)(
      gameId,
      bidData.sender
    );
    const sourceUserSocket = dictionaySocketUserId.get(sourceUserId);

    const targetUserId = getUserIdFromActorId(StateStore)(
      gameId,
      bidData.target
    );
    const targetUserSocket = dictionaySocketUserId.get(targetUserId);

    const bidFilterByActorId = (actorId) => (bid) =>
      bid.sender === actorId || bid.target === actorId;
    const sourceUserBids = bids.filter(bidFilterByActorId(bidData.sender));
    const targetUserBids = bids.filter(bidFilterByActorId(bidData.target));
    if (targetUserSocket)
      targetUserSocket.emit("game/phase_arenh/bids/updated", {
        gameId,
        bids: targetUserBids,
      });
    if (sourceUserSocket)
      sourceUserSocket.emit("game/phase_arenh/bids/updated", {
        gameId,
        bids: sourceUserBids,
      });

    const gmActorId = getGameMasterActorId(StateStore)(gameId);
    const gmUserId = getUserIdFromActorId(StateStore)(gameId, gmActorId);
    const gmUserSocket = dictionaySocketUserId.get(gmUserId);
    if (gmUserSocket) {
      const bidsAccepted = sourceUserBids
        .concat(targetUserBids)
        .map((bid) => ({ ...bid, status: "accepted" }));
      gmUserSocket.emit("game/phase_arenh/bids/updated", {
        gameId,
        bids: bidsAccepted,
      });
    }

    ackCallBack({ status: "success", bidInfo: bidData });
    return;
  };
