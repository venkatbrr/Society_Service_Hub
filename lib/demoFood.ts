export type FoodItemDisplay = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_veg: boolean;
  is_available: boolean;
  seller_id: string;
  seller_name: string;
  order_limit?: number | null;
  cutoff_at?: string | null;
  delivery_at?: string | null;
  is_demo?: boolean;
};

export const DEMO_FOOD_ITEMS: FoodItemDisplay[] = [
  {
    id: 'demo-1',
    name: 'Ghee Roast Masala Dosa',
    description:
      'Crispy golden fermented rice crepe roasted in pure cow ghee, served with spiced potato masala, coconut chutney, and piping hot sambar.',
    price: 140,
    image_url:
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=900&q=80',
    category: 'Meals',
    is_veg: true,
    is_available: true,
    seller_id: 'demo-seller-1',
    seller_name: "Amma's South Kitchen",
    is_demo: true,
  },
  {
    id: 'demo-2',
    name: 'Hyderabadi Dum Biryani',
    description:
      'Slow-cooked aged basmati rice layered with saffron, caramelized onions, tender marinated chicken, and aromatic whole spices. Served with mirchi ka salan & raita.',
    price: 260,
    image_url:
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
    category: 'Meals',
    is_veg: false,
    is_available: true,
    seller_id: 'demo-seller-2',
    seller_name: 'Nizam Home Table',
    is_demo: true,
  },
  {
    id: 'demo-3',
    name: 'Paneer Tikka & Garlic Naan',
    description:
      'Char-grilled cottage cheese cubes marinated in hung curd and Kashmiri chili, paired with rich tomato makhani gravy and two butter garlic naans.',
    price: 220,
    image_url:
      'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80',
    category: 'Meals',
    is_veg: true,
    is_available: true,
    seller_id: 'demo-seller-3',
    seller_name: 'Tandoor & Hearth',
    is_demo: true,
  },
  {
    id: 'demo-4',
    name: 'Crispy Punjabi Samosa (4 pcs)',
    description:
      'Flaky golden pastry stuffed with spiced potatoes and green peas, served with fresh mint-coriander and sweet tamarind chutneys.',
    price: 80,
    image_url:
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
    category: 'Snacks',
    is_veg: true,
    is_available: true,
    seller_id: 'demo-seller-3',
    seller_name: 'Tandoor & Hearth',
    is_demo: true,
  },
  {
    id: 'demo-5',
    name: 'Madras Filter Coffee',
    description:
      'Traditional Chikmagalur Arabica decoction frothed with farm-fresh whole milk, delivered hot in a spill-proof flask.',
    price: 60,
    image_url:
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
    category: 'Drinks',
    is_veg: true,
    is_available: true,
    seller_id: 'demo-seller-1',
    seller_name: "Amma's South Kitchen",
    is_demo: true,
  },
  {
    id: 'demo-6',
    name: 'Warm Rosewater Gulab Jamun',
    description:
      'Melt-in-the-mouth khoya dumplings soaked in cardamom and saffron-infused rosewater syrup, garnished with toasted pistachios.',
    price: 110,
    image_url:
      'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=900&q=80',
    category: 'Desserts',
    is_veg: true,
    is_available: true,
    seller_id: 'demo-seller-2',
    seller_name: 'Nizam Home Table',
    is_demo: true,
  },
];
