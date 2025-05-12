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
          operationName?: string
          query?: string
          variables?: Json
          extensions?: Json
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
      activities: {
        Row: {
          action: string
          activity_type: string
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          reference_type: string | null
          title: string
          user_id: string | null
        }
        Insert: {
          action: string
          activity_type: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          action?: string
          activity_type?: string
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      availability: {
        Row: {
          company_id: string | null
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          start_time: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          start_time: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          start_time?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "availability_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_page_meeting_types: {
        Row: {
          booking_page_id: string | null
          created_at: string
          id: string
          meeting_type_id: string | null
        }
        Insert: {
          booking_page_id?: string | null
          created_at?: string
          id?: string
          meeting_type_id?: string | null
        }
        Update: {
          booking_page_id?: string | null
          created_at?: string
          id?: string
          meeting_type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_page_meeting_types_booking_page_id_fkey"
            columns: ["booking_page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_page_meeting_types_meeting_type_id_fkey"
            columns: ["meeting_type_id"]
            isOneToOne: false
            referencedRelation: "meeting_types"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_pages: {
        Row: {
          allow_self_scheduling: boolean | null
          company_id: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          max_booking_days_in_advance: number | null
          min_notice_hours: number | null
          requires_approval: boolean | null
          slug: string
          theme: Json | null
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          allow_self_scheduling?: boolean | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_booking_days_in_advance?: number | null
          min_notice_hours?: number | null
          requires_approval?: boolean | null
          slug: string
          theme?: Json | null
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          allow_self_scheduling?: boolean | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          max_booking_days_in_advance?: number | null
          min_notice_hours?: number | null
          requires_approval?: boolean | null
          slug?: string
          theme?: Json | null
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_pages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          answered_at: string | null
          call_sid: string
          company_id: string | null
          created_at: string | null
          direction: string | null
          duration: number | null
          ended_at: string | null
          ended_by_user: string | null
          from_number: string
          id: string
          notes: string | null
          recording_sid: string | null
          recording_url: string | null
          source: string | null
          status: string
          to_number: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          answered_at?: string | null
          call_sid: string
          company_id?: string | null
          created_at?: string | null
          direction?: string | null
          duration?: number | null
          ended_at?: string | null
          ended_by_user?: string | null
          from_number: string
          id?: string
          notes?: string | null
          recording_sid?: string | null
          recording_url?: string | null
          source?: string | null
          status: string
          to_number: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          answered_at?: string | null
          call_sid?: string
          company_id?: string | null
          created_at?: string | null
          direction?: string | null
          duration?: number | null
          ended_at?: string | null
          ended_by_user?: string | null
          from_number?: string
          id?: string
          notes?: string | null
          recording_sid?: string | null
          recording_url?: string | null
          source?: string | null
          status?: string
          to_number?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string | null
          allow_ai_scheduling: boolean | null
          chat_theme: Json | null
          company_id: string
          created_at: string
          email: string | null
          id: string
          last_contact: string | null
          last_read_at: string | null
          metadata: Json | null
          name: string
          next_contact: string | null
          normalized_phone: string | null
          notes: string | null
          phone: string
          preferences: Json | null
          scheduling_preferences: Json | null
          status: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          allow_ai_scheduling?: boolean | null
          chat_theme?: Json | null
          company_id: string
          created_at?: string
          email?: string | null
          id?: string
          last_contact?: string | null
          last_read_at?: string | null
          metadata?: Json | null
          name: string
          next_contact?: string | null
          normalized_phone?: string | null
          notes?: string | null
          phone: string
          preferences?: Json | null
          scheduling_preferences?: Json | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          allow_ai_scheduling?: boolean | null
          chat_theme?: Json | null
          company_id?: string
          created_at?: string
          email?: string | null
          id?: string
          last_contact?: string | null
          last_read_at?: string | null
          metadata?: Json | null
          name?: string
          next_contact?: string | null
          normalized_phone?: string | null
          notes?: string | null
          phone?: string
          preferences?: Json | null
          scheduling_preferences?: Json | null
          status?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          address: string | null
          archived_at: string | null
          archived_reason: string | null
          business_hours: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          knowledge: Json | null
          metrics: Json | null
          name: string
          owner_id: string
          phone: string | null
          service_areas: string[] | null
          settings: Json | null
          status: string | null
          subscription_tier: string | null
          total_unread_count: number | null
          twilio_phone_number: string | null
          updated_at: string
          user_id: string | null
          verification_details: Json | null
          verification_status: string | null
          verified: boolean | null
        }
        Insert: {
          address?: string | null
          archived_at?: string | null
          archived_reason?: string | null
          business_hours?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          knowledge?: Json | null
          metrics?: Json | null
          name: string
          owner_id: string
          phone?: string | null
          service_areas?: string[] | null
          settings?: Json | null
          status?: string | null
          subscription_tier?: string | null
          total_unread_count?: number | null
          twilio_phone_number?: string | null
          updated_at?: string
          user_id?: string | null
          verification_details?: Json | null
          verification_status?: string | null
          verified?: boolean | null
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          archived_reason?: string | null
          business_hours?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          id?: string
          knowledge?: Json | null
          metrics?: Json | null
          name?: string
          owner_id?: string
          phone?: string | null
          service_areas?: string[] | null
          settings?: Json | null
          status?: string | null
          subscription_tier?: string | null
          total_unread_count?: number | null
          twilio_phone_number?: string | null
          updated_at?: string
          user_id?: string | null
          verification_details?: Json | null
          verification_status?: string | null
          verified?: boolean | null
        }
        Relationships: []
      }
      company_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          company_id: string
          created_at: string
          email: string
          expires_at: string
          id: string
          inviter_id: string
          message: string | null
          metadata: Json | null
          name: string | null
          role: string
          status: string | null
          token: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          company_id: string
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          inviter_id: string
          message?: string | null
          metadata?: Json | null
          name?: string | null
          role?: string
          status?: string | null
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          company_id?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          inviter_id?: string
          message?: string | null
          metadata?: Json | null
          name?: string | null
          role?: string
          status?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_invitations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_knowledge_embeddings: {
        Row: {
          chunk_text: string
          company_id: string | null
          created_at: string | null
          embedding: string
          id: number
          metadata: Json | null
        }
        Insert: {
          chunk_text: string
          company_id?: string | null
          created_at?: string | null
          embedding: string
          id?: never
          metadata?: Json | null
        }
        Update: {
          chunk_text?: string
          company_id?: string | null
          created_at?: string | null
          embedding?: string
          id?: never
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "company_knowledge_embeddings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_members: {
        Row: {
          company_id: string
          created_at: string | null
          id: string
          role: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string | null
          id?: string
          role: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string | null
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_settings: {
        Row: {
          ai_knowledge: Json | null
          business_hours: Json | null
          company_id: string
          created_at: string
          id: string
          misc_settings: Json | null
          notification_preferences: Json | null
          service_areas: Json | null
          updated_at: string
        }
        Insert: {
          ai_knowledge?: Json | null
          business_hours?: Json | null
          company_id: string
          created_at?: string
          id?: string
          misc_settings?: Json | null
          notification_preferences?: Json | null
          service_areas?: Json | null
          updated_at?: string
        }
        Update: {
          ai_knowledge?: Json | null
          business_hours?: Json | null
          company_id?: string
          created_at?: string
          id?: string
          misc_settings?: Json | null
          notification_preferences?: Json | null
          service_areas?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          created_at: string | null
          html_content: string
          is_enabled: boolean | null
          subject: string
          template_id: string
          template_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          html_content: string
          is_enabled?: boolean | null
          subject: string
          template_id: string
          template_name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          html_content?: string
          is_enabled?: boolean | null
          subject?: string
          template_id?: string
          template_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      generator_instances: {
        Row: {
          client_id: string | null
          company_id: string
          created_at: string | null
          frequency: unknown | null
          generator_id: string | null
          id: string
          is_active: boolean | null
          last_run: string | null
          settings: Json | null
        }
        Insert: {
          client_id?: string | null
          company_id: string
          created_at?: string | null
          frequency?: unknown | null
          generator_id?: string | null
          id?: string
          is_active?: boolean | null
          last_run?: string | null
          settings?: Json | null
        }
        Update: {
          client_id?: string | null
          company_id?: string
          created_at?: string | null
          frequency?: unknown | null
          generator_id?: string | null
          id?: string
          is_active?: boolean | null
          last_run?: string | null
          settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "generator_instances_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generator_instances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generator_instances_generator_id_fkey"
            columns: ["generator_id"]
            isOneToOne: false
            referencedRelation: "generators"
            referencedColumns: ["id"]
          },
        ]
      }
      generators: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          is_active: boolean
          last_message: string | null
          last_run: string | null
          name: string
          next_run: string | null
          prompt: string | null
          settings: Json | null
          type: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean
          last_message?: string | null
          last_run?: string | null
          name: string
          next_run?: string | null
          prompt?: string | null
          settings?: Json | null
          type: string
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean
          last_message?: string | null
          last_run?: string | null
          name?: string
          next_run?: string | null
          prompt?: string | null
          settings?: Json | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "generators_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          client_id: string
          created_at: string | null
          group_id: string
        }
        Insert: {
          client_id: string
          created_at?: string | null
          group_id: string
        }
        Update: {
          client_id?: string
          created_at?: string | null
          group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          company_id: string | null
          created_at: string | null
          id: string
          name: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          name: string
        }
        Update: {
          company_id?: string | null
          created_at?: string | null
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_participants: {
        Row: {
          created_at: string
          email: string | null
          id: string
          meeting_id: string | null
          name: string | null
          role: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          meeting_id?: string | null
          name?: string | null
          role?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          meeting_id?: string | null
          name?: string | null
          role?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_participants_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_types: {
        Row: {
          color: string | null
          company_id: string | null
          created_at: string
          description: string | null
          duration: number
          id: string
          is_default: boolean | null
          name: string
          requires_approval: boolean | null
          updated_at: string
        }
        Insert: {
          color?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          duration: number
          id?: string
          is_default?: boolean | null
          name: string
          requires_approval?: boolean | null
          updated_at?: string
        }
        Update: {
          color?: string | null
          company_id?: string | null
          created_at?: string
          description?: string | null
          duration?: number
          id?: string
          is_default?: boolean | null
          name?: string
          requires_approval?: boolean | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_types_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      meetings: {
        Row: {
          calendar_event_id: string | null
          client_id: string | null
          company_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration: number
          id: string
          is_all_day: boolean | null
          is_virtual: boolean | null
          location: string | null
          meeting_link: string | null
          meeting_time: string
          meeting_type_id: string | null
          notes: string | null
          recurrence_interval: number | null
          recurrence_type: string | null
          reminder_sent: boolean | null
          reminder_time: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          calendar_event_id?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration: number
          id?: string
          is_all_day?: boolean | null
          is_virtual?: boolean | null
          location?: string | null
          meeting_link?: string | null
          meeting_time: string
          meeting_type_id?: string | null
          notes?: string | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          reminder_sent?: boolean | null
          reminder_time?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          calendar_event_id?: string | null
          client_id?: string | null
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: number
          id?: string
          is_all_day?: boolean | null
          is_virtual?: boolean | null
          location?: string | null
          meeting_link?: string | null
          meeting_time?: string
          meeting_type_id?: string | null
          notes?: string | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          reminder_sent?: boolean | null
          reminder_time?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetings_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetings_meeting_type_id_fkey"
            columns: ["meeting_type_id"]
            isOneToOne: false
            referencedRelation: "meeting_types"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          category: string | null
          company_id: string
          content: string
          created_at: string
          id: string
          is_active: boolean | null
          name: string
          updated_at: string
          variables: Json | null
        }
        Insert: {
          category?: string | null
          company_id: string
          content: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          category?: string | null
          company_id?: string
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string
          variables?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          client_id: string | null
          company_id: string
          created_at: string
          delivered_at: string | null
          direction: string
          error_message: string | null
          from_number: string | null
          id: string
          is_ai_response: boolean | null
          message_id: string | null
          metadata: Json | null
          needs_human: boolean | null
          read_at: string | null
          scheduled_for: string | null
          sent_at: string | null
          status: string
          template_id: string | null
          to_number: string | null
          twilio_sid: string | null
          twilio_status: string | null
          updated_at: string
        }
        Insert: {
          body: string
          client_id?: string | null
          company_id: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          error_message?: string | null
          from_number?: string | null
          id?: string
          is_ai_response?: boolean | null
          message_id?: string | null
          metadata?: Json | null
          needs_human?: boolean | null
          read_at?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          to_number?: string | null
          twilio_sid?: string | null
          twilio_status?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          client_id?: string | null
          company_id?: string
          created_at?: string
          delivered_at?: string | null
          direction?: string
          error_message?: string | null
          from_number?: string | null
          id?: string
          is_ai_response?: boolean | null
          message_id?: string | null
          metadata?: Json | null
          needs_human?: boolean | null
          read_at?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          template_id?: string | null
          to_number?: string | null
          twilio_sid?: string | null
          twilio_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_tokens: {
        Row: {
          access_token: string
          company_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          provider: string
          provider_id: string | null
          refresh_token: string | null
          scope: string | null
          token_type: string | null
          updated_at: string
        }
        Insert: {
          access_token: string
          company_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          provider: string
          provider_id?: string | null
          refresh_token?: string | null
          scope?: string | null
          token_type?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          company_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          provider?: string
          provider_id?: string | null
          refresh_token?: string | null
          scope?: string | null
          token_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "oauth_tokens_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_number_changes: {
        Row: {
          action: string
          company_id: string | null
          created_at: string | null
          id: string
          phone_number: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          phone_number?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          company_id?: string | null
          created_at?: string | null
          id?: string
          phone_number?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_number_changes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduling_providers: {
        Row: {
          company_id: string | null
          config: Json | null
          created_at: string
          field_mapping: Json | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          name: string
          provider_type: string
          updated_at: string
        }
        Insert: {
          company_id?: string | null
          config?: Json | null
          created_at?: string
          field_mapping?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name: string
          provider_type: string
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          config?: Json | null
          created_at?: string
          field_mapping?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string
          provider_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduling_providers_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_id: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_id: string
          status: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      unavailable_dates: {
        Row: {
          company_id: string | null
          created_at: string
          date: string
          id: string
          reason: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          date: string
          id?: string
          reason?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          company_id?: string | null
          created_at?: string
          date?: string
          id?: string
          reason?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unavailable_dates_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      unknown_conversations: {
        Row: {
          company_id: string | null
          last_message_at: string | null
          message_count: number | null
          phone_number: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_company_invitation: {
        Args:
          | { invitation_token: string }
          | { p_invitation_id: string; p_token: string }
        Returns: Json
      }
      add_column_if_not_exists: {
        Args: {
          p_table_name: string
          p_column_name: string
          p_column_type: string
        }
        Returns: undefined
      }
      api_send_message: {
        Args: { p_body: string; p_client_id: string; p_company_id?: string }
        Returns: Json
      }
      associate_messages_with_client: {
        Args: { client_id_param: string }
        Returns: number
      }
      binary_quantize: {
        Args: { "": string } | { "": unknown }
        Returns: unknown
      }
      bytea_to_text: {
        Args: { data: string }
        Returns: string
      }
      cancel_company_invitation: {
        Args: { p_invitation_id: string }
        Returns: boolean
      }
      check_column_exists: {
        Args: { p_table_name: string; p_column_name: string }
        Returns: boolean
      }
      check_company_member_permission: {
        Args: {
          p_user_id: string
          p_company_id: string
          p_allowed_roles: string[]
        }
        Returns: boolean
      }
      check_for_invitations: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      create_company_with_membership: {
        Args: {
          p_name: string
          p_status?: string
          p_metrics?: Json
          p_settings?: Json
          p_phone?: string
          p_address?: string
          p_city?: string
          p_country?: string
          p_business_hours?: string
          p_twilio_phone_number?: string
        }
        Returns: string
      }
      find_active_companies: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string | null
          archived_at: string | null
          archived_reason: string | null
          business_hours: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          knowledge: Json | null
          metrics: Json | null
          name: string
          owner_id: string
          phone: string | null
          service_areas: string[] | null
          settings: Json | null
          status: string | null
          subscription_tier: string | null
          total_unread_count: number | null
          twilio_phone_number: string | null
          updated_at: string
          user_id: string | null
          verification_details: Json | null
          verification_status: string | null
          verified: boolean | null
        }[]
      }
      find_client_by_phone_number: {
        Args: { phone_number: string; company_id_param: string }
        Returns: {
          id: string
          name: string
          phone: string
          company_id: string
        }[]
      }
      find_company_by_id: {
        Args: { company_id_param: string }
        Returns: {
          address: string | null
          archived_at: string | null
          archived_reason: string | null
          business_hours: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          knowledge: Json | null
          metrics: Json | null
          name: string
          owner_id: string
          phone: string | null
          service_areas: string[] | null
          settings: Json | null
          status: string | null
          subscription_tier: string | null
          total_unread_count: number | null
          twilio_phone_number: string | null
          updated_at: string
          user_id: string | null
          verification_details: Json | null
          verification_status: string | null
          verified: boolean | null
        }[]
      }
      find_company_by_phone: {
        Args: { phone_number_param: string }
        Returns: {
          address: string | null
          archived_at: string | null
          archived_reason: string | null
          business_hours: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          id: string
          knowledge: Json | null
          metrics: Json | null
          name: string
          owner_id: string
          phone: string | null
          service_areas: string[] | null
          settings: Json | null
          status: string | null
          subscription_tier: string | null
          total_unread_count: number | null
          twilio_phone_number: string | null
          updated_at: string
          user_id: string | null
          verification_details: Json | null
          verification_status: string | null
          verified: boolean | null
        }[]
      }
      find_company_by_twilio_number: {
        Args: { twilio_number: string }
        Returns: {
          id: string
          name: string
          twilio_phone_number: string
        }[]
      }
      find_incoming_calls: {
        Args: { user_id_param: string }
        Returns: {
          answered_at: string | null
          call_sid: string
          company_id: string | null
          created_at: string | null
          direction: string | null
          duration: number | null
          ended_at: string | null
          ended_by_user: string | null
          from_number: string
          id: string
          notes: string | null
          recording_sid: string | null
          recording_url: string | null
          source: string | null
          status: string
          to_number: string
          updated_at: string | null
          user_id: string | null
        }[]
      }
      find_messages_by_phone: {
        Args: {
          phone_param: string
          company_id_param: string
          limit_param?: number
        }
        Returns: {
          id: string
          body: string
          client_id: string
          company_id: string
          direction: string
          from_number: string
          to_number: string
          created_at: string
          status: string
          message_id: string
          read_at: string
          metadata: Json
          error: string
          retry_count: number
          is_ai_response: boolean
          needs_human: boolean
        }[]
      }
      find_unassociated_messages: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          from_number: string
          to_number: string
          company_id: string
          direction: string
        }[]
      }
      fix_existing_companies: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      format_invitation_email_data: {
        Args: {
          p_invitation_id: string
          p_token: string
          p_company_name: string
          p_inviter_email: string
          p_role?: string
        }
        Returns: Json
      }
      generate_invitation_link: {
        Args: { invitation_id: string }
        Returns: string
      }
      generate_invitation_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_company_invitation: {
        Args: { p_invitation_id: string; p_token: string }
        Returns: {
          id: string
          company_id: string
          company_name: string
          inviter_email: string
          role: string
          email: string
          created_at: string
          expires_at: string
          message: string
          valid: boolean
        }[]
      }
      get_company_invitations: {
        Args: { p_company_id: string }
        Returns: Json[]
      }
      get_company_unread_count: {
        Args: { company_id: string }
        Returns: {
          count: number
        }[]
      }
      get_invitation_by_token: {
        Args: { p_invitation_id: string; p_token: string }
        Returns: Json
      }
      get_invitation_details: {
        Args: { p_invitation_id: string }
        Returns: Json
      }
      get_invitation_url: {
        Args: { p_invitation_id: string; p_base_url?: string }
        Returns: string
      }
      get_my_invitations: {
        Args: Record<PropertyKey, never>
        Returns: Json[]
      }
      get_table_columns: {
        Args: { p_table_name: string }
        Returns: {
          column_name: string
          data_type: string
          is_nullable: boolean
          column_default: string
        }[]
      }
      get_user_email_by_id: {
        Args: { user_id: string }
        Returns: string
      }
      get_user_emails: {
        Args: { user_ids: string[] }
        Returns: Json[]
      }
      halfvec_avg: {
        Args: { "": number[] }
        Returns: unknown
      }
      halfvec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      halfvec_send: {
        Args: { "": unknown }
        Returns: string
      }
      halfvec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      handle_webhook_message: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      hnsw_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_sparsevec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnswhandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      http: {
        Args: { request: Database["public"]["CompositeTypes"]["http_request"] }
        Returns: unknown
      }
      http_delete: {
        Args:
          | { uri: string }
          | { uri: string; content: string; content_type: string }
        Returns: unknown
      }
      http_get: {
        Args: { uri: string } | { uri: string; data: Json }
        Returns: unknown
      }
      http_head: {
        Args: { uri: string }
        Returns: unknown
      }
      http_header: {
        Args: { field: string; value: string }
        Returns: Database["public"]["CompositeTypes"]["http_header"]
      }
      http_list_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: {
          curlopt: string
          value: string
        }[]
      }
      http_patch: {
        Args: { uri: string; content: string; content_type: string }
        Returns: unknown
      }
      http_post: {
        Args:
          | { uri: string; content: string; content_type: string }
          | { uri: string; data: Json }
        Returns: unknown
      }
      http_put: {
        Args: { uri: string; content: string; content_type: string }
        Returns: unknown
      }
      http_reset_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      http_set_curlopt: {
        Args: { curlopt: string; value: string }
        Returns: boolean
      }
      is_meeting_time_available: {
        Args: {
          p_company_id: string
          p_meeting_time: string
          p_duration: number
          p_exclude_meeting_id?: string
        }
        Returns: boolean
      }
      ivfflat_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflat_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflathandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      l2_norm: {
        Args: { "": unknown } | { "": unknown }
        Returns: number
      }
      l2_normalize: {
        Args: { "": string } | { "": unknown } | { "": unknown }
        Returns: string
      }
      match_company_knowledge: {
        Args: {
          query_embedding: string
          company_id: string
          match_threshold: number
          match_count: number
        }
        Returns: {
          id: number
          chunk_text: string
          similarity: number
          metadata: Json
        }[]
      }
      merge_duplicate_clients: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      normalize_phone_number: {
        Args: { phone: string }
        Returns: string
      }
      process_company_invitation: {
        Args: { p_invitation_id: string; p_token: string; p_action: string }
        Returns: string
      }
      refresh_all_unread_counts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reject_company_invitation: {
        Args: { p_invitation_id: string; p_token: string }
        Returns: Json
      }
      repair_company_owners: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      safe_create_company_membership: {
        Args: { p_company_id: string; p_user_id: string; p_role?: string }
        Returns: string
      }
      send_company_invitation: {
        Args: {
          p_company_id: string
          p_email: string
          p_role?: string
          p_message?: string
          p_base_url?: string
        }
        Returns: Json
      }
      send_email: {
        Args: {
          p_to: string
          p_subject: string
          p_html_body: string
          p_text_body?: string
        }
        Returns: Json
      }
      send_email_via_db: {
        Args: {
          p_to: string
          p_subject: string
          p_html_content: string
          p_from_name?: string
          p_from_email?: string
        }
        Returns: boolean
      }
      send_invitation_email: {
        Args: {
          p_email: string
          p_company_id: string
          p_company_name: string
          p_inviter_email: string
          p_invitation_id: string
          p_token: string
          p_role?: string
          p_message?: string
        }
        Returns: Json
      }
      send_message_with_activity: {
        Args: {
          p_company_id: string
          p_client_id: string
          p_user_id: string
          p_content: string
          p_direction: string
          p_activity_type: string
          p_activity_title: string
          p_activity_description: string
          p_reference_id?: string
          p_reference_type?: string
        }
        Returns: string
      }
      sparsevec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      sparsevec_send: {
        Args: { "": unknown }
        Returns: string
      }
      sparsevec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      text_to_bytea: {
        Args: { data: string }
        Returns: string
      }
      update_client_unread_count_manual: {
        Args: { client_id: string }
        Returns: undefined
      }
      update_company_twilio_number: {
        Args: { p_company_id: string; p_twilio_phone_number: string }
        Returns: boolean
      }
      urlencode: {
        Args: { data: Json } | { string: string } | { string: string }
        Returns: string
      }
      vector_avg: {
        Args: { "": number[] }
        Returns: string
      }
      vector_dims: {
        Args: { "": string } | { "": unknown }
        Returns: number
      }
      vector_norm: {
        Args: { "": string }
        Returns: number
      }
      vector_out: {
        Args: { "": string }
        Returns: unknown
      }
      vector_send: {
        Args: { "": string }
        Returns: string
      }
      vector_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      verify_company: {
        Args: {
          company_id: string
          company_name: string
          company_address: string
          metadata?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      message_direction: "inbound" | "outbound"
    }
    CompositeTypes: {
      http_header: {
        field: string | null
        value: string | null
      }
      http_request: {
        method: unknown | null
        uri: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content_type: string | null
        content: string | null
      }
      http_response: {
        status: number | null
        content_type: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content: string | null
      }
    }
  }
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null
          avif_autodetection: boolean | null
          created_at: string | null
          file_size_limit: number | null
          id: string
          name: string
          owner: string | null
          owner_id: string | null
          public: boolean | null
          updated_at: string | null
        }
        Insert: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id: string
          name: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          updated_at?: string | null
        }
        Update: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id?: string
          name?: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      migrations: {
        Row: {
          executed_at: string | null
          hash: string
          id: number
          name: string
        }
        Insert: {
          executed_at?: string | null
          hash: string
          id: number
          name: string
        }
        Update: {
          executed_at?: string | null
          hash?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      objects: {
        Row: {
          bucket_id: string | null
          created_at: string | null
          id: string
          last_accessed_at: string | null
          metadata: Json | null
          name: string | null
          owner: string | null
          owner_id: string | null
          path_tokens: string[] | null
          updated_at: string | null
          user_metadata: Json | null
          version: string | null
        }
        Insert: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Update: {
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: string[] | null
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objects_bucketId_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          in_progress_size: number
          key: string
          owner_id: string | null
          upload_signature: string
          user_metadata: Json | null
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          id: string
          in_progress_size?: number
          key: string
          owner_id?: string | null
          upload_signature: string
          user_metadata?: Json | null
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          in_progress_size?: number
          key?: string
          owner_id?: string | null
          upload_signature?: string
          user_metadata?: Json | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_bucket_id_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads_parts: {
        Row: {
          bucket_id: string
          created_at: string
          etag: string
          id: string
          key: string
          owner_id: string | null
          part_number: number
          size: number
          upload_id: string
          version: string
        }
        Insert: {
          bucket_id: string
          created_at?: string
          etag: string
          id?: string
          key: string
          owner_id?: string | null
          part_number: number
          size?: number
          upload_id: string
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          etag?: string
          id?: string
          key?: string
          owner_id?: string | null
          part_number?: number
          size?: number
          upload_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_parts_bucket_id_fkey"
            columns: ["bucket_id"]
            isOneToOne: false
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "s3_multipart_uploads_parts_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "s3_multipart_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_insert_object: {
        Args: { bucketid: string; name: string; owner: string; metadata: Json }
        Returns: undefined
      }
      extension: {
        Args: { name: string }
        Returns: string
      }
      filename: {
        Args: { name: string }
        Returns: string
      }
      foldername: {
        Args: { name: string }
        Returns: string[]
      }
      get_size_by_bucket: {
        Args: Record<PropertyKey, never>
        Returns: {
          size: number
          bucket_id: string
        }[]
      }
      list_multipart_uploads_with_delimiter: {
        Args: {
          bucket_id: string
          prefix_param: string
          delimiter_param: string
          max_keys?: number
          next_key_token?: string
          next_upload_token?: string
        }
        Returns: {
          key: string
          id: string
          created_at: string
        }[]
      }
      list_objects_with_delimiter: {
        Args: {
          bucket_id: string
          prefix_param: string
          delimiter_param: string
          max_keys?: number
          start_after?: string
          next_token?: string
        }
        Returns: {
          name: string
          id: string
          metadata: Json
          updated_at: string
        }[]
      }
      operation: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      search: {
        Args: {
          prefix: string
          bucketname: string
          limits?: number
          levels?: number
          offsets?: number
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          name: string
          id: string
          updated_at: string
          created_at: string
          last_accessed_at: string
          metadata: Json
        }[]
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

type DefaultSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? (Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      Database[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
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
    | { schema: keyof Database },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof Database }
  ? Database[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof Database },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof Database
  }
    ? keyof Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof Database }
  ? Database[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      message_direction: ["inbound", "outbound"],
    },
  },
  storage: {
    Enums: {},
  },
} as const
