export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          phone: string
          full_name: string
          date_of_birth: string | null
          national_id: string | null
          national_id_type: string | null
          nationality: string
          address: Json | null
          kyc_status: 'pending' | 'verified' | 'rejected'
          kyc_level: number
          risk_score: number
          is_blocked: boolean
          failed_login_attempts: number
          last_login_at: string | null
          last_password_change_at: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          email: string
          phone: string
          full_name: string
          date_of_birth?: string | null
          national_id?: string | null
          national_id_type?: string | null
          nationality?: string
          address?: Json | null
          kyc_status?: 'pending' | 'verified' | 'rejected'
          kyc_level?: number
          risk_score?: number
          is_blocked?: boolean
          failed_login_attempts?: number
          last_login_at?: string | null
          last_password_change_at?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          email?: string
          phone?: string
          full_name?: string
          date_of_birth?: string | null
          national_id?: string | null
          national_id_type?: string | null
          nationality?: string
          address?: Json | null
          kyc_status?: 'pending' | 'verified' | 'rejected'
          kyc_level?: number
          risk_score?: number
          is_blocked?: boolean
          failed_login_attempts?: number
          last_login_at?: string | null
          last_password_change_at?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      profiles: {
        Row: {
          id: string
          user_id: string
          type: 'client' | 'merchant' | 'admin'
          is_active: boolean
          metadata: Json
          limits: Json
          preferences: Json
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          user_id: string
          type: 'client' | 'merchant' | 'admin'
          is_active?: boolean
          metadata?: Json
          limits?: Json
          preferences?: Json
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'client' | 'merchant' | 'admin'
          is_active?: boolean
          metadata?: Json
          limits?: Json
          preferences?: Json
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      wallets: {
        Row: {
          id: string
          profile_id: string
          encrypted_pin_hash: string
          balance: number
          ledger_balance: number
          available_balance: number
          currency: string
          last_transaction_at: string | null
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          profile_id: string
          encrypted_pin_hash: string
          balance?: number
          ledger_balance?: number
          available_balance?: number
          currency?: string
          last_transaction_at?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          profile_id?: string
          encrypted_pin_hash?: string
          balance?: number
          ledger_balance?: number
          available_balance?: number
          currency?: string
          last_transaction_at?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      }
      transactions: {
        Row: {
          id: string
          reference: string
          sender_profile_id: string
          receiver_profile_id: string
          amount: number
          fees: number
          total_amount: number
          currency: string
          status: 'pending' | 'confirmed' | 'completed' | 'failed' | 'cancelled' | 'requires_approval'
          type: 'transfer' | 'deposit' | 'withdrawal' | 'bonus' | 'refund' | 'fee'
          category: string | null
          requires_approval: boolean
          approved_by: string | null
          metadata: Json
          risk_score: number
          ip_address: string | null
          user_agent: string | null
          device_fingerprint: string | null
          encrypted_sender_details: string | null
          encrypted_receiver_details: string | null
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          reference: string
          sender_profile_id: string
          receiver_profile_id: string
          amount: number
          fees?: number
          total_amount: number
          currency?: string
          status?: 'pending' | 'confirmed' | 'completed' | 'failed' | 'cancelled' | 'requires_approval'
          type: 'transfer' | 'deposit' | 'withdrawal' | 'bonus' | 'refund' | 'fee'
          category?: string | null
          requires_approval?: boolean
          approved_by?: string | null
          metadata?: Json
          risk_score?: number
          ip_address?: string | null
          user_agent?: string | null
          device_fingerprint?: string | null
          encrypted_sender_details?: string | null
          encrypted_receiver_details?: string | null
          completed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          reference?: string
          sender_profile_id?: string
          receiver_profile_id?: string
          amount?: number
          fees?: number
          total_amount?: number
          currency?: string
          status?: 'pending' | 'confirmed' | 'completed' | 'failed' | 'cancelled' | 'requires_approval'
          type?: 'transfer' | 'deposit' | 'withdrawal' | 'bonus' | 'refund' | 'fee'
          category?: string | null
          requires_approval?: boolean
          approved_by?: string | null
          metadata?: Json
          risk_score?: number
          ip_address?: string | null
          user_agent?: string | null
          device_fingerprint?: string | null
          encrypted_sender_details?: string | null
          encrypted_receiver_details?: string | null
          completed_at?: string | null
          created_at?: string
        }
      }
      referrals: {
        Row: {
          id: string
          referrer_profile_id: string
          referred_profile_id: string
          network_type: string
          status: string
          bonus_paid: number
          bonus_pending: number
          total_volume: number
          is_circular: boolean
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          referrer_profile_id: string
          referred_profile_id: string
          network_type: string
          status?: string
          bonus_paid?: number
          bonus_pending?: number
          total_volume?: number
          is_circular?: boolean
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          referrer_profile_id?: string
          referred_profile_id?: string
          network_type?: string
          status?: string
          bonus_paid?: number
          bonus_pending?: number
          total_volume?: number
          is_circular?: boolean
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
      }
      audit_logs: {
        Row: {
          id: string
          profile_id: string | null
          action: string
          entity_type: string | null
          entity_id: string | null
          old_values: Json | null
          new_values: Json | null
          metadata: Json
          ip_address: string
          user_agent: string | null
          location: Json | null
          severity: string
          created_at: string
        }
        Insert: {
          id?: string
          profile_id?: string | null
          action: string
          entity_type?: string | null
          entity_id?: string | null
          old_values?: Json | null
          new_values?: Json | null
          metadata?: Json
          ip_address: string
          user_agent?: string | null
          location?: Json | null
          severity?: string
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string | null
          action?: string
          entity_type?: string | null
          entity_id?: string | null
          old_values?: Json | null
          new_values?: Json | null
          metadata?: Json
          ip_address?: string
          user_agent?: string | null
          location?: Json | null
          severity?: string
          created_at?: string
        }
      }
      two_factor_auth: {
        Row: {
          id: string
          profile_id: string
          secret: string
          backup_codes: string[] | null
          is_enabled: boolean
          last_used_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          secret: string
          backup_codes?: string[] | null
          is_enabled?: boolean
          last_used_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          secret?: string
          backup_codes?: string[] | null
          is_enabled?: boolean
          last_used_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sessions: {
        Row: {
          id: string
          profile_id: string
          token_hash: string
          device_info: Json | null
          ip_address: string | null
          expires_at: string
          last_activity_at: string
          revoked: boolean
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          token_hash: string
          device_info?: Json | null
          ip_address?: string | null
          expires_at: string
          last_activity_at?: string
          revoked?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          token_hash?: string
          device_info?: Json | null
          ip_address?: string | null
          expires_at?: string
          last_activity_at?: string
          revoked?: boolean
          created_at?: string
        }
      }
      beneficiaries: {
        Row: {
          id: string
          profile_id: string
          name: string
          phone: string
          account_type: string | null
          is_verified: boolean
          trust_score: number
          encrypted_details: string | null
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          name: string
          phone: string
          account_type?: string | null
          is_verified?: boolean
          trust_score?: number
          encrypted_details?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          name?: string
          phone?: string
          account_type?: string | null
          is_verified?: boolean
          trust_score?: number
          encrypted_details?: string | null
          created_at?: string
        }
      }
      fraud_indicators: {
        Row: {
          id: string
          type: string
          value: string
          reason: string | null
          severity: string
          expires_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          type: string
          value: string
          reason?: string | null
          severity?: string
          expires_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          type?: string
          value?: string
          reason?: string | null
          severity?: string
          expires_at?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_user_profile: {
        Args: {
          p_user_id: string
          p_profile_type?: string
        }
        Returns: string
      }
      create_user_wallet: {
        Args: {
          p_profile_id: string
          p_encrypted_pin_hash: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}