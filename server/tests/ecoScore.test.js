import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProductEcoScore,
  calculateHamperEcoScore,
} from '../src/services/ecoScoreService.js';

test('calculateProductEcoScore computes deterministic 0-100 score and caps certifications at 10 pts', () => {
  const maxEco = calculateProductEcoScore({
    recycledContentPercent: 100,
    reusable: true,
    biodegradable: true,
    plasticFreePackaging: true,
    certifications: ['Cert A', 'Cert B', 'Cert C', 'Cert D'],
  });
  assert.equal(maxEco.score, 100);
  assert.equal(maxEco.breakdown.certifications.isSampleData, true);
  assert.equal(maxEco.breakdown.certifications.points, 10);

  const partial = calculateProductEcoScore({
    recycledContentPercent: 50, // 15 pts
    reusable: true, // 25 pts
    biodegradable: false, // 0 pts
    plasticFreePackaging: true, // 15 pts
    certifications: ['Sample Cert'], // 5 pts
  });
  assert.equal(partial.score, 60);

  const zero = calculateProductEcoScore({});
  assert.equal(zero.score, 0);
});

test('calculateHamperEcoScore averages across items weighted by quantity', () => {
  const res = calculateHamperEcoScore([
    {
      quantity: 2,
      product: {
        _id: '1',
        name: 'Item 1',
        sustainability: {
          recycledContentPercent: 100,
          reusable: true,
          biodegradable: true,
          plasticFreePackaging: true,
          certifications: ['C1', 'C2'],
        },
      }, // score 100 * 2 = 200
    },
    {
      quantity: 1,
      product: {
        _id: '2',
        name: 'Item 2',
        sustainability: {
          recycledContentPercent: 0,
          reusable: true, // 25
          biodegradable: false,
          plasticFreePackaging: true, // 15
          certifications: [],
        },
      }, // score 40 * 1 = 40
    },
  ]);

  // (200 + 40) / 3 = 80
  assert.equal(res.score, 80);
  assert.equal(res.totalUnits, 3);
  assert.equal(res.itemScores.length, 2);
});
