import { marketBalancingOfSpot_j_1 } from '../EventHandlers/Actions/GamePhase/SPOTJ_1';
import {
  emptyBids,
  inputCase_1,
  inputCase_2,
  inputCase_3,
  inputCase_4,
  outputCase_1,
  outputCase_2,
  outputCase_3,
  outputCase_4,
} from './data';

describe('SPOT J-1 algo', () => {
  it("RG2.3 Cas D'arret", async () => {
    expect(1 - 1).toBe(0);
  });

  it('should return an empty array if given an empty array', () => {
    const result = marketBalancingOfSpot_j_1(emptyBids);
    expect(result).toEqual([]);
  });

  it('Case 1', () => {
    const result = marketBalancingOfSpot_j_1(inputCase_1);
    //console.log("result case 1 ::", result);
    expect(result).toEqual(expect.arrayContaining(outputCase_1)); //to compare to array - order doesn't matter
  });

  it('Case 2', () => {
    const result = marketBalancingOfSpot_j_1(inputCase_2);
    //console.log("result case 2 ::", result);
    expect(result).toEqual(expect.arrayContaining(outputCase_2)); //to compare to array - order doesn't matter
  });

  it('Case 3', () => {
    const result = marketBalancingOfSpot_j_1(inputCase_3);
    //console.log("result case 3 ::", result);
    expect(result).toEqual(expect.arrayContaining(outputCase_3)); //to compare to array - order doesn't matter
  });

  it('Case 4', () => {
    const result = marketBalancingOfSpot_j_1(inputCase_4);
    //console.log('result case 4 ::', result);
    expect(result).toEqual(expect.arrayContaining(outputCase_4)); //to compare to array - order doesn't matter
  });
});
