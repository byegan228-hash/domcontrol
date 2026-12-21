export type Language = "RU" | "KZ";
export type Theme = "light" | "dark";
export type Role =
  | "superadmin"
  | "director"
  | "manager"
  | "dispatcher"
  | "accountant"
  | "technician"
  | "resident";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  role: Role;
  complexId?: string;
  apartmentId?: string;
}

export interface ResidentialComplex {
  id: string;
  name: string;
  address: string;
  district?: string;
  buildings: number;
  entrances: number;
  apartments: number;
  residents: number;
  manager: string;
  paymentRate: number;
  status: "active" | "maintenance";
  color: string;
  cover?: string;
  coverPosition?: string;
}

export interface Building {
  id: string;
  complexId: string;
  address: string;
  entrances: number;
  floors: number;
}

export interface Apartment {
  id: string;
  complexId: string;
  number: string;
  owner: string;
  balance: number;
}

export type RequestStatus =
  | "new"
  | "accepted"
  | "assigned"
  | "inProgress"
  | "waitingMaterials"
  | "completed"
  | "closed"
  | "rejected";
export type RequestPriority = "low" | "medium" | "high" | "critical";

export interface RequestHistory {
  id: string;
  date: string;
  user: string;
  action: string;
}

export interface ServiceRequest {
  id: string;
  createdAt: string;
  complexId: string;
  address: string;
  apartment: string;
  residentId: string;
  residentName: string;
  residentPhone: string;
  category: string;
  title: string;
  description: string;
  priority: RequestPriority;
  assigneeId?: string;
  assigneeName?: string;
  status: RequestStatus;
  dueAt: string;
  photos: string[];
  comments: { id: string; author: string; text: string; date: string }[];
  history: RequestHistory[];
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  phone: string;
  complexId: string;
  activeTasks: number;
}

export interface Payment {
  id: string;
  apartmentId: string;
  resident: string;
  complexId: string;
  type: "charge" | "payment";
  amount: number;
  date: string;
  status: "paid" | "partial" | "overdue";
  period: string;
}

export interface AppNotification {
  id: string;
  type: "request" | "message" | "payment" | "announcement";
  title: string;
  text: string;
  date: string;
  read: boolean;
  target?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: string;
  text: string;
  date: string;
  mine: boolean;
}

export interface ParkingSpace {
  id: string;
  number: string;
  apartment: string;
  owner: string;
  car: string;
  status: "free" | "occupied" | "reserved" | "unavailable";
}

export interface CleaningTask {
  id: string;
  zone: string;
  employee: string;
  date: string;
  time: string;
  work: string;
  status: "planned" | "inProgress" | "completed" | "overdue";
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  text: string;
  kind: "water" | "work" | "money" | "meeting";
  published: boolean;
  date: string;
  author?: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  mine: boolean;
  time: string;
  sender?: string;
}

export interface Conversation {
  id: string;
  name: string;
  role: string;
  text: string;
  time: string;
  unread: number;
  messages: ChatMessage[];
}

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  complexId?: string;
  apartment?: string;
  position?: string;
}

export interface RolePermission {
  role: Role;
  permission: string;
  allowed: boolean;
}
export interface Request {
  id?: number; 
  title: string;
  description: string;
  status: 'Новая' | 'В работе' | 'Выполнена';
  priority: 'Низкий' | 'Средний' | 'Высокий' | 'Критический';
  complexId: number;
  createdAt?: Date;
}