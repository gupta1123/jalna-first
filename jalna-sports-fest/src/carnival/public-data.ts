export type Category = {
  event: string;
  name: string;
  fee: number | null;
  feeCurrency: string;
  feeUnit: string;
  entryType: string;
  rosterMin: number | null;
  rosterMax: number | null;
  format: string;
  prizes: number[];
  genderRule: string;
  ageReferenceDate: string;
  maxAge: number | null;
  description: string;
  registrationOpen: boolean | null;
  rulesText: string;
  approved: boolean | null;
};

export type Sport = {
  name: string;
  icon: string;
  desc: string;
  entryType: string;
  categories: string[];
  categoryDetails: Category[];
  format: string[];
  size: number;
  fee: number | null;
  slots: number[];
  scoring?: unknown;
};

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const amount = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const list = (value: unknown): any[] => Array.isArray(value) ? value : [];

/** Keep missing policy fields missing; never substitute event rules or prices. */
export function adaptSports(value: unknown): Sport[] {
  return list(value).filter(item => item && text(item.name)).map(item => {
    const categoryDetails: Category[] = list(item.categories)
      .filter(category => category && text(category.event) && text(category.name))
      .map(category => ({
        event: text(category.event), name: text(category.name),
        fee: category.feePending === true ? null : amount(category.fee),
        feeCurrency: text(category.feeCurrency), feeUnit: text(category.feeUnit),
        entryType: text(category.entryType),
        rosterMin: amount(category.rosterMin), rosterMax: amount(category.rosterMax),
        format: text(category.format),
        prizes: list(category.prizes).filter(value => amount(value) !== null),
        genderRule: text(category.genderRule), ageReferenceDate: text(category.ageReferenceDate),
        maxAge: amount(category.maxAge), description: text(category.description),
        registrationOpen: typeof category.registrationOpen === 'boolean' ? category.registrationOpen : null,
        rulesText: text(category.rulesText),
        approved: typeof category.approved === 'boolean' ? category.approved : null,
      }));
    return {
      name: text(item.name), icon: text(item.icon), desc: text(item.description),
      entryType: text(item.entryType), categoryDetails,
      categories: categoryDetails.map(category => category.name),
      format: list(item.formats).filter(value => typeof value === 'string' && value.trim()).map(text),
      size: Math.max(0, ...categoryDetails.map(category => category.rosterMax ?? 0)),
      fee: categoryDetails.find(category => category.fee !== null)?.fee ?? null,
      slots: [], scoring: item.scoring,
    };
  });
}

export function rosterLabel(category: Category): string {
  const { rosterMin: min, rosterMax: max } = category;
  if (min === null && max === null) return '';
  if (min === max) return String(min);
  if (min !== null && max !== null) return `${min}–${max}`;
  return min !== null ? `≥ ${min}` : `≤ ${max}`;
}

export function formatAmount(value: number | null, currency: string, locale: string): string {
  if (value === null) return '';
  if (!currency) return new Intl.NumberFormat(locale).format(value);
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${new Intl.NumberFormat(locale).format(value)} ${currency}`;
  }
}
