// Energy Street: the numbers for Number 12.
// Pure functions with no page code, so the same file runs in the browser and in the tests (node --test).
// Every input comes from assumptions.json; nothing is typed in here. Results are estimates for a typical home.

export const STEPS = 6;

// Turn assumptions.json into plain numbers, plus the few values worked out from them.
export function prepare(assumptions) {
  const p = {};
  for (const [k, v] of Object.entries(assumptions.values)) p[k] = v.value;
  const w = {
    elecCo2Total: p.elecCo2 + p.elecTdCo2,                          // kg per kWh bought, including losses in the wires
    petrolLitresPerMile: p.petrolCarCo2PerMile / p.petrolCo2PerLitre, // litres per mile for an average petrol car
    petrolKwhPerLitre: p.petrolCo2PerLitre / p.petrolCo2PerKwh,      // energy in a litre of petrol
    evKwhPerMile: p.evCo2PerMile / p.elecCo2,                        // kWh per mile for an average electric car
    loftSavingKwh: p.loftSavingGbp / (p.estGasP / 100),              // kWh of gas the loft insulation saves
    cavitySavingKwh: p.cavitySavingGbp / (p.estGasP / 100),          // kWh of gas the cavity insulation saves
    solarMadeKwh: p.solarKwp * p.solarYield,                         // solar electricity made in a year
    solarUsedKwh: p.solarSavingGbp / (p.estElecP / 100),             // solar electricity the home uses itself
    offPeakP: p.elecUnitP * p.estOffPeakP / p.estElecP               // an off-peak price in line with today's price cap
  };
  return Object.assign(p, w);
}

// The worked values, with the sums behind them, for the "Where the numbers come from" page.
export const WORKED = [
  { key: 'elecCo2Total', label: 'Carbon per kWh of electricity bought', unit: 'kg CO2e per kWh', sum: 'generation + losses in the wires', dp: 5 },
  { key: 'petrolLitresPerMile', label: 'Petrol used per mile', unit: 'litres per mile', sum: 'petrol car carbon per mile ÷ petrol carbon per litre', dp: 4 },
  { key: 'petrolKwhPerLitre', label: 'Energy in a litre of petrol', unit: 'kWh per litre', sum: 'petrol carbon per litre ÷ petrol carbon per kWh', dp: 2 },
  { key: 'evKwhPerMile', label: 'Electricity an electric car uses per mile', unit: 'kWh per mile', sum: 'electric car carbon per mile ÷ electricity carbon per kWh', dp: 3 },
  { key: 'loftSavingKwh', label: 'Gas saved by loft insulation', unit: 'kWh a year', sum: 'saving in pounds ÷ the Energy Saving Trust gas price', dp: 0 },
  { key: 'cavitySavingKwh', label: 'Gas saved by cavity wall insulation', unit: 'kWh a year', sum: 'saving in pounds ÷ the Energy Saving Trust gas price', dp: 0 },
  { key: 'solarMadeKwh', label: 'Solar electricity made', unit: 'kWh a year', sum: 'kWp × yield per kWp', dp: 0 },
  { key: 'solarUsedKwh', label: 'Solar electricity the home uses itself', unit: 'kWh a year', sum: 'saving in pounds ÷ the Energy Saving Trust electricity price', dp: 0 },
  { key: 'offPeakP', label: 'Off-peak electricity price', unit: 'pence per kWh', sum: 'price cap unit rate × (Energy Saving Trust off-peak price ÷ standard price)', dp: 2 }
];

// Number 12 after n upgrades (0 to 6). All energy in kWh a year, money in pounds a year, carbon in kg CO2e a year.
export function state(p, n) {
  const s = { n };
  // Heating: gas until the heat pump, then electricity.
  let gas = p.gasStartKwh;
  if (n >= 2) gas -= p.loftSavingKwh + p.cavitySavingKwh;
  const heatPumpKwh = n >= 3 ? gas / p.heatPumpTimes : 0;
  if (n >= 3) gas = 0;
  // The home's own electricity: appliances and, from step 3, the heat pump. A smart meter trims it.
  let home = p.elecStartKwh + heatPumpKwh;
  if (n >= 6) home *= 1 - p.smartMeterSaving;
  // The car: petrol until step 5, then electric, charged off-peak from step 6.
  const petrolL = n < 5 ? p.carMiles * p.petrolLitresPerMile : 0;
  const carKwh = n >= 5 ? p.carMiles * p.evKwhPerMile : 0;
  // Solar power the home uses itself, and from step 6 what the street battery stores for the evening.
  const solarMade = n >= 4 ? p.solarMadeKwh : 0;
  const solarUsed = n >= 4 ? Math.min(p.solarUsedKwh, home) : 0;
  const spare = solarMade - solarUsed;
  const batteryIn = n >= 6 ? Math.min(p.batteryShareKwh * p.batteryDays, spare) : 0;
  const batteryOut = Math.min(batteryIn * p.batteryEfficiency, home - solarUsed);
  const homeBought = home - solarUsed - batteryOut;
  const offPeak = n >= 6;

  s.gasKwh = gas;
  s.heatPumpKwh = heatPumpKwh;
  s.homeElecKwh = home;
  s.carElecKwh = carKwh;
  s.petrolLitres = petrolL;
  s.petrolKwh = petrolL * p.petrolKwhPerLitre;
  s.solarMadeKwh = solarMade;
  s.solarUsedKwh = solarUsed;
  s.exportKwh = spare - batteryIn;
  s.batteryInKwh = batteryIn;
  s.batteryOutKwh = batteryOut;
  s.elecBoughtKwh = homeBought + carKwh;
  // Energy bought for the home and car.
  s.kwh = gas + s.elecBoughtKwh + s.petrolKwh;
  // The bill: unit costs, standing charges (no gas standing charge once the gas is capped off) and petrol.
  const gasGbp = gas > 0 ? (gas * p.gasUnitP + 365 * p.gasStandingP) / 100 : 0;
  const elecGbp = (homeBought * p.elecUnitP + carKwh * (offPeak ? p.offPeakP : p.elecUnitP) + 365 * p.elecStandingP) / 100;
  const petrolGbp = petrolL * p.petrolPriceP / 100;
  s.bill = { gas: gasGbp, elec: elecGbp, petrol: petrolGbp, total: gasGbp + elecGbp + petrolGbp };
  // Carbon.
  const gasCo2 = gas * p.gasCo2, elecCo2 = s.elecBoughtKwh * p.elecCo2Total, petrolCo2 = petrolL * p.petrolCo2PerLitre;
  s.co2 = { gas: gasCo2, elec: elecCo2, petrol: petrolCo2, total: gasCo2 + elecCo2 + petrolCo2 };
  return s;
}

export function allStates(p) {
  const out = [];
  for (let n = 0; n <= STEPS; n++) out.push(state(p, n));
  return out;
}

// Rounding for display: kWh to the nearest 100, pounds to the nearest 10, kg to the nearest 10.
export const roundTo = (x, step) => Math.round(x / step) * step;
export function shown(s) {
  return { kwh: roundTo(s.kwh, 100), bill: roundTo(s.bill.total, 10), co2: roundTo(s.co2.total, 10) };
}

// Numbers in British style: 14,000 and £1,640.
export const fmt = (x, dp = 0) => x.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
