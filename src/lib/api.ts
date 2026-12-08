import { supabase } from './supabase';
import type { BookingPayload, Tour } from '../types';
export async function getTours(): Promise<Tour[]> {
 if(!supabase)return [];
 const {data,error}=await supabase.from('tours').select('id,title,duration,price_vnd,capacity,departure').eq('is_published',true).order('created_at');
 if(error)throw error;
 return (data??[]).map(t=>({...t,price:t.price_vnd,available:0}));
}
export async function submitBooking(payload:BookingPayload,tourId:string):Promise<string>{
 if(!supabase)throw new Error('Chưa cấu hình Supabase.');
 const {data,error}=await supabase.rpc('submit_booking',{p_tour_id:tourId,p_name:payload.name,p_email:payload.email,p_period:payload.date,p_guests:payload.guests,p_trip_type:payload.tripType,p_notes:payload.notes});
 if(error)throw error;
 if(typeof data !== 'string' || !/^HD-[A-F0-9]{12}$/.test(data))throw new Error('Phản hồi đăng ký không hợp lệ.');
 return data;
}
