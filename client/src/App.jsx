import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import SiteLayout from "./components/SiteLayout";
import AppShell from "./components/AppShell";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Properties from "./pages/Properties";

const page = (load) => lazy(load);
const PropertyDetail = page(() => import("./pages/PropertyDetail"));
const MapExplorer = page(() => import("./pages/MapExplorer"));
const Compare = page(() => import("./pages/Compare"));
const Marketplace = page(() => import("./pages/Marketplace"));
const Insights = page(() => import("./pages/Insights"));
const News = page(() => import("./pages/News"));
const Calculator = page(() => import("./pages/Calculator"));
const Matcher = page(() => import("./pages/Matcher"));
const Zakat = page(() => import("./pages/Zakat"));
const Learn = page(() => import("./pages/Learn"));
const Lesson = page(() => import("./pages/Lesson"));
const HowItWorks = page(() => import("./pages/HowItWorks"));
const Help = page(() => import("./pages/Help"));
const Risk = page(() => import("./pages/Risk"));
const About = page(() => import("./pages/About"));
const Contact = page(() => import("./pages/Contact"));
const Verify = page(() => import("./pages/Verify"));
const Kyc = page(() => import("./pages/Kyc"));
const Login = page(() => import("./pages/Login"));
const Signup = page(() => import("./pages/Signup"));
const NotFound = page(() => import("./pages/NotFound"));

const Overview = page(() => import("./pages/dashboard/Overview"));
const Portfolio = page(() => import("./pages/dashboard/Portfolio"));
const Wallet = page(() => import("./pages/dashboard/Wallet"));
const Income = page(() => import("./pages/dashboard/Income"));
const AutoInvest = page(() => import("./pages/dashboard/AutoInvest"));
const Goals = page(() => import("./pages/dashboard/Goals"));
const Listings = page(() => import("./pages/dashboard/Listings"));
const Favorites = page(() => import("./pages/dashboard/Favorites"));
const Alerts = page(() => import("./pages/dashboard/Alerts"));
const Certificates = page(() => import("./pages/dashboard/Certificates"));
const Reports = page(() => import("./pages/dashboard/Reports"));
const Referrals = page(() => import("./pages/dashboard/Referrals"));
const Support = page(() => import("./pages/dashboard/Support"));
const Notifications = page(() => import("./pages/dashboard/Notifications"));
const Activity = page(() => import("./pages/dashboard/Activity"));
const Profile = page(() => import("./pages/dashboard/Profile"));
const Settings = page(() => import("./pages/dashboard/Settings"));

const AdminOverview = page(() => import("./pages/admin/AdminOverview"));
const AdminProperties = page(() => import("./pages/admin/AdminProperties"));
const AdminKyc = page(() => import("./pages/admin/AdminKyc"));
const AdminUsers = page(() => import("./pages/admin/AdminUsers"));
const AdminInbox = page(() => import("./pages/admin/AdminInbox"));

const TITLES = {
  "/": "Own a piece of Pakistan", "/properties": "Properties", "/map": "Map", "/compare": "Compare", "/marketplace": "Resale market", "/insights": "Market insights", "/news": "Property news",
  "/calculator": "Returns calculator", "/match": "Property matcher", "/zakat": "Zakat calculator", "/learn": "Academy", "/how-it-works": "How it works", "/help": "Help centre", "/risk": "Risks",
  "/about": "About", "/contact": "Contact", "/verify": "Check a certificate", "/kyc": "Verify identity", "/login": "Log in", "/signup": "Sign up", "/dashboard": "Overview",
};

function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const last = pathname.split("/").pop().replace(/-/g, " ");
    const title = TITLES[pathname] || (/^\/(dashboard|admin)\//.test(pathname) ? last[0].toUpperCase() + last.slice(1) : null);
    if (title) document.title = `${title} | Milkiyat`;
  }, [pathname]);
  return null;
}

const Loading = () => <div className="wrap py-12 space-y-5"><div className="skeleton h-10 w-64" /><div className="skeleton h-72 !rounded-card" /></div>;

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <RouteEffects />
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/properties" element={<Properties />} />
              <Route path="/property/:id" element={<PropertyDetail key={pathname} />} />
              <Route path="/search" element={<Navigate to="/properties" replace />} />
              <Route path="/favorites" element={<Navigate to="/dashboard/favorites" replace />} />
              <Route path="/map" element={<MapExplorer />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/news" element={<News />} />
              <Route path="/calculator" element={<Calculator />} />
              <Route path="/match" element={<Matcher />} />
              <Route path="/zakat" element={<Zakat />} />
              <Route path="/learn" element={<Learn />} />
              <Route path="/learn/:slug" element={<Lesson key={pathname} />} />
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/help" element={<Help />} />
              <Route path="/risk" element={<Risk />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/verify" element={<Verify />} />
              <Route path="/verify/:code" element={<Verify key={pathname} />} />
              <Route path="/kyc" element={<Kyc />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/register" element={<Navigate to="/signup" replace />} />
            <Route path="/dashboard" element={<AppShell />}>
              <Route index element={<Overview />} />
              <Route path="portfolio" element={<Portfolio />} />
              <Route path="properties" element={<Navigate to="/dashboard/portfolio" replace />} />
              <Route path="wallet" element={<Wallet />} />
              <Route path="income" element={<Income />} />
              <Route path="auto-invest" element={<AutoInvest />} />
              <Route path="goals" element={<Goals />} />
              <Route path="listings" element={<Listings />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="alerts" element={<Alerts />} />
              <Route path="certificates" element={<Certificates />} />
              <Route path="reports" element={<Reports />} />
              <Route path="referrals" element={<Referrals />} />
              <Route path="support" element={<Support />} />
              <Route path="messages" element={<Navigate to="/dashboard/support" replace />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="activity" element={<Activity />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/admin" element={<AppShell admin />}>
              <Route index element={<AdminOverview />} />
              <Route path="properties" element={<AdminProperties />} />
              <Route path="kyc" element={<AdminKyc />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="inbox" element={<AdminInbox />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
