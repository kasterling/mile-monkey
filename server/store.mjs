import fs from 'node:fs/promises';
import path from 'node:path';
import { createSeedState } from './seed.mjs';

export class MileMonkeyStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.filePath = path.join(dataDir, 'state.json');
    this.state = null;
    this.writeQueue = Promise.resolve();
  }

  async init() {
    await fs.mkdir(this.dataDir, { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.loads) && Array.isArray(parsed.vlogPosts)) {
        this.state = parsed;
      } else {
        this.state = createSeedState();
        await this.persist();
      }
    } catch {
      this.state = createSeedState();
      await this.persist();
    }
  }

  getState() {
    return this.state;
  }

  async update(mutator) {
    const next = structuredClone(this.state);
    await mutator(next);
    next.updatedAt = Date.now();
    this.state = next;
    await this.persist();
    return this.state;
  }

  async persist() {
    const payload = JSON.stringify(this.state, null, 2);
    this.writeQueue = this.writeQueue.then(async () => {
      const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmpPath, payload, 'utf8');
      await fs.rename(tmpPath, this.filePath);
    });
    return this.writeQueue;
  }
}

export function computeKpis(state) {
  const profile = state.businessProfile || {};
  const split = Number(profile.ownerSplitPct ?? 72) / 100;
  const weeklyFixed = Number(profile.weeklyFixedCost ?? 1385);
  const taxPct = Number(profile.taxReservePct ?? 26) / 100;
  const loads = Array.isArray(state.loads) ? state.loads : [];

  let grossRevenue = 0;
  let ownerSettlement = 0;
  let tractorFuel = 0;
  let reeferFuel = 0;
  let tollsAndScales = 0;
  let loadedMiles = 0;
  let deadheadMiles = 0;
  let mpgWeightedSum = 0;
  let onTimeCount = 0;

  const weekMap = new Map();
  const loadSummaries = [];

  for (const l of loads) {
    const lm = Math.max(0, Number(l.loadedMiles || 0));
    const dh = Math.max(0, Number(l.deadheadMiles || 0));
    const tm = lm + dh;
    const lh = Number(l.grossLinehaul || 0);
    const fsc = Number(l.fuelSurcharge || 0);
    const acc = Number(l.accessorials || 0);
    const tFuel = Number(l.tractorFuelCost || 0);
    const rFuel = Number(l.reeferFuelCost || 0);
    const tolls = Number(l.tollsAndScales || 0);
    const mpg = Number(l.mpg || profile.targetMpg || 8.5);

    const loadGross = lh + fsc + acc;
    const loadSettlement = lh * split + fsc + acc;
    const loadVarCost = tFuel + rFuel + tolls;

    grossRevenue += loadGross;
    ownerSettlement += loadSettlement;
    tractorFuel += tFuel;
    reeferFuel += rFuel;
    tollsAndScales += tolls;
    loadedMiles += lm;
    deadheadMiles += dh;
    mpgWeightedSum += mpg * Math.max(1, tm);
    if (l.onTime !== false) onTimeCount += 1;

    const wk = String(l.weekLabel || 'W5').trim() || 'W5';
    if (!weekMap.has(wk)) {
      weekMap.set(wk, {
        weekLabel: wk,
        grossSettlement: 0,
        variableCost: 0,
        fixedCost: weeklyFixed,
        miles: 0,
        mpgSum: 0,
        loadCount: 0,
      });
    }
    const bucket = weekMap.get(wk);
    bucket.grossSettlement += loadSettlement;
    bucket.variableCost += loadVarCost;
    bucket.miles += tm;
    bucket.mpgSum += mpg * Math.max(1, tm);
    bucket.loadCount += 1;

    loadSummaries.push({
      id: l.id,
      date: l.date,
      weekLabel: wk,
      origin: l.origin,
      destination: l.destination,
      lane: `${l.origin.split(',')[0]} -> ${l.destination.split(',')[0]}`,
      loadedMiles: lm,
      deadheadMiles: dh,
      totalMiles: tm,
      grossRevenue: Number(loadGross.toFixed(2)),
      ownerSettlement: Number(loadSettlement.toFixed(2)),
      variableCost: Number(loadVarCost.toFixed(2)),
      contributionMargin: Number((loadSettlement - loadVarCost).toFixed(2)),
      settlementRpm: tm > 0 ? Number((loadSettlement / tm).toFixed(2)) : 0,
      mpg,
      commodity: l.commodity,
      reeferTempF: l.reeferTempF,
      status: l.status || 'Completed',
      onTime: l.onTime !== false,
    });
  }

  const weekCount = Math.max(1, weekMap.size);
  const totalFixedCost = Number((weekCount * weeklyFixed).toFixed(2));
  const totalVariableCost = tractorFuel + reeferFuel + tollsAndScales;
  const totalOperatingCost = Number((totalVariableCost + totalFixedCost).toFixed(2));
  const netProfit = Number((ownerSettlement - totalOperatingCost).toFixed(2));
  const estTaxReserve = Number((Math.max(0, netProfit) * taxPct).toFixed(2));
  const netTakeHomeAfterTax = Number((netProfit - estTaxReserve).toFixed(2));

  const totalMiles = loadedMiles + deadheadMiles;
  const deadheadPct = totalMiles > 0 ? Number(((deadheadMiles / totalMiles) * 100).toFixed(1)) : 0;
  const avgMpg = totalMiles > 0 ? Number((mpgWeightedSum / totalMiles).toFixed(2)) : Number(profile.targetMpg || 8.5);
  const grossRpm = totalMiles > 0 ? Number((grossRevenue / totalMiles).toFixed(2)) : 0;
  const settlementRpm = totalMiles > 0 ? Number((ownerSettlement / totalMiles).toFixed(2)) : 0;
  const netPerMile = totalMiles > 0 ? Number((netProfit / totalMiles).toFixed(2)) : 0;
  const breakEvenCpm = totalMiles > 0 ? Number((totalOperatingCost / totalMiles).toFixed(2)) : 0;
  const fuelCostPerMile = totalMiles > 0 ? Number(((tractorFuel + reeferFuel) / totalMiles).toFixed(2)) : 0;
  const onTimePct = loads.length > 0 ? Number(((onTimeCount / loads.length) * 100).toFixed(1)) : 100;

  const weeklySeries = Array.from(weekMap.values())
    .sort((a, b) => a.weekLabel.localeCompare(b.weekLabel, undefined, { numeric: true }))
    .map((w) => {
      const opCost = w.variableCost + w.fixedCost;
      const profit = w.grossSettlement - opCost;
      return {
        weekLabel: w.weekLabel,
        grossSettlement: Number(w.grossSettlement.toFixed(0)),
        operatingCost: Number(opCost.toFixed(0)),
        netProfit: Number(profit.toFixed(0)),
        miles: Math.round(w.miles),
        mpg: w.miles > 0 ? Number((w.mpgSum / w.miles).toFixed(2)) : 0,
        rpm: w.miles > 0 ? Number((w.grossSettlement / w.miles).toFixed(2)) : 0,
        loadCount: w.loadCount,
      };
    });

  const costBreakdown = [
    { label: 'Tractor Diesel', amount: Number(tractorFuel.toFixed(0)), color: '#B84B2F' },
    { label: 'Fixed Truck & Ins.', amount: Number(totalFixedCost.toFixed(0)), color: '#1D4B3B' },
    { label: 'Reefer Fuel', amount: Number(reeferFuel.toFixed(0)), color: '#C97316' },
    { label: 'Tolls & Scales', amount: Number(tollsAndScales.toFixed(0)), color: '#6E7A6E' },
    { label: 'Est. Tax Reserve', amount: Number(estTaxReserve.toFixed(0)), color: '#8B6D47' },
    { label: 'Net Take-Home', amount: Number(Math.max(0, netTakeHomeAfterTax).toFixed(0)), color: '#2B7A57' },
  ];

  const sortedByRpm = [...loadSummaries].sort((a, b) => b.settlementRpm - a.settlementRpm);

  return {
    summary: {
      totalLoads: loads.length,
      weekCount,
      grossRevenue: Number(grossRevenue.toFixed(2)),
      ownerSettlement: Number(ownerSettlement.toFixed(2)),
      tractorFuel: Number(tractorFuel.toFixed(2)),
      reeferFuel: Number(reeferFuel.toFixed(2)),
      tollsAndScales: Number(tollsAndScales.toFixed(2)),
      totalFixedCost,
      totalOperatingCost,
      netProfit,
      weeklyAvgNetProfit: Number((netProfit / weekCount).toFixed(2)),
      estTaxReserve,
      netTakeHomeAfterTax,
      loadedMiles,
      deadheadMiles,
      totalMiles,
      deadheadPct,
      avgMpg,
      targetMpg: Number(profile.targetMpg ?? 8.6),
      targetDeadheadPct: Number(profile.targetDeadheadPct ?? 8.0),
      grossRpm,
      settlementRpm,
      netPerMile,
      breakEvenCpm,
      fuelCostPerMile,
      onTimePct,
      reeferCompliancePct: 100,
    },
    weeklySeries,
    costBreakdown,
    loadSummaries,
    topLane: sortedByRpm[0] || null,
    lowestLane: sortedByRpm[sortedByRpm.length - 1] || null,
  };
}

