import React, { useId, useState } from 'react';
import { Zap, Copy, Check, Plus, X } from 'lucide-react';
import { defaultApplianceScenario, estimateAppliance, compareAppliances, type ApplianceScenario, type ApplianceEstimate, type EnergyMode, type NumberInput } from '@/src/lib/applianceEnergy';

interface PowerConsumptionCalculatorProps {
  onCopy?: (text: string) => void;
}
const controlClass = "w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-zinc-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";
const cardClass = "bg-white dark:bg-zinc-900/60 shadow-sm p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-4";
const modeLabels: Record<EnergyMode,string> = {power:'Power × time', cycle:'Measured per cycle', label:'Annual energy label'};
const kindLabels = {dishwasher:'Dishwasher', washer:'Washing machine', dryer:'Clothes dryer', other:'Other appliance'};
const capacityUnit = (kind: ApplianceScenario['kind']) => kind === 'dishwasher' ? 'place settings' : kind === 'other' ? 'units' : 'kg';
const fmt = (n:number, digits=2) => n.toLocaleString(undefined,{maximumFractionDigits:digits,minimumFractionDigits:digits});

function NumberField({ label, value, onChange, min=0, max, step='any', placeholder, help }: {
  label:string; value:NumberInput; onChange:(value:string)=>void; min?:number; max?:number; step?:number|'any'; placeholder?:string; help?:string;
}) {
  const id = useId();
  return <div className="min-w-0 space-y-1">
    <label htmlFor={id} className="text-xs text-zinc-600 dark:text-zinc-400">{label}</label>
    <input id={id} type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
      placeholder={placeholder} onChange={e=>onChange(e.target.value)} aria-describedby={help ? id+'-help' : undefined}
      className={controlClass+' font-mono'}/>
    {help && <p id={id+'-help'} className="text-xs text-zinc-500 dark:text-zinc-400">{help}</p>}
  </div>;
}

