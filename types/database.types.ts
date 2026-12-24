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
          member_code: string | null;
          rank: string;
          contribution_points: number;
          locked_from: string | null;
          last_login_at: string | null;
          email: string | null;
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
          member_code?: string | null;
          rank?: string;
          contribution_points?: number;
          locked_from?: string | null;
          last_login_at?: string | null;
          email?: string | null;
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
          member_code?: string | null;
          rank?: string;
          contribution_points?: number;
          locked_from?: string | null;
          last_login_at?: string | null;
          email?: string | null;
        };
        Relationships: [];
      };
      contribution_point_logs: {
        Row: {
          id: string;
          user_id: string;
          rule_code: string;
          points_delta: number;
          reason: string | null;
          reference_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          rule_code: string;
          points_delta: number;
          reason?: string | null;
          reference_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          rule_code?: string;
          points_delta?: number;
          reason?: string | null;
          reference_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'contribution_point_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contribution_point_logs_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      adjust_contribution_points: {
        Args: {
          p_member_id: string;
          p_rule_code: string;
          p_points_delta: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}