// Database types for supabase-js, matching supabase/migrations.
// Verified against `supabase gen types typescript --remote=<db-url>`: same
// tables, columns, nullability and relationships. Kept by hand because it is
// stricter: CHECK-constrained text columns (ai_check, kind, preferred_language)
// are typed as their allowed values instead of plain `string`.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AppRole = "manager" | "employee";
export type LanguageCode = "en" | "hi" | "mr" | "ta" | "te" | "bn" | "gu" | "kn";
export type AiCheckStatus = "passed" | "overridden" | "unavailable" | "not_run";
export type AiInsightKind = "brief" | "team_pulse" | "summary" | "translation";

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5";
  };
  public: {
    Tables: {
      app_users: {
        Row: {
          id: string;
          username: string;
          full_name: string;
          job_title: string;
          role: AppRole;
          preferred_language: LanguageCode;
          manager_id: string | null;
          joined_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          username: string;
          full_name: string;
          job_title: string;
          role: AppRole;
          preferred_language?: LanguageCode;
          manager_id?: string | null;
          joined_on?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["app_users"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "app_users_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "app_users";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          employee_id: string;
          manager_id: string;
          period: string;
          output_quality: number;
          attendance: number;
          teamwork: number;
          overall: number;
          comment: string;
          focus_item: string | null;
          ai_assisted: boolean;
          ai_check: AiCheckStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          manager_id: string;
          period: string;
          output_quality: number;
          attendance: number;
          teamwork: number;
          comment: string;
          focus_item?: string | null;
          ai_assisted?: boolean;
          ai_check?: AiCheckStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "reviews_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "app_users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "app_users";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_insights: {
        Row: {
          id: string;
          kind: AiInsightKind;
          subject_key: string;
          input_hash: string;
          content: Json;
          model: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          kind: AiInsightKind;
          subject_key: string;
          input_hash: string;
          content: Json;
          model: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_insights"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type AppUserRow = Database["public"]["Tables"]["app_users"]["Row"];
export type ReviewRow = Database["public"]["Tables"]["reviews"]["Row"];
export type ReviewInsert = Database["public"]["Tables"]["reviews"]["Insert"];
export type AiInsightRow = Database["public"]["Tables"]["ai_insights"]["Row"];
