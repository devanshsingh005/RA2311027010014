export interface Depot {
  ID: number;
  MechanicHours: number;
}

export interface Vehicle {
  TaskID: string;
  Duration: number;
  Impact: number;
}

export interface ScheduleResult {
  depotID: number;
  mechanicHoursBudget: number;
  selectedTasks: Vehicle[];
  totalImpact: number;
  totalDuration: number;
}
