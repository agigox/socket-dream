import { JoinGameResponse } from '../../../common/Types/ServerAPIReponses';

export const initConnectionServerAndJoinGame =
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
      socket.emit(
        'game/join',
        gameId,
        userId,
        actorId,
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

    return userId;
  };
//////////////
export const startGame = (socket: any) => async (gameId: string) => {
  const startGame = await new Promise<void>((resolve, reject) => {
    socket.emit('game/admin/start', gameId, (response: any) => {
      if (!response) {
        reject('game admin start: empty response');
        return;
      }
      resolve(response.status);
    });
  });

  return startGame;
};

export const setPhaseStatus =
  (socket: any) =>
  async (gameId: string, phaseId: string, phaseStatus: string) => {
    const setPhaseStatus = await new Promise<any>((resolve, reject) => {
      socket.emit(
        'server/setPhaseStatus',
        gameId,
        phaseId,
        phaseStatus,
        (response: any) => {
          if (!response) {
            reject('game admin start: empty response');
            return;
          }
          resolve(response);
        },
      );
    });

    return setPhaseStatus;
  };
