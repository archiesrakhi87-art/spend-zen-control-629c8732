export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_billing: {
        Row: {
          account_id: string
          billing_interval: string
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          customer_id: string | null
          environment: string
          grace_period_ends_at: string | null
          is_lifetime: boolean
          paddle_subscription_id: string | null
          paddle_transaction_id: string | null
          plan_code: string
          provider: string
          status: string
          subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          billing_interval?: string
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          customer_id?: string | null
          environment?: string
          grace_period_ends_at?: string | null
          is_lifetime?: boolean
          paddle_subscription_id?: string | null
          paddle_transaction_id?: string | null
          plan_code: string
          provider?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          billing_interval?: string
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          customer_id?: string | null
          environment?: string
          grace_period_ends_at?: string | null
          is_lifetime?: boolean
          paddle_subscription_id?: string | null
          paddle_transaction_id?: string | null
          plan_code?: string
          provider?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_billing_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_billing_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["code"]
          },
        ]
      }
      account_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          account_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          role: Database["public"]["Enums"]["app_role"]
          status: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          account_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          role: Database["public"]["Enums"]["app_role"]
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          account_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_invitations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_members: {
        Row: {
          account_id: string
          created_at: string
          display_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          display_name?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          display_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_members_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"]
          approval_threshold_cents: number
          created_at: string
          created_by: string
          deletion_requested_at: string | null
          id: string
          name: string
          plan_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type: Database["public"]["Enums"]["account_type"]
          approval_threshold_cents?: number
          created_at?: string
          created_by: string
          deletion_requested_at?: string | null
          id?: string
          name: string
          plan_code: string
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"]
          approval_threshold_cents?: number
          created_at?: string
          created_by?: string
          deletion_requested_at?: string | null
          id?: string
          name?: string
          plan_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["code"]
          },
        ]
      }
      approval_requests: {
        Row: {
          account_id: string
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          category: string
          cost_cents: number
          created_at: string
          currency: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          next_renewal_date: string | null
          notes: string | null
          requested_by: string
          status: string
          subscription_id: string | null
          updated_at: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          category: string
          cost_cents?: number
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          next_renewal_date?: string | null
          notes?: string | null
          requested_by: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
          vendor: string
        }
        Update: {
          account_id?: string
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          category?: string
          cost_cents?: number
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          next_renewal_date?: string | null
          notes?: string | null
          requested_by?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "approval_requests_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_requests_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          account_id: string
          action: string
          actor_user_id: string | null
          created_at: string
          entity: string | null
          entity_id: string | null
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          account_id: string
          action: string
          actor_user_id?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          account_id?: string
          action?: string
          actor_user_id?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          audience: string
          billing_interval: string
          code: string
          created_at: string
          currency: string
          features: NonNullable<Json>
          has_approvals: boolean
          has_cost_allocation: boolean
          has_csv_export: boolean
          household_limit: number | null
          is_active: boolean
          is_contact_sales: boolean
          is_metered: boolean
          limits: NonNullable<Json>
          metered_seat_price_cents: number
          metered_unit: string | null
          metered_unit_price_cents: number
          name: string
          paddle_price_id_metered: string | null
          paddle_price_id_metered_seat: string | null
          paddle_price_id_month: string | null
          paddle_price_id_once: string | null
          paddle_price_id_year: string | null
          price_monthly_cents: number
          price_once_cents: number
          price_yearly_cents: number
          seat_limit: number | null
          sort_order: number
          stripe_price_id_metered: string | null
          stripe_price_id_metered_seat: string | null
          stripe_price_id_month: string | null
          stripe_price_id_once: string | null
          stripe_price_id_year: string | null
          stripe_product_id: string | null
          subscription_limit: number | null
          tagline: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          billing_interval?: string
          code: string
          created_at?: string
          currency?: string
          features?: NonNullable<Json>
          has_approvals?: boolean
          has_cost_allocation?: boolean
          has_csv_export?: boolean
          household_limit?: number | null
          is_active?: boolean
          is_contact_sales?: boolean
          is_metered?: boolean
          limits?: NonNullable<Json>
          metered_seat_price_cents?: number
          metered_unit?: string | null
          metered_unit_price_cents?: number
          name: string
          paddle_price_id_metered?: string | null
          paddle_price_id_metered_seat?: string | null
          paddle_price_id_month?: string | null
          paddle_price_id_once?: string | null
          paddle_price_id_year?: string | null
          price_monthly_cents?: number
          price_once_cents?: number
          price_yearly_cents?: number
          seat_limit?: number | null
          sort_order?: number
          stripe_price_id_metered?: string | null
          stripe_price_id_metered_seat?: string | null
          stripe_price_id_month?: string | null
          stripe_price_id_once?: string | null
          stripe_price_id_year?: string | null
          stripe_product_id?: string | null
          subscription_limit?: number | null
          tagline?: string | null
        }
        Update: {
          audience?: string
          billing_interval?: string
          code?: string
          created_at?: string
          currency?: string
          features?: NonNullable<Json>
          has_approvals?: boolean
          has_cost_allocation?: boolean
          has_csv_export?: boolean
          household_limit?: number | null
          is_active?: boolean
          is_contact_sales?: boolean
          is_metered?: boolean
          limits?: NonNullable<Json>
          metered_seat_price_cents?: number
          metered_unit?: string | null
          metered_unit_price_cents?: number
          name?: string
          paddle_price_id_metered?: string | null
          paddle_price_id_metered_seat?: string | null
          paddle_price_id_month?: string | null
          paddle_price_id_once?: string | null
          paddle_price_id_year?: string | null
          price_monthly_cents?: number
          price_once_cents?: number
          price_yearly_cents?: number
          seat_limit?: number | null
          sort_order?: number
          stripe_price_id_metered?: string | null
          stripe_price_id_metered_seat?: string | null
          stripe_price_id_month?: string | null
          stripe_price_id_once?: string | null
          stripe_price_id_year?: string | null
          stripe_product_id?: string | null
          subscription_limit?: number | null
          tagline?: string | null
        }
        Relationships: []
      }
      notification_prefs: {
        Row: {
          account_id: string
          channel: string
          created_at: string
          enabled: boolean
          id: string
          threshold_type: string
          threshold_value: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          channel?: string
          created_at?: string
          enabled?: boolean
          id?: string
          threshold_type: string
          threshold_value: number
          user_id: string
        }
        Update: {
          account_id?: string
          channel?: string
          created_at?: string
          enabled?: boolean
          id?: string
          threshold_type?: string
          threshold_value?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_prefs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          account_id: string
          body: string
          created_at: string
          event_date: string
          id: string
          read_at: string | null
          subscription_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          body: string
          created_at?: string
          event_date?: string
          id?: string
          read_at?: string | null
          subscription_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          account_id?: string
          body?: string
          created_at?: string
          event_date?: string
          id?: string
          read_at?: string | null
          subscription_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      outbound_emails: {
        Row: {
          account_id: string | null
          created_at: string
          error_message: string | null
          id: string
          payload: NonNullable<Json>
          sent_at: string | null
          status: string
          subject: string
          template: string
          to_email: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          subject: string
          template: string
          to_email: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          payload?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          subject?: string
          template?: string
          to_email?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outbound_emails_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      payments_webhook_events: {
        Row: {
          account_id: string | null
          error_message: string | null
          event_id: string | null
          event_type: string | null
          id: string
          livemode: boolean | null
          received_at: string
          signature_header: string | null
          signature_valid: boolean
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string
          livemode?: boolean | null
          received_at?: string
          signature_header?: string | null
          signature_valid?: boolean
          status?: string
        }
        Update: {
          account_id?: string | null
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string
          livemode?: boolean | null
          received_at?: string
          signature_header?: string | null
          signature_valid?: boolean
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_webhook_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_webhook_events: {
        Row: {
          account_id: string | null
          error_message: string | null
          event_id: string | null
          event_type: string | null
          id: string
          livemode: boolean | null
          received_at: string
          signature_header: string | null
          signature_valid: boolean
          status: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string
          livemode?: boolean | null
          received_at?: string
          signature_header?: string | null
          signature_valid?: boolean
          status?: string
        }
        Update: {
          account_id?: string | null
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          id?: string
          livemode?: boolean | null
          received_at?: string
          signature_header?: string | null
          signature_valid?: boolean
          status?: string
        }
        Relationships: []
      }
      subscription_price_history: {
        Row: {
          account_id: string
          changed_at: string
          id: string
          new_cost_cents: number
          old_cost_cents: number
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          changed_at?: string
          id?: string
          new_cost_cents: number
          old_cost_cents: number
          subscription_id: string
        }
        Update: {
          account_id?: string
          changed_at?: string
          id?: string
          new_cost_cents?: number
          old_cost_cents?: number
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_price_history_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_price_history_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          account_id: string
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          category: string
          cost_cents: number
          created_at: string
          created_by: string
          currency: string
          id: string
          last_used_at: string | null
          next_renewal_date: string | null
          notes: string | null
          owner_user_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          category?: string
          cost_cents: number
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          last_used_at?: string | null
          next_renewal_date?: string | null
          notes?: string | null
          owner_user_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          vendor: string
        }
        Update: {
          account_id?: string
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          category?: string
          cost_cents?: number
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          last_used_at?: string | null
          next_renewal_date?: string | null
          notes?: string | null
          owner_user_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      account_type: "business" | "personal"
      app_role:
        | "owner"
        | "admin"
        | "finance_manager"
        | "approver"
        | "team_lead"
        | "member"
        | "household_manager"
        | "household_member"
      billing_cycle: "monthly" | "quarterly" | "yearly" | "weekly" | "custom"
      subscription_status: "active" | "paused" | "cancelled" | "trial"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_type: ["business", "personal"],
      app_role: [
        "owner",
        "admin",
        "finance_manager",
        "approver",
        "team_lead",
        "member",
        "household_manager",
        "household_member",
      ],
      billing_cycle: ["monthly", "quarterly", "yearly", "weekly", "custom"],
      subscription_status: ["active", "paused", "cancelled", "trial"],
    },
  },
} as const
