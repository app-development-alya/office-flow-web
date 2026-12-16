import { DocmanBluePrintCategories } from "./docman";

export interface Phase {
  id?: string;
  name: string;
  percentage: number;
  orderNumber?: number;
}

export interface Service {
  id?: string;
  name: string;
  categoryId?: string;
  period?: Period;
  statuses?: Status[];
  hasOfficialDeadline?: Boolean;
  hasPhase?: Boolean;
  phases?: Phase[];
  docmanCategories?: DocmanBluePrintCategories[]; // Docman Blueprint Categories
  docmanCategoryIds?: number[]; // Docman Blueprint Categories IDs
  docmanBlueprintId?: number; // Docman Blueprint Id
}

export enum Period {
  Yearly = 1,
  Monthly,
  Range,
  Once,
}

export const SERVICES: Service[] = [];

export interface Status {
  id?: string;
  name: string;
  type?: string;
  /** Choosing this status on a service asks for a reviewer */
  requiresReviewer?: boolean | number;
  orderNumber?: number;
}
