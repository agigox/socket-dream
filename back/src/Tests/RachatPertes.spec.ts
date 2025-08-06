import { algoBidSelection } from '../EventHandlers/Actions/GamePhase/RachatPertes';

const inputTestBids = [
  { id: '100', quantity: 10, price: 100 },
  { id: '101', quantity: 10, price: 10 },
  { id: '103', quantity: 15, price: 50 },
  { id: '102', quantity: 10, price: 50 },
];

const expectedSortedBids = [
  { id: '101', quantity: 10, price: 10 },
  { id: '102', quantity: 10, price: 50 },
  { id: '103', quantity: 15, price: 50 },
  { id: '100', quantity: 10, price: 100 },
];

const expectedAttributionTable = [
  { id: '101', quantity: 10, price: 10, status: 'accepted' },
  { id: '102', quantity: 10, price: 50, status: 'accepted' },
  { id: '103', quantity: 5, price: 50, status: 'partial' },
  { id: '100', quantity: 0, price: 100, status: 'refused' },
];

describe('Rachat Pertes algo', () => {
  const out = algoBidSelection(25, inputTestBids);
  it('Initialisation - sorting.', async () => {
    // console.log(out)
    expect(out.original).toStrictEqual(expectedSortedBids);
  });

  it('output table is correct', async () => {
    expect(out.attribution).toStrictEqual(expectedAttributionTable);
  });
});
