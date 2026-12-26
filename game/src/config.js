// Frostbell Valley: First Thaw - shared constants and the bright spring palette.
// One place (a valley in the first thaw), one job (seed grain to the high
// terraces), one hazard (the cracking ice dam). Everything reads in daylight.

export const WORLD = { width: 3300, height: 2050 };

export const PALETTE = {
  sky: '#bfe3f7',
  snow: '#ffffff',
  snowShadow: '#dceefb',
  grass: '#8fd35f',
  grassLight: '#b5e48c',
  grassDeep: '#6fbf4a',
  meadow: '#d9f2a3',
  river: '#4db8e8',
  riverDeep: '#2e93d6',
  riverFoam: '#eaf9ff',
  road: '#f2d492',
  roadEdge: '#deb96f',
  wood: '#a06a3b',
  woodDark: '#7a4e28',
  roofRed: '#e4573d',
  roofBlue: '#3d7de4',
  wallCream: '#fff6e0',
  wallWhite: '#ffffff',
  ink: '#21303c',
  inkSoft: '#47606f',
  gold: '#ffc53d',
  warning: '#e4573d',
  good: '#2f9e44',
  panel: 'rgba(255,255,255,0.94)',
  panelEdge: '#d8e6ee',
};

export const TUNING = {
  walkSpeed: 235,          // px per second on foot
  cartSpeed: 305,          // px per second driving the ox-cart
  hurryMultiplier: 1.45,   // Shift: faster, but the ox tires and eats
  damCrackSeconds: 420,    // ice dam goes from first crack to break in 7 minutes
  fordSafeDepth: 0.55,     // meltwaterLevel above this soaks the grain in the ford
  fordClosedDepth: 0.92,   // above this the ford is impassable
  roughDamagePerSecond: 2.6,
  fodderPerSecond: 0.55,  // while driving
  hurryFodderPerSecond: 1.6,
  repairCostCoins: 6,
  fodderCostCoins: 4,
  fodderPerSack: 35,
};

export const STAGES = [
  { id: 'load',    task: 'Load the spring seed grain at the Seed Barn' },
  { id: 'village', task: 'Drive the thaw road through the village' },
  { id: 'choice',  task: 'Choose: the fast ford, or the safe high pass?' },
  { id: 'cross',   task: 'Cross the meltwater river with the grain' },
  { id: 'deliver', task: 'Deliver the seed grain to the Terrace Fields' },
  { id: 'done',    task: 'Seed grain delivered - the valley can sow' },
];
