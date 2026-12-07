import * as React from "react";
import type { ComponentType } from "react";
import type { IconProps as PhosphorIconProps } from "@phosphor-icons/react";
import {
  ArrowDown as PhArrowDown,
  ArrowLeft as PhArrowLeft,
  ArrowRight as PhArrowRight,
  ArrowSquareOut as PhArrowSquareOut,
  ArrowsClockwise as PhArrowsClockwise,
  ArrowUp as PhArrowUp,
  Bell as PhBell,
  BookmarkSimple as PhBookmarkSimple,
  BookOpen as PhBookOpen,
  Buildings as PhBuildings,
  CalendarBlank as PhCalendarBlank,
  CaretDown as PhCaretDown,
  CaretRight as PhCaretRight,
  Chair as PhChair,
  ChartBar as PhChartBar,
  Check as PhCheck,
  CheckCircle as PhCheckCircle,
  Checks as PhChecks,
  ChefHat as PhChefHat,
  CircleNotch as PhCircleNotch,
  Clock as PhClock,
  CloudArrowUp as PhCloudArrowUp,
  Copy as PhCopy,
  CreditCard as PhCreditCard,
  CurrencyInr as PhCurrencyInr,
  DeviceMobile as PhDeviceMobile,
  DotsThreeVertical as PhDotsThreeVertical,
  DownloadSimple as PhDownloadSimple,
  EnvelopeSimple as PhEnvelopeSimple,
  Eye as PhEye,
  EyeSlash as PhEyeSlash,
  FileArrowDown as PhFileArrowDown,
  FloppyDisk as PhFloppyDisk,
  Folders as PhFolders,
  ForkKnife as PhForkKnife,
  Funnel as PhFunnel,
  GearSix as PhGearSix,
  Globe as PhGlobe,
  Image as PhImage,
  Info as PhInfo,
  Key as PhKey,
  Lightning as PhLightning,
  List as PhList,
  MagnifyingGlass as PhMagnifyingGlass,
  MapPin as PhMapPin,
  Minus as PhMinus,
  NavigationArrow as PhNavigationArrow,
  Palette as PhPalette,
  PaperPlaneTilt as PhPaperPlaneTilt,
  PencilSimple as PhPencilSimple,
  Phone as PhPhone,
  Plus as PhPlus,
  Printer as PhPrinter,
  Prohibit as PhProhibit,
  QrCode as PhQrCode,
  Receipt as PhReceipt,
  Scan as PhScan,
  ShareNetwork as PhShareNetwork,
  Shield as PhShield,
  ShieldCheck as PhShieldCheck,
  ShoppingBag as PhShoppingBag,
  SidebarSimple as PhSidebarSimple,
  SignOut as PhSignOut,
  SlidersHorizontal as PhSlidersHorizontal,
  Sparkle as PhSparkle,
  SpeakerHigh as PhSpeakerHigh,
  SpeakerSlash as PhSpeakerSlash,
  SquaresFour as PhSquaresFour,
  Storefront as PhStorefront,
  Trash as PhTrash,
  TrendUp as PhTrendUp,
  User as PhUser,
  UsersThree as PhUsersThree,
  Warning as PhWarning,
  WarningCircle as PhWarningCircle,
  X as PhX,
  XCircle as PhXCircle,
} from "@phosphor-icons/react/dist/ssr";

export type IconProps = PhosphorIconProps;
export type AppIcon = ComponentType<IconProps>;

function withWeight(
  Icon: ComponentType<PhosphorIconProps>,
  defaultWeight: "regular" | "duotone"
): AppIcon {
  const Wrapped = (props: IconProps) => (
    <Icon weight={props.weight ?? defaultWeight} {...props} />
  );
  Wrapped.displayName = Icon.displayName || Icon.name || "Icon";
  return Wrapped;
}

// ============================================================================
// Phosphor Icons — Two-Weight System (Zero Broken/Gapped Strokes)
// 1. Duotone : Brand focal points, hero/KPI highlights, primary badges
// 2. Regular : Crisp continuous strokes for navigation, UI controls & metadata
// ============================================================================

// Duotone exports (Brand / KPI / Focal Accents)
export const BarChart3 = withWeight(PhChartBar, "duotone");
export const CheckCircle2 = withWeight(PhCheckCircle, "duotone");
export const CreditCard = withWeight(PhCreditCard, "duotone");
export const LayoutDashboard = withWeight(PhSquaresFour, "duotone");
export const Palette = withWeight(PhPalette, "duotone");
export const QrCode = withWeight(PhQrCode, "duotone");
export const ShieldCheck = withWeight(PhShieldCheck, "duotone");
export const ShoppingBag = withWeight(PhShoppingBag, "duotone");
export const Sparkles = withWeight(PhSparkle, "duotone");
export const Store = withWeight(PhStorefront, "duotone");
export const TrendingUp = withWeight(PhTrendUp, "duotone");
export const UtensilsCrossed = withWeight(PhForkKnife, "duotone");
export const Zap = withWeight(PhLightning, "duotone");

