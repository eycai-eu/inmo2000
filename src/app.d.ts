type UserRole = 'ADMIN' | 'AGENT';

declare global {
  namespace App {
    interface Locals {
      user: { id: string; name: string; email: string; role: UserRole } | null;
    }
    interface PageData {
      user: { id: string; name: string; email: string; role: UserRole } | null;
    }
    interface Session {
      token: string;
    }
  }
}

export {};
