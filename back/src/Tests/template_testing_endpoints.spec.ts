import { GameServer, createGameServer } from '../GameServer';
import { io } from 'socket.io-client';
import { log } from 'console';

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
  // log(`socket connected, ${socket.connected}`)
  // setTimeout(() => {
  //   log(`[defered] socket connected, ${socket.connected}`);
  //   log(`[defered] server clients count: ${ioServer.engine.clientsCount}`);
  //   // done();
  // }, 2000);

  // log(`server clients count: ${ioServer.engine.clientsCount}`);

  // ioServer.close((err) => {
  //   if(err) log(`server close error: ${err}`);

  // });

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

describe('Connected socket.io', () => {
  test("calling an endpoint with the wrong number of arguments shouldn't make the server crash", (done) => {
    try {
      socket.emit('game/create');
    } catch (err) {
      fail();
    }

    // ioServer.use((socket, next) => {
    //   const handlers = (event, ...args) => {
    //     log(`event ${event} | args ${args}`)
    //   }

    //   socket.onAny(handlers);
    //   next();
    // });

    // waitin a little bit in order for the emitted event to be processed, since we don't use the ack function in this test.
    setTimeout(() => {
      log(`[defered] server clients count: ${ioServer.engine.clientsCount}`);
      log(`[defered] socket connected, ${socket.connected}`);
      expect(socket.connected).toBe(false);

      // since the server doesn't provide a way to check if it's still runing, we'll use aping instead.
      // socket.emit('server/ping', (message) => {
      // expect(message).toBe('pong');
      done();
      // });
    }, 500);
  });

  test('the server and client should be able to communicate', (done) => {
    ioServer.on('connection', (mySocket) => {
      expect(mySocket).toBeDefined();
    });

    socket.emit('server/ping', (message) => {
      expect(message).toBe('pong');
      done();
    });
  });
});

describe('Game Creation & Listing.', () => {
  const gameName = 'test game 1';
  const validScenarioId = 20345;
  const invalidScenarioId = -666;

  test('should create a game with valid scenario id and game name and check that it exists', (done) => {
    socket.emit(
      'game/create',
      validScenarioId,
      gameName,
      (response: unknown) => {
        const responseStatus = (response as any)?.status;

        expect(responseStatus).toBe('success');
        // if (responseStatus === 'success') log('game creation success info.', (response as any)?.gameInfo);
        // else log('game creation error.', (response as any)?.error);

        socket.emit('game/list', (gameList) => {
          // log('game list', gameList);
          expect(gameList[0].name).toBe(gameName);
          done();
        });
      },
    );
  });

  test('invalid scenarioId', (done) => {
    socket.emit(
      'game/create',
      invalidScenarioId,
      gameName,
      (response: unknown) => {
        const responseStatus = (response as any)?.status;

        expect(responseStatus).toBe('failure');

        socket.emit('game/list', (gameList) => {
          expect(gameList).toHaveLength(0);
          done();
        });
      },
    );
  });
});
