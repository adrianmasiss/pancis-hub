export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      _bk_items: {
        Row: {
          created_at: string | null
          food_id: string | null
          id: string | null
          quantity_g: number | null
          serving_equivalence: string | null
          template_meal_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          food_id?: string | null
          id?: string | null
          quantity_g?: number | null
          serving_equivalence?: string | null
          template_meal_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          food_id?: string | null
          id?: string | null
          quantity_g?: number | null
          serving_equivalence?: string | null
          template_meal_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_citations: {
        Row: {
          cited_identifier: string | null
          cited_title: string
          created_at: string
          id: string
          message_id: string
          research_source_id: string | null
          user_id: string
        }
        Insert: {
          cited_identifier?: string | null
          cited_title: string
          created_at?: string
          id?: string
          message_id: string
          research_source_id?: string | null
          user_id: string
        }
        Update: {
          cited_identifier?: string | null
          cited_title?: string
          created_at?: string
          id?: string
          message_id?: string
          research_source_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_citations_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_citations_research_source_id_fkey"
            columns: ["research_source_id"]
            isOneToOne: false
            referencedRelation: "research_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          origin: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          origin?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          origin?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          provider: string | null
          role: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          provider?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          provider?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_tool_calls: {
        Row: {
          confirmed_at: string | null
          created_at: string
          id: string
          input: Json | null
          message_id: string
          output: Json | null
          result_kind: string
          tool_name: string
          user_id: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          id?: string
          input?: Json | null
          message_id: string
          output?: Json | null
          result_kind: string
          tool_name: string
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          id?: string
          input?: Json | null
          message_id?: string
          output?: Json | null
          result_kind?: string
          tool_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_tool_calls_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "ai_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      article_references: {
        Row: {
          article_id: string
          citation: string
          created_at: string
          doi: string | null
          id: string
          publication_year: number | null
          updated_at: string
          url: string | null
        }
        Insert: {
          article_id: string
          citation: string
          created_at?: string
          doi?: string | null
          id?: string
          publication_year?: number | null
          updated_at?: string
          url?: string | null
        }
        Update: {
          article_id?: string
          citation?: string
          created_at?: string
          doi?: string | null
          id?: string
          publication_year?: number | null
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "article_references_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          body: string
          category: string
          created_at: string
          deleted_at: string | null
          evidence_level: string | null
          id: string
          key_points: string[]
          level: string | null
          published_at: string | null
          reading_minutes: number | null
          reviewed_at: string | null
          slug: string
          status: string
          summary: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          category: string
          created_at?: string
          deleted_at?: string | null
          evidence_level?: string | null
          id?: string
          key_points?: string[]
          level?: string | null
          published_at?: string | null
          reading_minutes?: number | null
          reviewed_at?: string | null
          slug: string
          status?: string
          summary: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          deleted_at?: string | null
          evidence_level?: string | null
          id?: string
          key_points?: string[]
          level?: string | null
          published_at?: string | null
          reading_minutes?: number | null
          reviewed_at?: string | null
          slug?: string
          status?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json | null
          entity: string | null
          entity_id: string | null
          id: string
          new_values: Json | null
          origin: string
          previous_values: Json | null
          reason: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          new_values?: Json | null
          origin?: string
          previous_values?: Json | null
          reason?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          entity?: string | null
          entity_id?: string | null
          id?: string
          new_values?: Json | null
          origin?: string
          previous_values?: Json | null
          reason?: string | null
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arm_cm: number | null
          attachment_storage_path: string | null
          basal_metabolic_rate_kcal: number | null
          bmi: number | null
          body_fat_percentage: number | null
          body_water_percentage: number | null
          chest_cm: number | null
          created_at: string
          fat_control_kg: number | null
          hip_cm: number | null
          id: string
          ideal_weight_kg: number | null
          inbody_score: number | null
          measured_at: string
          mineral_kg: number | null
          muscle_control_kg: number | null
          neck_cm: number | null
          notes: string | null
          protein_kg: number | null
          reference_ranges: Json | null
          skeletal_muscle_kg: number | null
          source: string
          thigh_cm: number | null
          total_body_water_l: number | null
          updated_at: string
          user_id: string
          visceral_fat_level: number | null
          waist_cm: number | null
          waist_hip_ratio: number | null
          weight_control_kg: number | null
          weight_kg: number | null
        }
        Insert: {
          arm_cm?: number | null
          attachment_storage_path?: string | null
          basal_metabolic_rate_kcal?: number | null
          bmi?: number | null
          body_fat_percentage?: number | null
          body_water_percentage?: number | null
          chest_cm?: number | null
          created_at?: string
          fat_control_kg?: number | null
          hip_cm?: number | null
          id?: string
          ideal_weight_kg?: number | null
          inbody_score?: number | null
          measured_at?: string
          mineral_kg?: number | null
          muscle_control_kg?: number | null
          neck_cm?: number | null
          notes?: string | null
          protein_kg?: number | null
          reference_ranges?: Json | null
          skeletal_muscle_kg?: number | null
          source?: string
          thigh_cm?: number | null
          total_body_water_l?: number | null
          updated_at?: string
          user_id: string
          visceral_fat_level?: number | null
          waist_cm?: number | null
          waist_hip_ratio?: number | null
          weight_control_kg?: number | null
          weight_kg?: number | null
        }
        Update: {
          arm_cm?: number | null
          attachment_storage_path?: string | null
          basal_metabolic_rate_kcal?: number | null
          bmi?: number | null
          body_fat_percentage?: number | null
          body_water_percentage?: number | null
          chest_cm?: number | null
          created_at?: string
          fat_control_kg?: number | null
          hip_cm?: number | null
          id?: string
          ideal_weight_kg?: number | null
          inbody_score?: number | null
          measured_at?: string
          mineral_kg?: number | null
          muscle_control_kg?: number | null
          neck_cm?: number | null
          notes?: string | null
          protein_kg?: number | null
          reference_ranges?: Json | null
          skeletal_muscle_kg?: number | null
          source?: string
          thigh_cm?: number | null
          total_body_water_l?: number | null
          updated_at?: string
          user_id?: string
          visceral_fat_level?: number | null
          waist_cm?: number | null
          waist_hip_ratio?: number | null
          weight_control_kg?: number | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      cardio_sessions: {
        Row: {
          activity: string
          created_at: string
          deleted_at: string | null
          id: string
          intensity: string
          kcal: number
          met: number
          minutes: number
          notes: string | null
          performed_on: string
          updated_at: string
          user_id: string
          weight_kg: number
        }
        Insert: {
          activity: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          intensity: string
          kcal: number
          met: number
          minutes: number
          notes?: string | null
          performed_on: string
          updated_at?: string
          user_id: string
          weight_kg: number
        }
        Update: {
          activity?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          intensity?: string
          kcal?: number
          met?: number
          minutes?: number
          notes?: string | null
          performed_on?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      copilot_requests: {
        Row: {
          conversation_id: string | null
          created_at: string
          id: string
          notified_at: string | null
          notify: boolean
          question: string | null
          reply: Json | null
          user_id: string
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string
          id: string
          notified_at?: string | null
          notify?: boolean
          question?: string | null
          reply?: Json | null
          user_id: string
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          id?: string
          notified_at?: string | null
          notify?: boolean
          question?: string | null
          reply?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "copilot_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkins: {
        Row: {
          created_at: string
          date: string
          energy: number | null
          hunger: number | null
          id: string
          mood: number | null
          notes: string | null
          nutrition_adherence: number | null
          sleep_hours: number | null
          sleep_quality: number | null
          soreness: number | null
          steps: number | null
          stress: number | null
          training_completed: boolean | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          energy?: number | null
          hunger?: number | null
          id?: string
          mood?: number | null
          notes?: string | null
          nutrition_adherence?: number | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          soreness?: number | null
          steps?: number | null
          stress?: number | null
          training_completed?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          energy?: number | null
          hunger?: number | null
          id?: string
          mood?: number | null
          notes?: string | null
          nutrition_adherence?: number | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          soreness?: number | null
          steps?: number | null
          stress?: number | null
          training_completed?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_target_adjustments: {
        Row: {
          alcohol_g: number | null
          created_at: string
          date: string
          extra_met: string | null
          extra_minutes: number | null
          extra_watch_kcal: number | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          alcohol_g?: number | null
          created_at?: string
          date: string
          extra_met?: string | null
          extra_minutes?: number | null
          extra_watch_kcal?: number | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alcohol_g?: number | null
          created_at?: string
          date?: string
          extra_met?: string | null
          extra_minutes?: number | null
          extra_watch_kcal?: number | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diet_item_day_swaps: {
        Row: {
          created_at: string
          date: string
          external_calories: number | null
          external_carbohydrate_g: number | null
          external_fat_g: number | null
          external_name: string | null
          external_protein_g: number | null
          food_id: string | null
          id: string
          omitted: boolean
          quantity_g: number
          source: string
          template_item_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          external_calories?: number | null
          external_carbohydrate_g?: number | null
          external_fat_g?: number | null
          external_name?: string | null
          external_protein_g?: number | null
          food_id?: string | null
          id?: string
          omitted?: boolean
          quantity_g: number
          source?: string
          template_item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          external_calories?: number | null
          external_carbohydrate_g?: number | null
          external_fat_g?: number | null
          external_name?: string | null
          external_protein_g?: number | null
          food_id?: string | null
          id?: string
          omitted?: boolean
          quantity_g?: number
          source?: string
          template_item_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_item_day_swaps_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_item_day_swaps_template_item_id_fkey"
            columns: ["template_item_id"]
            isOneToOne: false
            referencedRelation: "diet_template_items"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_meal_day_times: {
        Row: {
          created_at: string
          date: string
          scheduled_time: string
          template_meal_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          scheduled_time: string
          template_meal_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          scheduled_time?: string
          template_meal_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_meal_day_times_template_meal_id_fkey"
            columns: ["template_meal_id"]
            isOneToOne: false
            referencedRelation: "diet_template_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_template_items: {
        Row: {
          created_at: string
          food_id: string
          id: string
          quantity_g: number
          serving_equivalence: string | null
          template_meal_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          food_id: string
          id?: string
          quantity_g: number
          serving_equivalence?: string | null
          template_meal_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          food_id?: string
          id?: string
          quantity_g?: number
          serving_equivalence?: string | null
          template_meal_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_template_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diet_template_items_template_meal_id_fkey"
            columns: ["template_meal_id"]
            isOneToOne: false
            referencedRelation: "diet_template_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_template_meals: {
        Row: {
          created_at: string
          id: string
          meal_type: string
          name: string | null
          order_index: number
          scheduled_time: string | null
          template_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          meal_type: string
          name?: string | null
          order_index?: number
          scheduled_time?: string | null
          template_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          meal_type?: string
          name?: string | null
          order_index?: number
          scheduled_time?: string | null
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diet_template_meals_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "diet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_template_versions: {
        Row: {
          created_at: string
          id: string
          name: string
          reason: string | null
          snapshot: Json
          template_id: string
          user_id: string
          version: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          reason?: string | null
          snapshot: Json
          template_id: string
          user_id: string
          version: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          reason?: string | null
          snapshot?: Json
          template_id?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "diet_template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "diet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_templates: {
        Row: {
          created_at: string
          generation: Json | null
          id: string
          is_active: boolean
          kb_version: string | null
          name: string
          origin: string
          plan_seed: number | null
          target_calories: number
          target_carbs: number
          target_fat: number
          target_protein: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          generation?: Json | null
          id?: string
          is_active?: boolean
          kb_version?: string | null
          name: string
          origin?: string
          plan_seed?: number | null
          target_calories?: number
          target_carbs?: number
          target_fat?: number
          target_protein?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          generation?: Json | null
          id?: string
          is_active?: boolean
          kb_version?: string | null
          name?: string
          origin?: string
          plan_seed?: number | null
          target_calories?: number
          target_carbs?: number
          target_fat?: number
          target_protein?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dietary_preferences: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          preference_type: string
          severity: string | null
          updated_at: string
          user_id: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          preference_type: string
          severity?: string | null
          updated_at?: string
          user_id: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          preference_type?: string
          severity?: string | null
          updated_at?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      equipment_items: {
        Row: {
          exercise_count: number
          group_id: string
          id: string
          label: string
          sort_order: number
        }
        Insert: {
          exercise_count?: number
          group_id: string
          id: string
          label: string
          sort_order: number
        }
        Update: {
          exercise_count?: number
          group_id?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      exercise_catalog: {
        Row: {
          ai_role: string | null
          category_v2: string | null
          common_errors: string[]
          created_at: string
          deleted_at: string | null
          difficulty: string | null
          difficulty_v2: string | null
          dsf_function: string | null
          dsf_kind: string | null
          dsf_profile: string | null
          dsf_secondary: string[]
          equipment: string | null
          equipment_required: Json | null
          execution_notes: string | null
          external_id: string | null
          family_v2: string | null
          flags_v2: Json | null
          gif_url: string | null
          hardest_point: string | null
          has_image: boolean | null
          id: string
          image_end_url: string | null
          image_url: string | null
          instructions: string | null
          is_unilateral: boolean
          is_unilateral_v2: boolean | null
          joint_load_v2: Json | null
          joints: string[]
          kind_v2: string | null
          movement_pattern: string | null
          movement_pattern_v2: string | null
          muscle_groups_v2: Json | null
          muscles_v2: Json | null
          name: string
          name_en: string | null
          needs_review: boolean | null
          primary_group_v2: string | null
          primary_muscle: string
          primary_muscle_v2: string | null
          progression_ease: number | null
          range_of_motion: number | null
          resistance_profile: string | null
          resistance_profile_v2: string | null
          search_text: string | null
          secondary_muscles: string[]
          setup_notes: string | null
          source: string
          stability: number | null
          stability_v2: number | null
          summary: string | null
          systemic_fatigue: number | null
          systemic_fatigue_v2: number | null
          tag_confidence: string | null
          tag_notes: string | null
          tag_sources: Json | null
          tags_v2_version: string | null
          technical_demand: number | null
          technical_demand_v2: number | null
          technique_cues: string[]
          updated_at: string
          video_url: string | null
        }
        Insert: {
          ai_role?: string | null
          category_v2?: string | null
          common_errors?: string[]
          created_at?: string
          deleted_at?: string | null
          difficulty?: string | null
          difficulty_v2?: string | null
          dsf_function?: string | null
          dsf_kind?: string | null
          dsf_profile?: string | null
          dsf_secondary?: string[]
          equipment?: string | null
          equipment_required?: Json | null
          execution_notes?: string | null
          external_id?: string | null
          family_v2?: string | null
          flags_v2?: Json | null
          gif_url?: string | null
          hardest_point?: string | null
          has_image?: boolean | null
          id?: string
          image_end_url?: string | null
          image_url?: string | null
          instructions?: string | null
          is_unilateral?: boolean
          is_unilateral_v2?: boolean | null
          joint_load_v2?: Json | null
          joints?: string[]
          kind_v2?: string | null
          movement_pattern?: string | null
          movement_pattern_v2?: string | null
          muscle_groups_v2?: Json | null
          muscles_v2?: Json | null
          name: string
          name_en?: string | null
          needs_review?: boolean | null
          primary_group_v2?: string | null
          primary_muscle: string
          primary_muscle_v2?: string | null
          progression_ease?: number | null
          range_of_motion?: number | null
          resistance_profile?: string | null
          resistance_profile_v2?: string | null
          search_text?: string | null
          secondary_muscles?: string[]
          setup_notes?: string | null
          source?: string
          stability?: number | null
          stability_v2?: number | null
          summary?: string | null
          systemic_fatigue?: number | null
          systemic_fatigue_v2?: number | null
          tag_confidence?: string | null
          tag_notes?: string | null
          tag_sources?: Json | null
          tags_v2_version?: string | null
          technical_demand?: number | null
          technical_demand_v2?: number | null
          technique_cues?: string[]
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          ai_role?: string | null
          category_v2?: string | null
          common_errors?: string[]
          created_at?: string
          deleted_at?: string | null
          difficulty?: string | null
          difficulty_v2?: string | null
          dsf_function?: string | null
          dsf_kind?: string | null
          dsf_profile?: string | null
          dsf_secondary?: string[]
          equipment?: string | null
          equipment_required?: Json | null
          execution_notes?: string | null
          external_id?: string | null
          family_v2?: string | null
          flags_v2?: Json | null
          gif_url?: string | null
          hardest_point?: string | null
          has_image?: boolean | null
          id?: string
          image_end_url?: string | null
          image_url?: string | null
          instructions?: string | null
          is_unilateral?: boolean
          is_unilateral_v2?: boolean | null
          joint_load_v2?: Json | null
          joints?: string[]
          kind_v2?: string | null
          movement_pattern?: string | null
          movement_pattern_v2?: string | null
          muscle_groups_v2?: Json | null
          muscles_v2?: Json | null
          name?: string
          name_en?: string | null
          needs_review?: boolean | null
          primary_group_v2?: string | null
          primary_muscle?: string
          primary_muscle_v2?: string | null
          progression_ease?: number | null
          range_of_motion?: number | null
          resistance_profile?: string | null
          resistance_profile_v2?: string | null
          search_text?: string | null
          secondary_muscles?: string[]
          setup_notes?: string | null
          source?: string
          stability?: number | null
          stability_v2?: number | null
          summary?: string | null
          systemic_fatigue?: number | null
          systemic_fatigue_v2?: number | null
          tag_confidence?: string | null
          tag_notes?: string | null
          tag_sources?: Json | null
          tags_v2_version?: string | null
          technical_demand?: number | null
          technical_demand_v2?: number | null
          technique_cues?: string[]
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      exercise_day_swaps: {
        Row: {
          created_at: string
          date: string
          id: string
          plan_exercise_id: string
          reason: string | null
          source: string
          substitute_exercise_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          plan_exercise_id: string
          reason?: string | null
          source?: string
          substitute_exercise_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          plan_exercise_id?: string
          reason?: string | null
          source?: string
          substitute_exercise_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_day_swaps_plan_exercise_id_fkey"
            columns: ["plan_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_plan_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_day_swaps_substitute_exercise_id_fkey"
            columns: ["substitute_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_favorites: {
        Row: {
          created_at: string
          exercise_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_favorites_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      external_food_cache: {
        Row: {
          cache_key: string
          fetched_at: string
          id: string
          payload: Json
          source: string
        }
        Insert: {
          cache_key: string
          fetched_at?: string
          id?: string
          payload: Json
          source: string
        }
        Update: {
          cache_key?: string
          fetched_at?: string
          id?: string
          payload?: Json
          source?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      food_aliases: {
        Row: {
          alias: string
          created_at: string
          food_id: string
          id: string
          locale: string
        }
        Insert: {
          alias: string
          created_at?: string
          food_id: string
          id?: string
          locale?: string
        }
        Update: {
          alias?: string
          created_at?: string
          food_id?: string
          id?: string
          locale?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_aliases_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_portions: {
        Row: {
          created_at: string
          food_id: string
          grams: number
          household_measure: string | null
          id: string
          label: string
          owner_user_id: string | null
          source: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          food_id: string
          grams: number
          household_measure?: string | null
          id?: string
          label: string
          owner_user_id?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          food_id?: string
          grams?: number
          household_measure?: string | null
          id?: string
          label?: string
          owner_user_id?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_portions_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_source_values: {
        Row: {
          calories: number | null
          carbohydrate_g: number | null
          external_id: string
          external_name: string | null
          fat_g: number | null
          fetched_at: string
          fiber_g: number | null
          food_id: string
          id: string
          protein_g: number | null
          source: string
        }
        Insert: {
          calories?: number | null
          carbohydrate_g?: number | null
          external_id: string
          external_name?: string | null
          fat_g?: number | null
          fetched_at?: string
          fiber_g?: number | null
          food_id: string
          id?: string
          protein_g?: number | null
          source: string
        }
        Update: {
          calories?: number | null
          carbohydrate_g?: number | null
          external_id?: string
          external_name?: string | null
          fat_g?: number | null
          fetched_at?: string
          fiber_g?: number | null
          food_id?: string
          id?: string
          protein_g?: number | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_source_values_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      food_user_corrections: {
        Row: {
          calories: number | null
          carbohydrate_g: number | null
          cooked_state: string | null
          created_at: string
          fat_g: number | null
          fiber_g: number | null
          food_id: string
          id: string
          name: string | null
          protein_g: number | null
          reason: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          calories?: number | null
          carbohydrate_g?: number | null
          cooked_state?: string | null
          created_at?: string
          fat_g?: number | null
          fiber_g?: number | null
          food_id: string
          id?: string
          name?: string | null
          protein_g?: number | null
          reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          calories?: number | null
          carbohydrate_g?: number | null
          cooked_state?: string | null
          created_at?: string
          fat_g?: number | null
          fiber_g?: number | null
          food_id?: string
          id?: string
          name?: string | null
          protein_g?: number | null
          reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_user_corrections_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          barcode: string | null
          brand: string | null
          calories: number
          carbohydrate_g: number
          cooked_state: string | null
          created_at: string
          data_issue: string | null
          deleted_at: string | null
          density_g_per_ml: number | null
          external_id: string | null
          external_name: string | null
          external_source: string | null
          fat_g: number
          fiber_g: number
          food_group: string
          grams_per_serving: number
          id: string
          image_url: string | null
          max_divergence_pct: number | null
          micronutrients: Json | null
          name: string
          nutrition_basis: string
          owner_user_id: string | null
          protein_g: number
          serving_amount: number
          serving_unit: string
          sodium_mg: number | null
          source: string | null
          source_updated_at: string | null
          sugar_g: number | null
          updated_at: string
          verified: boolean
          web_provenance: Json | null
        }
        Insert: {
          barcode?: string | null
          brand?: string | null
          calories: number
          carbohydrate_g: number
          cooked_state?: string | null
          created_at?: string
          data_issue?: string | null
          deleted_at?: string | null
          density_g_per_ml?: number | null
          external_id?: string | null
          external_name?: string | null
          external_source?: string | null
          fat_g: number
          fiber_g?: number
          food_group: string
          grams_per_serving?: number
          id?: string
          image_url?: string | null
          max_divergence_pct?: number | null
          micronutrients?: Json | null
          name: string
          nutrition_basis?: string
          owner_user_id?: string | null
          protein_g: number
          serving_amount?: number
          serving_unit?: string
          sodium_mg?: number | null
          source?: string | null
          source_updated_at?: string | null
          sugar_g?: number | null
          updated_at?: string
          verified?: boolean
          web_provenance?: Json | null
        }
        Update: {
          barcode?: string | null
          brand?: string | null
          calories?: number
          carbohydrate_g?: number
          cooked_state?: string | null
          created_at?: string
          data_issue?: string | null
          deleted_at?: string | null
          density_g_per_ml?: number | null
          external_id?: string | null
          external_name?: string | null
          external_source?: string | null
          fat_g?: number
          fiber_g?: number
          food_group?: string
          grams_per_serving?: number
          id?: string
          image_url?: string | null
          max_divergence_pct?: number | null
          micronutrients?: Json | null
          name?: string
          nutrition_basis?: string
          owner_user_id?: string | null
          protein_g?: number
          serving_amount?: number
          serving_unit?: string
          sodium_mg?: number | null
          source?: string | null
          source_updated_at?: string | null
          sugar_g?: number | null
          updated_at?: string
          verified?: boolean
          web_provenance?: Json | null
        }
        Relationships: []
      }
      formula_version_sources: {
        Row: {
          formula_version_id: string
          note: string | null
          research_source_id: string
          role: string
        }
        Insert: {
          formula_version_id: string
          note?: string | null
          research_source_id: string
          role?: string
        }
        Update: {
          formula_version_id?: string
          note?: string | null
          research_source_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "formula_version_sources_formula_version_id_fkey"
            columns: ["formula_version_id"]
            isOneToOne: false
            referencedRelation: "formula_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formula_version_sources_research_source_id_fkey"
            columns: ["research_source_id"]
            isOneToOne: false
            referencedRelation: "research_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      formula_versions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          claim_ref: string | null
          created_at: string
          effective_from: string
          evidence_grade: string | null
          id: string
          is_active: boolean
          is_product_parameter: boolean
          kb_version: string | null
          key: string
          limitations: string | null
          rationale: string | null
          unit: string | null
          updated_at: string
          value: Json
          version: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          claim_ref?: string | null
          created_at?: string
          effective_from?: string
          evidence_grade?: string | null
          id?: string
          is_active?: boolean
          is_product_parameter?: boolean
          kb_version?: string | null
          key: string
          limitations?: string | null
          rationale?: string | null
          unit?: string | null
          updated_at?: string
          value: Json
          version?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          claim_ref?: string | null
          created_at?: string
          effective_from?: string
          evidence_grade?: string | null
          id?: string
          is_active?: boolean
          is_product_parameter?: boolean
          kb_version?: string | null
          key?: string
          limitations?: string | null
          rationale?: string | null
          unit?: string | null
          updated_at?: string
          value?: Json
          version?: number
        }
        Relationships: []
      }
      knowledge_chunks: {
        Row: {
          content: string
          critical: boolean
          doc: string
          docs_hash: string
          kb_version: string
          key: string
          kind: string
          search: unknown
          section: string
          section_id: string
          subsection: string | null
          topics: string[]
          words: number
        }
        Insert: {
          content: string
          critical?: boolean
          doc: string
          docs_hash: string
          kb_version: string
          key: string
          kind: string
          search?: unknown
          section: string
          section_id: string
          subsection?: string | null
          topics: string[]
          words: number
        }
        Update: {
          content?: string
          critical?: boolean
          doc?: string
          docs_hash?: string
          kb_version?: string
          key?: string
          kind?: string
          search?: unknown
          section?: string
          section_id?: string
          subsection?: string | null
          topics?: string[]
          words?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_docs_hash_fkey"
            columns: ["docs_hash"]
            isOneToOne: false
            referencedRelation: "knowledge_versions"
            referencedColumns: ["docs_hash"]
          },
        ]
      }
      knowledge_versions: {
        Row: {
          chunk_count: number
          docs_hash: string
          kb_version: string
          loaded_at: string
        }
        Insert: {
          chunk_count: number
          docs_hash: string
          kb_version: string
          loaded_at?: string
        }
        Update: {
          chunk_count?: number
          docs_hash?: string
          kb_version?: string
          loaded_at?: string
        }
        Relationships: []
      }
      meal_items: {
        Row: {
          calories_snapshot: number
          carbohydrate_snapshot: number
          created_at: string
          external_name: string | null
          fat_snapshot: number
          fiber_snapshot: number
          food_id: string | null
          id: string
          meal_id: string
          protein_snapshot: number
          quantity_g: number
          serving_equivalence: string | null
          sodium_snapshot_mg: number | null
          sugar_snapshot_g: number | null
          updated_at: string
        }
        Insert: {
          calories_snapshot: number
          carbohydrate_snapshot: number
          created_at?: string
          external_name?: string | null
          fat_snapshot: number
          fiber_snapshot?: number
          food_id?: string | null
          id?: string
          meal_id: string
          protein_snapshot: number
          quantity_g: number
          serving_equivalence?: string | null
          sodium_snapshot_mg?: number | null
          sugar_snapshot_g?: number | null
          updated_at?: string
        }
        Update: {
          calories_snapshot?: number
          carbohydrate_snapshot?: number
          created_at?: string
          external_name?: string | null
          fat_snapshot?: number
          fiber_snapshot?: number
          food_id?: string | null
          id?: string
          meal_id?: string
          protein_snapshot?: number
          quantity_g?: number
          serving_equivalence?: string | null
          sodium_snapshot_mg?: number | null
          sugar_snapshot_g?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_items_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          created_at: string
          date: string
          deleted_at: string | null
          extra_of_template_meal_id: string | null
          id: string
          meal_type: string
          modified_reason: string | null
          name: string | null
          notes: string | null
          scheduled_time: string | null
          source_template_meal_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          deleted_at?: string | null
          extra_of_template_meal_id?: string | null
          id?: string
          meal_type: string
          modified_reason?: string | null
          name?: string | null
          notes?: string | null
          scheduled_time?: string | null
          source_template_meal_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          deleted_at?: string | null
          extra_of_template_meal_id?: string | null
          id?: string
          meal_type?: string
          modified_reason?: string | null
          name?: string | null
          notes?: string | null
          scheduled_time?: string | null
          source_template_meal_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_extra_of_template_meal_id_fkey"
            columns: ["extra_of_template_meal_id"]
            isOneToOne: false
            referencedRelation: "diet_template_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_source_template_meal_id_fkey"
            columns: ["source_template_meal_id"]
            isOneToOne: false
            referencedRelation: "diet_template_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      measurement_segments: {
        Row: {
          created_at: string
          evaluation: string | null
          fat_mass_kg: number | null
          fat_percent: number | null
          id: string
          lean_mass_kg: number | null
          lean_percent: number | null
          measurement_id: string
          segment: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          evaluation?: string | null
          fat_mass_kg?: number | null
          fat_percent?: number | null
          id?: string
          lean_mass_kg?: number | null
          lean_percent?: number | null
          measurement_id: string
          segment: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          evaluation?: string | null
          fat_mass_kg?: number | null
          fat_percent?: number | null
          id?: string
          lean_mass_kg?: number | null
          lean_percent?: number | null
          measurement_id?: string
          segment?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "measurement_segments_measurement_id_fkey"
            columns: ["measurement_id"]
            isOneToOne: false
            referencedRelation: "body_measurements"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_targets: {
        Row: {
          calculation_inputs: Json | null
          calories: number
          carbohydrate_g: number
          created_at: string
          effective_from: string
          fat_g: number
          fiber_g: number
          id: string
          kb_version: string | null
          protein_g: number
          source: string
          status: string
          updated_at: string
          user_id: string
          water_ml: number
        }
        Insert: {
          calculation_inputs?: Json | null
          calories: number
          carbohydrate_g: number
          created_at?: string
          effective_from?: string
          fat_g: number
          fiber_g: number
          id?: string
          kb_version?: string | null
          protein_g: number
          source: string
          status?: string
          updated_at?: string
          user_id: string
          water_ml: number
        }
        Update: {
          calculation_inputs?: Json | null
          calories?: number
          carbohydrate_g?: number
          created_at?: string
          effective_from?: string
          fat_g?: number
          fiber_g?: number
          id?: string
          kb_version?: string | null
          protein_g?: number
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
          water_ml?: number
        }
        Relationships: []
      }
      pantry_items: {
        Row: {
          created_at: string
          deleted_at: string | null
          food_id: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          food_id: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          food_id?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pantry_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          proposal_id: string | null
          role: string
          template_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          proposal_id?: string | null
          role: string
          template_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          proposal_id?: string | null
          role?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_chat_messages_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "plan_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_chat_messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "diet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_proposals: {
        Row: {
          applied: Json | null
          awaiting_confirmation: boolean
          created_at: string
          id: string
          ops: Json
          origin: string
          reason: string | null
          scope: string
          status: string
          template_id: string
          updated_at: string
          user_id: string
          version_after: number | null
          version_before: number | null
        }
        Insert: {
          applied?: Json | null
          awaiting_confirmation?: boolean
          created_at?: string
          id?: string
          ops?: Json
          origin?: string
          reason?: string | null
          scope?: string
          status?: string
          template_id: string
          updated_at?: string
          user_id: string
          version_after?: number | null
          version_before?: number | null
        }
        Update: {
          applied?: Json | null
          awaiting_confirmation?: boolean
          created_at?: string
          id?: string
          ops?: Json
          origin?: string
          reason?: string | null
          scope?: string
          status?: string
          template_id?: string
          updated_at?: string
          user_id?: string
          version_after?: number | null
          version_before?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_proposals_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "diet_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          activity_level: string | null
          avatar_storage_path: string | null
          biological_sex: string | null
          birth_date: string | null
          created_at: string
          daily_steps: number | null
          display_name: string | null
          experience_level: string | null
          height_cm: number | null
          id: string
          kb_version: string | null
          locale: string
          meals_per_day: number | null
          method_profile: Json
          notification_prefs: Json
          onboarding_completed_at: string | null
          plan_seed: number | null
          primary_goal: string | null
          reminders_enabled: boolean
          theme: string
          timezone: string
          tolerance_calories_pct: number
          tolerance_carbs_pct: number
          tolerance_fat_pct: number
          tolerance_protein_pct: number
          training_adjustment: boolean | null
          training_days_per_week: number | null
          training_type: string | null
          unit_system: string
          updated_at: string
          username: string | null
          usual_training_time: string | null
        }
        Insert: {
          activity_level?: string | null
          avatar_storage_path?: string | null
          biological_sex?: string | null
          birth_date?: string | null
          created_at?: string
          daily_steps?: number | null
          display_name?: string | null
          experience_level?: string | null
          height_cm?: number | null
          id: string
          kb_version?: string | null
          locale?: string
          meals_per_day?: number | null
          method_profile?: Json
          notification_prefs?: Json
          onboarding_completed_at?: string | null
          plan_seed?: number | null
          primary_goal?: string | null
          reminders_enabled?: boolean
          theme?: string
          timezone?: string
          tolerance_calories_pct?: number
          tolerance_carbs_pct?: number
          tolerance_fat_pct?: number
          tolerance_protein_pct?: number
          training_adjustment?: boolean | null
          training_days_per_week?: number | null
          training_type?: string | null
          unit_system?: string
          updated_at?: string
          username?: string | null
          usual_training_time?: string | null
        }
        Update: {
          activity_level?: string | null
          avatar_storage_path?: string | null
          biological_sex?: string | null
          birth_date?: string | null
          created_at?: string
          daily_steps?: number | null
          display_name?: string | null
          experience_level?: string | null
          height_cm?: number | null
          id?: string
          kb_version?: string | null
          locale?: string
          meals_per_day?: number | null
          method_profile?: Json
          notification_prefs?: Json
          onboarding_completed_at?: string | null
          plan_seed?: number | null
          primary_goal?: string | null
          reminders_enabled?: boolean
          theme?: string
          timezone?: string
          tolerance_calories_pct?: number
          tolerance_carbs_pct?: number
          tolerance_fat_pct?: number
          tolerance_protein_pct?: number
          training_adjustment?: boolean | null
          training_days_per_week?: number | null
          training_type?: string | null
          unit_system?: string
          updated_at?: string
          username?: string | null
          usual_training_time?: string | null
        }
        Relationships: []
      }
      progress_photos: {
        Row: {
          captured_at: string
          created_at: string
          id: string
          measurement_id: string | null
          notes: string | null
          private_storage_path: string
          updated_at: string
          user_id: string
          view_type: string
        }
        Insert: {
          captured_at?: string
          created_at?: string
          id?: string
          measurement_id?: string | null
          notes?: string | null
          private_storage_path: string
          updated_at?: string
          user_id: string
          view_type: string
        }
        Update: {
          captured_at?: string
          created_at?: string
          id?: string
          measurement_id?: string | null
          notes?: string | null
          private_storage_path?: string
          updated_at?: string
          user_id?: string
          view_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_measurement_id_fkey"
            columns: ["measurement_id"]
            isOneToOne: false
            referencedRelation: "body_measurements"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      questionnaire_responses: {
        Row: {
          answers: Json
          created_at: string
          id: string
          kb_version: string | null
          kind: string
          user_id: string
          version: number
        }
        Insert: {
          answers: Json
          created_at?: string
          id?: string
          kb_version?: string | null
          kind: string
          user_id: string
          version: number
        }
        Update: {
          answers?: Json
          created_at?: string
          id?: string
          kb_version?: string | null
          kind?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      recipe_ingredients: {
        Row: {
          created_at: string
          food_id: string
          id: string
          quantity_g: number
          recipe_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          food_id: string
          id?: string
          quantity_g: number
          recipe_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          food_id?: string
          id?: string
          quantity_g?: number
          recipe_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_steps: {
        Row: {
          created_at: string
          id: string
          instruction: string
          position: number
          recipe_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          instruction: string
          position: number
          recipe_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          instruction?: string
          position?: number
          recipe_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          allergens: string[]
          created_at: string
          deleted_at: string | null
          description: string | null
          difficulty: string | null
          id: string
          image_url: string | null
          instructions: string | null
          meal_prep_notes: string | null
          name: string
          owner_user_id: string
          parent_recipe_id: string | null
          preparation_minutes: number | null
          servings: number
          storage_notes: string | null
          tags: string[]
          updated_at: string
          visibility: string
        }
        Insert: {
          allergens?: string[]
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          meal_prep_notes?: string | null
          name: string
          owner_user_id: string
          parent_recipe_id?: string | null
          preparation_minutes?: number | null
          servings?: number
          storage_notes?: string | null
          tags?: string[]
          updated_at?: string
          visibility?: string
        }
        Update: {
          allergens?: string[]
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          difficulty?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          meal_prep_notes?: string | null
          name?: string
          owner_user_id?: string
          parent_recipe_id?: string | null
          preparation_minutes?: number | null
          servings?: number
          storage_notes?: string | null
          tags?: string[]
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipes_parent_recipe_id_fkey"
            columns: ["parent_recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendations: {
        Row: {
          category: string
          confidence: string
          created_at: string
          evidence_context: Json | null
          explanation: string
          id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category: string
          confidence: string
          created_at?: string
          evidence_context?: Json | null
          explanation: string
          id?: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          confidence?: string
          created_at?: string
          evidence_context?: Json | null
          explanation?: string
          id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_log: {
        Row: {
          date: string
          kind: string
          ref: string
          sent_at: string
          user_id: string
        }
        Insert: {
          date: string
          kind: string
          ref: string
          sent_at?: string
          user_id: string
        }
        Update: {
          date?: string
          kind?: string
          ref?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      research_sources: {
        Row: {
          authors: string | null
          body: string | null
          conflicts_of_interest: string | null
          created_at: string
          doi: string | null
          evidence_grade: string | null
          full_text_read: boolean
          id: string
          in_library: boolean
          is_open_access: boolean
          is_retracted: boolean
          journal: string | null
          key_points: string[] | null
          library_place: string | null
          limitations: string | null
          pmid: string | null
          population: string | null
          source_type: string
          summary: string | null
          title: string
          topic: string | null
          updated_at: string
          url: string | null
          verified_at: string | null
          year: number | null
        }
        Insert: {
          authors?: string | null
          body?: string | null
          conflicts_of_interest?: string | null
          created_at?: string
          doi?: string | null
          evidence_grade?: string | null
          full_text_read?: boolean
          id?: string
          in_library?: boolean
          is_open_access?: boolean
          is_retracted?: boolean
          journal?: string | null
          key_points?: string[] | null
          library_place?: string | null
          limitations?: string | null
          pmid?: string | null
          population?: string | null
          source_type: string
          summary?: string | null
          title: string
          topic?: string | null
          updated_at?: string
          url?: string | null
          verified_at?: string | null
          year?: number | null
        }
        Update: {
          authors?: string | null
          body?: string | null
          conflicts_of_interest?: string | null
          created_at?: string
          doi?: string | null
          evidence_grade?: string | null
          full_text_read?: boolean
          id?: string
          in_library?: boolean
          is_open_access?: boolean
          is_retracted?: boolean
          journal?: string | null
          key_points?: string[] | null
          library_place?: string | null
          limitations?: string | null
          pmid?: string | null
          population?: string | null
          source_type?: string
          summary?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
          url?: string | null
          verified_at?: string | null
          year?: number | null
        }
        Relationships: []
      }
      restaurant_item_options: {
        Row: {
          calories_delta: number
          carbohydrate_delta: number
          created_at: string
          created_by: string | null
          fat_delta: number
          fiber_delta: number
          id: string
          item_id: string
          label: string
          protein_delta: number
        }
        Insert: {
          calories_delta?: number
          carbohydrate_delta?: number
          created_at?: string
          created_by?: string | null
          fat_delta?: number
          fiber_delta?: number
          id?: string
          item_id: string
          label: string
          protein_delta?: number
        }
        Update: {
          calories_delta?: number
          carbohydrate_delta?: number
          created_at?: string
          created_by?: string | null
          fat_delta?: number
          fiber_delta?: number
          id?: string
          item_id?: string
          label?: string
          protein_delta?: number
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_item_options_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "restaurant_items"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_items: {
        Row: {
          calories: number | null
          carbohydrate_g: number | null
          created_at: string
          created_by: string | null
          fat_g: number | null
          fiber_g: number | null
          id: string
          name: string
          protein_g: number | null
          restaurant_id: string
          sat_fat_g: number | null
          section: string
          serving_g: number | null
          serving_label: string | null
          sodium_mg: number | null
          source_note: string | null
          source_url: string | null
          status: string
          sugar_g: number | null
          updated_at: string
        }
        Insert: {
          calories?: number | null
          carbohydrate_g?: number | null
          created_at?: string
          created_by?: string | null
          fat_g?: number | null
          fiber_g?: number | null
          id?: string
          name: string
          protein_g?: number | null
          restaurant_id: string
          sat_fat_g?: number | null
          section?: string
          serving_g?: number | null
          serving_label?: string | null
          sodium_mg?: number | null
          source_note?: string | null
          source_url?: string | null
          status?: string
          sugar_g?: number | null
          updated_at?: string
        }
        Update: {
          calories?: number | null
          carbohydrate_g?: number | null
          created_at?: string
          created_by?: string | null
          fat_g?: number | null
          fiber_g?: number | null
          id?: string
          name?: string
          protein_g?: number | null
          restaurant_id?: string
          sat_fat_g?: number | null
          section?: string
          serving_g?: number | null
          serving_label?: string | null
          sodium_mg?: number | null
          source_note?: string | null
          source_url?: string | null
          status?: string
          sugar_g?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          category: string | null
          country: string
          created_at: string
          created_by: string | null
          id: string
          logo_url: string | null
          name: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          logo_url?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      routine_generation_jobs: {
        Row: {
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          notify: boolean
          plan_id: string | null
          seen_at: string | null
          stage: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          notify?: boolean
          plan_id?: string | null
          seen_at?: string | null
          stage?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          notify?: boolean
          plan_id?: string | null
          seen_at?: string | null
          stage?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_generation_jobs_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          plan_id: string
          proposal_id: string | null
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          plan_id: string
          proposal_id?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          plan_id?: string
          proposal_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_chat_messages_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routine_chat_messages_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "routine_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_proposals: {
        Row: {
          applied: Json | null
          awaiting_confirmation: boolean
          created_at: string
          id: string
          ops: Json
          origin: string
          plan_id: string
          reason: string | null
          status: string
          updated_at: string
          user_id: string
          version_after: number | null
          version_before: number | null
        }
        Insert: {
          applied?: Json | null
          awaiting_confirmation?: boolean
          created_at?: string
          id?: string
          ops?: Json
          origin?: string
          plan_id: string
          reason?: string | null
          status?: string
          updated_at?: string
          user_id: string
          version_after?: number | null
          version_before?: number | null
        }
        Update: {
          applied?: Json | null
          awaiting_confirmation?: boolean
          created_at?: string
          id?: string
          ops?: Json
          origin?: string
          plan_id?: string
          reason?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          version_after?: number | null
          version_before?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "routine_proposals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_modes: {
        Row: {
          created_at: string
          ended_at: string | null
          ends_on: string
          equipment_preset: string
          id: string
          inventory: Json
          kb_version: string | null
          previous_plan_id: string | null
          starts_on: string
          status: string
          travel_plan_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ended_at?: string | null
          ends_on: string
          equipment_preset: string
          id?: string
          inventory?: Json
          kb_version?: string | null
          previous_plan_id?: string | null
          starts_on: string
          status?: string
          travel_plan_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ends_on?: string
          equipment_preset?: string
          id?: string
          inventory?: Json
          kb_version?: string | null
          previous_plan_id?: string | null
          starts_on?: string
          status?: string
          travel_plan_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_modes_previous_plan_id_fkey"
            columns: ["previous_plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_modes_travel_plan_id_fkey"
            columns: ["travel_plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_equipment_inventories: {
        Row: {
          created_at: string
          dumbbells_adjustable: boolean | null
          id: string
          items: Json
          location: string
          max_dumbbell_kg: number | null
          max_kettlebell_kg: number | null
          preset: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dumbbells_adjustable?: boolean | null
          id?: string
          items?: Json
          location: string
          max_dumbbell_kg?: number | null
          max_kettlebell_kg?: number | null
          preset?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dumbbells_adjustable?: boolean | null
          id?: string
          items?: Json
          location?: string
          max_dumbbell_kg?: number | null
          max_kettlebell_kg?: number | null
          preset?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      water_logs: {
        Row: {
          amount_ml: number
          created_at: string
          date: string
          id: string
          user_id: string
        }
        Insert: {
          amount_ml: number
          created_at?: string
          date: string
          id?: string
          user_id: string
        }
        Update: {
          amount_ml?: number
          created_at?: string
          date?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_plan_days: {
        Row: {
          created_at: string
          day_index: number
          id: string
          name: string | null
          updated_at: string
          workout_plan_id: string
        }
        Insert: {
          created_at?: string
          day_index: number
          id?: string
          name?: string | null
          updated_at?: string
          workout_plan_id: string
        }
        Update: {
          created_at?: string
          day_index?: number
          id?: string
          name?: string | null
          updated_at?: string
          workout_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_days_workout_plan_id_fkey"
            columns: ["workout_plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plan_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          notes: string | null
          position: number
          rest_seconds: number | null
          rest_seconds_max: number | null
          rest_seconds_min: number | null
          sets: number | null
          target_reps_max: number | null
          target_reps_min: number | null
          target_rir: number | null
          target_rir_max: number | null
          target_rir_min: number | null
          target_rpe: number | null
          tempo: string | null
          updated_at: string
          workout_plan_day_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          notes?: string | null
          position: number
          rest_seconds?: number | null
          rest_seconds_max?: number | null
          rest_seconds_min?: number | null
          sets?: number | null
          target_reps_max?: number | null
          target_reps_min?: number | null
          target_rir?: number | null
          target_rir_max?: number | null
          target_rir_min?: number | null
          target_rpe?: number | null
          tempo?: string | null
          updated_at?: string
          workout_plan_day_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          notes?: string | null
          position?: number
          rest_seconds?: number | null
          rest_seconds_max?: number | null
          rest_seconds_min?: number | null
          sets?: number | null
          target_reps_max?: number | null
          target_reps_min?: number | null
          target_rir?: number | null
          target_rir_max?: number | null
          target_rir_min?: number | null
          target_rpe?: number | null
          tempo?: string | null
          updated_at?: string
          workout_plan_day_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_plan_exercises_workout_plan_day_id_fkey"
            columns: ["workout_plan_day_id"]
            isOneToOne: false
            referencedRelation: "workout_plan_days"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plan_versions: {
        Row: {
          created_at: string
          id: string
          name: string
          plan_id: string
          reason: string | null
          snapshot: Json
          user_id: string
          version: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          plan_id: string
          reason?: string | null
          snapshot: Json
          user_id: string
          version: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          plan_id?: string
          reason?: string | null
          snapshot?: Json
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plan_versions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          active: boolean
          ai_inputs: Json | null
          created_at: string
          deleted_at: string | null
          id: string
          kb_version: string | null
          name: string
          notes: string | null
          objective: string | null
          origin: string
          plan_seed: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          ai_inputs?: Json | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kb_version?: string | null
          name: string
          notes?: string | null
          objective?: string | null
          origin?: string
          plan_seed?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          ai_inputs?: Json | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          kb_version?: string | null
          name?: string
          notes?: string | null
          objective?: string | null
          origin?: string
          plan_seed?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_session_exercises: {
        Row: {
          created_at: string
          id: string
          original_exercise_id: string
          performed_exercise_id: string
          plan_exercise_id: string | null
          reason: string | null
          session_id: string
          source: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          original_exercise_id: string
          performed_exercise_id: string
          plan_exercise_id?: string | null
          reason?: string | null
          session_id: string
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          original_exercise_id?: string
          performed_exercise_id?: string
          plan_exercise_id?: string | null
          reason?: string | null
          session_id?: string
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_session_exercises_original_exercise_id_fkey"
            columns: ["original_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_session_exercises_performed_exercise_id_fkey"
            columns: ["performed_exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_session_exercises_plan_exercise_id_fkey"
            columns: ["plan_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_plan_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_session_exercises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          paused_seconds: number
          started_at: string
          updated_at: string
          user_id: string
          workout_plan_day_id: string | null
          workout_plan_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paused_seconds?: number
          started_at?: string
          updated_at?: string
          user_id: string
          workout_plan_day_id?: string | null
          workout_plan_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paused_seconds?: number
          started_at?: string
          updated_at?: string
          user_id?: string
          workout_plan_day_id?: string | null
          workout_plan_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_workout_plan_day_id_fkey"
            columns: ["workout_plan_day_id"]
            isOneToOne: false
            referencedRelation: "workout_plan_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_workout_plan_id_fkey"
            columns: ["workout_plan_id"]
            isOneToOne: false
            referencedRelation: "workout_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sets: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          is_warmup: boolean
          notes: string | null
          repetitions: number | null
          rest_seconds: number | null
          rir: number | null
          rpe: number | null
          session_id: string
          set_number: number
          tempo: string | null
          updated_at: string
          weight_kg: number | null
        }
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          is_warmup?: boolean
          notes?: string | null
          repetitions?: number | null
          rest_seconds?: number | null
          rir?: number | null
          rpe?: number | null
          session_id: string
          set_number: number
          tempo?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          is_warmup?: boolean
          notes?: string | null
          repetitions?: number | null
          rest_seconds?: number | null
          rir?: number | null
          rpe?: number | null
          session_id?: string
          set_number?: number
          tempo?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      food_data_issue: {
        Args: {
          p_calories: number
          p_carbs: number
          p_fat: number
          p_fiber: number
          p_is_label: boolean
          p_protein: number
        }
        Returns: string
      }
      is_admin: { Args: never; Returns: boolean }
      kb_buscar: {
        Args: {
          p_docs_hash: string
          p_limit?: number
          p_query: string
          p_topics?: string[]
        }
        Returns: {
          key: string
          rank: number
        }[]
      }
      kb_cargar: {
        Args: { p_chunks: Json; p_docs_hash: string; p_kb_version: string }
        Returns: number
      }
      kb_plano: { Args: { t: string }; Returns: string }
      log_diet_template_meal: {
        Args: { p_date: string; p_template_meal_id: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

