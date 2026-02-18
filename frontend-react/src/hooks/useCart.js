import { useCartStore } from '../store/cartStore';

export const useCart = () => {
  const items = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const deleteItem = useCartStore((state) => state.deleteItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const getItemQuantity = useCartStore((state) => state.getItemQuantity);
  const totalAmount = useCartStore((state) => state.getTotalAmount());
  const itemCount = useCartStore((state) => state.getItemCount());

  return {
    items,
    addItem,
    removeItem,
    deleteItem,
    clearCart,
    getItemQuantity,
    totalAmount,
    itemCount,
  };
};
