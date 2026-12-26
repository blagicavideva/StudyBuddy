export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      answer_votes: {
        Row: {
          answer_id: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          answer_id: string;
          user_id: string;
          value: number;
        };
        Update: {
          answer_id?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "answer_votes_answer_id_fkey";
            columns: ["answer_id"];
            isOneToOne: false;
            referencedRelation: "answers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "answer_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      answers: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          question_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          question_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          question_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "answers_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      catalog_suggestions: {
        Row: {
          created_at: string;
          details: string;
          faculty_id: string | null;
          id: string;
          kind: string;
          name: string;
          program_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string;
          faculty_id?: string | null;
          id?: string;
          kind: string;
          name: string;
          program_id?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          details?: string;
          faculty_id?: string | null;
          id?: string;
          kind?: string;
          name?: string;
          program_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "catalog_suggestions_faculty_id_fkey";
            columns: ["faculty_id"];
            isOneToOne: false;
            referencedRelation: "faculties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_suggestions_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalog_suggestions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      faculties: {
        Row: {
          code: string;
          id: string;
          name_en: string;
          name_sl: string;
          university_id: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          name_en: string;
          name_sl: string;
          university_id: string;
        };
        Update: {
          code?: string;
          id?: string;
          name_en?: string;
          name_sl?: string;
          university_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "faculties_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
        ];
      };
      group_events: {
        Row: {
          created_at: string;
          creator_id: string;
          description: string;
          ends_at: string | null;
          group_id: string;
          id: string;
          location: string;
          meeting_url: string | null;
          starts_at: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          creator_id?: string;
          description?: string;
          ends_at?: string | null;
          group_id: string;
          id?: string;
          location?: string;
          meeting_url?: string | null;
          starts_at: string;
          title: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          description?: string;
          ends_at?: string | null;
          group_id?: string;
          id?: string;
          location?: string;
          meeting_url?: string | null;
          starts_at?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_events_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_events_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_invites: {
        Row: {
          code_hash: string;
          created_at: string;
          expires_at: string;
          group_id: string;
          id: string;
          max_uses: number;
          revoked: boolean;
          uses: number;
        };
        ComputedFields: never;
        Insert: {
          code_hash: string;
          created_at?: string;
          expires_at?: string;
          group_id: string;
          id?: string;
          max_uses?: number;
          revoked?: boolean;
          uses?: number;
        };
        Update: {
          code_hash?: string;
          created_at?: string;
          expires_at?: string;
          group_id?: string;
          id?: string;
          max_uses?: number;
          revoked?: boolean;
          uses?: number;
        };
        Relationships: [
          {
            foreignKeyName: "group_invites_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          joined_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          joined_at?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          group_id?: string;
          joined_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_messages: {
        Row: {
          author_id: string;
          content: string;
          created_at: string;
          group_id: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          content: string;
          created_at?: string;
          group_id: string;
          id?: string;
        };
        Update: {
          author_id?: string;
          content?: string;
          created_at?: string;
          group_id?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_messages_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_messages_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      group_tasks: {
        Row: {
          completed_at: string | null;
          completed_by: string | null;
          created_at: string;
          creator_id: string;
          description: string;
          due_at: string | null;
          group_id: string;
          id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          creator_id?: string;
          description?: string;
          due_at?: string | null;
          group_id: string;
          id?: string;
          title: string;
        };
        Update: {
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          creator_id?: string;
          description?: string;
          due_at?: string | null;
          group_id?: string;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_tasks_completed_by_fkey";
            columns: ["completed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_tasks_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_tasks_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          meeting_mode: string;
          members_can_manage_events: boolean;
          name: string;
          owner_id: string;
          study_style: string;
          subject_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          meeting_mode?: string;
          members_can_manage_events?: boolean;
          name: string;
          owner_id: string;
          study_style?: string;
          subject_id: string;
          visibility?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          meeting_mode?: string;
          members_can_manage_events?: boolean;
          name?: string;
          owner_id?: string;
          study_style?: string;
          subject_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "groups_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "groups_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      materials: {
        Row: {
          author_id: string;
          content: string;
          created_at: string;
          group_id: string;
          id: string;
          kind: string;
          mime_type: string | null;
          resource_url: string | null;
          size_bytes: number | null;
          storage_path: string | null;
          study_year: number | null;
          subject_id: string;
          title: string;
          topic: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          content?: string;
          created_at?: string;
          group_id: string;
          id?: string;
          kind: string;
          mime_type?: string | null;
          resource_url?: string | null;
          size_bytes?: number | null;
          storage_path?: string | null;
          study_year?: number | null;
          subject_id: string;
          title: string;
          topic?: string;
        };
        Update: {
          author_id?: string;
          content?: string;
          created_at?: string;
          group_id?: string;
          id?: string;
          kind?: string;
          mime_type?: string | null;
          resource_url?: string | null;
          size_bytes?: number | null;
          storage_path?: string | null;
          study_year?: number | null;
          subject_id?: string;
          title?: string;
          topic?: string;
        };
        Relationships: [
          {
            foreignKeyName: "materials_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "materials_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "materials_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_calendar_events: {
        Row: {
          created_at: string;
          description: string;
          ends_at: string;
          id: string;
          location: string;
          starts_at: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          ends_at: string;
          id?: string;
          location?: string;
          starts_at: string;
          title: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          ends_at?: string;
          id?: string;
          location?: string;
          starts_at?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_calendar_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      personal_notes: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          subject_id: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content?: string;
          created_at?: string;
          id?: string;
          subject_id?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          subject_id?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "personal_notes_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "personal_notes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      poll_options: {
        Row: {
          ends_at: string | null;
          id: string;
          label: string;
          location: string;
          poll_id: string;
          starts_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          ends_at?: string | null;
          id?: string;
          label: string;
          location?: string;
          poll_id: string;
          starts_at?: string | null;
        };
        Update: {
          ends_at?: string | null;
          id?: string;
          label?: string;
          location?: string;
          poll_id?: string;
          starts_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "poll_options_poll_id_fkey";
            columns: ["poll_id"];
            isOneToOne: false;
            referencedRelation: "polls";
            referencedColumns: ["id"];
          },
        ];
      };
      poll_votes: {
        Row: {
          option_id: string;
          poll_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          option_id: string;
          poll_id: string;
          user_id: string;
        };
        Update: {
          option_id?: string;
          poll_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey";
            columns: ["option_id"];
            isOneToOne: false;
            referencedRelation: "poll_options";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "poll_votes_poll_id_fkey";
            columns: ["poll_id"];
            isOneToOne: false;
            referencedRelation: "polls";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "poll_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      polls: {
        Row: {
          author_id: string;
          closes_at: string;
          converted_at: string | null;
          created_at: string;
          event_id: string | null;
          group_id: string;
          id: string;
          kind: string;
          multiple: boolean;
          question: string;
          revision: number;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          closes_at: string;
          converted_at?: string | null;
          created_at?: string;
          event_id?: string | null;
          group_id: string;
          id?: string;
          kind: string;
          multiple?: boolean;
          question: string;
          revision?: number;
        };
        Update: {
          author_id?: string;
          closes_at?: string;
          converted_at?: string | null;
          created_at?: string;
          event_id?: string | null;
          group_id?: string;
          id?: string;
          kind?: string;
          multiple?: boolean;
          question?: string;
          revision?: number;
        };
        Relationships: [
          {
            foreignKeyName: "polls_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "polls_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: true;
            referencedRelation: "group_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "polls_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      pomodoro_sessions: {
        Row: {
          active_intervals: NonNullable<Json>;
          completed: boolean;
          created_at: string;
          duration_seconds: number;
          finished_at: string;
          id: string;
          kind: string;
          started_at: string;
          subject_id: string | null;
          target_seconds: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active_intervals: NonNullable<Json>;
          completed: boolean;
          created_at?: string;
          duration_seconds: number;
          finished_at: string;
          id: string;
          kind: string;
          started_at: string;
          subject_id?: string | null;
          target_seconds: number;
          user_id: string;
        };
        Update: {
          active_intervals?: NonNullable<Json>;
          completed?: boolean;
          created_at?: string;
          duration_seconds?: number;
          finished_at?: string;
          id?: string;
          kind?: string;
          started_at?: string;
          subject_id?: string | null;
          target_seconds?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pomodoro_sessions_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pomodoro_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pomodoro_settings: {
        Row: {
          focus_minutes: number;
          long_break_minutes: number;
          short_break_minutes: number;
          sound_enabled: boolean;
          timezone: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          focus_minutes?: number;
          long_break_minutes?: number;
          short_break_minutes?: number;
          sound_enabled?: boolean;
          timezone?: string;
          user_id?: string;
        };
        Update: {
          focus_minutes?: number;
          long_break_minutes?: number;
          short_break_minutes?: number;
          sound_enabled?: boolean;
          timezone?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pomodoro_settings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          display_name: string;
          faculty_id: string | null;
          id: string;
          locale: string;
          program_id: string | null;
          study_track: string | null;
          study_year: number | null;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          display_name: string;
          faculty_id?: string | null;
          id: string;
          locale?: string;
          program_id?: string | null;
          study_track?: string | null;
          study_year?: number | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          display_name?: string;
          faculty_id?: string | null;
          id?: string;
          locale?: string;
          program_id?: string | null;
          study_track?: string | null;
          study_year?: number | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_faculty_id_fkey";
            columns: ["faculty_id"];
            isOneToOne: false;
            referencedRelation: "faculties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_program_id_faculty_id_fkey";
            columns: ["program_id", "faculty_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id", "faculty_id"];
          },
        ];
      };
      program_subjects: {
        Row: {
          academic_year: string;
          created_at: string;
          id: string;
          kind: string;
          program_id: string;
          semester: string;
          source_updated_at: string;
          source_url: string;
          study_year: number;
          subject_id: string;
          track_code: string | null;
        };
        ComputedFields: never;
        Insert: {
          academic_year: string;
          created_at?: string;
          id?: string;
          kind?: string;
          program_id: string;
          semester: string;
          source_updated_at: string;
          source_url: string;
          study_year: number;
          subject_id: string;
          track_code?: string | null;
        };
        Update: {
          academic_year?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          program_id?: string;
          semester?: string;
          source_updated_at?: string;
          source_url?: string;
          study_year?: number;
          subject_id?: string;
          track_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "program_subjects_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_subjects_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          code: string | null;
          faculty_id: string;
          id: string;
          level: number | null;
          name_en: string;
          name_sl: string;
        };
        ComputedFields: never;
        Insert: {
          code?: string | null;
          faculty_id: string;
          id?: string;
          level?: number | null;
          name_en: string;
          name_sl: string;
        };
        Update: {
          code?: string | null;
          faculty_id?: string;
          id?: string;
          level?: number | null;
          name_en?: string;
          name_sl?: string;
        };
        Relationships: [
          {
            foreignKeyName: "programs_faculty_id_fkey";
            columns: ["faculty_id"];
            isOneToOne: false;
            referencedRelation: "faculties";
            referencedColumns: ["id"];
          },
        ];
      };
      question_tags: {
        Row: {
          question_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          question_id: string;
          tag_id: string;
        };
        Update: {
          question_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_tags_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      question_votes: {
        Row: {
          question_id: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          question_id: string;
          user_id: string;
          value: number;
        };
        Update: {
          question_id?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "question_votes_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          accepted_answer_id: string | null;
          author_id: string;
          body: string;
          created_at: string;
          group_id: string;
          id: string;
          subject_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_answer_id?: string | null;
          author_id: string;
          body: string;
          created_at?: string;
          group_id: string;
          id?: string;
          subject_id: string;
          title: string;
        };
        Update: {
          accepted_answer_id?: string | null;
          author_id?: string;
          body?: string;
          created_at?: string;
          group_id?: string;
          id?: string;
          subject_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "accepted_answer_same_question";
            columns: ["id", "accepted_answer_id"];
            isOneToOne: false;
            referencedRelation: "answers";
            referencedColumns: ["question_id", "id"];
          },
          {
            foreignKeyName: "questions_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_materials: {
        Row: {
          created_at: string;
          material_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          material_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          material_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_materials_material_id_fkey";
            columns: ["material_id"];
            isOneToOne: false;
            referencedRelation: "materials";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_materials_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_invitations: {
        Row: {
          created_at: string;
          ends_at: string;
          group_id: string | null;
          id: string;
          recipient_id: string;
          request_id: string;
          sender_id: string;
          source_request_id: string;
          starts_at: string;
          status: string;
          subject_id: string;
          topic: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at: string;
          group_id?: string | null;
          id?: string;
          recipient_id: string;
          request_id: string;
          sender_id: string;
          source_request_id: string;
          starts_at: string;
          status?: string;
          subject_id: string;
          topic: string;
        };
        Update: {
          created_at?: string;
          ends_at?: string;
          group_id?: string | null;
          id?: string;
          recipient_id?: string;
          request_id?: string;
          sender_id?: string;
          source_request_id?: string;
          starts_at?: string;
          status?: string;
          subject_id?: string;
          topic?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_invitations_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_invitations_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_invitations_request_id_fkey";
            columns: ["request_id"];
            isOneToOne: false;
            referencedRelation: "study_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_invitations_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_invitations_source_request_id_fkey";
            columns: ["source_request_id"];
            isOneToOne: false;
            referencedRelation: "study_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_invitations_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      study_preferences: {
        Row: {
          meeting_mode: string;
          study_style: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          meeting_mode?: string;
          study_style?: string;
          user_id: string;
        };
        Update: {
          meeting_mode?: string;
          study_style?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_requests: {
        Row: {
          created_at: string;
          ends_at: string;
          id: string;
          meeting_mode: string;
          starts_at: string;
          status: string;
          study_style: string;
          subject_id: string;
          topic: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at: string;
          id?: string;
          meeting_mode: string;
          starts_at: string;
          status?: string;
          study_style: string;
          subject_id: string;
          topic: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          ends_at?: string;
          id?: string;
          meeting_mode?: string;
          starts_at?: string;
          status?: string;
          study_style?: string;
          subject_id?: string;
          topic?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_requests_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subjects: {
        Row: {
          code: string | null;
          faculty_id: string;
          id: string;
          name_en: string;
          name_sl: string;
        };
        ComputedFields: never;
        Insert: {
          code?: string | null;
          faculty_id: string;
          id?: string;
          name_en: string;
          name_sl: string;
        };
        Update: {
          code?: string | null;
          faculty_id?: string;
          id?: string;
          name_en?: string;
          name_sl?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subjects_faculty_id_fkey";
            columns: ["faculty_id"];
            isOneToOne: false;
            referencedRelation: "faculties";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          group_id: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          id?: string;
          name: string;
        };
        Update: {
          group_id?: string;
          id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tags_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_profiles: {
        Row: {
          availability: string;
          bio: string;
          created_at: string;
          experience: string;
          is_active: boolean;
          meeting_mode: string;
          program_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          availability?: string;
          bio?: string;
          created_at?: string;
          experience?: string;
          is_active?: boolean;
          meeting_mode?: string;
          program_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          availability?: string;
          bio?: string;
          created_at?: string;
          experience?: string;
          is_active?: boolean;
          meeting_mode?: string;
          program_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_profiles_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_subjects: {
        Row: {
          created_at: string;
          program_subject_id: string;
          tutor_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          program_subject_id: string;
          tutor_id: string;
        };
        Update: {
          created_at?: string;
          program_subject_id?: string;
          tutor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_subjects_program_subject_id_fkey";
            columns: ["program_subject_id"];
            isOneToOne: false;
            referencedRelation: "program_subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_subjects_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "tutor_profiles";
            referencedColumns: ["user_id"];
          },
        ];
      };
      tutoring_requests: {
        Row: {
          created_at: string;
          group_id: string | null;
          id: string;
          message: string;
          program_subject_id: string;
          proposed_at: string;
          status: string;
          student_id: string;
          tutor_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          group_id?: string | null;
          id?: string;
          message: string;
          program_subject_id: string;
          proposed_at: string;
          status?: string;
          student_id: string;
          tutor_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          group_id?: string | null;
          id?: string;
          message?: string;
          program_subject_id?: string;
          proposed_at?: string;
          status?: string;
          student_id?: string;
          tutor_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutoring_requests_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: true;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutoring_requests_program_subject_id_fkey";
            columns: ["program_subject_id"];
            isOneToOne: false;
            referencedRelation: "program_subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutoring_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutoring_requests_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "tutor_profiles";
            referencedColumns: ["user_id"];
          },
        ];
      };
      universities: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          name_en: string;
          name_sl: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          name_en: string;
          name_sl: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          name_en?: string;
          name_sl?: string;
        };
        Relationships: [];
      };
      user_notifications: {
        Row: {
          body: string;
          created_at: string;
          group_id: string | null;
          href: string;
          id: string;
          kind: string;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          group_id?: string | null;
          href: string;
          id?: string;
          kind: string;
          read_at?: string | null;
          title: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          group_id?: string | null;
          href?: string;
          id?: string;
          kind?: string;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_notifications_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_subjects: {
        Row: {
          purpose: string;
          subject_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          purpose?: string;
          subject_id: string;
          user_id: string;
        };
        Update: {
          purpose?: string;
          subject_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_subjects_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_subjects_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      close_study_request: { Args: { p_id: string }; Returns: undefined };
      create_group_invite: {
        Args: { p_group_id: string };
        Returns: {
          code: string;
          expires_at: string;
          invite_id: string;
        }[];
      };
      create_study_group: {
        Args: {
          p_description?: string;
          p_meeting_mode?: string;
          p_name: string;
          p_study_style?: string;
          p_subject_id: string;
          p_visibility?: string;
        };
        Returns: string;
      };
      deactivate_tutor_profile: { Args: Record<PropertyKey, never>; Returns: undefined };
      discover_groups: {
        Args: { p_group_id?: string; p_query?: string; p_subject_id?: string };
        Returns: {
          description: string;
          id: string;
          member_count: number;
          my_role: string;
          name: string;
          subject_en: string;
          subject_id: string;
          subject_sl: string;
          visibility: string;
        }[];
      };
      discover_study_partners: {
        Args: { p_source: string };
        Returns: {
          display_name: string;
          ends_at: string;
          invitation_status: string;
          meeting_mode: string;
          overlap_seconds: number;
          request_id: string;
          score: number;
          starts_at: string;
          study_style: string;
          topic: string;
        }[];
      };
      discover_tutors: {
        Args: {
          p_faculty_id?: string;
          p_meeting_mode?: string;
          p_program_id?: string;
          p_study_year?: number;
          p_subject_id?: string;
        };
        Returns: {
          availability: string;
          bio: string;
          display_name: string;
          experience: string;
          kind: string;
          meeting_mode: string;
          program_id: string;
          program_name_en: string;
          program_name_sl: string;
          program_subject_id: string;
          semester: string;
          study_year: number;
          subject_id: string;
          subject_name_en: string;
          subject_name_sl: string;
          track_code: string;
          tutor_id: string;
        }[];
      };
      group_discussion_action: {
        Args: { p_action: string; p_data: Json; p_group_id: string };
        Returns: string;
      };
      group_member_cards: {
        Args: { p_group_id: string };
        Returns: {
          display_name: string;
          joined_at: string;
          role: string;
          user_id: string;
        }[];
      };
      join_study_group: { Args: { p_code?: string; p_group_id?: string }; Returns: string };
      leave_study_group: { Args: { p_group_id: string }; Returns: undefined };
      manage_group_member: {
        Args: { p_action: string; p_group_id: string; p_user_id: string };
        Returns: undefined;
      };
      my_study_invitations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          direction: string;
          ends_at: string;
          group_id: string;
          id: string;
          other_name: string;
          starts_at: string;
          status: string;
          subject_en: string;
          subject_sl: string;
          topic: string;
        }[];
      };
      my_tutoring_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          group_id: string;
          id: string;
          message: string;
          proposed_at: string;
          semester: string;
          status: string;
          student_id: string;
          student_name: string;
          study_year: number;
          subject_id: string;
          subject_name_en: string;
          subject_name_sl: string;
          tutor_id: string;
          tutor_name: string;
        }[];
      };
      notify_group: {
        Args: {
          p_actor?: string;
          p_body: string;
          p_group_id: string;
          p_href: string;
          p_kind: string;
          p_title: string;
        };
        Returns: undefined;
      };
      pomodoro_totals: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cycles: number;
          seconds: number;
        }[];
      };
      respond_study_invitation: { Args: { p_accept: boolean; p_id: string }; Returns: string };
      respond_tutoring_request: {
        Args: { p_accept: boolean; p_request_id: string };
        Returns: string;
      };
      revoke_group_invite: { Args: { p_invite_id: string }; Returns: undefined };
      save_pomodoro_session: {
        Args: {
          p_completed: boolean;
          p_finished_at: string;
          p_id: string;
          p_intervals: Json;
          p_kind: string;
          p_started_at: string;
          p_subject_id: string;
          p_target_seconds: number;
        };
        Returns: undefined;
      };
      save_student_subject_purposes: { Args: { p_subjects: Json }; Returns: undefined };
      save_study_request: {
        Args: {
          p_end: string;
          p_id: string;
          p_meeting: string;
          p_start: string;
          p_style: string;
          p_subject: string;
          p_topic: string;
        };
        Returns: string;
      };
      save_tutor_profile: {
        Args: {
          p_availability: string;
          p_bio: string;
          p_experience: string;
          p_is_active: boolean;
          p_meeting_mode: string;
          p_offer_ids: string[];
          p_program_id: string;
        };
        Returns: undefined;
      };
      send_study_invitation: { Args: { p_request: string; p_source: string }; Returns: string };
      set_group_task_completion: {
        Args: { p_completed: boolean; p_task_id: string };
        Returns: undefined;
      };
      submit_tutoring_request: {
        Args: {
          p_message: string;
          p_program_subject_id: string;
          p_proposed_at: string;
          p_tutor_id: string;
        };
        Returns: string;
      };
      transfer_group: { Args: { p_group_id: string; p_user_id: string }; Returns: undefined };
      update_student_profile: {
        Args: {
          p_display_name: string;
          p_faculty_id?: string;
          p_meeting_mode?: string;
          p_program_id?: string;
          p_study_style?: string;
          p_study_year?: number;
          p_subject_ids?: string[];
        };
        Returns: undefined;
      };
      update_student_profile_v2: {
        Args: {
          p_display_name: string;
          p_faculty_id?: string;
          p_meeting_mode?: string;
          p_program_id?: string;
          p_study_style?: string;
          p_study_track?: string;
          p_study_year?: number;
          p_subjects?: Json;
        };
        Returns: undefined;
      };
      update_study_group: {
        Args: {
          p_description: string;
          p_group_id: string;
          p_meeting_mode: string;
          p_members_can_manage_events: boolean;
          p_name: string;
          p_study_style: string;
          p_visibility: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