function ScenarioFields({ scenario, setScenario, title }: {scenario:ApplianceScenario; setScenario:React.Dispatch<React.SetStateAction<ApplianceScenario>>; title:string}) {
  const id = useId();
  const update = <K extends keyof ApplianceScenario>(key:K,value:ApplianceScenario[K])=>setScenario(previous=>({...previous,[key]:value}));
  const changeKind = (kind:ApplianceScenario['kind'])=>{
    // 215 is the current US ENERGY STAR dishwasher reference, not a universal standard.
    setScenario(previous=>({...previous,kind,capacity:'',referenceCycles:kind==='dishwasher'?215:'',waterPerCycle:''}));
  };
  return <section className={cardClass} aria-label={title}>
    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
      <Zap className="w-5 h-5" aria-hidden="true"/><h3 className="font-semibold text-zinc-900 dark:text-white">{title}</h3>
    </div>
    <div role="group" aria-label={title+' calculation mode'} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {(Object.keys(modeLabels) as EnergyMode[]).map(mode=><button key={mode} type="button" aria-pressed={scenario.mode===mode}
        onClick={()=>setScenario(previous=>previous.mode===mode?previous:{...previous,mode,standbyKwh:'',...(mode==='label'?{adjustLabel:false}:{})})} className={'min-h-10 px-3 py-2 text-sm rounded-xl border transition '+(scenario.mode===mode?'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300':'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300')}>
        {modeLabels[mode]}
      </button>)}
    </div>
    {scenario.mode==='power' ? <>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">Use average operating power, not the maximum rating of an appliance that cycles on and off.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField label="Appliance Power (Watts)" value={scenario.wattage} onChange={v=>update('wattage',v)}/>
        <NumberField label="Daily Usage (Hours/Day)" value={scenario.hoursPerDay} onChange={v=>update('hoursPerDay',v)} max={24}/>
      </div>
    </> : <>
      <div className="space-y-1">
        <label htmlFor={id+'-kind'} className="text-xs text-zinc-600 dark:text-zinc-400">Appliance type</label>
        <select id={id+'-kind'} value={scenario.kind} onChange={e=>changeKind(e.target.value as ApplianceScenario['kind'])} className={controlClass}>
          {Object.entries(kindLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {scenario.mode==='cycle' ? <>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Measure the entire completed cycle, including heating and drying where included in the measurement. A separate water heater may not be captured by a plug meter.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumberField label="Measured energy (kWh/cycle)" value={scenario.cycleKwh} onChange={v=>update('cycleKwh',v)}/>
          <NumberField label="Actual cycles per year" step={1} value={scenario.cyclesPerYear} onChange={v=>update('cyclesPerYear',v)}/>
          <NumberField label="Additional standby (kWh/year, optional)" value={scenario.standbyKwh} onChange={v=>update('standbyKwh',v)} placeholder="Not included" help="Enter only standby energy not already included in the measurement."/>
        </div>
      </> : <>
        <NumberField label="Manufacturer label (kWh/year)" value={scenario.labelKwh} onChange={v=>update('labelKwh',v)} help="Enter the annual kWh on the product label, not its wattage or annual cost."/>
        <label className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" className="mt-0.5 accent-indigo-600" checked={scenario.adjustLabel} onChange={e=>update('adjustLabel',e.target.checked)}/>
          Estimate for a different number of cycles (approximate)
        </label>
        {scenario.adjustLabel && <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumberField label="Label reference cycles/year" min={1} step={1} value={scenario.referenceCycles} onChange={v=>update('referenceCycles',v)}
            help={scenario.kind==='dishwasher'?'US ENERGY STAR dishwasher: 215; use the actual label standard.':'Enter the cycle count from the applicable label/test method.'}/>
          <NumberField label="Actual cycles per year" step={1} value={scenario.cyclesPerYear} onChange={v=>update('cyclesPerYear',v)}/>
          <NumberField label="Known label standby (kWh/year, optional)" value={scenario.standbyKwh} onChange={v=>update('standbyKwh',v)} placeholder="Unknown" help="Separate the fixed annual component only if known. Leaving blank scales the blended rating proportionally."/>
        </div>}
        {!scenario.adjustLabel && <p className="text-sm text-zinc-600 dark:text-zinc-400">The annual rating is used as printed. The label may already include standby and water heating; nothing is added to it.</p>}
      </>}
      {scenario.kind!=='dryer' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField label="Water per cycle (optional)" value={scenario.waterPerCycle} onChange={v=>update('waterPerCycle',v)} placeholder="Not entered"/>
        <div className="space-y-1">
          <label htmlFor={id+'-water'} className="text-xs text-zinc-600 dark:text-zinc-400">Water unit</label>
          <select id={id+'-water'} value={scenario.waterUnit} className={controlClass} onChange={e=>update('waterUnit',e.target.value as ApplianceScenario['waterUnit'])}>
            <option value="liters">Liters</option><option value="gallons">US gallons</option>
          </select>
        </div>
        {scenario.mode==='label' && !scenario.adjustLabel && scenario.waterPerCycle!=='' && <NumberField label="Actual cycles/year (water only)" step={1} value={scenario.cyclesPerYear} onChange={v=>update('cyclesPerYear',v)}/>}
      </div>}
      <NumberField label={`Capacity (${capacityUnit(scenario.kind)}, optional)`} value={scenario.capacity} onChange={v=>update('capacity',v)} placeholder="Not entered" help="Capacity is shown for comparison only; it does not change the energy estimate."/>
    </>}
  </section>;
}

function BasisNote({ result }: {result:Extract<ApplianceEstimate,{ok:true}>}) {
  const notes = {
    'constant-power': 'Assumes that average power is constant during the stated hours.',
    'measured-cycle': result.standbyIncluded ? 'Measured cycles plus separately entered annual standby energy.' : 'Measured cycles only; no additional standby energy assumed.',
    'label-direct': 'Uses the annual rating as printed, without cycle adjustment.',
    'label-adjusted': 'Approximate: fixed standby kept constant; the remainder scales with cycles.',
    'label-proportional': 'Approximate: scales the blended label rating, including any standby, with cycles. Actual consumption may differ.'
  };
  return <p className="text-xs text-zinc-600 dark:text-zinc-400">{notes[result.basis]}</p>;
}

export default function PowerConsumptionCalculator({ onCopy }: PowerConsumptionCalculatorProps) {
  const [primary, setPrimary] = useState<ApplianceScenario>(()=>defaultApplianceScenario());
  const [secondary, setSecondary] = useState<ApplianceScenario>(()=>({...defaultApplianceScenario('cycle'),cycleKwh:0.8}));
  const [compare, setCompare] = useState(false);
  const [costPerKwh, setCostPerKwh] = useState<NumberInput>(8);
  const [currency, setCurrency] = useState('INR');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const first = estimateAppliance(primary,costPerKwh);
  const second = compare ? estimateAppliance(secondary,costPerKwh) : null;
  const difference = second ? compareAppliances(first,second) : null;
  const money = (n:number)=>currency==='OTHER'?fmt(n):new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:2}).format(n);
  const handleCopy = async ()=>{
    if (!first.ok || (compare && !second?.ok)) return;
    const summary = (label:string,s:ApplianceScenario,result:Extract<ApplianceEstimate,{ok:true}>)=>
      `${label} (${modeLabels[s.mode]}; ${result.basis}): ${fmt(result.dailyKwh)} kWh/day, ${fmt(result.monthlyKwh)} kWh/30 days, ${fmt(result.yearlyKwh)} kWh/year. 30-day cost ${money(result.monthlyCost)}, annual cost ${money(result.yearlyCost)}.`+
      (result.waterLitersYear!==null?` Water: ${fmt(result.waterLitersYear)} L/year.`:'')+
      (result.capacity!==null?` Capacity: ${result.capacity} ${capacityUnit(s.kind)} (not used in energy calculation).`:'');
    const text = summary(compare?'Model A':'Appliance',primary,first)+(second?.ok?'\n'+summary('Model B',secondary,second):'')+'\nEstimates at a flat energy tariff; fixed charges/taxes excluded.';
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);setCopyError('');onCopy?.(text);
      setTimeout(()=>setCopied(false),1800);
    } catch {setCopyError('Copy is unavailable in this browser. You can select and copy the results.');}
  };
  return <div className="space-y-6">
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-zinc-900 dark:text-white">Electricity tariff</h3>
        <button type="button" aria-pressed={compare} onClick={()=>{
          if(!compare)setSecondary({...primary});
          setCompare(!compare);
        }} className="flex items-center gap-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-indigo-700 dark:text-indigo-300">
          {compare?<X className="w-4 h-4"/>:<Plus className="w-4 h-4"/>}{compare?'Remove comparison':'Compare two appliances'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <NumberField label="Electricity Rate (per kWh / Unit)" value={costPerKwh} onChange={setCostPerKwh}/>
        <div className="space-y-1"><label htmlFor="energy-currency" className="text-xs text-zinc-600 dark:text-zinc-400">Currency</label>
          <select id="energy-currency" className={controlClass} value={currency} onChange={e=>setCurrency(e.target.value)}>
            <option value="INR">INR (₹)</option><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option><option value="OTHER">Other (enter local rate)</option>
          </select>
        </div>
      </div>
    </div>
    <ScenarioFields title={compare?'Model A':'Appliance Electricity Usage'} scenario={primary} setScenario={setPrimary}/>
    {compare && <ScenarioFields title="Model B" scenario={secondary} setScenario={setSecondary}/>}
    <section className={cardClass} aria-label="Cost and energy breakdown" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Cost &amp; Energy Breakdown</h3>
        <button type="button" disabled={!first.ok||(compare&&!second?.ok)} onClick={handleCopy}
          className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-3 py-2 rounded-lg disabled:opacity-50 flex items-center gap-1.5">
          {copied?<Check className="w-3.5 h-3.5 text-emerald-600"/>:<Copy className="w-3.5 h-3.5"/>}{copied?'Copied':'Copy Estimate'}
        </button>
      </div>
      {copyError && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">{copyError}</p>}
      {([[compare?'Model A':'Appliance',primary,first],...(second?[['Model B',secondary,second]]:[])] as [string,ApplianceScenario,ApplianceEstimate][]).map(([label,s,result])=>
        <div key={label} className="space-y-3">
          {compare && <h4 className="font-semibold text-sm text-zinc-900 dark:text-white">{label}</h4>}
          {result.ok===false?<p role="alert" className="text-sm text-red-700 dark:text-red-300">{result.error}</p>:<>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {([['Daily average',result.dailyKwh,result.dailyCost],['30-day estimate',result.monthlyKwh,result.monthlyCost],['Annual estimate',result.yearlyKwh,result.yearlyCost]] as [string,number,number][]).map(([period,kwh,cost])=>
                <div key={period} className="min-w-0 break-words text-center bg-zinc-50 dark:bg-zinc-950 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{period}</p>
                  <p className="text-xl font-bold font-mono text-indigo-700 dark:text-indigo-300">{fmt(kwh)} kWh</p>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">{money(cost)}</p>
                </div>)}
            </div>
            {(result.waterLitersYear!==null||result.capacity!==null) && <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-700 dark:text-zinc-300">
              {result.waterLitersYear!==null && <span>Water: <strong>{fmt(result.waterLitersYear)} L/year</strong></span>}
              {result.capacity!==null && <span>Capacity: <strong>{result.capacity} {capacityUnit(s.kind)}</strong></span>}
            </div>}
            <BasisNote result={result}/>
          </>}
        </div>)}
      {difference && <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-2 text-sm text-zinc-800 dark:text-zinc-200">
        <h4 className="font-semibold">Annual comparison (Model B vs Model A)</h4>
        <p>Electricity: {Math.abs(difference.yearlyKwhDifference)<1e-8?'Same estimated consumption':`${fmt(Math.abs(difference.yearlyKwhDifference))} kWh ${difference.yearlyKwhDifference>0?'less':'more'}`}</p>
        <p>Cost: {Math.abs(difference.yearlyCostDifference)<1e-8?'Same estimated cost':`${money(Math.abs(difference.yearlyCostDifference))} ${difference.yearlyCostDifference>0?'less':'more'}`}</p>
        {difference.yearlyWaterLitersDifference!==null && <p>Water: {Math.abs(difference.yearlyWaterLitersDifference)<1e-8?'Same estimated water use':`${fmt(Math.abs(difference.yearlyWaterLitersDifference))} L ${difference.yearlyWaterLitersDifference>0?'less':'more'}`}</p>}
        <p className="text-xs">For a fair comparison, use matching cycles, programmes, tariffs and measurement boundaries. Capacity is not an energy multiplier.</p>
      </div>}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Daily and 30-day figures are annual averages in cycle/label modes (365-day year). Flat energy rate only; taxes, tiered tariffs, fixed charges and water charges are excluded.</p>
    </section>
    <details className={cardClass}>
      <summary className="cursor-pointer font-semibold text-sm text-zinc-900 dark:text-white">About dishwasher energy labels</summary>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">US ENERGY STAR dishwasher testing currently uses 215 cycles/year, including water heating, machine energy and standby. Other labels or standards may use different cycle counts. See <a href="https://www.energystar.gov/products/dishwashers/key_product_criteria" target="_blank" rel="noreferrer noopener" className="underline text-indigo-700 dark:text-indigo-300">official ENERGY STAR methodology</a>.</p>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">For example, the Frigidaire FFBD2420US family is listed at 240 kWh/year: its <a href="https://www.energystar.gov/productfinder/product/certified-residential-dishwashers/details/2453143/export/pdf" target="_blank" rel="noreferrer noopener" className="underline text-indigo-700 dark:text-indigo-300">EPA record</a> reports 8 place settings, the <a href="https://frigidaire.bynder.com/asset/53ead591-34b3-40ea-bef1-1f1c090342dc/16176000A79959-6710024753_FFBD2420-FRIGIDAIRE-ELECTROLUX24E5_04W2026-8-3PFAS-pdf.pdf#page=3" target="_blank" rel="noreferrer noopener" className="underline text-indigo-700 dark:text-indigo-300">manufacturer manual</a> lists 10 and the <a href="https://www.frigidaire.ca/Kitchen/Dishwashers/Dishwasher/FFBD2420US/" target="_blank" rel="noreferrer noopener" className="underline text-indigo-700 dark:text-indigo-300">Canadian product page</a> reports 12. Different documents can use different definitions; confirm the specification for your exact model and region.</p>
    </details>
  </div>;
}
