import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CartItem {
  product_id: string;
  quantity: number;
  size: string;
  color: string;
  name: string;
  price: number;
  image: string;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateQuantity: (product_id: string, size: string, color: string, quantity: number) => void;
  removeItem: (product_id: string, size: string, color: string) => void;
  clearCart: () => void;
  loadCart: () => Promise<void>;
  getTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  
  addItem: (item: CartItem) => {
    set((state) => {
      const existingIndex = state.items.findIndex(
        (i) => i.product_id === item.product_id && i.size === item.size && i.color === item.color
      );
      
      let newItems;
      if (existingIndex >= 0) {
        newItems = [...state.items];
        newItems[existingIndex].quantity += item.quantity;
      } else {
        newItems = [...state.items, item];
      }
      
      AsyncStorage.setItem('cart', JSON.stringify(newItems));
      return { items: newItems };
    });
  },
  
  updateQuantity: (product_id: string, size: string, color: string, quantity: number) => {
    set((state) => {
      let newItems;
      if (quantity <= 0) {
        newItems = state.items.filter(
          (i) => !(i.product_id === product_id && i.size === size && i.color === color)
        );
      } else {
        newItems = state.items.map((i) =>
          i.product_id === product_id && i.size === size && i.color === color
            ? { ...i, quantity }
            : i
        );
      }
      AsyncStorage.setItem('cart', JSON.stringify(newItems));
      return { items: newItems };
    });
  },
  
  removeItem: (product_id: string, size: string, color: string) => {
    set((state) => {
      const newItems = state.items.filter(
        (i) => !(i.product_id === product_id && i.size === size && i.color === color)
      );
      AsyncStorage.setItem('cart', JSON.stringify(newItems));
      return { items: newItems };
    });
  },
  
  clearCart: () => {
    AsyncStorage.removeItem('cart');
    set({ items: [] });
  },
  
  loadCart: async () => {
    try {
      const cartData = await AsyncStorage.getItem('cart');
      if (cartData) {
        set({ items: JSON.parse(cartData) });
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  },
  
  getTotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },
}));
