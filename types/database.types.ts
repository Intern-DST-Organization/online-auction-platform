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
          deleted_at: string | null;
          delete_reason: string | null;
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
          deleted_at?: string | null;
          delete_reason?: string | null;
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
          deleted_at?: string | null;
          delete_reason?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          seller_id: string;
          category_id: string | null;
          title: string;
          description: string | null;
          starting_price: number;
          current_price: number | null;
          bid_step: number;
          start_time: string | null;
          end_time: string | null;
          approval_status: string;
          reject_reason: string | null;
          is_hot: boolean;
          created_at: string;
          updated_at: string;
          auction_status: string | null;
          image_url: string | null;
          condition: string | null;
          deleted_at: string | null;
          delete_reason: string | null;
        };
        Insert: {
          id?: string;
          seller_id: string;
          category_id?: string | null;
          title: string;
          description?: string | null;
          starting_price: number;
          current_price?: number | null;
          bid_step: number;
          start_time?: string | null;
          end_time?: string | null;
          approval_status?: string;
          reject_reason?: string | null;
          is_hot?: boolean;
          created_at?: string;
          updated_at?: string;
          auction_status?: string | null;
          image_url?: string | null;
          condition?: string | null;
          deleted_at?: string | null;
          delete_reason?: string | null;
        };
        Update: {
          id?: string;
          seller_id?: string;
          category_id?: string | null;
          title?: string;
          description?: string | null;
          starting_price?: number;
          current_price?: number | null;
          bid_step?: number;
          start_time?: string | null;
          end_time?: string | null;
          approval_status?: string;
          reject_reason?: string | null;
          is_hot?: boolean;
          created_at?: string;
          updated_at?: string;
          auction_status?: string | null;
          image_url?: string | null;
          condition?: string | null;
          deleted_at?: string | null;
          delete_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'products_seller_id_fkey';
            columns: ['seller_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      comments: {
        Row: {
          id: string;
          product_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          user_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'comments_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'comments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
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