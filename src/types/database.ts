export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type UserRole = 'customer' | 'admin'

export interface Database {
  public: {
    Enums: Record<string, never>
    Functions: {
      move_promotion: {
        Args: { expected_ids: string[]; source_index: number; direction: number }
        Returns: boolean
      }
      move_web_item: {
        Args: { expected_ids: string[]; source_position: number; direction: number; categories: boolean; group_id: string | null }
        Returns: boolean
      }
      move_admin_service: {
        Args: { expected_ids: string[]; source_position: number; direction: number }
        Returns: boolean
      }
    }
    CompositeTypes: Record<string, never>
    Tables: {
      website_promotions: {
        Row: import('@/lib/promotions').Promotion & { sort_order: number }
        Insert: Omit<import('@/lib/promotions').Promotion, 'created_at'>
        Update: Partial<import('@/lib/promotions').Promotion>
        Relationships: []
      }
      shop_closures: {
        Row: {
          id: string
          starts_on: string
          ends_on: string | null
          weekday: number | null
          closes_at: string
          opens_at: string
        }
        Insert: Omit<Database['public']['Tables']['shop_closures']['Row'], 'id'>
        Update: never
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          full_name: string | null
          phone: string | null
          line_uid: string | null
          line_display_name: string | null
          line_picture_url: string | null
          role: UserRole
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      web_categories: {
        Row: { id: string; name: string; position: number }
        Insert: { name: string }
        Update: { name: string }
      }
      services: {
        Row: {
          id: string
          name: string
          name_en: string | null
          description: string | null
          duration: number
          price: number | null
          is_active: boolean
          is_bookable: boolean
          web_category_id: string | null
          web_visible: boolean
          web_featured: boolean
          web_order: number | null
          sort_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['services']['Row'], 'id' | 'created_at' | 'is_bookable' | 'web_order'> & {
          web_order?: number | null
          // Managed from the POS catalog. Omitting it preserves the database
          // default on create and the existing value on website-admin edits.
          is_bookable?: boolean
        }
        Update: Partial<Database['public']['Tables']['services']['Insert']>
      }
      time_slots: {
        Row: {
          id: string
          slot_date: string
          start_time: string
          end_time: string
          capacity: number
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['time_slots']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['time_slots']['Insert']>
      }
      bookings: {
        Row: {
          id: string
          booking_no: string
          user_id: string | null
          guest_name: string | null
          guest_phone: string | null
          guest_line_uid: string | null
          service_id: string
          slot_id: string | null
          slot_date: string
          start_time: string
          end_time: string
          note: string | null
          status: BookingStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['bookings']['Row'], 'id' | 'booking_no' | 'created_at' | 'updated_at'>
        Update: Partial<Pick<Database['public']['Tables']['bookings']['Row'], 'status' | 'note'>>
      }
      seo_settings: {
        Row: {
          id: string
          page_key: string
          title: string | null
          description: string | null
          og_title: string | null
          og_description: string | null
          og_image: string | null
          keywords: string | null
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['seo_settings']['Row'], 'id' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['seo_settings']['Insert']>
      }
    }
    Views: {
      slot_availability: {
        Row: {
          id: string
          slot_date: string
          start_time: string
          end_time: string
          capacity: number
          is_active: boolean
          booked_count: number
          available: number
        }
      }
    }
  }
}