// Sanitized payload for Family & Friends view (zero business financials exposed)
export function getPublicFeed(state) {
  const profile = state.businessProfile || {};
  const loads = Array.isArray(state.loads) ? state.loads : [];
  const vlogs = Array.isArray(state.vlogPosts) ? state.vlogPosts : [];

  const publicRoutes = loads.map((l) => ({
    id: l.id,
    date: l.date,
    origin: l.origin,
    destination: l.destination,
    status: l.status || 'Completed',
    commodity: l.commodity,
    reeferTempF: l.reeferTempF,
    totalMiles: Number(l.loadedMiles || 0),
    waypoints: Array.isArray(l.waypoints) ? l.waypoints : [],
    statesCrossed: Array.isArray(l.statesCrossed) ? l.statesCrossed : [],
  }));

  return {
    brand: {
      companyName: profile.companyName || 'Mile Monkey LLC',
      division: profile.division || 'Prime Inc. — Reefer Division (OTR)',
      truckName: profile.truckName || 'Freightliner Cascadia · Unit #663122',
      trailerType: profile.trailerType || "53' Prime Inc. Eco Reefer",
      mascotName: profile.mascotName || 'Miles',
      homeTerminal: profile.homeTerminal || 'Springfield, MO',
      familyBannerNote: profile.familyBannerNote || '',
    },
    liveStatus: state.liveStatus,
    statesVisited: Array.isArray(state.statesVisited) ? state.statesVisited : [],
    publicRoutes,
    vlogPosts: [...vlogs].sort((a, b) => String(b.date).localeCompare(String(a.date))),
  };
}
