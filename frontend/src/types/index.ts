// Shared TypeScript types

export interface InventoryItem {
  hospital_name: string
  blood_group: string
  available_units: number
  last_updated: string | null
}

export interface DashboardSummary {
  total_units_available: number
  banks_in_shortage: number
  surplus_units_ready: number
  pending_recommendations: number
  model_available: boolean
  model_mae: number | null
  model_r2: number | null
}

export interface PredictionResponse {
  hospital_name: string
  blood_group: string
  predicted_demand_7_days: number
  current_stock: number
  net_gap: number
  status: 'DEFICIT' | 'HEALTHY' | 'SURPLUS'
}

export interface TransferRecommendation {
  id: string
  donor_hospital: string
  receiver_hospital: string
  blood_group: string
  units_to_transfer: number
  distance_km: number
  donor_current_stock: number
  receiver_current_stock: number
  predicted_demand: number
  net_gap: number
}

export interface TransferHistoryItem {
  id: number
  donor_hospital: string
  receiver_hospital: string
  blood_group: string
  units_transferred: number
  distance_km: number
  status: string
  timestamp: string
  notes: string | null
}

export interface HealthResponse {
  status: string
  model_loaded: boolean
  database_connected: boolean
  version: string
}

export type BloodGroup = 'O+' | 'B+' | 'A+' | 'O-'
export type Hospital = 'City General Hospital' | 'Sunrise Blood Center' | 'Apex Care Hospital'

export const HOSPITALS: Hospital[] = [
  'City General Hospital',
  'Sunrise Blood Center',
  'Apex Care Hospital',
]

export const BLOOD_GROUPS: BloodGroup[] = ['O+', 'B+', 'A+', 'O-']
