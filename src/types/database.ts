export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      frame_slots: {
        Row: {
          frame_version_id: string;
          h: number;
          id: string;
          slot_index: number;
          w: number;
          x: number;
          y: number;
        };
        ComputedFields: never;
        Insert: {
          frame_version_id: string;
          h: number;
          id?: string;
          slot_index: number;
          w: number;
          x: number;
          y: number;
        };
        Update: {
          frame_version_id?: string;
          h?: number;
          id?: string;
          slot_index?: number;
          w?: number;
          x?: number;
          y?: number;
        };
        Relationships: [
          {
            foreignKeyName: "frame_slots_frame_version_id_fkey";
            columns: ["frame_version_id"];
            isOneToOne: false;
            referencedRelation: "frame_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      frame_version_assets: {
        Row: {
          content_type: string;
          created_at: string;
          file_size: number;
          frame_version_id: string;
          height: number;
          kind: string;
          object_key: string;
          sha256: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          content_type: string;
          created_at?: string;
          file_size: number;
          frame_version_id: string;
          height: number;
          kind: string;
          object_key: string;
          sha256: string;
          width: number;
        };
        Update: {
          content_type?: string;
          created_at?: string;
          file_size?: number;
          frame_version_id?: string;
          height?: number;
          kind?: string;
          object_key?: string;
          sha256?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "frame_version_assets_frame_version_id_fkey";
            columns: ["frame_version_id"];
            isOneToOne: false;
            referencedRelation: "frame_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      frame_versions: {
        Row: {
          background_color: string;
          created_at: string;
          frame_id: string;
          height: number;
          id: string;
          license_source: string;
          overlay_path: string | null;
          published_at: string | null;
          thumbnail_path: string | null;
          version_no: number;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          background_color: string;
          created_at?: string;
          frame_id: string;
          height: number;
          id?: string;
          license_source: string;
          overlay_path?: string | null;
          published_at?: string | null;
          thumbnail_path?: string | null;
          version_no: number;
          width: number;
        };
        Update: {
          background_color?: string;
          created_at?: string;
          frame_id?: string;
          height?: number;
          id?: string;
          license_source?: string;
          overlay_path?: string | null;
          published_at?: string | null;
          thumbnail_path?: string | null;
          version_no?: number;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "frame_versions_frame_id_fkey";
            columns: ["frame_id"];
            isOneToOne: false;
            referencedRelation: "frames";
            referencedColumns: ["id"];
          },
        ];
      };
      frames: {
        Row: {
          category_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          layout_id: string;
          name: string;
          published_version_id: string | null;
          slug: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          layout_id: string;
          name: string;
          published_version_id?: string | null;
          slug: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          layout_id?: string;
          name?: string;
          published_version_id?: string | null;
          slug?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "frames_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "frames_layout_id_fkey";
            columns: ["layout_id"];
            isOneToOne: false;
            referencedRelation: "layouts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "frames_published_version";
            columns: ["id", "published_version_id"];
            isOneToOne: false;
            referencedRelation: "frame_versions";
            referencedColumns: ["frame_id", "id"];
          },
        ];
      };
      layouts: {
        Row: {
          aspect_h: number;
          aspect_w: number;
          enabled: boolean;
          id: string;
          photo_count: number;
        };
        ComputedFields: never;
        Insert: {
          aspect_h: number;
          aspect_w: number;
          enabled?: boolean;
          id: string;
          photo_count: number;
        };
        Update: {
          aspect_h?: number;
          aspect_w?: number;
          enabled?: boolean;
          id?: string;
          photo_count?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_account_delete_attempt: {
        Args: { p_user_id: string };
        Returns: boolean;
      };
      current_user_is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      publish_frame: {
        Args: {
          p_actor_id: string;
          p_frame_id: string;
          p_request_id: string;
          p_version_id: string;
        };
        Returns: string;
      };
      r2_claim_cleanup: { Args: { p_actor_id: string }; Returns: Json };
      r2_commit_publish: {
        Args: { p_actor_id: string; p_lease: string; p_request_id: string };
        Returns: string;
      };
      r2_finalize_upload: {
        Args: {
          p_actor_id: string;
          p_bytes: number;
          p_height: number;
          p_sha256: string;
          p_upload_id: string;
          p_width: number;
        };
        Returns: Json;
      };
      r2_finish_cleanup: {
        Args: { p_actor_id: string; p_id: string; p_kind: string; p_token: string };
        Returns: boolean;
      };
      r2_get_upload: { Args: { p_actor_id: string; p_upload_id: string }; Returns: Json };
      r2_mirror_legacy: { Args: { p_assets: Json; p_version_id: string }; Returns: string };
      r2_prepare_publish: {
        Args: {
          p_actor_id: string;
          p_frame_id: string;
          p_overlay_id?: string;
          p_request_id: string;
          p_thumbnail_id: string;
          p_version_id: string;
        };
        Returns: Json;
      };
      r2_reserve_upload: {
        Args: {
          p_actor_id: string;
          p_bytes: number;
          p_content_type: string;
          p_kind: string;
          p_version_id: string;
        };
        Returns: Json;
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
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
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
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
