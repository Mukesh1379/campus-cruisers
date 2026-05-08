
export type Stop = {
  id: string;
  name: string;
  order: number;
  latitude: number;
  longitude: number;
  stopTime?: string;
};

export type Route = {
  id: string;
  name: string;
  stops: Stop[];
};

export type Driver = {
  id: string;
  name: string;
  email: string;
  busNumber: string;
  routeId: string;
  phoneNumber?: string;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  studentId: string;
  department: string;
  stopId: string;
  routeId: string;
};

export type Feedback = {
  id:string;
  studentName: string;
  studentEmail: string;
  message: string;
  timestamp: string;
  isRead: boolean;
};

export type BusLocation = {
  id: string;
  busRouteId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  timestamp: any;
};
