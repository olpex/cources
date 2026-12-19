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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      announcement_subscriptions: {
        Row: {
          course_id: string
          created_at: string
          email: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
          id?: string
          name?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string
          course_id: string
          created_at: string
          id: string
          links: string
          sent_count: number
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          course_id: string
          created_at?: string
          id?: string
          links?: string
          sent_count?: number
          title: string
        }
        Update: {
          body?: string
          course_id?: string
          created_at?: string
          id?: string
          links?: string
          sent_count?: number
          title?: string
        }
        Relationships: []
      }
      course_subscriptions: {
        Row: {
          course_id: string
          created_at: string
          email: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
          id?: string
          name?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      forum_bans: {
        Row: {
          created_at: string
          email: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          reason?: string
        }
        Update: {
          created_at?: string
          email?: string
          reason?: string
        }
        Relationships: []
      }
      forum_broadcasts: {
        Row: {
          body: string
          course_id: string | null
          created_at: string
          id: string
          sent_count: number
          subject: string
        }
        ComputedFields: never
        Insert: {
          body: string
          course_id?: string | null
          created_at?: string
          id?: string
          sent_count?: number
          subject: string
        }
        Update: {
          body?: string
          course_id?: string | null
          created_at?: string
          id?: string
          sent_count?: number
          subject?: string
        }
        Relationships: []
      }
      forum_replies: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          edited_at: string | null
          id: string
          is_teacher: boolean
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          body: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_teacher?: boolean
          thread_id: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_teacher?: boolean
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_replies_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_threads: {
        Row: {
          author_id: string
          author_name: string
          body: string
          category: string
          course_id: string | null
          created_at: string
          edited_at: string | null
          id: string
          is_closed: boolean
          is_private: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string
          body: string
          category?: string
          course_id?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_closed?: boolean
          is_private?: boolean
          title: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          category?: string
          course_id?: string | null
          created_at?: string
          edited_at?: string | null
          id?: string
          is_closed?: boolean
          is_private?: boolean
          title?: string
        }
        Relationships: []
      }
      practical_submissions: {
        Row: {
          ai_score: number | null
          answer: string
          course_id: string
          created_at: string
          email: string
          feedback: string | null
          files: NonNullable<Json>
          has_image: boolean
          id: string
          links: string
          module_id: string
          module_title: string
          status: string
          student_name: string
          teacher_score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_score?: number | null
          answer?: string
          course_id: string
          created_at?: string
          email: string
          feedback?: string | null
          files?: NonNullable<Json>
          has_image?: boolean
          id?: string
          links?: string
          module_id: string
          module_title?: string
          status?: string
          student_name: string
          teacher_score?: number | null
          user_id: string
        }
        Update: {
          ai_score?: number | null
          answer?: string
          course_id?: string
          created_at?: string
          email?: string
          feedback?: string | null
          files?: NonNullable<Json>
          has_image?: boolean
          id?: string
          links?: string
          module_id?: string
          module_title?: string
          status?: string
          student_name?: string
          teacher_score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_content_backup_20261220: {
        Row: {
          data: Json | null
          id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          data?: Json | null
          id?: string | null
          updated_at?: string | null
        }
        Update: {
          data?: Json | null
          id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      student_codes: {
        Row: {
          attempts: number
          code_hash: string
          course_id: string | null
          created_at: string
          email: string
          expires_at: string
          full_name: string
          id: string
          role: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          course_id?: string | null
          created_at?: string
          email: string
          expires_at: string
          full_name?: string
          id?: string
          role?: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          course_id?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          full_name?: string
          id?: string
          role?: string
          used_at?: string | null
        }
        Relationships: []
      }
      student_devices: {
        Row: {
          course_id: string | null
          created_at: string
          email: string
          id: string
          last_seen_at: string
          revoked_at: string | null
          role: string
          token_hash: string
          user_agent: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          email: string
          id?: string
          last_seen_at?: string
          revoked_at?: string | null
          role?: string
          token_hash: string
          user_agent?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          email?: string
          id?: string
          last_seen_at?: string
          revoked_at?: string | null
          role?: string
          token_hash?: string
          user_agent?: string
        }
        Relationships: []
      }
      student_registrations: {
        Row: {
          course_id: string
          created_at: string
          email: string
          ended_at: string | null
          full_name: string
          id: string
          note: string
          status: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
          ended_at?: string | null
          full_name?: string
          id?: string
          note?: string
          status?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
          ended_at?: string | null
          full_name?: string
          id?: string
          note?: string
          status?: string
        }
        Relationships: []
      }
      subscription_allows: {
        Row: {
          course_id: string
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      subscription_blocks: {
        Row: {
          course_id: string
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          email: string
        }
        Update: {
          course_id?: string
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      test_result_exclusions: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      thread_watchers: {
        Row: {
          created_at: string
          email: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "thread_watchers_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "forum_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_thread: { Args: { _thread_id: string }; Returns: boolean }
      course_card: { Args: { _course: Json }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_banned: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_sub_blocked: { Args: { _course_id: string }; Returns: boolean }
      practical_scores: {
        Args: { _course_id: string }
        Returns: {
          created_at: string
          id: string
          module_id: string
          module_title: string
          score: number
          student_name: string
        }[]
      }
      read_course_content: { Args: Record<PropertyKey, never>; Returns: Json }
      student_active_course: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      student_has_registration: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      student_is_teacher_email: { Args: { _email: string }; Returns: boolean }
      thread_open: { Args: { _thread_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "teacher"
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
      app_role: ["teacher"],
    },
  },
} as const
