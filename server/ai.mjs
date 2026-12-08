const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const OPENAI_API_KEY = (process.env.OPENAI_API_KEY || '').trim();

export function getAiStatus() {
  if (GEMINI_API_KEY) {
    return {
      mode: 'gemini',
      label: 'Google Gemini 2.5 Flash',
      model: 'gemini-2.5-flash',
    };
  }
  if (OPENAI_API_KEY) {
    return {
      mode: 'openai',
      label: 'OpenAI GPT-4o Mini',
      model: 'gpt-4o-mini',
    };
  }
  return {
    mode: 'builtin',
    label: 'Built-in OTR Smart Engine',
    model: 'mile-monkey-otr-v1',
  };
}

async function callExternalJsonLlm(systemPrompt, userPrompt) {
  if (GEMINI_API_KEY) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.5 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { provider: 'gemini', data: JSON.parse(text) };
  }

  if (OPENAI_API_KEY) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI error ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    return { provider: 'openai', data: JSON.parse(text) };
  }

  return null;
}

export async function runKpiCoach({ question = '', state, kpis }) {
  const s = kpis.summary;
  const profile = state.businessProfile || {};

  if (GEMINI_API_KEY || OPENAI_API_KEY) {
    try {
      const sys =
        'You are the Mile Monkey LLC OTR Trucking Business Coach for a Prime Inc. Reefer operator. Return valid JSON ONLY with keys: headline (string), summary (string), insights (array of 3 objects with title, metric, impact, action), answer (string). Ground every figure in the supplied KPI metrics.';
      const usr = JSON.stringify({ question, profile, summary: s, topLane: kpis.topLane, lowestLane: kpis.lowestLane });
      const ext = await callExternalJsonLlm(sys, usr);
      if (ext?.data?.headline) {
        return { provider: ext.provider, ...ext.data };
      }
    } catch {
      // Fall through cleanly to built-in engine
    }
  }

  // Built-in OTR Smart Engine
  const mpgGap = Number((s.targetMpg - s.avgMpg).toFixed(2));
  const avgDiesel = 3.82;
  const gallonsAtActual = s.totalMiles / Math.max(5, s.avgMpg);
  const gallonsAt89 = s.totalMiles / 8.9;
  const fuelUpsidePeriod = Math.round((gallonsAtActual - gallonsAt89) * avgDiesel);
  const annualFuelUpside = Math.round(fuelUpsidePeriod * (52 / Math.max(1, s.weekCount)));

  const extraDeadheadMiles = Math.max(0, Math.round(s.deadheadMiles - s.totalMiles * 0.05));
  const deadheadOpportunity = Math.round(extraDeadheadMiles * s.settlementRpm);
  const topLane = kpis.topLane;
  const lowLane = kpis.lowestLane;

  const q = String(question || '').trim().toLowerCase();
  let answer = '';

  if (q.includes('tax') || q.includes('irs') || q.includes('reserve')) {
    answer = `At ${profile.taxReservePct || 26}% quarterly set-aside, reserve $${s.estTaxReserve.toLocaleString()} from your $${s.netProfit.toLocaleString()} 5-week net profit (leaving $${s.netTakeHomeAfterTax.toLocaleString()} clean take-home). Pair per-diem meal deductions ($80/day DOT OTR rate) with Prime settlement depreciation records before Q4 estimated filing.`;
  } else if (q.includes('mpg') || q.includes('fuel') || q.includes('speed')) {
    answer = `Your fleet-weighted MPG is ${s.avgMpg} vs your ${s.targetMpg} target (${mpgGap > 0 ? `${mpgGap} MPG gap` : 'beating target!'}). Stepping cruise from 65 to 62 MPH and keeping trailer skirts/tire PSI dialed to 8.9 MPG saves ~$${Math.max(180, fuelUpsidePeriod).toLocaleString()} over 5 weeks (~$${Math.max(1800, annualFuelUpside).toLocaleString()}/year).`;
  } else if (q.includes('deadhead') || q.includes('empty')) {
    answer = `Deadhead sits at ${s.deadheadPct}% (${s.deadheadMiles} empty miles across ${s.totalLoads} loads). Trimming deadhead from ${s.deadheadPct}% down to 5% out of Midwest & Southeast reloads recovers roughly $${deadheadOpportunity.toLocaleString()} in unbilled fuel and clock capacity over this 5-week window.`;
  } else if (q.includes('lane') || q.includes('best') || q.includes('worst') || q.includes('rate')) {
    answer = `Top earner: ${topLane ? `${topLane.lane} at $${topLane.settlementRpm}/mi settlement ($${topLane.contributionMargin.toLocaleString()} margin)` : 'Yakima -> Dallas'}. Lowest margin lane: ${lowLane ? `${lowLane.lane} at $${lowLane.settlementRpm}/mi` : 'Northeast turnpike corridor'}, largely due to $${lowLane?.variableCost || 600} in turnpike tolls & cold-chain fuel. Aim for $2.25+ settlement/mi when heading east of PA.`;
  } else if (q.includes('fixed') || q.includes('mile') || q.includes('weekly')) {
    answer = `Your fixed truck & insurance overhead is $${profile.weeklyFixedCost || 1385}/wk ($${s.breakEvenCpm}/mi all-in break-even). Pushing weekly utilization from ${Math.round(s.totalMiles / s.weekCount).toLocaleString()} mi/wk to 2,850 mi/wk drops fixed cost per mile by ~12%, adding ~$310/wk directly to net profit.`;
  } else {
    answer = `Mile Monkey LLC is pacing $${s.weeklyAvgNetProfit.toLocaleString()}/week net profit ($${s.netPerMile}/mi net after all tractor, reefer & fixed costs) with ${s.onTimePct}% on-time delivery. Biggest immediate profit lever: holding ${s.targetMpg}+ MPG on mountain runs and trimming East Coast deadhead below 5%.`;
  }

  return {
    provider: 'builtin',
    headline: `$${s.netPerMile}/mi Net Margin on $${s.settlementRpm}/mi Settlement`,
    summary: `Across ${s.totalLoads} OTR reefer loads (${s.totalMiles.toLocaleString()} total miles), Mile Monkey LLC cleared $${s.netProfit.toLocaleString()} net profit with a ${s.breakEvenCpm ? `$${s.breakEvenCpm}/mi` : '$1.52/mi'} break-even CPM.`,
    insights: [
      {
        title: 'Fuel & Eco-Cruise Leverage',
        metric: `${s.avgMpg} MPG actual`,
        impact: `+$${Math.max(1800, annualFuelUpside).toLocaleString()}/yr potential`,
        action: `Closing the gap to 8.9 MPG via 62–63 MPH eco-cruise & reefer Cycle-Sentry where shippers allow trims diesel burn by $${s.fuelCostPerMile}/mi -> $${Math.max(0.39, Number((s.fuelCostPerMile - 0.03).toFixed(2)))}/mi.`,
      },
      {
        title: 'Deadhead Discipline',
        metric: `${s.deadheadPct}% empty (${s.deadheadMiles} mi)`,
        impact: `+$${Math.max(120, deadheadOpportunity).toLocaleString()} / 5 wks`,
        action: `Keep empty repositions under ${s.targetDeadheadPct}% by pre-booking reloads out of Atlanta/Savannah and Northeast hubs 24 hrs prior to consignee drop.`,
      },
      {
        title: 'Tax & Reefer Reserve Health',
        metric: `$${s.estTaxReserve.toLocaleString()} set-aside`,
        impact: `$${s.netTakeHomeAfterTax.toLocaleString()} clean take-home`,
        action: `Top lane (${topLane ? topLane.lane : 'West-to-Central Produce'}) cleared $${topLane ? topLane.settlementRpm : '2.45'}/mi settlement; prioritize high-value long-haul produce & dairy reloads.`,
      },
    ],
    answer,
  };
}

