import i18next from 'i18next';
import {
  OTCBidDeleteResponse,
  OTCBidUpsertResponse,
  IjUpsertBidRespose,
  IjBidDeleteRespose,
  ARENHBidUpsertResponse,
  SPOTJ_1BidUpsertResponse,
  SPOTJ_1BidDeleteRespose,
  RPCreateBidResponse,
  RPBidDeleteRespose,
  MaProductionUpdateResponse,
  UpdateProductionResponse,
  EnrUpdateResponse,
  GameCreationResponse,
  StartGameResponse,
  ScenariosListResponse,
} from './Types/ServerAPIReponses';
import {} from './Types/ServerAPIReponses';
import { BidChatMessage, GameStateData } from './Types/ServerGameState';

const listGamesResponseHandler = (gamesList: unknown) => {
  if (!(gamesList && Array.isArray(gamesList))) return;

  // const actorGamePairList = (gamesList as any[]).map(extractGameActorInfo)
  // const actorsByGame = Object.fromEntries(actorGamePairList);

  const games = Object.fromEntries(
    gamesList.map((game) => [game.gameId, game]),
  );
  const newState = { games };

  return newState;
};

export const ServerAPI = (socket: any) => ({
  initGameServer: async (inputUserId: string | null | undefined) => {
    console.debug(
      'ServerClientAPI' +
        `User game/init message sent, prexisting: ${inputUserId}.`,
    );

    const userId = await new Promise((resolve, reject) => {
      socket.emit('game/init', { userId: inputUserId }, (response: unknown) => {
        if (!response) {
          reject('Game Init: empty response');
          return;
        }
        console.debug('ServerClientAPI response game/init ', response);
        const { userId } = response as any;
        sessionStorage.setItem('userId', userId);
        console.debug(
          `User game/init message received, prexisting: ${inputUserId} assigned userID: ${userId}`,
        );

        console.debug('ServerClientAPI' + `response userID: ${userId}`);

        resolve(userId);
      });
    });

    // socket.emit('game/list');
    return userId;
  },
  listGames: async () => {
    const gamesList = await new Promise((resolve, reject) => {
      socket.emit('game/list', (response: GameStateData[]) => {
        if (!(response && Array.isArray(response))) {
          reject(i18next.t('errors.listGames.empty'));
          return;
        }
        const newState = listGamesResponseHandler(response);
        if (!newState) {
          reject(i18next.t('errors.listGames.default'));
          return;
        }
        console.debug('ServerClientAPI response game/list ', newState);
        resolve(newState && newState.games);
      });
    });

    return gamesList;
  },
  getGame: async (gameId: string) => {
    const targetGame = await new Promise((resolve, reject) => {
      socket.emit('game/get', gameId, '', (response: GameStateData) => {
        if (!response) {
          reject('Game Get: empty response');
          return;
        }
        console.debug('ServerClientAPI response game/get ', response);
        resolve(response);
      });
    });

    return targetGame;
  },
  createGame: async (
    name: string,
    scenario: string,
    interconnection: boolean,
  ) => {
    const newGame = await new Promise((resolve, reject) => {
      socket.emit(
        'game/create',
        scenario,
        name,
        interconnection,
        (response: GameCreationResponse) => {
          const responseStatus = response.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/get ',
              response?.gameInfo,
            );
            resolve(response?.gameInfo);
          } else reject(response?.error);
        },
      );
    });

    // no need the listGames will update state anyway.
    // set((state: GlobalAppState) => ({gamesList: [...state.gamesList, newGame]}))
  },
  startGame: async (gameId: string) => {
    const response = await new Promise((resolve, reject) => {
      socket.emit('game/admin/start', gameId, (response: StartGameResponse) => {
        if (!response) {
          reject('Game Admin Start: empty response');
          return;
        }

        console.debug('ServerClientAPI response game/admin/start ', response);
        resolve(response);
      });
    });

    return response;
  },
  // addBot: async (gameId: string) => {
  //   const response = await new Promise((resolve, reject) => {
  //     socket.emit('game/admin/bot_join', gameId, (response: unknown) => {
  //       if (!response) {
  //         reject('Game Admin Add Bot: empty response');
  //         return;
  //       }

  //       resolve(response);
  //     });
  //   });

  //   return response;
  // },
  listScenarios: async () => {
    return await new Promise((resolve, reject) => {
      socket.emit('game/scenario/list', (response: ScenariosListResponse) => {
        const scenarios: Record<string, any> = (response as any).scenarios;
        console.debug('recevied scenario list', scenarios);
        console.debug(
          'ServerClientAPI response game/scenario/list ',
          scenarios,
          'type: Record<string, any>',
        );
        resolve(scenarios);
      });
    });
  },
  upsertBidOTC: async (gameId: string, actorId: string, data: any) => {
    const otcBid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_otc/bid_upsert',
        gameId,
        actorId,
        data,
        (response: OTCBidUpsertResponse) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/scenario/list ',
              response?.bidInfo,
              'type: OTCBidUpsertResponse',
            );
            resolve(response?.bidInfo);
          } else reject(response?.error);
        },
      );
    });

    return otcBid;
  },
  deleteBidOTC: async (gameId: string, bidId: string) => {
    const otcBid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_otc/bid_delete',
        gameId,
        bidId,
        (response: OTCBidDeleteResponse) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_otc/bid_delete ',
              response?.status,
            );
            resolve(response?.status);
          } else reject(response?.error);
        },
      );
    });

    return otcBid;
  },
  // src/Store/ChatActions.ts
  upsertBidIJ: async (gameId: string, actorId: string, data: any) => {
    const response = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_ij/bid_upsert',
        gameId,
        actorId,
        data,
        (response: IjUpsertBidRespose) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_otc/bid_delete ',
              response,
              'type: IjUpsertBidRespose',
            );
            resolve(response);
          } else reject(response?.error);
        },
      );
    });

    return response;
  },
  deleteBidIJ: async (gameId: string, bidId: string) => {
    const response = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_ij/bid_delete',
        gameId,
        bidId,
        (response: IjBidDeleteRespose) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_ij/bid_delete ',
              response,
            );
            resolve(response);
          } else reject(response?.error);
        },
      );
    });

    return response;
  },
  bidARENH: async (gameId: string, actorId: string, data: any) => {
    const bid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_arenh/bid',
        gameId,
        actorId,
        data,
        (response: ARENHBidUpsertResponse) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_arenh/bid ',
              response?.bidInfo,
              'type: GenericBidData',
            );
            resolve(response?.bidInfo);
          } else reject(response?.error);
        },
      );
    });

    return bid;
  },
  upsertBidSPOTJ_1: async (gameId: string, actorId: string, data: any) => {
    const spotBid = await new Promise((resolve, reject) => {
      console.debug(
        'ServerClientAPI Entree game/phase_spot_j_1/bid_upsert : ',
        data,
      );
      socket.emit(
        'game/phase_spot_j_1/bid_upsert',
        gameId,
        actorId,
        data,
        (response: SPOTJ_1BidUpsertResponse) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_spot_j_1/bid_upsert ',
              response,
              'type: SPOTJ_1BidUpsertResponse',
            );
            resolve(response?.bidInfo);
          } else reject(response?.error);
        },
      );
    });

    return spotBid;
  },

  // TODO: check the return value - NO BID INFO
  deleteBidSPOTJ_1: async (gameId: string, bidId: string) => {
    const spotBid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_spot_j_1/bid_delete',
        gameId,
        bidId,
        (response: SPOTJ_1BidDeleteRespose) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_spot_j_1/bid_delete ',
              (response as any)?.bidInfo,
            );
            resolve((response as any)?.bidInfo);
          } else reject((response as any)?.error);
        },
      );
    });

    return spotBid;
  },
  createBidRp: async (gameId: string, actorId: string, data: any) => {
    console.debug(
      'ServerClientAPI Entree game/phase_spot_j_1/bid_upsert : ',
      data,
    );

    const bid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_rp/bid_create',
        gameId,
        actorId,
        data,
        (response: RPCreateBidResponse) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_rp/bid_create ',
              response?.bidInfo,
            );
            resolve(response?.bidInfo);
          } else reject(response?.error);
        },
      );
    });

    return bid;
  },

  // TODO: check the return value - NO BID INFO
  deleteBidRp: async (gameId: string, bidId: string) => {
    const bid = await new Promise((resolve, reject) => {
      socket.emit(
        'game/phase_rp/bid_delete',
        gameId,
        bidId,
        (response: RPBidDeleteRespose) => {
          const responseStatus = response?.status;

          if (responseStatus === 'success') {
            console.debug(
              'ServerClientAPI response game/phase_rp/bid_delete ',
              response,
            );
            resolve(response);
          } else reject((response as any)?.error);
        },
      );
    });

    return bid;
  },
  updateProduction: async (gameId: string, actorId: string, data: any) => {
    const productionUnitsState = await new Promise((resolve, reject) => {
      const responseCallback = (response: UpdateProductionResponse) => {
        const responseStatus = response?.status;

        if (responseStatus === 'success') {
          resolve(response?.productionUnitsState);
        } else reject(response?.error);
      };

      socket.emit(
        'game/production/update',
        gameId,
        actorId,
        data,
        responseCallback,
      );
    });
    console.debug(
      'ServerClientAPI response updateProduction ',
      productionUnitsState,
    );
    return productionUnitsState;
  },
  updateMaProduction: async (gameId: string, actorId: string, data: any) => {
    console.debug('ServerClientAPI Entree updateMaProduction : ', data);

    const productionUnitsState = await new Promise((resolve, reject) => {
      const responseCallback = (response: MaProductionUpdateResponse) => {
        const responseStatus = response?.status;

        if (responseStatus === 'success') resolve(response);
        else reject(response?.error);
      };

      socket.emit(
        'game/phase_ma/update',
        gameId,
        actorId,
        data,
        responseCallback,
      );
    });
    console.debug(
      'ServerClientAPI response updateProduction ',
      productionUnitsState,
    );

    return productionUnitsState;
  },
  updateEnr: async (
    gameId: string,
    actorId: string,
    unitId: string,
    started: boolean,
  ) => {
    const response = await new Promise((resolve, reject) => {
      const responseCallback = (response: EnrUpdateResponse) => {
        const responseStatus = response?.status;

        if (responseStatus === 'success') {
          resolve(response);
        } else reject(response?.error);
      };

      socket.emit(
        'game/phase_enr/update',
        gameId,
        actorId,
        unitId,
        started,
        responseCallback,
      );
    });

    console.debug('ServerClientAPI response game/phase_enr/update ', response);

    return response;
  },
  pauseTimer: async (gameId: string) => {
    socket.emit('game/admin/timer_pause', gameId);
  },
  startTimer: async (gameId: string) => {
    socket.emit('game/admin/timer_start', gameId);
  },
  pauseGame: async (gameId: string) => {
    socket.emit('game/admin/game_pause', gameId);
  },
  unpauseGame: async (gameId: string) => {
    socket.emit('game/admin/game_unpause', gameId);
  },
});
