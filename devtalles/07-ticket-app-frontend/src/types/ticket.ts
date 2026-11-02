export interface Ticket {
  id: string;
  prefix: string;
  number: number;
  deskNumber: number | undefined;
  createdAt: Date;
  servedAt: Date | null;
}
