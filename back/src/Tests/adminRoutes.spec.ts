import { GameServer, createGameServer } from '../GameServer';
import { io } from 'socket.io-client';
import { log } from 'console';
import { StateStore } from 'src/DataStore/GameStore';
import { StartGameResponse } from '../../../common/Types/ServerAPIReponses';
import { setPhaseStatus } from './utils';
import { GameStateData } from '../../../common/Types/ServerGameState';

const address = '127.0.0.1';
const port = 5009;

// Do not hardcode server port and address, square brackets are used for IPv6
const ioServerAddress = `http://${address}:${port}`;
let ioServer: GameServer;

type DependencyContainer = any;
type GameTestingConfig = typeof gameConfig;

const gameConfig = {
  selectedActors: {
    RTE: { id: 1, socket: null },
    EDF: { id: 2, socket: null },
    CNR: { id: 3, socket: null },
  },
  scenarioId: 20345,
  gameName: 'test game 2',
  // gameId: undefined
};

const connectClient = (socket: any) =>
  new Promise((resolve, reject) => {
    if (!socket || !socket.connected) {
      socket = io(ioServerAddress, { path: '/api' });
      socket.on('connect', () => {
        resolve(socket);
      });
    } else {
      resolve(socket);
    }
  });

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

const CreateGame = (socket: any) => async (gameConfig: GameTestingConfig) => {
  return await new Promise<any>((resolve, reject) => {
    socket.emit(
      'game/create',
      gameConfig.scenarioId,
      gameConfig.gameName,
      (responseCreation: unknown) => {
        const responseStatus = (responseCreation as any)?.status;
        const gameIdCreated = (responseCreation as any)?.gameInfo?.gameId;
        const scenarioId = (responseCreation as any)?.gameInfo?.scenario;
        resolve({ responseStatus, gameIdCreated, scenarioId });
      },
    );
  });
};

beforeAll((done) => {
  ioServer = createGameServer(port);
  done();
});

// Cleanup WS & HTTP servers
afterAll((done) => {
  ioServer.close();
  done();
});

// Run before each test
beforeEach((done) => {
  const fn = async (obj) =>
    connectClient(obj.socket).then((res) => {
      obj.socket = res;
      return res;
    });
  const sockets = Object.values(gameConfig.selectedActors).map(fn);
  Promise.all(sockets).then(() => {
    done();
  });
});

// Run after each test
afterEach((done) => {
  const fn = async (obj) =>
    resetServerAndCloseClient(obj.socket).then((res) => {
      obj.socket = res;
      return res;
    });
  const sockets = Object.values(gameConfig.selectedActors).map(fn);
  Promise.all(sockets).then(() => {
    done();
  });
});

