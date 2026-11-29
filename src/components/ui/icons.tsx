import type { ComponentType } from "react";
import type { IconProps } from "@solar-icons/react/lib/types";

// ============================================================================
// Solar Icons V2 — Three-Style System (Direct Per-Icon Subpath Imports)
// Using direct subpath imports avoids parsing ~4,500+ barrel re-exports per route.
// 1. BoldDuotone : Brand focal points, hero/KPI highlights, active status
// 2. Broken      : Secondary cards, section headers, supporting metadata
// 3. Linear      : Crisp small inline controls (arrows, inputs, toggles)
// ============================================================================

// Style 1: Bold Duotone (Primary focal / hero / KPI / brand accents)
import { Bag4Icon as BoldDuotoneBag4 } from "@solar-icons/react/bold-duotone/bag-4";
import { BoltIcon as BoldDuotoneBolt } from "@solar-icons/react/bold-duotone/bolt";
import { CardIcon as BoldDuotoneCard } from "@solar-icons/react/bold-duotone/card";
import { Chart2Icon as BoldDuotoneChart2 } from "@solar-icons/react/bold-duotone/chart-2";
import { CheckCircleIcon as BoldDuotoneCheckCircle } from "@solar-icons/react/bold-duotone/check-circle";
import { ForkKnifeIcon as BoldDuotoneForkKnife } from "@solar-icons/react/bold-duotone/fork-knife";
import { GraphNewUpIcon as BoldDuotoneGraphNewUp } from "@solar-icons/react/bold-duotone/graph-new-up";
import { PaletteIcon as BoldDuotonePalette } from "@solar-icons/react/bold-duotone/palette";
import { QrCodeIcon as BoldDuotoneQrCode } from "@solar-icons/react/bold-duotone/qr-code";
import { ShieldCheckIcon as BoldDuotoneShieldCheck } from "@solar-icons/react/bold-duotone/shield-check";
import { ShopIcon as BoldDuotoneShop } from "@solar-icons/react/bold-duotone/shop";
import { StarsIcon as BoldDuotoneStars } from "@solar-icons/react/bold-duotone/stars";
import { Widget5Icon as BoldDuotoneWidget5 } from "@solar-icons/react/bold-duotone/widget-5";

// Style 2: Broken (Secondary cards, section headers, empty states, status)
import { BellIcon as BrokenBell } from "@solar-icons/react/broken/bell";
import { BillListIcon as BrokenBillList } from "@solar-icons/react/broken/bill-list";
import { Book2Icon as BrokenBook2 } from "@solar-icons/react/broken/book-2";
import { BookmarkCheckIcon as BrokenBookmarkCheck } from "@solar-icons/react/broken/bookmark-check";
import { BookmarkIcon as BrokenBookmark } from "@solar-icons/react/broken/bookmark";
import { Buildings2Icon as BrokenBuildings2 } from "@solar-icons/react/broken/buildings-2";
import { CalendarIcon as BrokenCalendar } from "@solar-icons/react/broken/calendar";
import { Chair2Icon as BrokenChair2 } from "@solar-icons/react/broken/chair-2";
import { ChefHatIcon as BrokenChefHat } from "@solar-icons/react/broken/chef-hat";
import { ClockCircleIcon as BrokenClockCircle } from "@solar-icons/react/broken/clock-circle";
import { CloseCircleIcon as BrokenCloseCircle } from "@solar-icons/react/broken/close-circle";
import { CloudUploadIcon as BrokenCloudUpload } from "@solar-icons/react/broken/cloud-upload";
import { DangerCircleIcon as BrokenDangerCircle } from "@solar-icons/react/broken/danger-circle";
import { DangerTriangleIcon as BrokenDangerTriangle } from "@solar-icons/react/broken/danger-triangle";
import { Folder2Icon as BrokenFolder2 } from "@solar-icons/react/broken/folder-2";
import { ForbiddenCircleIcon as BrokenForbiddenCircle } from "@solar-icons/react/broken/forbidden-circle";
import { GalleryIcon as BrokenGallery } from "@solar-icons/react/broken/gallery";
import { GlobalIcon as BrokenGlobal } from "@solar-icons/react/broken/global";
import { InfoCircleIcon as BrokenInfoCircle } from "@solar-icons/react/broken/info-circle";
import { KeyIcon as BrokenKey } from "@solar-icons/react/broken/key";
import { LetterIcon as BrokenLetter } from "@solar-icons/react/broken/letter";
import { MapPointIcon as BrokenMapPoint } from "@solar-icons/react/broken/map-point";
import { PhoneRoundedIcon as BrokenPhoneRounded } from "@solar-icons/react/broken/phone-rounded";
import { Printer2Icon as BrokenPrinter2 } from "@solar-icons/react/broken/printer-2";
import { ScannerIcon as BrokenScanner } from "@solar-icons/react/broken/scanner";
import { SettingsIcon as BrokenSettings } from "@solar-icons/react/broken/settings";
import { ShareIcon as BrokenShare } from "@solar-icons/react/broken/share";
import { ShieldIcon as BrokenShield } from "@solar-icons/react/broken/shield";
import { SmartphoneIcon as BrokenSmartphone } from "@solar-icons/react/broken/smartphone";
import { UserIcon as BrokenUser } from "@solar-icons/react/broken/user";
import { UsersGroupRoundedIcon as BrokenUsersGroupRounded } from "@solar-icons/react/broken/users-group-rounded";

