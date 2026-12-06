/** Aynı kayıtlar: app/src/data/neighborhoods.ts */
const NEIGHBORHOODS = [
  { id: 'yesiltepe', name: 'Yeşiltepe', city: 'İstanbul' },
  { id: 'cicek', name: 'Çiçek Mahallesi', city: 'Ankara' },
  { id: 'sahil', name: 'Sahil Sitesi', city: 'İzmir' },
];

function listNeighborhoods() {
  return NEIGHBORHOODS;
}

function getNeighborhood(id) {
  return NEIGHBORHOODS.find((n) => n.id === id) || null;
}

module.exports = { listNeighborhoods, getNeighborhood, NEIGHBORHOODS };