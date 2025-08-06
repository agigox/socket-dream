import { GameStateData } from '../../../../common/Types/ServerGameState';

export function isGmPresentInGame(game: GameStateData) {
  return (
    Object.values(game.players).filter(
      (p) =>
        p.readyStart &&
        Object.entries(game.actors)
          .map(([actorId, data]) => ({ actorId, ...data }))
          .filter((ac) => ac.role === 'RTE')
          .map((ac) => ac.actorId)
          .includes(p.actor),
    ).length > 0
  );
}
