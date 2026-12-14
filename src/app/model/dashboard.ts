export interface Dashboard {
  numberOfServicesEndingThisWeek?: number;
  numberOfServicesEndingThisMonth?: number;
  numberOfToDoServicesEndingThisWeek?: number;
  numberOfInProgressServicesEndingThisWeek?: number;
  numberOfCompletedServicesEndingThisWeek?: number;
  numberOfToDoServicesEndingThisMonth?: number;
  numberOfInProgressServicesEndingThisMonth?: number;
  numberOfCompletedServicesEndingThisMonth?: number;
  numberOfServicesOverdueForThisWeek?: number;
  numberOfServicesOverdueForThisMonth?: number;
  numberOfServicesInReview?: number;
  numberOfServicesTotal?: number;
  numberOfToDoServicesTotal?: number;
  numberOfInProgressServicesTotal?: number;
  numberOfCompletedServicesTotal?: number;
}
