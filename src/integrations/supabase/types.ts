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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      attendance: {
        Row: {
          absence_note: string | null
          created_at: string
          date: string
          id: string
          is_justified: boolean
          recorded_hours: number | null
          school_id: string
          status: string
          student_course_id: string | null
          student_id: string
          time_slot_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          absence_note?: string | null
          created_at?: string
          date: string
          id?: string
          is_justified?: boolean
          recorded_hours?: number | null
          school_id: string
          status: string
          student_course_id?: string | null
          student_id: string
          time_slot_id: string
          updated_at?: string
        }
        Update: {
          absence_note?: string | null
          created_at?: string
          date?: string
          id?: string
          is_justified?: boolean
          recorded_hours?: number | null
          school_id?: string
          status?: string
          student_course_id?: string | null
          student_id?: string
          time_slot_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_course_id_fkey"
            columns: ["student_course_id"]
            isOneToOne: false
            referencedRelation: "student_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_time_slot_id_fkey"
            columns: ["time_slot_id"]
            isOneToOne: false
            referencedRelation: "time_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      completions: {
        Row: {
          course_name: string | null
          created_at: string
          end_date: string
          id: string
          school_id: string
          start_date: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          course_name?: string | null
          created_at?: string
          end_date?: string
          id?: string
          school_id: string
          start_date?: string | null
          student_id: string
        }
        Update: {
          course_name?: string | null
          created_at?: string
          end_date?: string
          id?: string
          school_id?: string
          start_date?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "completions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string
          id: string
          is_custom: boolean
          name: string
          workload: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_custom?: boolean
          name: string
          workload?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_custom?: boolean
          name?: string
          workload?: number
        }
        Relationships: []
      }
      elisa_trial_schedule: {
        Row: {
          created_at: string
          extra_lessons: number
          id: string
          lesson_date: string
          observation: string | null
          quantity: number
          school_id: string
          teacher_name: string
          times: string[]
          updated_at: string
          week_start: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extra_lessons?: number
          id?: string
          lesson_date: string
          observation?: string | null
          quantity?: number
          school_id: string
          teacher_name?: string
          times?: string[]
          updated_at?: string
          week_start?: never
        }
        Update: {
          created_at?: string
          extra_lessons?: number
          id?: string
          lesson_date?: string
          observation?: string | null
          quantity?: number
          school_id?: string
          teacher_name?: string
          times?: string[]
          updated_at?: string
          week_start?: never
        }
        Relationships: [
          {
            foreignKeyName: "elisa_trial_schedule_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      student_courses: {
        Row: {
          course_id: string | null
          created_at: string
          custom_course_name: string | null
          enrollment_date: string | null
          first_class_date: string | null
          id: string
          is_active: boolean
          payment_method: string | null
          rescue_contact_status: string | null
          rescue_flagged: boolean
          rescue_next_course_id: string | null
          rescue_observations: string | null
          school_id: string
          status: string
          student_id: string
          workload: number
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          custom_course_name?: string | null
          enrollment_date?: string | null
          first_class_date?: string | null
          id?: string
          is_active?: boolean
          payment_method?: string | null
          rescue_contact_status?: string | null
          rescue_flagged?: boolean
          rescue_next_course_id?: string | null
          rescue_observations?: string | null
          school_id: string
          status?: string
          student_id: string
          workload?: number
        }
        Update: {
          course_id?: string | null
          created_at?: string
          custom_course_name?: string | null
          enrollment_date?: string | null
          first_class_date?: string | null
          id?: string
          is_active?: boolean
          payment_method?: string | null
          rescue_contact_status?: string | null
          rescue_flagged?: boolean
          rescue_next_course_id?: string | null
          rescue_observations?: string | null
          school_id?: string
          status?: string
          student_id?: string
          workload?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_courses_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_courses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_observations: {
        Row: {
          created_at: string
          id: string
          observation: string
          school_id: string
          source: string | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          observation: string
          school_id: string
          source?: string | null
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          observation?: string
          school_id?: string
          source?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_observations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_observations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_schedules: {
        Row: {
          created_at: string
          id: string
          school_id: string
          student_course_id: string | null
          student_id: string
          time_slot_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          school_id: string
          student_course_id?: string | null
          student_id: string
          time_slot_id: string
        }
        Update: {
          created_at?: string
          id?: string
          school_id?: string
          student_course_id?: string | null
          student_id?: string
          time_slot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_schedules_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_schedules_student_course_id_fkey"
            columns: ["student_course_id"]
            isOneToOne: false
            referencedRelation: "student_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_schedules_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_schedules_time_slot_id_fkey"
            columns: ["time_slot_id"]
            isOneToOne: false
            referencedRelation: "time_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          birth_date: string | null
          cep: string | null
          city: string | null
          cpf: string | null
          created_at: string
          full_name: string | null
          guardian_name: string | null
          guardian_phone: string | null
          house_number: string | null
          id: string
          is_active: boolean
          material_sent: boolean
          neighborhood: string | null
          phone: string | null
          photo_url: string | null
          school_id: string
          state: string | null
          street: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          cep?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          house_number?: string | null
          id?: string
          is_active?: boolean
          material_sent?: boolean
          neighborhood?: string | null
          phone?: string | null
          photo_url?: string | null
          school_id: string
          state?: string | null
          street?: string | null
          updated_at?: string
        }
        Update: {
          birth_date?: string | null
          cep?: string | null
          city?: string | null
          cpf?: string | null
          created_at?: string
          full_name?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          house_number?: string | null
          id?: string
          is_active?: boolean
          material_sent?: boolean
          neighborhood?: string | null
          phone?: string | null
          photo_url?: string | null
          school_id?: string
          state?: string | null
          street?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      time_slots: {
        Row: {
          day_of_week: string
          end_time: string
          id: string
          max_students: number
          start_time: string
        }
        ComputedFields: never
        Insert: {
          day_of_week: string
          end_time: string
          id?: string
          max_students?: number
          start_time: string
        }
        Update: {
          day_of_week?: string
          end_time?: string
          id?: string
          max_students?: number
          start_time?: string
        }
        Relationships: []
      }
      trial_lessons: {
        Row: {
          course: string | null
          created_at: string
          created_by_name: string | null
          created_by_user_id: string | null
          id: string
          lesson_date: string
          observations: string | null
          phone: string | null
          school_id: string
          status: string
          student_name: string
          time_slot: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course?: string | null
          created_at?: string
          created_by_name?: string | null
          created_by_user_id?: string | null
          id?: string
          lesson_date?: string
          observations?: string | null
          phone?: string | null
          school_id: string
          status?: string
          student_name: string
          time_slot?: string | null
          updated_at?: string
        }
        Update: {
          course?: string | null
          created_at?: string
          created_by_name?: string | null
          created_by_user_id?: string | null
          id?: string
          lesson_date?: string
          observations?: string | null
          phone?: string | null
          school_id?: string
          status?: string
          student_name?: string
          time_slot?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_lessons_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          display_name: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          display_name?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_schools: {
        Row: {
          created_at: string
          id: string
          school_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          school_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          school_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_schools_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      attendance_enrollment_date: { Args: { value: string }; Returns: string }
      can_access_elisa_agenda: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_manage_trial_lessons: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      current_user_school_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_student_course_payment: { Args: { _id: string }; Returns: string }
      get_student_pii: {
        Args: { _id: string }
        Returns: {
          cep: string
          city: string
          cpf: string
          guardian_name: string
          guardian_phone: string
          house_number: string
          neighborhood: string
          state: string
          street: string
        }[]
      }
      get_trial_lesson_phone: { Args: { _id: string }; Returns: string }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_school_access: { Args: { _school_id: string }; Returns: boolean }
      has_trial_lessons_all_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      list_login_schools: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          slug: string
        }[]
      }
      safe_legacy_attendance_enrollment: {
        Args: { lesson: string; school: string; student: string }
        Returns: string
      }
      students_with_attendance: {
        Args: { _student_ids: string[] }
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin" | "restricted" | "professor"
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
      app_role: ["admin", "restricted", "professor"],
    },
  },
} as const
