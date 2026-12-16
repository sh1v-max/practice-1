// Chart colours in one place. Plain hex, because Recharts writes them into SVG
// attributes, where CSS variables aren't reliable.
//
// Male/female use blue + orange (not the stereotyped blue/pink): two hues that
// stay distinguishable for colour-blind users too. Both series also have a legend
// and a table view, so colour is never the only way to tell them apart.

export const chartColors = {
  primary: '#257de0', // today's occupancy, male
  secondary: '#f47230', // female
  comparison: '#8a8f9c', // yesterday (dashed)
  grid: '#e7e9ee',
  axis: '#c2c6cf',
  tick: '#666b78',
  surface: '#ffffff',
}

export const axisTick = { fill: chartColors.tick, fontSize: 12 }
