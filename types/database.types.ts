// TODO: Thay bằng file auto-generated từ Supabase CLI khi đã liên kết DB (`npx supabase gen types typescript ...`)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: string;
          full_name: string | null;
          phone: string | null;
          national_id: string | null;
          date_of_birth: string | null;
          address: string | null;
          avatar_url: string | null;
          is_locked: boolean;
          locked_until: string | null;
          lock_reason: string | null;
          created_at: string;
          updated_at: string;
          username: string | null;
        };
        Insert: {
          id: string;
          role?: string;
          full_name?: string | null;
          phone?: string | null;
          national_id?: string | null;
          date_of_birth?: string | null;
          address?: string | null;
          avatar_url?: string | null;
          is_locked?: boolean;
          locked_until?: string | null;
          lock_reason?: string | null;
          created_at?: string;
          updated_at?: string;
          username?: string | null;
        };
        Update: {
          id?: string;
          role?: string;
          full_name?: string | null;
          phone?: string | null;
          national_id?: string | null;
          date_of_birth?: string | null;
          address?: string | null;
          avatar_url?: string | null;
          is_locked?: boolean;
          locked_until?: string | null;
          lock_reason?: string | null;
          created_at?: string;
          updated_at?: string;
          username?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}