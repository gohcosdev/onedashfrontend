import { defaultFormData } from './defaultFormData';

const STORAGE_KEY = 'checkoutFormData';
const SELECTED_ADDRESS_KEY = 'selectedAddressId';

export const loadFormData = () => {
  const savedData = localStorage.getItem(STORAGE_KEY);
  return savedData ? JSON.parse(savedData) : {...defaultFormData};
};

export const saveFormData = (formData: any) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
};

export const clearFormData = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SELECTED_ADDRESS_KEY);
};

export const getSelectedAddressId = () => {
  let key = localStorage.getItem(SELECTED_ADDRESS_KEY);
  console.log('SELECTED_ADDRESS_KEY obtained from local strg fn = getSelectedAddressId',key )
  return localStorage.getItem(SELECTED_ADDRESS_KEY);
  
};

export const saveSelectedAddressId = (id: string) => {
  localStorage.setItem(SELECTED_ADDRESS_KEY, id);
};
