export type Topic = 'macro' | 'business' | 'consumer' | 'trade' | 'finance' | 'policy' | 'green' | 'general';
export type Industry = 'economy' | 'retail' | 'agriculture' | 'manufacturing' | 'banking' | 'energy' | 'logistics' | 'technology';
export type SourceId = 'gov' | 'nso' | 'moit' | 'vne';
export const topics: Record<Topic, {label: string; icon: string; terms: string[]}>;
export const industries: Record<Industry, string>;
export const sources: Record<SourceId, {name: string; short: string; domain: string; url: string; feed?: string; description: string}>;
export function fold(value: unknown): string;
export function classify(title: string): {topics: Topic[]; industry: Industry};
export function canonicalLink(raw: unknown, sourceId: string): string | null;
