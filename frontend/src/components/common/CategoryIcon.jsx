import {
  Baby, Banknote, Bike, BookOpen, Briefcase, Building2, Bus, BusFront, Camera, Car,
  CircleDashed, CircleEllipsis, Clapperboard, Coffee, CreditCard, Droplets, Dumbbell, Film,
  Fuel, Gamepad2, Gift, Globe, GraduationCap, HandHeart, Heart, HeartPulse, House, Landmark,
  Laptop, Music, Palette, PartyPopper, PawPrint, Phone, PiggyBank, Pizza, Plane, Popcorn,
  ReceiptText, Scissors, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sparkles, Stethoscope,
  Ticket, TrainFront, Trophy, Tv, Utensils, UtensilsCrossed, Wallet, WalletCards, Wifi, Wrench, Zap,
} from 'lucide-react';

/** Icon name (stored in DB) -> lucide component. */
const ICONS = {
  Baby, Banknote, Bike, BookOpen, Briefcase, Building2, Bus, BusFront, Camera, Car,
  CircleDashed, CircleEllipsis, Clapperboard, Coffee, CreditCard, Droplets, Dumbbell, Film,
  Fuel, Gamepad2, Gift, Globe, GraduationCap, HandHeart, Heart, HeartPulse, House, Landmark,
  Laptop, Music, Palette, PartyPopper, PawPrint, Phone, PiggyBank, Pizza, Plane, Popcorn,
  ReceiptText, Scissors, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Sparkles, Stethoscope,
  Ticket, TrainFront, Trophy, Tv, Utensils, UtensilsCrossed, Wallet, WalletCards, Wifi, Wrench, Zap,
};

export const ICON_NAMES = Object.keys(ICONS);

export default function CategoryIcon({ name, size = 18, strokeWidth = 2, ...rest }) {
  const Icon = ICONS[name] || Wallet;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" {...rest} />;
}
