export type ShippingMethod = 'standard' | 'express';

export interface ProvinceOption {
  id: string;
  name: string;
}

export interface WardOption {
  id: string;
  provinceId: string;
  name: string;
}

export interface ShippingProfileDefaults {
  fullName: string;
  username: string;
  country: string;
  email: string;
  phone: string;
}

export interface ShippingPageData {
  profile: ShippingProfileDefaults;
  provinces: ProvinceOption[];
  wards: WardOption[];
}