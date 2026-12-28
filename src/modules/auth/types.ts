export type Role = 'admin' | 'client';

/** Who is signed in. Role comes from public.profiles in the database. */
export interface Session {
  userId: string;
  role: Role;
  email: string;
  name?: string;
}

export type AuthTab = 'signin' | 'signup' | 'forgot';