describe('Authz on Game Master routes.', () => {
  jest.setTimeout(10000);
  async function setup() {
    const creationGame = await CreateGame(gameConfig.selectedActors.RTE.socket)(
      gameConfig,
    );
    const gameId = creationGame.gameIdCreated;
    log('le id du game :', gameId);

    // make all actors join
    for (const [actorName, { id: actorId, socket }] of Object.entries(
      gameConfig.selectedActors,
    )) {
      // the await is optional, as long a for await for all of them at the end.
      const userId = await initConnectionServerAndJoinGame(socket)(
        gameId,
        actorId,
      );
      log(actorName, userId);
    }
    return creationGame;
  }

  test("players selecting an actor that doesn't have the role of GM can't start a game.", async () => {
    const creationGame = await setup();
    const socketEDF = gameConfig.selectedActors.EDF.socket;

    const EDFTryingStartGame = await new Promise<void>((resolve, reject) => {
      socketEDF.emit(
        'game/admin/start',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('game admin start: empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });

    //EDF is not allowed to do this action
    expect(EDFTryingStartGame).toBe('failure');
  });

  test('player selecting GM actor (RTE) can start the game.', async () => {
    const creationGame = await setup();
    const socket = gameConfig.selectedActors.RTE.socket;

    const RTETryingStartGame = await new Promise<any>((resolve, reject) => {
      socket.emit(
        'game/admin/start',
        creationGame.gameIdCreated,
        (response: StartGameResponse) => {
          if (!response) {
            reject('game admin start: empty response');
            return;
          }
          resolve(response?.status);
        },
      );
    });

    //RTE is allowed to do this action
    expect(RTETryingStartGame).toBe('success');
  });

  test("player selecting non GM actor can't pause a game.", async () => {
    const creationGame = await setup();
    const socketEDF = gameConfig.selectedActors.EDF.socket;

    const edfTimerPauseStatus = await new Promise<void>((resolve, reject) => {
      socketEDF.emit(
        'game/admin/timer_pause',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('time_pause route: empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });

    //EDF is not allowed to pause the game
    expect(edfTimerPauseStatus).toBe('failure');
  });

  test("player selecting non GM actor can't un-pause a paused game.", async () => {
    const creationGame = await setup();
    const socketEDF = gameConfig.selectedActors.EDF.socket;

    const edfTimerPauseStatus = await new Promise<void>((resolve, reject) => {
      socketEDF.emit(
        'game/admin/timer_pause',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('time_pause route: empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });

    //EDF is not allowed to pause the game
    expect(edfTimerPauseStatus).toBe('failure');

    const edfTimerStartStatus = await new Promise<void>((resolve, reject) => {
      socketEDF.emit(
        'game/admin/timer_start',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('timer_start route: empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });
    log('edfTimerStartStatus: ', edfTimerStartStatus);
    //EDF is not allowed to pause the game
    expect(edfTimerStartStatus).toBe('failure');
  });

  test('player selecting GM actor (RTE) can pause a game.', async () => {
    const creationGame = await setup();
    const socket = gameConfig.selectedActors.RTE.socket;

    const rteTimerPauseStatus = await new Promise<void>((resolve, reject) => {
      socket.emit(
        'game/admin/timer_pause',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('time_pause route: empty response');
            return;
          }
          resolve(response?.status);
        },
      );
    });

    //RTE is allowed to pause the game
    expect(rteTimerPauseStatus).toBe('success');
  });

  test('player selecting GM actor RTE can un-pause a paused game.', async () => {
    const creationGame = await setup();
    const socket = gameConfig.selectedActors.RTE.socket;

    // const statusPhase = 'active';
    // const phaseId = 'begin';
    // const changeStatusPhase = await setPhaseStatus(socket)(
    //   creationGame.gameIdCreated,
    //   phaseId,
    //   statusPhase,
    // );

    //log("changeStatusPhaseAdmin", changeStatusPhase);

    const rteTimerPauseStatus = await new Promise<void>((resolve, reject) => {
      socket.emit(
        'game/admin/timer_pause',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('time_pause route: empty response');
            return;
          }
          resolve(response?.status);
        },
      );
    });

    //RTE is allowed to pause the game
    expect(rteTimerPauseStatus).toBe('success');

    const rteTimerUnPauseStatus = await new Promise<any>((resolve, reject) => {
      socket.emit(
        'game/admin/timer_start',
        creationGame.gameIdCreated,
        (response: any) => {
          if (!response) {
            reject('time_pause route: empty response');
            return;
          }
          resolve(response?.status);
        },
      );
    });

    //RTE is allowed to pause the game
    expect(rteTimerUnPauseStatus).toBe('success');
  });
});

const initConnectionServerAndJoinGame =
  (socket: any) => async (gameId: string, actorId: number) => {
    // initilize the connection with the server.
    const userId = await new Promise((resolve, reject) => {
      socket.emit('game/init', {}, (response: unknown) => {
        if (!response) {
          reject('RTE Game Init: empty response');
          return;
        }
        resolve((response as any).userId);
      });
    });

    // have the socket join the game
    await new Promise<void>((resolve, reject) => {
      socket.emit('game/join', gameId, userId, actorId, (response: unknown) => {
        if (!response) {
          reject('EDF Game join: empty response');
          return;
        }
        expect((response as any)?.status).toBe('success');
        resolve();
      });
    });

    return userId;
  };
