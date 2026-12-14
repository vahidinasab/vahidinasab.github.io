// Energy Street: the six upgrades for Number 12, in order.
// Jobs are ids from data/jobs.js and topics are subject id and topic name pairs from data/subjects.js, so the
// links always match the job and subject pages. The "try it" questions take their numbers from the model.
import { fmt } from './model.js';

const r = (x, step = 1) => Math.round(x / step) * step;

export const UPGRADES = [
  {
    id: 'assess',
    title: 'Home energy assessment',
    where: 'the front door',
    what: 'A domestic energy assessor visits Number 12 and checks the walls, loft, windows and boiler. They give the house an energy rating and a plan that shows which upgrades will help most.',
    how: 'Nothing changes on the bills yet, but the family now know where the heat is escaping and what to do first.',
    jobs: ['assessor'],
    topics: [['science', 'Insulation'], ['science', 'Power and efficiency'], ['maths', 'Percentages and growth'], ['business', 'Starting a business']],
    tryIt(p) {
      const gas = p.gasStartKwh, el = p.elecStartKwh, pct = gas / (gas + el) * 100;
      return {
        q: `The assessor finds that Number 12 uses ${fmt(gas)} kWh of gas and ${fmt(el)} kWh of electricity a year. What percentage of the home's energy is gas? Give your answer to the nearest whole number.`,
        a: `${fmt(r(pct))}%`,
        working: `${fmt(gas)} ÷ (${fmt(gas)} + ${fmt(el)}) × 100 = ${fmt(gas)} ÷ ${fmt(gas + el)} × 100 = ${fmt(pct, 1)}%, so about ${fmt(r(pct))}%.`
      };
    }
  },
  {
    id: 'insulate',
    title: 'Loft and cavity wall insulation',
    where: 'the loft and walls',
    what: 'Insulation is a thick layer that slows down heat escaping through the loft and through the gap inside the outside walls. The house stays warm with less heat, so the boiler burns less gas.',
    how: 'Energy Saving Trust savings for a typical three-bedroom semi: £190 a year for loft insulation and £200 for cavity wall insulation, turned into kWh of gas.',
    jobs: ['insulation'],
    topics: [['science', 'Insulation'], ['science', 'Heating and specific heat capacity'], ['maths', 'Percentages and growth']],
    tryIt(p) {
      const before = p.gasStartKwh, after = r(before - p.loftSavingKwh - p.cavitySavingKwh, 100), cut = (before - after) / before * 100;
      return {
        q: `Insulation cuts Number 12's gas use from ${fmt(before)} kWh to ${fmt(after)} kWh a year. What is the percentage decrease? Give your answer to the nearest whole number.`,
        a: `${fmt(r(cut))}%`,
        working: `Decrease = ${fmt(before)} − ${fmt(after)} = ${fmt(before - after)} kWh. ${fmt(before - after)} ÷ ${fmt(before)} × 100 = ${fmt(cut, 1)}%, so about ${fmt(r(cut))}%.`
      };
    }
  },
  {
    id: 'heatpump',
    title: 'Air source heat pump',
    where: 'the side wall',
    what: 'A heat pump takes heat from the outside air, even on a cold day, and moves it into the house, a bit like a fridge working in reverse. It runs on electricity but gives about three units of heat for every unit it uses, so the gas boiler can go.',
    how: 'The heat pump is taken as 3 times as efficient as the boiler (Energy Saving Trust). The gas supply is capped off, so there is no gas standing charge. The government\'s Boiler Upgrade Scheme gives £7,500 towards the cost.',
    jobs: ['heatpump', 'plumber', 'electrician'],
    topics: [['science', 'Heating and specific heat capacity'], ['science', 'Changes of state'], ['science', 'Mains electricity and safety'], ['dt', 'Electronic systems and smart controls'], ['maths', 'Rates and unit pricing']],
    tryIt(p) {
      const gas = r(p.gasStartKwh - p.loftSavingKwh - p.cavitySavingKwh, 100), x = p.heatPumpTimes, e = gas / x;
      return {
        q: `After insulation, the boiler burns ${fmt(gas)} kWh of gas a year. A heat pump is ${x} times as efficient. How many kWh of electricity does the heat pump need to give the same heat? Give your answer to the nearest 10 kWh.`,
        a: `about ${fmt(r(e, 10))} kWh`,
        working: `${fmt(gas)} ÷ ${x} = ${fmt(e, 1)} kWh, so about ${fmt(r(e, 10))} kWh of electricity.`
      };
    }
  },
  {
    id: 'solar',
    title: 'Rooftop solar panels',
    where: 'the roof',
    what: 'Solar panels on the roof turn sunlight into electricity, even on cloudy days in Manchester. The house uses some of it straight away and sends the rest along the wires for the neighbours to use.',
    how: 'A 4.5 kWp system on a south-facing roof in Manchester (PVGIS). The home uses about a quarter of what it makes (Energy Saving Trust). We count no payment for the rest, because export rates vary a lot.',
    jobs: ['solar', 'electrician'],
    topics: [['science', 'Energy resources'], ['dt', 'Energy generation and storage'], ['electronics', 'Diodes and rectification'], ['engineering', 'Testing under load'], ['geography', 'Energy and resources']],
    tryIt(p) {
      const y = r(p.solarYield), k = p.solarKwp, made = k * y;
      return {
        q: `Number 12's panels are ${fmt(k, 1)} kWp. In Manchester, each kWp makes about ${fmt(y)} kWh a year. How much electricity do the panels make in a year?`,
        a: `${fmt(made)} kWh`,
        working: `${fmt(k, 1)} × ${fmt(y)} = ${fmt(made)} kWh a year.`
      };
    }
  },
  {
    id: 'ev',
    title: 'Electric car and a two-way charger',
    where: 'the drive',
    what: 'The petrol car is swapped for an electric car that is charged at home. With a two-way (bidirectional) charger, the car\'s battery can also power the house in the evening, which is called vehicle-to-home.',
    how: 'The electric car drives the same 6,200 miles a year as the petrol car (Department for Transport). We explain vehicle-to-home but count no saving for it, because there is no official UK figure yet.',
    jobs: ['evtech'],
    topics: [['science', 'Electric motors'], ['science', 'Batteries and the mains'], ['maths', 'Graphs and rates of change'], ['computing', 'Embedded systems']],
    tryIt(p) {
      const per = r(p.evKwhPerMile, 0.01), m = p.carMiles, kwh = m * per, rate = p.elecUnitP, cost = kwh * rate / 100;
      return {
        q: `The electric car uses ${fmt(per, 2)} kWh per mile and drives ${fmt(m)} miles a year. How many kWh is that? At ${fmt(rate, 2)}p per kWh, how much does it cost to charge, to the nearest pound?`,
        a: `${fmt(kwh)} kWh, about £${fmt(r(cost))}`,
        working: `${fmt(m)} × ${fmt(per, 2)} = ${fmt(kwh)} kWh. ${fmt(kwh)} × ${fmt(rate, 2)}p = ${fmt(kwh * rate, 0)}p = £${fmt(cost, 2)}, so about £${fmt(r(cost))}.`
      };
    }
  },
  {
    id: 'smart',
    title: 'Smart meter, smart tariff and a street battery',
    where: 'the street battery',
    what: 'A smart meter shows how much energy the home is using and sends the readings by itself, and a smart tariff makes electricity cheaper at quiet times, such as overnight, when the car charges. A battery shared by the street stores spare solar power from the day and gives it back in the evening.',
    how: 'Smart meters save about 2.5% of a home\'s electricity (DESNZ). The car charges at an off-peak price. Number 12\'s share of the street battery is 5 kWh, filled on about 150 days a year and 85% efficient (an example value, as there is no official UK figure yet).',
    jobs: ['smartmeter', 'data', 'grid'],
    topics: [['science', 'The National Grid'], ['science', 'Power ratings of appliances'], ['computing', 'Networks'], ['economics', 'Supply, demand and price'], ['maths', 'Scatter graphs and predictions']],
    tryIt(p) {
      const k = p.batteryShareKwh, e = p.batteryEfficiency, d = p.batteryDays, out = k * e;
      return {
        q: `Number 12's share of the street battery takes in ${fmt(k)} kWh of spare solar power. The battery is ${fmt(e * 100)}% efficient. How much energy does it give back? If this happens on ${fmt(d)} days a year, how much is that in a year?`,
        a: `${fmt(out, 2)} kWh a day, ${fmt(out * d, 1)} kWh a year`,
        working: `${fmt(k)} × ${fmt(e, 2)} = ${fmt(out, 2)} kWh. ${fmt(out, 2)} × ${fmt(d)} = ${fmt(out * d, 1)} kWh a year.`
      };
    }
  }
];
