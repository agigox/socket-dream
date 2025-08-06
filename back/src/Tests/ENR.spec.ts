import { GameServer, createGameServer } from '../GameServer';
import { io } from 'socket.io-client';
import { log } from 'console';
import {
  initConnectionServerAndJoinGame,
  setPhaseStatus,
  startGame,
} from './utils';
import { StateStore } from 'src/DataStore/GameStore';
//import { StateStore } from 'src/DataStore/GameStore';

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
      (responseCreation: any) => {
        const responseStatus = (responseCreation as any)?.status;
        const gameIdCreated = (responseCreation as any)?.gameInfo?.gameId;
        const scenarioId = (responseCreation as any)?.gameInfo?.scenario;
        const phasesState = (responseCreation as any)?.gameInfo?.phasesState;
        resolve({ responseStatus, gameIdCreated, scenarioId, phasesState });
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

describe('ENR tests.', () => {
  async function setup() {
    const creationGame = await CreateGame(gameConfig.selectedActors.RTE.socket)(
      gameConfig,
    );
    const gameId = creationGame.gameIdCreated;

    // make all actors join
    for (const [actorName, { id: actorId, socket }] of Object.entries(
      gameConfig.selectedActors,
    )) {
      // the await is optional, as long a for await for all of them at the end.
      const userId = await initConnectionServerAndJoinGame(socket)(
        gameId,
        actorId,
      );
      log(`actorName: ${actorName} - userId: ${userId}`);
    }
    return creationGame;
  }

  test("CNR can't change status of enr unit because phase enr not started yet ", async () => {
    const creationGame = await setup();
    const socket = gameConfig.selectedActors.RTE.socket;

    const socketCNR = gameConfig.selectedActors.CNR.socket;
    const idCNR = gameConfig.selectedActors.CNR.id;
    const unitPhaseId = 'enr';
    const unitId = 3;
    const statusPhase = 'active';
    const unitStarted = true;

    const RTETryingStartGame = await startGame(socket)(
      creationGame.gameIdCreated,
    );
    expect(RTETryingStartGame).toBe('success');

    const CNRTryingStartEnrUnit = await new Promise<void>((resolve, reject) => {
      socketCNR.emit(
        'game/phase_enr/update',
        creationGame.gameIdCreated,
        idCNR,
        unitId,
        unitStarted,
        (response: any) => {
          if (!response) {
            reject('ENR game/phase_enr/update : empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });

    //phase_enr not active
    expect(CNRTryingStartEnrUnit).toBe('failure');
  });

  test('CNR can change status of enr unit because phase enr is started', async () => {
    const creationGame = await setup();
    const socket = gameConfig.selectedActors.RTE.socket;

    const socketCNR = gameConfig.selectedActors.CNR.socket;
    const idCNR = gameConfig.selectedActors.CNR.id;
    const unitPhaseId = 'enr';
    const unitId = 3;
    const statusPhase = 'active';
    const unitStarted = true;

    const RTETryingStartGame = await startGame(socket)(
      creationGame.gameIdCreated,
    );
    expect(RTETryingStartGame).toBe('success');

    const changeEnrStatusPhase = await setPhaseStatus(socketCNR)(
      creationGame.gameIdCreated,
      unitPhaseId,
      statusPhase,
    );

    const CNRTryingStartEnrUnit = await new Promise<any>((resolve, reject) => {
      socketCNR.emit(
        'game/phase_enr/update',
        creationGame.gameIdCreated,
        idCNR,
        unitId,
        unitStarted,
        (response: any) => {
          if (!response) {
            reject('ENR game/phase_enr/update : empty response');
            return;
          }
          resolve(response.status);
        },
      );
    });

    expect(CNRTryingStartEnrUnit).toBe('success');
  });
});
