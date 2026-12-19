export const APP_NAME = 'Walora';

export const PAYMENT_METHODS = [
  { name: 'Cash', icon: 'Banknote', color: '#16a34a' },
  { name: 'UPI', icon: 'Smartphone', color: '#6366f1' },
  { name: 'Credit Card', icon: 'CreditCard', color: '#f97316' },
  { name: 'Debit Card', icon: 'WalletCards', color: '#0ea5e9' },
  { name: 'Net Banking', icon: 'Landmark', color: '#8b5cf6' },
  { name: 'Wallet', icon: 'Wallet', color: '#ec4899' },
  { name: 'Other', icon: 'CircleEllipsis', color: '#64748b' },
];

export const PAYMENT_METHOD_NAMES = PAYMENT_METHODS.map((method) => method.name);

export function getPaymentMeta(name) {
  return PAYMENT_METHODS.find((method) => method.name === name) || PAYMENT_METHODS[PAYMENT_METHODS.length - 1];
}

export const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
  { code: 'AED', label: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
  { code: 'SGD', label: 'Singapore Dollar', symbol: 'S$' },
  { code: 'JPY', label: 'Japanese Yen', symbol: '¥' },
];

export const CATEGORY_ICONS = [
  'UtensilsCrossed', 'ShoppingBasket', 'BusFront', 'GraduationCap', 'ShoppingBag',
  'ReceiptText', 'HeartPulse', 'Clapperboard', 'House', 'Wallet',
  'Coffee', 'Pizza', 'Car', 'Fuel', 'Plane',
  'TrainFront', 'BookOpen', 'Laptop', 'Shirt', 'Gift',
  'Dumbbell', 'Stethoscope', 'PawPrint', 'Baby', 'Gamepad2',
  'Music', 'Wifi', 'Briefcase', 'PiggyBank', 'Sparkles',
  'Film', 'PartyPopper', 'Wrench', 'HandHeart', 'Trophy',
  'Palette', 'Scissors', 'Camera', 'Bike', 'Droplets',
  'Zap', 'Globe', 'Bus', 'Utensils', 'Popcorn',
  'Ticket', 'Tv', 'Heart', 'Building2', 'Phone',
];

export const CATEGORY_COLORS = [
  '#0e9f6e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#ef4444', '#f97316', '#f59e0b',
  '#eab308', '#84cc16', '#22c55e', '#64748b', '#78716c',
];

export const QUICK_AMOUNTS = [100, 120, 150, 500, 1000, 2000];

export const EXPENSE_SORTS = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'amount_desc', label: 'Highest amount' },
  { value: 'amount_asc', label: 'Lowest amount' },
  { value: 'newest', label: 'Recently added' },
];

export const PERIOD_OPTIONS = [
  { value: 'all', label: 'All time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
];

export const DEFAULT_CATEGORY_FORM = { name: '', icon: 'Wallet', color: '#0e9f6e' };
