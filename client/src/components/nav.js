import {
  Building2, Map, Repeat2, GitCompareArrows, Calculator, Compass, HandCoins, ChartColumn, Newspaper, GraduationCap, Route, LifeBuoy, ShieldAlert,
  LayoutDashboard, ChartPie, Wallet, CalendarDays, Zap, Target, Tag, Heart, BellRing, BadgeCheck, FileText, Gift, MessageCircle, Bell, History, User, Settings, ShieldCheck, Users, Inbox,
} from "lucide-react";

export const MENUS = [
  { label: "Invest", items: [
    { to: "/properties", label: "Properties", text: "Every listing, with filters", icon: Building2 },
    { to: "/map", label: "Map explorer", text: "Find homes by location", icon: Map },
    { to: "/marketplace", label: "Resale market", text: "Buy shares from investors", icon: Repeat2 },
    { to: "/compare", label: "Compare", text: "Up to four side by side", icon: GitCompareArrows },
  ] },
  { label: "Tools", items: [
    { to: "/calculator", label: "Returns calculator", text: "Project growth over years", icon: Calculator },
    { to: "/match", label: "Property matcher", text: "Five questions, your top picks", icon: Compass },
    { to: "/zakat", label: "Zakat calculator", text: "Work out what is due", icon: HandCoins },
    { to: "/insights", label: "Market insights", text: "Yields and prices by city", icon: ChartColumn },
    { to: "/news", label: "Property news", text: "Headlines from Pakistan", icon: Newspaper },
  ] },
  { label: "Learn", items: [
    { to: "/how-it-works", label: "How it works", text: "From first dollar to first rent", icon: Route },
    { to: "/learn", label: "Academy", text: "Short lessons with quizzes", icon: GraduationCap },
    { to: "/help", label: "Help centre", text: "Answers to common questions", icon: LifeBuoy },
    { to: "/risk", label: "Risks", text: "What can go wrong", icon: ShieldAlert },
  ] },
];

export const DASH = [
  { group: "Money", items: [
    { to: "/dashboard", end: true, label: "Overview", icon: LayoutDashboard },
    { to: "/dashboard/portfolio", label: "Portfolio", icon: ChartPie },
    { to: "/dashboard/wallet", label: "Wallet", icon: Wallet },
    { to: "/dashboard/income", label: "Income", icon: CalendarDays },
  ] },
  { group: "Plan", items: [
    { to: "/dashboard/goals", label: "Goals", icon: Target },
    { to: "/dashboard/auto-invest", label: "Auto-invest", icon: Zap },
    { to: "/dashboard/alerts", label: "Alerts", icon: BellRing },
    { to: "/dashboard/favorites", label: "Favorites", icon: Heart },
    { to: "/dashboard/listings", label: "My sales", icon: Tag },
  ] },
  { group: "Records", items: [
    { to: "/dashboard/certificates", label: "Certificates", icon: BadgeCheck },
    { to: "/dashboard/reports", label: "Reports", icon: FileText },
    { to: "/dashboard/activity", label: "Activity", icon: History },
  ] },
  { group: "Account", items: [
    { to: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { to: "/dashboard/support", label: "Support", icon: MessageCircle },
    { to: "/dashboard/referrals", label: "Invite friends", icon: Gift },
    { to: "/dashboard/profile", label: "Profile", icon: User },
    { to: "/dashboard/settings", label: "Settings", icon: Settings },
  ] },
];

export const ADMIN = [
  { group: "Admin", items: [
    { to: "/admin", end: true, label: "Overview", icon: LayoutDashboard },
    { to: "/admin/properties", label: "Properties", icon: Building2 },
    { to: "/admin/kyc", label: "Identity checks", icon: ShieldCheck },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/inbox", label: "Inbox", icon: Inbox },
  ] },
];