// Style 3: Linear (Crisp small inline UI controls, arrows, form actions)
import { AddIcon as LinearAdd } from "@solar-icons/react/linear/add";
import { AltArrowDownIcon as LinearAltArrowDown } from "@solar-icons/react/linear/alt-arrow-down";
import { AltArrowRightIcon as LinearAltArrowRight } from "@solar-icons/react/linear/alt-arrow-right";
import { ArrowDownIcon as LinearArrowDown } from "@solar-icons/react/linear/arrow-down";
import { ArrowLeftIcon as LinearArrowLeft } from "@solar-icons/react/linear/arrow-left";
import { ArrowRightIcon as LinearArrowRight } from "@solar-icons/react/linear/arrow-right";
import { ArrowUpIcon as LinearArrowUp } from "@solar-icons/react/linear/arrow-up";
import { CheckIcon as LinearCheck } from "@solar-icons/react/linear/check";
import { CheckReadIcon as LinearCheckRead } from "@solar-icons/react/linear/check-read";
import { CloseIcon as LinearClose } from "@solar-icons/react/linear/close";
import { CopyIcon as LinearCopy } from "@solar-icons/react/linear/copy";
import { DisketteIcon as LinearDiskette } from "@solar-icons/react/linear/diskette";
import { DownloadMinimalisticIcon as LinearDownloadMinimalistic } from "@solar-icons/react/linear/download-minimalistic";
import { EyeClosedIcon as LinearEyeClosed } from "@solar-icons/react/linear/eye-closed";
import { EyeIcon as LinearEye } from "@solar-icons/react/linear/eye";
import { FileDownloadIcon as LinearFileDownload } from "@solar-icons/react/linear/file-download";
import { FilterIcon as LinearFilter } from "@solar-icons/react/linear/filter";
import { HamburgerMenuIcon as LinearHamburgerMenu } from "@solar-icons/react/linear/hamburger-menu";
import { Logout2Icon as LinearLogout2 } from "@solar-icons/react/linear/logout-2";
import { MagnifierIcon as LinearMagnifier } from "@solar-icons/react/linear/magnifier";
import { MinusIcon as LinearMinus } from "@solar-icons/react/linear/minus";
import { Pen2Icon as LinearPen2 } from "@solar-icons/react/linear/pen-2";
import { RefreshIcon as LinearRefresh } from "@solar-icons/react/linear/refresh";
import { RestartIcon as LinearRestart } from "@solar-icons/react/linear/restart";
import { RupeeIcon as LinearRupee } from "@solar-icons/react/linear/rupee";
import { SquareTopDownIcon as LinearSquareTopDown } from "@solar-icons/react/linear/square-top-down";
import { StreetsNavigationIcon as LinearStreetsNavigation } from "@solar-icons/react/linear/streets-navigation";
import { TrashBinTrashIcon as LinearTrashBinTrash } from "@solar-icons/react/linear/trash-bin-trash";
import { Tuning2Icon as LinearTuning2 } from "@solar-icons/react/linear/tuning-2";
import { VolumeCrossIcon as LinearVolumeCross } from "@solar-icons/react/linear/volume-cross";
import { VolumeLoudIcon as LinearVolumeLoud } from "@solar-icons/react/linear/volume-loud";

