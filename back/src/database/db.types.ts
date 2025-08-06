export interface UserDb {
  id?: number;
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  creation_date: string;
  isActive?: boolean;
}
