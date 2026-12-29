// All icons by name. The names used in shared/content/* are listed here.
import {
  Activity, Armchair, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Award, BadgeCheck, Ban, Banknote, Bell, Briefcase, Building2, Calculator, Calendar, Car, ChartColumn, ChartLine, ChartPie,
  Check, ChevronDown, ChevronRight, ChevronsUpDown, CircleCheck, CircleHelp, CircleUser, CircleX, Clock, Coins, Compass, Copy, Download, Ellipsis, ExternalLink, Eye, EyeOff, FileCheck, FileText, Gem, Globe, GraduationCap,
  HandCoins, Handshake, Headphones, Heart, History, Hourglass, House, IdCard, Image, Info, KeyRound, Landmark, Layers, LayoutDashboard, Link2, ListChecks, Lock, LockOpen, LogOut, Mail, MapPin, Menu, MessageCircle, Minus,
  Newspaper, Pause, Pencil, Percent, Phone, PiggyBank, Plane, Play, Plus, Printer, QrCode, Quote, Receipt, RefreshCw, Repeat, Route, Scale, Search, Send, Settings, Shield, ShieldCheck, Shuffle, Smartphone, Sprout,
  Stethoscope, Target, Trash2, TrendingDown, TrendingUp, TriangleAlert, Umbrella, Upload, User, UserCheck, UserPlus, Users, Video, Wallet, X,
} from 'lucide-react';
import { FINE, SHAPES } from './shapes.jsx';

const ICONS = {
  activity: Activity, armchair: Armchair, 'arrow-down': ArrowDownToLine, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, 'arrow-up': ArrowUp, 'arrow-up-right': ArrowUpRight, award: Award, 'badge-check': BadgeCheck, ban: Ban, banknote: Banknote,
  bell: Bell, briefcase: Briefcase, building: Building2, calculator: Calculator, calendar: Calendar, car: Car, 'bar-chart': ChartColumn, 'line-chart': ChartLine, 'pie-chart': ChartPie, check: Check, 'chevron-down': ChevronDown, 'chevron-right': ChevronRight, 'up-down': ChevronsUpDown,
  'circle-check': CircleCheck, help: CircleHelp, account: CircleUser, 'circle-x': CircleX, clock: Clock, coins: Coins, compass: Compass, copy: Copy, download: Download, dots: Ellipsis, external: ExternalLink, eye: Eye, 'eye-off': EyeOff, 'file-check': FileCheck,
  file: FileText, gem: Gem, globe: Globe, graduation: GraduationCap, 'hand-coins': HandCoins, handshake: Handshake, headphones: Headphones, heart: Heart, history: History, hourglass: Hourglass, home: House, 'id-card': IdCard, image: Image, info: Info, key: KeyRound,
  landmark: Landmark, layers: Layers, dashboard: LayoutDashboard, link: Link2, 'list-checks': ListChecks, lock: Lock, unlock: LockOpen, logout: LogOut, mail: Mail, 'map-pin': MapPin, menu: Menu, message: MessageCircle, minus: Minus, newspaper: Newspaper, pause: Pause,
  edit: Pencil, percent: Percent, phone: Phone, 'piggy-bank': PiggyBank, plane: Plane, play: Play, plus: Plus, print: Printer, qr: QrCode, quote: Quote, receipt: Receipt, refresh: RefreshCw, repeat: Repeat, route: Route, scale: Scale, search: Search, send: Send,
  settings: Settings, shield: Shield, 'shield-check': ShieldCheck, shuffle: Shuffle, smartphone: Smartphone, sprout: Sprout, stethoscope: Stethoscope, target: Target, trash: Trash2, 'trending-up': TrendingUp, 'trending-down': TrendingDown, warning: TriangleAlert, umbrella: Umbrella,
  upload: Upload, user: User, 'user-check': UserCheck, 'user-plus': UserPlus, users: Users, video: Video, wallet: Wallet, x: X,
};

export default function Icon({ name, size = 24, ...rest }) {
  if (Object.hasOwn(FINE, name)) return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" {...rest}>{FINE[name]}</svg>;
  if (Object.hasOwn(SHAPES, name)) return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>{SHAPES[name]}</svg>;
  const Lucide = ICONS[name] || Info;
  return <Lucide size={size} aria-hidden="true" {...rest} />;
}
export const hasIcon = (name) => Object.hasOwn(FINE, name) || Object.hasOwn(SHAPES, name) || Object.hasOwn(ICONS, name);
