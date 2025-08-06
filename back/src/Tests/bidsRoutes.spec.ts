import { GameServer, createGameServer } from '../GameServer';
import { io } from 'socket.io-client';
import { log } from 'console';
import {
  GameCreationResponse,
  JoinGameResponse,
  OTCBidDeleteResponse,
  OTCBidUpsertResponse,
} from '../../../common/Types/ServerAPIReponses';
import { GameStateData } from '../../../common/Types/ServerGameState';

const address = '127.0.0.1';
const port = 5009;

// Do not hardcode server port and address, square brackets are used for IPv6
const ioServerAddress = `http://${address}:${port}`;

let socket;
let socketEDF;
let socketCNR;
let ioServer: GameServer;

beforeAll((done) => {
  ioServer = createGameServer(port);
  done();
});

/**
 *  Cleanup WS & HTTP servers
 */

afterAll((done) => {
  ioServer.close();
  done();
});

/**
 * Run before each test
 */
beforeEach((done) => {
  // ioServer = createGameServer(port);
  const connectClient = (socket: any) =>
    new Promise<void>((resolve, reject) => {
      if (!socket || !socket.connected) {
        socket = io(ioServerAddress, { path: '/api' });
        socket.on('connect', () => {
          resolve(socket);
        });
      } else {
        resolve(socket);
      }
    });

  Promise.all([
    connectClient(socket).then((res) => {
      socket = res;
      return res;
    }),
    connectClient(socketEDF).then((res) => {
      socketEDF = res;
      return res;
    }),
    connectClient(socketCNR).then((res) => {
      socketCNR = res;
      return res;
    }),
  ]).then(() => {
    done();
  });
});

/**
 * Run after each test
 */
afterEach((done) => {
  const resetServerAndCloseClient = (socket: any) =>
    new Promise<void>((resolve, reject) => {
      if (!socket.connected) {
        resolve(socket);
        return;
      }
      socket.emit('server/reset', (response: unknown) => {
        // Cleanup
        if (socket.connected) {
          socket.disconnect();
        }
        resolve(socket);
      });
    });

  Promise.all([
    resetServerAndCloseClient(socket).then((res) => {
      socket = res;
      return res;
    }),
    resetServerAndCloseClient(socketEDF).then((res) => {
      socketEDF = res;
      return res;
    }),
    resetServerAndCloseClient(socketCNR).then((res) => {
      socketCNR = res;
      return res;
    }),
  ]).then(() => {
    done();
  });
});

