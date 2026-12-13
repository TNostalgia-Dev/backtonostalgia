export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      answer_aliases: {
        Row: {
          answer_id: number;
          id: number;
          label: string;
          normalized: string | null;
          question_id: number;
        };
        ComputedFields: never;
        Insert: {
          answer_id: number;
          id?: never;
          label: string;
          normalized?: never;
          question_id: number;
        };
        Update: {
          answer_id?: number;
          id?: never;
          label?: string;
          normalized?: never;
          question_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'answer_aliases_answer_id_fkey';
            columns: ['answer_id'];
            isOneToOne: false;
            referencedRelation: 'answers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'answer_aliases_question_id_fkey';
            columns: ['question_id'];
            isOneToOne: false;
            referencedRelation: 'questions';
            referencedColumns: ['id'];
          },
        ];
      };
      answers: {
        Row: {
          id: number;
          label: string;
          normalized: string | null;
          question_id: number;
          tier: Database['public']['Enums']['tier'];
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          label: string;
          normalized?: never;
          question_id: number;
          tier: Database['public']['Enums']['tier'];
        };
        Update: {
          id?: never;
          label?: string;
          normalized?: never;
          question_id?: number;
          tier?: Database['public']['Enums']['tier'];
        };
        Relationships: [
          {
            foreignKeyName: 'answers_question_id_fkey';
            columns: ['question_id'];
            isOneToOne: false;
            referencedRelation: 'questions';
            referencedColumns: ['id'];
          },
        ];
      };
      days: {
        Row: {
          challenge_date: string;
          number: number;
        };
        ComputedFields: never;
        Insert: {
          challenge_date: string;
          number: number;
        };
        Update: {
          challenge_date?: string;
          number?: number;
        };
        Relationships: [];
      };
      group_bans: {
        Row: {
          group_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: number;
          user_id: string;
        };
        Update: {
          group_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'group_bans_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
        ];
      };
      group_join_failures: {
        Row: {
          failed_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          failed_at: string;
          user_id: string;
        };
        Update: {
          failed_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          group_id: number;
          id: number;
          is_admin: boolean;
          joined_at: string;
          nickname: string;
          nickname_key: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: number;
          id?: never;
          is_admin?: boolean;
          joined_at?: string;
          nickname: string;
          nickname_key?: never;
          user_id: string;
        };
        Update: {
          group_id?: number;
          id?: never;
          is_admin?: boolean;
          joined_at?: string;
          nickname?: string;
          nickname_key?: never;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'group_members_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
        ];
      };
      groups: {
        Row: {
          code: string;
          created_at: string;
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: never;
          name: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: never;
          name?: string;
        };
        Relationships: [];
      };
      plays: {
        Row: {
          challenge_date: string;
          completed_at: string | null;
          fact_id: string | null;
          id: number;
          started_at: string;
          total_points: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_date: string;
          completed_at?: string | null;
          fact_id?: string | null;
          id?: never;
          started_at?: string;
          total_points?: number | null;
          user_id: string;
        };
        Update: {
          challenge_date?: string;
          completed_at?: string | null;
          fact_id?: string | null;
          id?: never;
          started_at?: string;
          total_points?: number | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'plays_challenge_date_fkey';
            columns: ['challenge_date'];
            isOneToOne: false;
            referencedRelation: 'days';
            referencedColumns: ['challenge_date'];
          },
          {
            foreignKeyName: 'plays_fact_id_fkey';
            columns: ['fact_id'];
            isOneToOne: false;
            referencedRelation: 'year_facts';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          user_id: string;
          username: string | null;
          username_changed_at: string | null;
          username_key: string | null;
        };
        ComputedFields: never;
        Insert: {
          user_id: string;
          username?: string | null;
          username_changed_at?: string | null;
          username_key?: never;
        };
        Update: {
          user_id?: string;
          username?: string | null;
          username_changed_at?: string | null;
          username_key?: never;
        };
        Relationships: [];
      };
      question_attempts: {
        Row: {
          closed_at: string | null;
          ends_at: string;
          id: number;
          play_id: number;
          points: number | null;
          question_id: number;
          reading_ends_at: string;
          suggestions: number;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          ends_at: string;
          id?: never;
          play_id: number;
          points?: number | null;
          question_id: number;
          reading_ends_at: string;
          suggestions?: number;
        };
        Update: {
          closed_at?: string | null;
          ends_at?: string;
          id?: never;
          play_id?: number;
          points?: number | null;
          question_id?: number;
          reading_ends_at?: string;
          suggestions?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'question_attempts_play_id_fkey';
            columns: ['play_id'];
            isOneToOne: false;
            referencedRelation: 'plays';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'question_attempts_question_id_fkey';
            columns: ['question_id'];
            isOneToOne: false;
            referencedRelation: 'questions';
            referencedColumns: ['id'];
          },
        ];
      };
      questions: {
        Row: {
          challenge_date: string;
          id: number;
          position: number;
          prompt: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_date: string;
          id?: never;
          position: number;
          prompt: string;
        };
        Update: {
          challenge_date?: string;
          id?: never;
          position?: number;
          prompt?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'questions_challenge_date_fkey';
            columns: ['challenge_date'];
            isOneToOne: false;
            referencedRelation: 'days';
            referencedColumns: ['challenge_date'];
          },
        ];
      };
      submissions: {
        Row: {
          answer_id: number;
          attempt_id: number;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          answer_id: number;
          attempt_id: number;
          created_at?: string;
        };
        Update: {
          answer_id?: number;
          attempt_id?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'submissions_answer_id_fkey';
            columns: ['answer_id'];
            isOneToOne: false;
            referencedRelation: 'answers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'submissions_attempt_id_fkey';
            columns: ['attempt_id'];
            isOneToOne: false;
            referencedRelation: 'question_attempts';
            referencedColumns: ['id'];
          },
        ];
      };
      year_facts: {
        Row: {
          category: string;
          id: string;
          image_alt: string | null;
          image_author: string | null;
          image_height: number | null;
          image_license: string | null;
          image_license_url: string | null;
          image_page_url: string | null;
          image_path: string | null;
          image_width: number | null;
          more_info: string;
          scope: string;
          text: string;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          id: string;
          image_alt?: string | null;
          image_author?: string | null;
          image_height?: number | null;
          image_license?: string | null;
          image_license_url?: string | null;
          image_page_url?: string | null;
          image_path?: string | null;
          image_width?: number | null;
          more_info: string;
          scope: string;
          text: string;
          year: number;
        };
        Update: {
          category?: string;
          id?: string;
          image_alt?: string | null;
          image_author?: string | null;
          image_height?: number | null;
          image_license?: string | null;
          image_license_url?: string | null;
          image_page_url?: string | null;
          image_path?: string | null;
          image_width?: number | null;
          more_info?: string;
          scope?: string;
          text?: string;
          year?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_block_username: { Args: { p_username: string }; Returns: Json };
      bn_normalize: { Args: { input: string }; Returns: string };
      challenge_date_at: { Args: { ts: string }; Returns: string };
      challenge_day_start: { Args: { d: string }; Returns: string };
      clear_username: { Args: Record<PropertyKey, never>; Returns: Json };
      content_image_credits: { Args: { p_decade: number }; Returns: Json };
      content_upsert_day: {
        Args: { p_date: string; p_number: number; p_questions: Json };
        Returns: string;
      };
      content_upsert_year_facts: {
        Args: { p_facts: Json; p_year: number };
        Returns: Json;
      };
      create_group: {
        Args: { p_name: string; p_nickname: string };
        Returns: Json;
      };
      current_challenge_date: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      expel_member: {
        Args: { p_group_id: number; p_member_id: number };
        Returns: Json;
      };
      find_group: { Args: { p_code: string }; Returns: Json };
      finish_question: { Args: { p_attempt_id: number }; Returns: Json };
      get_day_results: { Args: { p_date?: string }; Returns: Json };
      get_group: { Args: { p_group_id: number }; Returns: Json };
      get_group_ranking: {
        Args: { p_group_id: number; p_period: string };
        Returns: Json;
      };
      get_member_answers: {
        Args: { p_group_id: number; p_member_id: number };
        Returns: Json;
      };
      get_my_groups: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_profile: { Args: Record<PropertyKey, never>; Returns: Json };
      get_my_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      get_ranking: { Args: { p_period: string }; Returns: Json };
      get_today: { Args: Record<PropertyKey, never>; Returns: Json };
      join_group: {
        Args: { p_code: string; p_nickname: string };
        Returns: Json;
      };
      leave_group: { Args: { p_group_id: number }; Returns: Json };
      rename_group: {
        Args: { p_group_id: number; p_name: string };
        Returns: Json;
      };
      set_group_nickname: {
        Args: { p_group_id: number; p_nickname: string };
        Returns: Json;
      };
      set_username: { Args: { p_username: string }; Returns: Json };
      start_question: { Args: { p_position: number }; Returns: Json };
      submit_answer: {
        Args: { p_attempt_id: number; p_text: string };
        Returns: Json;
      };
      suggest_answer: {
        Args: { p_attempt_id: number; p_text: string };
        Returns: string;
      };
      tier_points: {
        Args: { t: Database['public']['Enums']['tier'] };
        Returns: number;
      };
    };
    Enums: {
      tier: 'siempre' | 'ayer' | 'retro' | 'vintage' | 'reliquia';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      tier: ['siempre', 'ayer', 'retro', 'vintage', 'reliquia'],
    },
  },
} as const;
