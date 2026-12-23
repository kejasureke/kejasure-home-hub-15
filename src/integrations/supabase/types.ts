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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          meta: NonNullable<Json>
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          meta?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      booking_events: {
        Row: {
          actor_id: string | null
          booking_id: string
          created_at: string
          event: string
          id: string
          meta: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          booking_id: string
          created_at?: string
          event: string
          id?: string
          meta?: NonNullable<Json>
        }
        Update: {
          actor_id?: string | null
          booking_id?: string
          created_at?: string
          event?: string
          id?: string
          meta?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          check_in: string | null
          check_out: string | null
          close_reason: string | null
          contact_unlocked_at: string | null
          created_at: string
          guest_id: string
          guests: number | null
          host_id: string
          id: string
          listing_id: string
          message: string | null
          service_place: string | null
          slot_at: string | null
          status: Database["public"]["Enums"]["booking_status"]
          total_kes: number | null
          type: Database["public"]["Enums"]["booking_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          check_in?: string | null
          check_out?: string | null
          close_reason?: string | null
          contact_unlocked_at?: string | null
          created_at?: string
          guest_id: string
          guests?: number | null
          host_id: string
          id?: string
          listing_id: string
          message?: string | null
          service_place?: string | null
          slot_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_kes?: number | null
          type: Database["public"]["Enums"]["booking_type"]
          updated_at?: string
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
          close_reason?: string | null
          contact_unlocked_at?: string | null
          created_at?: string
          guest_id?: string
          guests?: number | null
          host_id?: string
          id?: string
          listing_id?: string
          message?: string | null
          service_place?: string | null
          slot_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_kes?: number | null
          type?: Database["public"]["Enums"]["booking_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      boost_purchases: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          listing_id: string
          mpesa_receipt: string | null
          package: string
          price_kes: number
          starts_at: string
          store: string | null
          store_transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          listing_id: string
          mpesa_receipt?: string | null
          package: string
          price_kes: number
          starts_at?: string
          store?: string | null
          store_transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          listing_id?: string
          mpesa_receipt?: string | null
          package?: string
          price_kes?: number
          starts_at?: string
          store?: string | null
          store_transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boost_purchases_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          archived_by: NonNullable<Json>
          created_at: string
          id: string
          last_message_at: string | null
          listing_id: string | null
          muted_by: NonNullable<Json>
          participant_a: string
          participant_b: string
        }
        ComputedFields: never
        Insert: {
          archived_by?: NonNullable<Json>
          created_at?: string
          id?: string
          last_message_at?: string | null
          listing_id?: string | null
          muted_by?: NonNullable<Json>
          participant_a: string
          participant_b: string
        }
        Update: {
          archived_by?: NonNullable<Json>
          created_at?: string
          id?: string
          last_message_at?: string | null
          listing_id?: string | null
          muted_by?: NonNullable<Json>
          participant_a?: string
          participant_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      device_links: {
        Row: {
          approved_at: string | null
          created_at: string
          device_name: string
          expires_at: string
          id: string
          last_seen_at: string | null
          poll_hash: string
          scan_hash: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          device_name?: string
          expires_at?: string
          id?: string
          last_seen_at?: string | null
          poll_hash: string
          scan_hash: string
          status?: string
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          device_name?: string
          expires_at?: string
          id?: string
          last_seen_at?: string | null
          poll_hash?: string
          scan_hash?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      disputes: {
        Row: {
          booking_id: string
          category: string
          created_at: string
          description: string | null
          id: string
          opener_id: string
          resolution: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          category: string
          created_at?: string
          description?: string | null
          id?: string
          opener_id: string
          resolution?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          booking_id?: string
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          opener_id?: string
          resolution?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_submissions: {
        Row: {
          business_docs: Json | null
          confidence: number | null
          created_at: string
          id: string
          id_number: string | null
          id_photo_url: string | null
          id_type: string | null
          provider: string | null
          provider_job_id: string | null
          provider_job_type: number | null
          provider_result: Json | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewer_id: string | null
          selfie_url: string | null
          status: Database["public"]["Enums"]["kyc_status"]
          tier: Database["public"]["Enums"]["kyc_tier"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_docs?: Json | null
          confidence?: number | null
          created_at?: string
          id?: string
          id_number?: string | null
          id_photo_url?: string | null
          id_type?: string | null
          provider?: string | null
          provider_job_id?: string | null
          provider_job_type?: number | null
          provider_result?: Json | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          tier: Database["public"]["Enums"]["kyc_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          business_docs?: Json | null
          confidence?: number | null
          created_at?: string
          id?: string
          id_number?: string | null
          id_photo_url?: string | null
          id_type?: string | null
          provider?: string | null
          provider_job_id?: string | null
          provider_job_type?: number | null
          provider_result?: Json | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewer_id?: string | null
          selfie_url?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          tier?: Database["public"]["Enums"]["kyc_tier"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      listing_alerts: {
        Row: {
          bedrooms: number
          county: string
          created_at: string
          estate: string
          id: string
          max_price: number
          segment: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bedrooms?: number
          county?: string
          created_at?: string
          estate?: string
          id?: string
          max_price?: number
          segment?: string
          user_id: string
        }
        Update: {
          bedrooms?: number
          county?: string
          created_at?: string
          estate?: string
          id?: string
          max_price?: number
          segment?: string
          user_id?: string
        }
        Relationships: []
      }
      listing_image_checks: {
        Row: {
          ai_verdict: Json | null
          byte_size: number | null
          camera_make: string | null
          captured_at: string | null
          checks: NonNullable<Json>
          created_at: string
          duplicate_of: string | null
          has_exif: boolean
          has_gps: boolean
          height: number | null
          id: string
          listing_id: string | null
          mime_type: string | null
          phash: string | null
          score: number
          sha256: string
          status: string
          user_id: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          ai_verdict?: Json | null
          byte_size?: number | null
          camera_make?: string | null
          captured_at?: string | null
          checks?: NonNullable<Json>
          created_at?: string
          duplicate_of?: string | null
          has_exif?: boolean
          has_gps?: boolean
          height?: number | null
          id?: string
          listing_id?: string | null
          mime_type?: string | null
          phash?: string | null
          score?: number
          sha256: string
          status?: string
          user_id: string
          width?: number | null
        }
        Update: {
          ai_verdict?: Json | null
          byte_size?: number | null
          camera_make?: string | null
          captured_at?: string | null
          checks?: NonNullable<Json>
          created_at?: string
          duplicate_of?: string | null
          has_exif?: boolean
          has_gps?: boolean
          height?: number | null
          id?: string
          listing_id?: string | null
          mime_type?: string | null
          phash?: string | null
          score?: number
          sha256?: string
          status?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_image_checks_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "listing_image_checks"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_images: {
        Row: {
          created_at: string
          id: string
          is_cover: boolean
          listing_id: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_cover?: boolean
          listing_id: string
          sort_order?: number
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_cover?: boolean
          listing_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_verifications: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          notes: string | null
          photo_checks: NonNullable<Json>
          reviewed_at: string | null
          reviewer_id: string | null
          status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          notes?: string | null
          photo_checks?: NonNullable<Json>
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          notes?: string | null
          photo_checks?: NonNullable<Json>
          reviewed_at?: string | null
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "listing_verifications_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_videos: {
        Row: {
          chapters: NonNullable<Json>
          created_at: string
          id: string
          listing_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          chapters?: NonNullable<Json>
          created_at?: string
          id?: string
          listing_id: string
          url: string
        }
        Update: {
          chapters?: NonNullable<Json>
          created_at?: string
          id?: string
          listing_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_videos_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          amenities: NonNullable<Json>
          availability_confirmed_at: string | null
          bathrooms: number | null
          bedrooms: number | null
          boost_expires_at: string | null
          boost_kind: string | null
          busy_until: string | null
          county: string | null
          created_at: string
          description: string | null
          estate: string | null
          id: string
          job_capacity: number
          landmark: string | null
          lat: number | null
          lng: number | null
          owner_id: string
          price_kes: number
          price_unit: Database["public"]["Enums"]["price_unit"]
          rules: NonNullable<Json>
          segment: Database["public"]["Enums"]["listing_segment"]
          sqft: number | null
          status: Database["public"]["Enums"]["listing_status"]
          subcategory: string | null
          subcounty: string | null
          taken_at: string | null
          title: string
          updated_at: string
          verification: Database["public"]["Enums"]["verification_status"]
          view_count: number
          ward: string | null
        }
        ComputedFields: never
        Insert: {
          amenities?: NonNullable<Json>
          availability_confirmed_at?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          boost_expires_at?: string | null
          boost_kind?: string | null
          busy_until?: string | null
          county?: string | null
          created_at?: string
          description?: string | null
          estate?: string | null
          id?: string
          job_capacity?: number
          landmark?: string | null
          lat?: number | null
          lng?: number | null
          owner_id: string
          price_kes: number
          price_unit?: Database["public"]["Enums"]["price_unit"]
          rules?: NonNullable<Json>
          segment: Database["public"]["Enums"]["listing_segment"]
          sqft?: number | null
          status?: Database["public"]["Enums"]["listing_status"]
          subcategory?: string | null
          subcounty?: string | null
          taken_at?: string | null
          title: string
          updated_at?: string
          verification?: Database["public"]["Enums"]["verification_status"]
          view_count?: number
          ward?: string | null
        }
        Update: {
          amenities?: NonNullable<Json>
          availability_confirmed_at?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          boost_expires_at?: string | null
          boost_kind?: string | null
          busy_until?: string | null
          county?: string | null
          created_at?: string
          description?: string | null
          estate?: string | null
          id?: string
          job_capacity?: number
          landmark?: string | null
          lat?: number | null
          lng?: number | null
          owner_id?: string
          price_kes?: number
          price_unit?: Database["public"]["Enums"]["price_unit"]
          rules?: NonNullable<Json>
          segment?: Database["public"]["Enums"]["listing_segment"]
          sqft?: number | null
          status?: Database["public"]["Enums"]["listing_status"]
          subcategory?: string | null
          subcounty?: string | null
          taken_at?: string | null
          title?: string
          updated_at?: string
          verification?: Database["public"]["Enums"]["verification_status"]
          view_count?: number
          ward?: string | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          attachment_url: string | null
          body: string | null
          conversation_id: string
          created_at: string
          flagged: boolean
          hidden_at: string | null
          id: string
          moderation_reason: string | null
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          body?: string | null
          conversation_id: string
          created_at?: string
          flagged?: boolean
          hidden_at?: string | null
          id?: string
          moderation_reason?: string | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_url?: string | null
          body?: string | null
          conversation_id?: string
          created_at?: string
          flagged?: boolean
          hidden_at?: string | null
          id?: string
          moderation_reason?: string | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      mpesa_payments: {
        Row: {
          checkout_request_id: string | null
          created_at: string
          duration_days: number
          id: string
          kind: string
          listing_id: string | null
          merchant_request_id: string | null
          mpesa_receipt: string | null
          phone: string
          plan_name: string
          price_kes: number
          result_desc: string | null
          role: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkout_request_id?: string | null
          created_at?: string
          duration_days: number
          id?: string
          kind: string
          listing_id?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          phone: string
          plan_name: string
          price_kes: number
          result_desc?: string | null
          role?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          checkout_request_id?: string | null
          created_at?: string
          duration_days?: number
          id?: string
          kind?: string
          listing_id?: string | null
          merchant_request_id?: string | null
          mpesa_receipt?: string | null
          phone?: string
          plan_name?: string
          price_kes?: number
          result_desc?: string | null
          role?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mpesa_payments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      neighborhood_scores: {
        Row: {
          avg_rent_kes: number | null
          county: string
          estate: string
          id: string
          noise: number | null
          safety: number | null
          transport: number | null
          updated_at: string
          water: number | null
        }
        ComputedFields: never
        Insert: {
          avg_rent_kes?: number | null
          county: string
          estate: string
          id?: string
          noise?: number | null
          safety?: number | null
          transport?: number | null
          updated_at?: string
          water?: number | null
        }
        Update: {
          avg_rent_kes?: number | null
          county?: string
          estate?: string
          id?: string
          noise?: number | null
          safety?: number | null
          transport?: number | null
          updated_at?: string
          water?: number | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          deep_link: string | null
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          deep_link?: string | null
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          deep_link?: string | null
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      otp_attempts: {
        Row: {
          created_at: string
          id: string
          ip: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip: string
          phone: string
        }
        Update: {
          created_at?: string
          id?: string
          ip?: string
          phone?: string
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          code: string
          created_at: string
          delivered_at: string | null
          delivery_failure_reason: string | null
          delivery_status: string | null
          expires_at: string
          id: string
          message_id: string | null
          phone: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          delivered_at?: string | null
          delivery_failure_reason?: string | null
          delivery_status?: string | null
          expires_at: string
          id?: string
          message_id?: string | null
          phone: string
          used_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          delivered_at?: string | null
          delivery_failure_reason?: string | null
          delivery_status?: string | null
          expires_at?: string
          id?: string
          message_id?: string | null
          phone?: string
          used_at?: string | null
        }
        Relationships: []
      }
      otp_verify_attempts: {
        Row: {
          created_at: string
          id: string
          ip: string
          phone: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip: string
          phone: string
          success?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          ip?: string
          phone?: string
          success?: boolean
        }
        Relationships: []
      }
      price_alerts: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          threshold_kes: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          threshold_kes?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          threshold_kes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_alerts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      price_history: {
        Row: {
          changed_at: string
          id: string
          listing_id: string
          price_kes: number
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          listing_id: string
          price_kes: number
        }
        Update: {
          changed_at?: string
          id?: string
          listing_id?: string
          price_kes?: number
        }
        Relationships: [
          {
            foreignKeyName: "price_history_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          business_verified: boolean
          county: string | null
          created_at: string
          full_name: string | null
          id: string
          id_verified: boolean
          kyc_tier: Database["public"]["Enums"]["kyc_tier"]
          onboarding_completed: boolean
          phone: string | null
          phone_verified: boolean
          preferred_language: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          business_verified?: boolean
          county?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          id_verified?: boolean
          kyc_tier?: Database["public"]["Enums"]["kyc_tier"]
          onboarding_completed?: boolean
          phone?: string | null
          phone_verified?: boolean
          preferred_language?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          business_verified?: boolean
          county?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          id_verified?: boolean
          kyc_tier?: Database["public"]["Enums"]["kyc_tier"]
          onboarding_completed?: boolean
          phone?: string | null
          phone_verified?: boolean
          preferred_language?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      recently_viewed: {
        Row: {
          listing_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          listing_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recently_viewed_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_boosts: {
        Row: {
          granted_at: string
          id: string
          listing_id: string | null
          minutes: number
          referral_id: string | null
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          id?: string
          listing_id?: string | null
          minutes: number
          referral_id?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          id?: string
          listing_id?: string | null
          minutes?: number
          referral_id?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_boosts_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          referred_id: string
          referrer_id: string
          rewarded_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referred_id: string
          referrer_id: string
          rewarded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          referred_id?: string
          referrer_id?: string
          rewarded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          reason: string
          reporter_id: string
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          reason: string
          reporter_id: string
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          reason?: string
          reporter_id?: string
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["report_target"]
          updated_at?: string
        }
        Relationships: []
      }
      request_attempts: {
        Row: {
          action: string
          created_at: string
          device_id: string | null
          device_integrity: NonNullable<Json>
          id: string
          ip: string | null
          meta: NonNullable<Json>
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          device_id?: string | null
          device_integrity?: NonNullable<Json>
          id?: string
          ip?: string | null
          meta?: NonNullable<Json>
          success?: boolean
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          device_id?: string | null
          device_integrity?: NonNullable<Json>
          id?: string
          ip?: string | null
          meta?: NonNullable<Json>
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      review_helpful: {
        Row: {
          created_at: string
          review_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          review_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_helpful_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          body: string | null
          created_at: string
          helpful_count: number
          id: string
          photos: NonNullable<Json>
          rating: number
          reviewer_id: string
          target_id: string
          target_type: Database["public"]["Enums"]["review_target"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          photos?: NonNullable<Json>
          rating: number
          reviewer_id: string
          target_id: string
          target_type: Database["public"]["Enums"]["review_target"]
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          photos?: NonNullable<Json>
          rating?: number
          reviewer_id?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["review_target"]
          updated_at?: string
        }
        Relationships: []
      }
      saved_listings: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_listings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          created_at: string
          filters: NonNullable<Json>
          id: string
          name: string
          notify: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name: string
          notify?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name?: string
          notify?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_delivery_reports: {
        Row: {
          created_at: string
          failure_reason: string | null
          id: string
          message_id: string | null
          network_code: string | null
          phone: string | null
          raw: Json | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          failure_reason?: string | null
          id?: string
          message_id?: string | null
          network_code?: string | null
          phone?: string | null
          raw?: Json | null
          status?: string | null
        }
        Update: {
          created_at?: string
          failure_reason?: string | null
          id?: string
          message_id?: string | null
          network_code?: string | null
          phone?: string | null
          raw?: Json | null
          status?: string | null
        }
        Relationships: []
      }
      store_boost_intents: {
        Row: {
          consumed_at: string | null
          created_at: string
          id: string
          listing_id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          id?: string
          listing_id: string
          product_id: string
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_boost_intents_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_boost_intents_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["product_id"]
          },
        ]
      }
      store_events: {
        Row: {
          created_at: string
          environment: string | null
          event_id: string
          event_type: string
          payload: NonNullable<Json>
          product_id: string | null
          result: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment?: string | null
          event_id: string
          event_type: string
          payload: NonNullable<Json>
          product_id?: string | null
          result?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          environment?: string | null
          event_id?: string
          event_type?: string
          payload?: NonNullable<Json>
          product_id?: string | null
          result?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      store_products: {
        Row: {
          active: boolean
          boost_kind: string | null
          boost_name: string | null
          duration_days: number
          kind: string
          plan_id: string | null
          product_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          boost_kind?: string | null
          boost_name?: string | null
          duration_days: number
          kind: string
          plan_id?: string | null
          product_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          active?: boolean
          boost_kind?: string | null
          boost_name?: string | null
          duration_days?: number
          kind?: string
          plan_id?: string | null
          product_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "store_products_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          active: boolean
          features: NonNullable<Json>
          id: string
          listing_cap: number | null
          price_kes: number
          role: Database["public"]["Enums"]["app_role"]
          sort_order: number
          tier: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          features?: NonNullable<Json>
          id?: string
          listing_cap?: number | null
          price_kes: number
          role: Database["public"]["Enums"]["app_role"]
          sort_order?: number
          tier: string
        }
        Update: {
          active?: boolean
          features?: NonNullable<Json>
          id?: string
          listing_cap?: number | null
          price_kes?: number
          role?: Database["public"]["Enums"]["app_role"]
          sort_order?: number
          tier?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          mpesa_receipt: string | null
          plan_id: string
          starts_at: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          store: string | null
          store_original_transaction_id: string | null
          store_transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          mpesa_receipt?: string | null
          plan_id: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          store?: string | null
          store_original_transaction_id?: string | null
          store_transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          mpesa_receipt?: string | null
          plan_id?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          store?: string | null
          store_original_transaction_id?: string | null
          store_transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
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
      can_chat_in_conversation: {
        Args: { _conversation_id: string }
        Returns: boolean
      }
      chat_contact_phone: {
        Args: { _conversation_id: string }
        Returns: string
      }
      claim_referral: { Args: { _code: string }; Returns: string }
      desktop_workspace_access: { Args: { _role: string }; Returns: string }
      desktop_workspace_calendar: { Args: { _role: string }; Returns: Json }
      desktop_workspace_edit: {
        Args: { _ids: string[]; _patch: Json; _role: string }
        Returns: Json
      }
      desktop_workspace_report: {
        Args: {
          _export?: boolean
          _ids?: string[]
          _period?: string
          _role: string
        }
        Returns: Json
      }
      desktop_workspace_snapshot: { Args: { _role: string }; Returns: Json }
      expire_stale_bookings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      listing_availability: {
        Args: { _listing_id: string }
        Returns: {
          end_date: string
          kind: string
          slot_at: string
          start_date: string
        }[]
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          last_at: string
          last_body: string
          listing_title: string
          other_id: string
          other_name: string
          other_role: string
          other_verified: boolean
          unread: number
        }[]
      }
      my_incoming_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          check_in: string
          check_out: string
          close_reason: string
          created_at: string
          guest_name: string
          guests: number
          id: string
          listing_id: string
          listing_segment: string
          listing_status: string
          listing_title: string
          service_place: string
          slot_at: string
          status: string
          type: string
        }[]
      }
      my_referral_code: { Args: Record<PropertyKey, never>; Returns: string }
      provider_response_stats: {
        Args: { _owner_ids: string[] }
        Returns: {
          answered: number
          median_minutes: number
          owner_id: string
        }[]
      }
      purge_old_otp_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_old_otp_codes: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_old_otp_verify_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_old_request_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      request_wait_limit: {
        Args: { _type: Database["public"]["Enums"]["booking_type"] }
        Returns: string
      }
      scam_check: {
        Args: { _listing?: string; _phone?: string }
        Returns: {
          removed: boolean
          reports: number
          top_reason: string
        }[]
      }
      service_status: {
        Args: { _ids: string[] }
        Returns: {
          busy_now: boolean
          busy_until: string
          job_capacity: number
          listing_id: string
          open_requests: number
        }[]
      }
      start_store_boost: {
        Args: { _listing_id: string; _product_id: string }
        Returns: string
      }
    }
    Enums: {
      app_role:
        | "tenant"
        | "landlord"
        | "agency"
        | "host"
        | "service_provider"
        | "admin"
      booking_status:
        | "requested"
        | "accepted"
        | "declined"
        | "cancelled"
        | "completed"
      booking_type: "viewing" | "short_stay" | "service"
      dispute_status: "open" | "reviewing" | "resolved" | "closed"
      kyc_status: "pending" | "approved" | "rejected"
      kyc_tier: "none" | "phone" | "id" | "business"
      listing_segment:
        | "rental"
        | "short_stay"
        | "commercial"
        | "corporate"
        | "service"
      listing_status: "draft" | "active" | "rented" | "archived" | "rejected"
      price_unit: "month" | "night" | "sqft" | "job" | "hour"
      report_status: "open" | "reviewing" | "resolved" | "dismissed"
      report_target: "listing" | "user" | "message" | "review"
      review_target: "listing" | "host" | "provider"
      subscription_status: "active" | "expired" | "cancelled" | "pending"
      verification_status: "unverified" | "pending" | "verified" | "rejected"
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
      app_role: [
        "tenant",
        "landlord",
        "agency",
        "host",
        "service_provider",
        "admin",
      ],
      booking_status: [
        "requested",
        "accepted",
        "declined",
        "cancelled",
        "completed",
      ],
      booking_type: ["viewing", "short_stay", "service"],
      dispute_status: ["open", "reviewing", "resolved", "closed"],
      kyc_status: ["pending", "approved", "rejected"],
      kyc_tier: ["none", "phone", "id", "business"],
      listing_segment: [
        "rental",
        "short_stay",
        "commercial",
        "corporate",
        "service",
      ],
      listing_status: ["draft", "active", "rented", "archived", "rejected"],
      price_unit: ["month", "night", "sqft", "job", "hour"],
      report_status: ["open", "reviewing", "resolved", "dismissed"],
      report_target: ["listing", "user", "message", "review"],
      review_target: ["listing", "host", "provider"],
      subscription_status: ["active", "expired", "cancelled", "pending"],
      verification_status: ["unverified", "pending", "verified", "rejected"],
    },
  },
} as const