export async function runTripStrategist({ rawOffer = '', plan, businessProfile = {} }) {
  if (GEMINI_API_KEY || OPENAI_API_KEY) {
    try {
      const sys =
        'You are a veteran Prime Inc. Reefer Dispatcher & OTR Load Strategist. Return valid JSON ONLY with keys: verdict ("STRONG TAKE"|"GOOD RUN"|"NEGOTIATE"|"PASS"), headline (string), analysis (string), negotiationTarget (string), tips (array of 3 concise strings), riskFlags (array of concise strings).';
      const usr = JSON.stringify({ rawOffer, inputs: plan.inputs, economics: plan.economics, hos: plan.hos, advisories: plan.route.advisories, businessProfile });
      const ext = await callExternalJsonLlm(sys, usr);
      if (ext?.data?.verdict) {
        return { provider: ext.provider, ...ext.data };
      }
    } catch {
      // Fallback to built-in strategist
    }
  }

  const eco = plan.economics;
  const hos = plan.hos;
  const inp = plan.inputs;

  let verdict = 'GOOD RUN';
  if (eco.loadGrade === 'A+' || eco.loadGrade === 'A') verdict = 'STRONG TAKE';
  else if (eco.loadGrade === 'C') verdict = 'NEGOTIATE';
  else if (eco.loadGrade === 'PASS') verdict = 'PASS';

  const targetSettlementPerMi = Math.max(2.15, Number((eco.breakEvenCpm + 1.05).toFixed(2)));
  const counterGross = Math.round(
    (targetSettlementPerMi * inp.totalMiles - inp.fuelSurcharge - inp.accessorials) /
      (eco.ownerSplitPct / 100)
  );

  const tips = [];
  if (inp.deadheadPct > 10) {
    tips.push(`Deadhead is ${inp.deadheadPct}% (${inp.deadheadMiles} mi) — ask dispatch for $150–$250 deadhead bounce pay or look for a closer preload.`);
  } else {
    tips.push(`Tight ${inp.deadheadPct}% deadhead ratio preserves your 70-hr clock for paid loaded miles.`);
  }

  if (hos.needsRestart) {
    tips.push(`Your ${inp.cycleHoursLeft}h cycle clock triggers a 34-hr restart mid-trip — confirm delivery appointment allows the extra 34h window before committing.`);
  } else {
    tips.push(`Fits cleanly inside your ${inp.cycleHoursLeft}h cycle without a 34-hr restart (${hos.totalDriveHours}h driving across ${hos.schedule.length} shifts).`);
  }

  tips.push(
    inp.reeferTempF <= 25
      ? `Deep-frozen ${inp.reeferTempF}°F freight burns ~${eco.reeferBurnGph} gal/hr (${eco.reeferGallons} gal total). Pre-cool trailer 2 hrs prior and top off reefer tank at shipper city.`
      : `Chilled ${inp.reeferTempF}°F freight (${inp.reeferMode} mode) keeps reefer burn modest at ~$${eco.reeferFuelCost}. Verify washout receipt & pulp temp before leaving dock.`
  );

  const riskFlags = (plan.route.advisories || [])
    .filter((a) => a.severity === 'caution')
    .map((a) => a.title);

  if (inp.reeferMode === 'continuous' && inp.reeferTempF >= 34) {
    riskFlags.push('Confirm BOL requires Continuous vs Cycle-Sentry to avoid unnecessary reefer fuel burn.');
  }

  return {
    provider: 'builtin',
    verdict,
    headline: `Grade ${eco.loadGrade} · $${eco.netProfit.toLocaleString()} Est. Net ($${eco.netPerMile}/mi · $${eco.effectivePerDriveHr}/drive-hr)`,
    analysis: `${inp.origin} -> ${inp.destination} (${inp.totalMiles.toLocaleString()} total mi) settles at $${eco.ownerSettlement.toLocaleString()} ($${eco.settlementRpm}/mi) against $${eco.totalOperatingCost.toLocaleString()} all-in tractor, reefer, fixed & toll costs. Transit takes ${hos.transitDays} days (${hos.totalDriveHours}h wheel time).`,
    negotiationTarget:
      eco.netPerMile < 0.95
        ? `Counter for ~$${counterGross.toLocaleString()} linehaul (targets $${targetSettlementPerMi}/mi settlement)`
        : `Rate clears target margin ($${eco.settlementRpm}/mi vs $${eco.breakEvenCpm}/mi break-even) — lock load!`,
    tips,
    riskFlags,
  };
}

