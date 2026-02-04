
export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF'
}

export interface Installment {
  id: string;
  dueDate: string;
  value: number;
}

export interface TripClauses {
  payment: string;
  cancellation: string;
  pcd: string;
  general: string;
  documentation: string;
}

export interface TripDetails {
  items: string;
  food: string;
  activities: string;
}

export interface Trip {
  id: string;
  title: string;
  school: string;
  destination: string;
  date: string;
  departureTime: string;
  returnTime: string;
  totalPrice: number;
  asaasLink: string;
  installments: Installment[];
  authorizedClasses: string[];
  details: TripDetails;
  clauses: TripClauses;
  year: string;
}

export interface StudentMedicalInfo {
  preExistingDisease: boolean;
  preExistingDiseaseDetail: string;
  allergy: boolean;
  allergyDetail: string;
  foodRestriction: boolean;
  foodRestrictionDetail: string;
  isPCD: boolean;
  isPCDDetail: string;
  behavioralObservations: string;
}

export interface GuardianInfo {
  name: string;
  cpf: string;
  rg: string;
  phone: string;
  email: string;
  address: string;
}

export interface Student {
  id: string;
  tripId: string;
  name: string;
  cpf: string;
  birthDate: string;
  rg: string;
  selectedClass: string;
  medicalInfo: StudentMedicalInfo;
  legalGuardian: GuardianInfo;
  financialGuardian: {
    name: string;
    cpf: string;
  };
  signature: string; // base64
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO';
  signedAt: string;
}
