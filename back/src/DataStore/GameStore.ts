import { parse, stringify } from "yaml";
import fs, { readFileSync } from "fs";
import {
  GameScenarioInfo,
  GlobalState,
  ScenarioPhaseTransitionInfo,
  scenarioId,
} from "../../../common/Types/ServerGameState";
import { IValidation, is, validate } from "typia";
import path from "path";
import { loadGameState, saveGameState } from "./GameStatePersistence";

// ======================================================

// Initialize state store with persistence
function initializeStateStore(): GlobalState {
  // Try to load from database first
  const persistedState = loadGameState();
  
  if (persistedState) {
    console.log('[GAMESTORE] Initializing with persisted state');
    return {
      games: persistedState.games || {},
      scenarios: persistedState.scenarios || {},
      phases: persistedState.phases || {},
    };
  }
  
  console.log('[GAMESTORE] Initializing with fresh state');
  return {
    games: {},
    scenarios: {},
    phases: {},
  };
}

export const StateStore: GlobalState = initializeStateStore();

export const phaseTransitionTimers = new Map<string, NodeJS.Timeout>();

// ======================================================

export const getUserIdFromActorId =
  (StateStore: GlobalState) => (gameId: string, actorId: any) => {
    // const currentGameFilter = (game) => (game.gameId === gameId);
    // const gameLens = O.optic<GlobalState>().prop('games').find(currentGameFilter)

    const gamesDictionary = StateStore?.games;
    const targetGame = gamesDictionary && gamesDictionary[gameId];
    if (!targetGame) return;

    const pairActorIdUserId = Object.entries(targetGame.players).map(
      ([userId, val]) => [val?.actor, userId]
    );
    const lookupDictionary = Object.fromEntries(pairActorIdUserId);

    return lookupDictionary[actorId];
  };

export const getGameMasterActorId =
  (StateStore: GlobalState) => (gameId: string) => {
    const gamesDictionary = StateStore?.games;
    const targetGame = gamesDictionary && gamesDictionary[gameId];
    // console.log('targetGame', targetGame);
    if (!targetGame) return;

    const gmActors = Object.entries(targetGame.actors)
      .map(([actorId, actorInfo]) => ({ actorId, ...actorInfo }))
      .filter((row) => row.role === "RTE");

    if (!gmActors) {
      console.warn("[getGameMasterActorId] Empty gm actor list.");
      return;
    }

    if (gmActors.length === 0) {
      console.warn("[getGameMasterActorId] gm actor not found.");
      return;
    }

    if (gmActors.length > 1) {
      console.warn(
        "[getGameMasterActorId] multiple gm actors found for the same game."
      );
      return;
    }

    return gmActors[0].actorId;
  };

// ======================================================

type Modify<T, R> = Omit<T, keyof R> & R;
type GameScenarioConfigFormat = Modify<
  GameScenarioInfo,
  {
    phaseTransitions: Record<scenarioId, ScenarioPhaseTransitionInfo>;
  }
>;

const validatedScenarios: Record<scenarioId, GameScenarioInfo> = {};

const scenarioParse = (scenario) => {
  // const isValidScenario = validate(scenario);
  // const isValidScenario = is<GameScenarioInfo>(scenario);
  const validatedScenarioResult = validate<GameScenarioConfigFormat>(scenario);

  if (validatedScenarioResult.success) {
    const data = validatedScenarioResult.data;
    const idExists = !!validatedScenarios[data.id];
    if (idExists) {
      console.log(
        `scenarioId ${data.id} already exists, ignoring entry, please change id or remove duplicate.`
      );
      return;
    }
    validatedScenarios[data.id] = data;
  }
};

const scenariosPath = "./data/scenarios";
const folderContent = fs.readdirSync(scenariosPath, { withFileTypes: true });
folderContent.forEach((f) => {
  if (f.isDirectory()) {
    // TODO: maybe recursive this folder.
  } else {
    try {
      const rawData = parse(
        readFileSync(path.join(scenariosPath, f.name), "utf-8")
      );
      scenarioParse(rawData);
    } catch (error) {
      console.log("error parsing scenario file", error);
    }
  }
});

const rawData = parse(readFileSync("./data/scenarios.yaml", "utf-8"));
rawData.scenarios.forEach(scenarioParse);

StateStore.scenarios = validatedScenarios;
StateStore.phases = rawData.phases;