export type AppIcon = ComponentType<IconProps>;
export type { IconProps };

// Bold Duotone exports
export const BarChart3 = BoldDuotoneChart2;
export const CheckCircle2 = BoldDuotoneCheckCircle;
export const CreditCard = BoldDuotoneCard;
export const LayoutDashboard = BoldDuotoneWidget5;
export const Palette = BoldDuotonePalette;
export const QrCode = BoldDuotoneQrCode;
export const ShieldCheck = BoldDuotoneShieldCheck;
export const ShoppingBag = BoldDuotoneBag4;
export const Sparkles = BoldDuotoneStars;
export const Store = BoldDuotoneShop;
export const TrendingUp = BoldDuotoneGraphNewUp;
export const UtensilsCrossed = BoldDuotoneForkKnife;
export const Zap = BoldDuotoneBolt;

// Broken exports
export const AlertCircle = BrokenDangerCircle;
export const AlertTriangle = BrokenDangerTriangle;
export const Ban = BrokenForbiddenCircle;
export const Bell = BrokenBell;
export const BookOpen = BrokenBook2;
export const Bookmark = BrokenBookmark;
export const BookmarkCheck = BrokenBookmarkCheck;
export const Building2 = BrokenBuildings2;
export const Calendar = BrokenCalendar;
export const Clock = BrokenClockCircle;
export const FolderTree = BrokenFolder2;
export const Globe = BrokenGlobal;
export const Image = BrokenGallery;
export const Info = BrokenInfoCircle;
export const KeyRound = BrokenKey;
export const Mail = BrokenLetter;
export const MapPin = BrokenMapPoint;
export const Phone = BrokenPhoneRounded;
export const Printer = BrokenPrinter2;
export const Receipt = BrokenBillList;
export const ScanLine = BrokenScanner;
export const Settings = BrokenSettings;
export const Share2 = BrokenShare;
export const Shield = BrokenShield;
export const Smartphone = BrokenSmartphone;
export const Table2 = BrokenChair2;
export const Upload = BrokenCloudUpload;
export const User = BrokenUser;
export const Users = BrokenUsersGroupRounded;
export const Utensils = BrokenChefHat;
export const XCircle = BrokenCloseCircle;

// Linear exports
export const ArrowDown = LinearArrowDown;
export const ArrowLeft = LinearArrowLeft;
export const ArrowRight = LinearArrowRight;
export const ArrowUp = LinearArrowUp;
export const Check = LinearCheck;
export const CheckCheck = LinearCheckRead;
export const ChevronDown = LinearAltArrowDown;
export const ChevronRight = LinearAltArrowRight;
export const Copy = LinearCopy;
export const Download = LinearDownloadMinimalistic;
export const ExternalLink = LinearSquareTopDown;
export const Eye = LinearEye;
export const EyeOff = LinearEyeClosed;
export const FileDown = LinearFileDownload;
export const Filter = LinearFilter;
export const IndianRupee = LinearRupee;
export const Loader2 = LinearRefresh;
export const LogOut = LinearLogout2;
export const Menu = LinearHamburgerMenu;
export const Minus = LinearMinus;
export const Navigation = LinearStreetsNavigation;
export const Pencil = LinearPen2;
export const Plus = LinearAdd;
export const RefreshCw = LinearRestart;
export const Save = LinearDiskette;
export const Search = LinearMagnifier;
export const SlidersHorizontal = LinearTuning2;
export const Trash2 = LinearTrashBinTrash;
export const Volume2 = LinearVolumeLoud;
export const VolumeX = LinearVolumeCross;
export const X = LinearClose;