// Regular exports (Clean Continuous Strokes — UI, Navigation & Metadata)
export const AlertCircle = withWeight(PhWarningCircle, "regular");
export const AlertTriangle = withWeight(PhWarning, "regular");
export const Ban = withWeight(PhProhibit, "regular");
export const Bell = withWeight(PhBell, "regular");
export const BookOpen = withWeight(PhBookOpen, "regular");
export const Bookmark = withWeight(PhBookmarkSimple, "regular");
export const BookmarkCheck = withWeight(PhBookmarkSimple, "duotone");
export const Building2 = withWeight(PhBuildings, "regular");
export const Calendar = withWeight(PhCalendarBlank, "regular");
export const Clock = withWeight(PhClock, "regular");
export const FolderTree = withWeight(PhFolders, "regular");
export const Globe = withWeight(PhGlobe, "regular");
export const Image = withWeight(PhImage, "regular");
export const Info = withWeight(PhInfo, "regular");
export const KeyRound = withWeight(PhKey, "regular");
export const Mail = withWeight(PhEnvelopeSimple, "regular");
export const MapPin = withWeight(PhMapPin, "regular");
export const Phone = withWeight(PhPhone, "regular");
export const Printer = withWeight(PhPrinter, "regular");
export const Receipt = withWeight(PhReceipt, "regular");
export const ScanLine = withWeight(PhScan, "regular");
export const Settings = withWeight(PhGearSix, "regular");
export const Share2 = withWeight(PhShareNetwork, "regular");
export const Shield = withWeight(PhShield, "regular");
export const Smartphone = withWeight(PhDeviceMobile, "regular");
export const Table2 = withWeight(PhChair, "regular");
export const Upload = withWeight(PhCloudArrowUp, "regular");
export const User = withWeight(PhUser, "regular");
export const Users = withWeight(PhUsersThree, "regular");
export const Utensils = withWeight(PhChefHat, "regular");
export const XCircle = withWeight(PhXCircle, "regular");

// Regular inline action & navigation controls
export const ArrowDown = withWeight(PhArrowDown, "regular");
export const ArrowLeft = withWeight(PhArrowLeft, "regular");
export const ArrowRight = withWeight(PhArrowRight, "regular");
export const ArrowUp = withWeight(PhArrowUp, "regular");
export const Check = withWeight(PhCheck, "regular");
export const CheckCheck = withWeight(PhChecks, "regular");
export const ChevronDown = withWeight(PhCaretDown, "regular");
export const ChevronRight = withWeight(PhCaretRight, "regular");
export const Copy = withWeight(PhCopy, "regular");
export const Download = withWeight(PhDownloadSimple, "regular");
export const ExternalLink = withWeight(PhArrowSquareOut, "regular");
export const Eye = withWeight(PhEye, "regular");
export const EyeOff = withWeight(PhEyeSlash, "regular");
export const FileDown = withWeight(PhFileArrowDown, "regular");
export const Filter = withWeight(PhFunnel, "regular");
export const IndianRupee = withWeight(PhCurrencyInr, "regular");
export const Loader2 = withWeight(PhCircleNotch, "regular");
export const LogOut = withWeight(PhSignOut, "regular");
export const Menu = withWeight(PhList, "regular");
export const Minus = withWeight(PhMinus, "regular");
export const MoreVertical = withWeight(PhDotsThreeVertical, "regular");
export const Navigation = withWeight(PhNavigationArrow, "regular");
export const PanelLeft = withWeight(PhSidebarSimple, "regular");
export const Pencil = withWeight(PhPencilSimple, "regular");
export const Plus = withWeight(PhPlus, "regular");
export const RefreshCw = withWeight(PhArrowsClockwise, "regular");
export const Save = withWeight(PhFloppyDisk, "regular");
export const Search = withWeight(PhMagnifyingGlass, "regular");
export const Send = withWeight(PhPaperPlaneTilt, "regular");
export const SlidersHorizontal = withWeight(PhSlidersHorizontal, "regular");
export const Trash2 = withWeight(PhTrash, "regular");
export const Volume2 = withWeight(PhSpeakerHigh, "regular");
export const VolumeX = withWeight(PhSpeakerSlash, "regular");
export const X = withWeight(PhX, "regular");