export async function runVlogWriter({
  notes = '',
  location = 'Flagstaff, AZ',
  highway = 'I-40 West',
  cargo = 'Refrigerated Produce',
  tempF = 35,
  tone = 'Warm Family Postcard',
}) {
  if (GEMINI_API_KEY || OPENAI_API_KEY) {
    try {
      const sys =
        'You are the creative road-trip storyteller for Mile Monkey LLC (a cheerful long-haul Prime Inc. Reefer truck driver sharing trips with family & friends). Return valid JSON ONLY with keys: title (string), summary (1 sentence string), body (2-3 warm engaging paragraphs separated by \\n\\n), vlogHook (1 short camera intro line), tags (array of 2-3 tags from ["Mountain Pass","Road Food","Reefer Life","Scenic","Milestone"]), suggestedSoundtrack (string "Artist — Song").';
      const usr = JSON.stringify({ notes, location, highway, cargo, tempF, tone });
      const ext = await callExternalJsonLlm(sys, usr);
      if (ext?.data?.title && ext?.data?.body) {
        return { provider: ext.provider, ...ext.data };
      }
    } catch {
      // Fallback to built-in storyteller
    }
  }

  const cityShort = String(location || 'On the Road').split(',')[0].trim();
  const cleanNotes = String(notes || '').trim();
  const detailSentence = cleanNotes
    ? cleanNotes.replace(/\s+/g, ' ')
    : `Cruising steady down ${highway} with everything humming along cleanly in the cab.`;

  const isVlog = /vlog|script|fun/i.test(tone);
  const isReefer = /reefer|behind/i.test(tone);

  const title = isVlog
    ? `Rolling Through ${cityShort}: ${cargo} & Highway Views on ${highway}`
    : isReefer
      ? `Cold-Chain Dispatch from ${cityShort}: Keeping ${cargo} at ${tempF}°F`
      : `Postcard from ${cityShort}: Sunset Miles & Coffee Along ${highway}`;

  const summary = `Checking in from ${location} (${highway}) hauling ${cargo} at ${tempF}°F — ${detailSentence.slice(0, 95)}${detailSentence.length > 95 ? '...' : ''}`;

  const body = isVlog
    ? `Hey everyone back home — quick check-in straight from the cab near ${location}!\n\n${detailSentence} Right now Unit #663122 (with Miles riding shotgun in the passenger window) is cruising ${highway} with ${cargo} tucked safely in the 53-foot Prime Eco reefer holding a crisp ${tempF}°F. Watching the scenery shift mile after mile out here still feels surreal.\n\nAbout to grab a hot cup of coffee, do a quick walk-around on the tires and trailer, and prep for tomorrow's miles. Drop a honk on the map if you're tuned in tonight!`
    : isReefer
      ? `Behind-the-scenes check-in from ${location} along ${highway}!\n\n${detailSentence} Today's freight is ${cargo}, which means keeping our Thermo King dialed right at ${tempF}°F from shipper dock to consignee door. That steady hum behind the sleeper is how fresh groceries make it across the country overnight.\n\nEverything is scaled, pre-tripped, and running smooth. Thanks to family and friends for following along on the Mile Monkey map!`
      : `Sending a quick postcard from ${location} along ${highway}!\n\n${detailSentence} Behind us, the reefer is holding ${cargo} steady at ${tempF}°F while the highway opens up ahead. Moments like this make long-haul miles feel like one big cross-country road trip.\n\nHope everyone at home is having a wonderful week — leave a note in the guestbook so I can read it at my next rest stop!`;

  const vlogHook = `0:00 Cab POV on ${highway} near ${cityShort} — quick cargo & weather check at ${tempF}°F plus today's road highlight!`;

  const tags = ['Scenic'];
  if (/pass|mountain|grade|tunnel|rock/i.test(`${location} ${cleanNotes}`)) tags.push('Mountain Pass');
  else if (/diner|pie|coffee|food|dinner|lunch/i.test(cleanNotes)) tags.push('Road Food');
  else tags.push('Reefer Life');

  return {
    provider: 'builtin',
    title,
    summary,
    body,
    vlogHook,
    tags,
    suggestedSoundtrack: isVlog ? 'CAAMP — By and By' : 'Lord Huron — Ends of the Earth',
  };
}