describe('add otc bids and delete otc bids', () => {
  const bid1 = {
    bid_type: 'sell',
    bid_target: '3',
    bid_volume: 120,
    bid_price: 12,
  };
  const bid2 = {
    bid_type: 'sell',
    bid_target: '2',
    bid_volume: 100,
    bid_price: 1,
  };

  const actorRTE = 1;
  const actorEDF = 2;
  const actorCNR = 3;

  const validScenarioId = 20345;
  const gameName = 'test game 2';

  test('add otc bid', async () => {
    const creationGame = await new Promise<any>((resolve, reject) => {
      socket.emit(
        'game/create',
        validScenarioId,
        gameName,
        (responseCreation: GameCreationResponse) => {
          const responseStatus = (responseCreation as any)?.status;
          const gameIdCreated = (responseCreation as any)?.gameInfo?.gameId;
          resolve({ responseStatus, gameIdCreated });
        },
      );
    });

    const userIdRTE = await new Promise((resolve, reject) => {
      socket.emit(
        'game/init',
        { userIdRTE: undefined }, //undefined to create a new user
        (response: unknown) => {
          if (!response) {
            reject('RTE Game Init: empty response');
            return;
          }
          resolve((response as any).userId);
        },
      );
    });

    await new Promise<void>((resolve, reject) => {
      socket.emit(
        'game/join',
        creationGame.gameIdCreated,
        userIdRTE,
        actorRTE, //undefined to create a new user
        (response: JoinGameResponse) => {
          if (!response) {
            reject('RTE Game join: empty response');
            return;
          }
          expect(response?.status).toBe('success');
          resolve();
        },
      );
    });
    const userIdEDF = await new Promise((resolve, reject) => {
      socketEDF.emit(
        'game/init',
        { userIdEDF: undefined }, //undefined to create a new user
        (response: unknown) => {
          if (!response) {
            reject('EDF Game Init: empty response');
            return;
          }
          resolve((response as any).userId);
        },
      );
    });

    await new Promise<void>((resolve, reject) => {
      socketEDF.emit(
        'game/join',
        creationGame.gameIdCreated,
        userIdEDF,
        actorEDF,
        (response: JoinGameResponse) => {
          if (!response) {
            reject('EDF Game join: empty response');
            return;
          }
          expect(response?.status).toBe('success');
          resolve();
        },
      );
    });

    const userIdCNR = await new Promise((resolve, reject) => {
      socketCNR.emit(
        'game/init',
        { userIdCNR: undefined }, //undefined to create a new user
        (response: unknown) => {
          if (!response) {
            reject('CNR Game Init: empty response');
            return;
          }
          resolve((response as any).userId);
        },
      );
    });

    await new Promise<void>((resolve, reject) => {
      socketCNR.emit(
        'game/join',
        creationGame.gameIdCreated,
        userIdCNR,
        actorCNR, //undefined to create a new user
        (response: JoinGameResponse) => {
          if (!response) {
            reject('CNR Game join: empty response');
            return;
          }
          expect(response?.status).toBe('success');
          resolve();
        },
      );
    });

    await new Promise<void>((resolve, reject) => {
      socket.emit('game/list', (response: GameStateData[]) => {
        //log("response:: ", (response as any))
        resolve();
      });
    });

    log('userIdEDF : ', userIdEDF);
    log('userIdCNR : ', userIdCNR);
    log('userIdRTE : ', userIdRTE);

    const addBidsResponse1 = await new Promise<OTCBidUpsertResponse>(
      (resolve, reject) => {
        socketEDF.emit(
          'game/phase_otc/bid_upsert',
          creationGame.gameIdCreated,
          actorEDF,
          bid1,
          //bidsFromEDFtoCNR[0],
          (response: OTCBidUpsertResponse) => {
            resolve(response);
          },
        );
      },
    );

    const addBidsResponse2 = await new Promise<OTCBidUpsertResponse>(
      (resolve, reject) => {
        socketCNR.emit(
          'game/phase_otc/bid_upsert',
          creationGame.gameIdCreated,
          actorCNR,
          bid2,
          //bidsFromEDFtoCNR2[0],
          (response: OTCBidUpsertResponse) => {
            resolve(response);
          },
        );
      },
    );

    const game = await new Promise<GameStateData[]>((resolve, reject) => {
      socket.emit('game/list', (response: GameStateData[]) => {
        resolve(response);
      });
    });

    log('bids', game[0].phasesState.otc);
    /****/
    expect(game[0].phasesState.otc?.bids.length).toEqual(2);
    expect(game[0].phasesState.otc?.bids[0].type).toEqual(bid1.bid_type);
    expect(game[0].phasesState.otc?.bids[0].sender).toEqual(actorEDF);
    expect(game[0].phasesState.otc?.bids[0].target).toEqual(bid1.bid_target);
    expect(game[0].phasesState.otc?.bids[0].volume).toEqual(bid1.bid_volume);
    expect(game[0].phasesState.otc?.bids[0].price).toEqual(bid1.bid_price);
    expect(game[0].phasesState.otc?.bids[0].status).toBe('pending');

    expect(game[0].phasesState.otc?.bids[1].type).toEqual(bid2.bid_type);
    expect(game[0].phasesState.otc?.bids[1].sender).toEqual(actorCNR);
    expect(game[0].phasesState.otc?.bids[1].target).toEqual(bid2.bid_target);
    expect(game[0].phasesState.otc?.bids[1].volume).toEqual(bid2.bid_volume);
    expect(game[0].phasesState.otc?.bids[1].price).toEqual(bid2.bid_price);
    expect(game[0].phasesState.otc?.bids[1].status).toBe('pending');
    /****/

    // log("creationGame : ", creationGame)
    // log("addBidsResponse1 : ", addBidsResponse1)
    // log("addBidsResponse2 : ", addBidsResponse2)

    //log("returndata : ", returndata)
    log('list bids of game: ', game[0].phasesState.otc?.bids);
    //log("game: ", game[0])

    const listBidsAfterDelete = await new Promise<OTCBidDeleteResponse>(
      (resolve, reject) => {
        const bidIdToDelete = game[0].phasesState.otc?.bids[0]?.id;
        socketEDF.emit(
          'game/phase_otc/bid_delete',
          creationGame.gameIdCreated,
          bidIdToDelete,
          (response: OTCBidDeleteResponse) => {
            if (!response) {
              reject('Delete OTC Bid: empty response');
              return;
            }
            resolve(response);
          },
        );
      },
    );

    //expect(listBidsAfterDelete.status).toBe('success');

    const gameAfterDelete = await new Promise<GameStateData[]>(
      (resolve, reject) => {
        socket.emit('game/list', (response: GameStateData[]) => {
          resolve(response);
        });
      },
    );

    /****/
    expect(gameAfterDelete[0].phasesState.otc?.bids.length).toEqual(1);
    expect(gameAfterDelete[0].phasesState.otc?.bids[0].id).toEqual(
      game[0].phasesState.otc?.bids[1].id,
    );
    /****/
  });
});
