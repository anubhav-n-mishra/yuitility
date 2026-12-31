/** Client-side electricity estimates. All inputs are explicit; capacity is metadata, never an energy multiplier. */
export type EnergyMode = 'power' | 'cycle' | 'label';
export type ApplianceKind = 'dishwasher' | 'washer' | 'dryer' | 'other';
export type NumberInput = string | number;
export interface ApplianceScenario {
  mode: EnergyMode;
  kind: ApplianceKind;
  wattage: NumberInput;
  hoursPerDay: NumberInput;
  cycleKwh: NumberInput;
  cyclesPerYear: NumberInput;
  labelKwh: NumberInput;
  adjustLabel: boolean;
  referenceCycles: NumberInput;
  standbyKwh: NumberInput;
  waterPerCycle: NumberInput;
  waterUnit: 'liters' | 'gallons';
  capacity: NumberInput;
}
export function defaultApplianceScenario(mode: EnergyMode = 'power'): ApplianceScenario {
  return { mode, kind: 'dishwasher', wattage: 1500, hoursPerDay: 8, cycleKwh: 1,
    cyclesPerYear: 215, labelKwh: 240, adjustLabel: false, referenceCycles: 215,
    standbyKwh: '', waterPerCycle: '', waterUnit: 'liters', capacity: '' };
}
const MAX_VALUE = 1_000_000_000;
function required(value: NumberInput, label: string, max = MAX_VALUE): number {
  const num = typeof value === 'number' ? value : value.trim() === '' ? NaN : Number(value);
  if (!Number.isFinite(num) || num < 0 || num > max) throw new RangeError(`${label} must be a number between 0 and ${max.toLocaleString('en-US')}.`);
  return num;
}
function optional(value: NumberInput, label: string, max = MAX_VALUE): number | null {
  return typeof value === 'string' && value.trim() === '' ? null : required(value, label, max);
}
export type ApplianceEstimate = {
  ok: true;
  dailyKwh: number; monthlyKwh: number; yearlyKwh: number;
  dailyCost: number; monthlyCost: number; yearlyCost: number;
  waterLitersYear: number | null; capacity: number | null;
  cyclesPerYear: number | null;
  basis: 'constant-power' | 'measured-cycle' | 'label-direct' | 'label-adjusted' | 'label-proportional';
  standbyIncluded: boolean;
} | { ok: false; error: string };

export function estimateAppliance(s: ApplianceScenario, rate: NumberInput): ApplianceEstimate {
  try {
    const tariff = required(rate, 'Electricity rate');
    let yearlyKwh: number;
    let dailyKwh: number;
    let cyclesPerYear: number | null = null;
    let waterLitersYear: number | null = null;
    let capacity: number | null = null;
    let basis: Extract<ApplianceEstimate, { ok: true }>['basis'];
    let standbyIncluded = false;

    if (s.mode === 'power') {
      const watts = required(s.wattage, 'Appliance power');
      const hours = required(s.hoursPerDay, 'Daily operating hours', 24);
      dailyKwh = watts * hours / 1000;
      yearlyKwh = dailyKwh * 365;
      basis = 'constant-power';
    } else {
      // Label usage is independent of actual loads unless the adjustment is enabled.
      // Users can still enter actual cycles to model water consumption.
      const water = s.kind === 'dryer' ? null : optional(s.waterPerCycle, 'Water per cycle');
      capacity = optional(s.capacity, 'Capacity');
      if (s.mode === 'cycle' || s.adjustLabel || water !== null) {
        cyclesPerYear = required(s.cyclesPerYear, 'Annual cycles', 1_000_000);
        if (!Number.isInteger(cyclesPerYear)) throw new RangeError('Annual cycles must be a whole number.');
      } else {
        // A blank cycle count is valid in direct label mode.
        cyclesPerYear = null;
      }
      if (water !== null && cyclesPerYear !== null) {
        waterLitersYear = water * (s.waterUnit === 'gallons' ? 3.785411784 : 1) * cyclesPerYear;
      }
      if (s.mode === 'cycle') {
        const measured = required(s.cycleKwh, 'Measured energy per cycle');
        const standby = optional(s.standbyKwh, 'Additional annual standby energy');
        yearlyKwh = measured * cyclesPerYear! + (standby ?? 0);
        basis = 'measured-cycle';
        standbyIncluded = standby !== null;
      } else {
        const label = required(s.labelKwh, 'Label annual energy');
        if (!s.adjustLabel) {
          yearlyKwh = label;
          basis = 'label-direct';
        } else {
          const reference = required(s.referenceCycles, 'Label reference cycles', 1_000_000);
          if (!Number.isInteger(reference) || reference < 1) throw new RangeError('Label reference cycles must be a positive whole number.');
          const standby = optional(s.standbyKwh, 'Known annual standby energy');
          if (standby !== null && standby > label) throw new RangeError('Known standby energy cannot exceed annual label energy.');
          // Separate the fixed standby component when known; otherwise scale the
          // blended label (explicitly approximate, not a measured active-cycle rating).
          yearlyKwh = standby === null ? label / reference * cyclesPerYear! :
            standby + (label - standby) / reference * cyclesPerYear!;
          standbyIncluded = standby !== null;
          basis = standby === null ? 'label-proportional' : 'label-adjusted';
        }
      }
      dailyKwh = yearlyKwh / 365;
    }
    const monthlyKwh = dailyKwh * 30;
    const dailyCost = dailyKwh * tariff;
    const monthlyCost = monthlyKwh * tariff;
    const yearlyCost = yearlyKwh * tariff;
    if (![dailyKwh, monthlyKwh, yearlyKwh, dailyCost, monthlyCost, yearlyCost].every(Number.isFinite)
      || (waterLitersYear !== null && !Number.isFinite(waterLitersYear))) throw new RangeError('The estimate is too large.');
    return { ok: true, dailyKwh, monthlyKwh, yearlyKwh, dailyCost, monthlyCost, yearlyCost,
      waterLitersYear, capacity, cyclesPerYear, basis, standbyIncluded };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid input.' };
  }
}

export function compareAppliances(first: ApplianceEstimate, second: ApplianceEstimate) {
  if (!first.ok || !second.ok) return null;
  return {
    yearlyKwhDifference: first.yearlyKwh - second.yearlyKwh,
    yearlyCostDifference: first.yearlyCost - second.yearlyCost,
    yearlyWaterLitersDifference: first.waterLitersYear !== null && second.waterLitersYear !== null
      ? first.waterLitersYear - second.waterLitersYear : null,
  };
}
