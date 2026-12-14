import { Employee } from "./employe";

export interface ResignationResponse {
  data?: Resignation[];
}

export interface Resignation {
  id?: string | number;
  employee?: Employee;
  reason?: string;
  note?: string;
  resignationDate?: string | Date;
  lastWorkingDate?: string | Date;
  status?: string;
  notes?: string;
}

export interface ResignationRequest {
  id?: string | number;
  employeeId?: string;
  resignationDate?: string | Date;
  lastWorkingDate?: string | Date;
  reason?: string | Date;
  notes?: string;
  file?: File;
}
