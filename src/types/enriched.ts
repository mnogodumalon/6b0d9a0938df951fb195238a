import type { Standorte } from './app';

export type EnrichedStandorte = Standorte & {
  kategorieName: string;
};
