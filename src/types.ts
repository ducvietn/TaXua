export type Tour = {
  id: string;
  title: string;
  duration: string;
  price: number;
  capacity: number;
  available: number;
  departure: string;
};

export type BookingPayload = {
  name: string;
  email: string;
  date: string;
  guests: number;
  tripType: 'standard' | 'private' | 'educational';
  notes: string;
};
