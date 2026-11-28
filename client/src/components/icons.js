import { ArrowDownLeft, ArrowUpRight, BadgeCheck, BellRing, Building2, CalendarDays, CircleHelp, Gift, Heart, MessageCircle, PartyPopper, Repeat2, ShieldCheck, Tag, Target, Wallet, Zap, LockKeyhole } from "lucide-react";

export const TYPE_ICON = {
  deposit: ArrowDownLeft, withdraw: ArrowUpRight, invest: Building2, payout: CalendarDays, sale: Tag, purchase: Repeat2, bonus: Gift,
  favorite: Heart, goal: Target, plan: Zap, kyc: ShieldCheck, listing: Tag, question: CircleHelp, welcome: PartyPopper, wallet: Wallet,
  alert: BellRing, funding: BadgeCheck, support: MessageCircle, security: LockKeyhole,
};
export const TYPE_LABEL = { deposit: "Deposits", withdraw: "Withdrawals", invest: "Investments", payout: "Rent", sale: "Sales", purchase: "Resale purchases", bonus: "Bonuses" };
