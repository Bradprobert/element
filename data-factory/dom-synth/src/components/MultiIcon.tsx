import React from "react";
import * as Lu from "lucide-react";
import {
  MdArrowBack,
  MdMenu,
  MdSearch,
  MdNotifications,
  MdHome,
  MdExplore,
  MdPerson,
  MdSettings,
  MdSecurity,
  MdCreditCard,
  MdMail,
  MdLock,
  MdAdd,
  MdCheck,
  MdKeyboardArrowDown,
  MdFavorite,
  MdTune,
  MdAutoAwesome,
  MdCameraAlt,
  MdSend,
  MdShare,
  MdDownload,
  MdPublic,
  MdClose,
} from "react-icons/md";
import {
  IoArrowBack,
  IoMenu,
  IoSearch,
  IoNotifications,
  IoHome,
  IoCompass,
  IoPerson,
  IoSettings,
  IoShieldCheckmark,
  IoCard,
  IoMail,
  IoLockClosed,
  IoAdd,
  IoCheckmark,
  IoChevronDown,
  IoHeart,
  IoOptions,
  IoSparkles,
  IoCamera,
  IoSend,
  IoShareOutline,
  IoDownloadOutline,
  IoGlobeOutline,
  IoClose,
} from "react-icons/io5";
import {
  HiArrowLeft,
  HiBars3,
  HiMagnifyingGlass,
  HiBell,
  HiHome,
  HiGlobeAlt,
  HiUser,
  HiCog6Tooth,
  HiShieldCheck,
  HiCreditCard,
  HiEnvelope,
  HiLockClosed,
  HiPlus,
  HiCheck,
  HiChevronDown,
  HiHeart,
  HiAdjustmentsHorizontal,
  HiSparkles,
  HiCamera,
  HiPaperAirplane,
  HiShare,
  HiArrowDownTray,
  HiGlobeAmericas,
  HiXMark,
} from "react-icons/hi2";
import {
  TbArrowLeft,
  TbMenu2,
  TbSearch,
  TbBell,
  TbHome,
  TbCompass,
  TbUser,
  TbSettings,
  TbShield,
  TbCreditCard,
  TbMail,
  TbLock,
  TbPlus,
  TbCheck,
  TbChevronDown,
  TbHeart,
  TbAdjustments,
  TbSparkles,
  TbCamera,
  TbSend,
  TbShare,
  TbDownload,
  TbWorld,
  TbX,
} from "react-icons/tb";
import {
  PiArrowLeftBold,
  PiListBold,
  PiMagnifyingGlassBold,
  PiBellBold,
  PiHouseBold,
  PiCompassBold,
  PiUserBold,
  PiGearBold,
  PiShieldCheckBold,
  PiCreditCardBold,
  PiEnvelopeBold,
  PiLockBold,
  PiPlusBold,
  PiCheckBold,
  PiCaretDownBold,
  PiHeartBold,
  PiSlidersBold,
  PiSparkleBold,
  PiCameraBold,
  PiPaperPlaneRightBold,
  PiShareNetworkBold,
  PiDownloadSimpleBold,
  PiGlobeBold,
  PiXBold,
} from "react-icons/pi";

export type IconPack = "md" | "io5" | "hi2" | "tb" | "pi" | "lucide";
export type SemanticIcon =
  | "back"
  | "menu"
  | "search"
  | "bell"
  | "home"
  | "compass"
  | "user"
  | "settings"
  | "shield"
  | "card"
  | "mail"
  | "lock"
  | "plus"
  | "check"
  | "chevronDown"
  | "heart"
  | "filter"
  | "sparkles"
  | "camera"
  | "send"
  | "share"
  | "download"
  | "globe"
  | "close";

type IconComp = React.ComponentType<{ size?: number | string; className?: string; style?: React.CSSProperties }>;

const PACKS: Record<IconPack, Record<SemanticIcon, IconComp>> = {
  md: {
    back: MdArrowBack,
    menu: MdMenu,
    search: MdSearch,
    bell: MdNotifications,
    home: MdHome,
    compass: MdExplore,
    user: MdPerson,
    settings: MdSettings,
    shield: MdSecurity,
    card: MdCreditCard,
    mail: MdMail,
    lock: MdLock,
    plus: MdAdd,
    check: MdCheck,
    chevronDown: MdKeyboardArrowDown,
    heart: MdFavorite,
    filter: MdTune,
    sparkles: MdAutoAwesome,
    camera: MdCameraAlt,
    send: MdSend,
    share: MdShare,
    download: MdDownload,
    globe: MdPublic,
    close: MdClose,
  },
  io5: {
    back: IoArrowBack,
    menu: IoMenu,
    search: IoSearch,
    bell: IoNotifications,
    home: IoHome,
    compass: IoCompass,
    user: IoPerson,
    settings: IoSettings,
    shield: IoShieldCheckmark,
    card: IoCard,
    mail: IoMail,
    lock: IoLockClosed,
    plus: IoAdd,
    check: IoCheckmark,
    chevronDown: IoChevronDown,
    heart: IoHeart,
    filter: IoOptions,
    sparkles: IoSparkles,
    camera: IoCamera,
    send: IoSend,
    share: IoShareOutline,
    download: IoDownloadOutline,
    globe: IoGlobeOutline,
    close: IoClose,
  },
  hi2: {
    back: HiArrowLeft,
    menu: HiBars3,
    search: HiMagnifyingGlass,
    bell: HiBell,
    home: HiHome,
    compass: HiGlobeAlt,
    user: HiUser,
    settings: HiCog6Tooth,
    shield: HiShieldCheck,
    card: HiCreditCard,
    mail: HiEnvelope,
    lock: HiLockClosed,
    plus: HiPlus,
    check: HiCheck,
    chevronDown: HiChevronDown,
    heart: HiHeart,
    filter: HiAdjustmentsHorizontal,
    sparkles: HiSparkles,
    camera: HiCamera,
    send: HiPaperAirplane,
    share: HiShare,
    download: HiArrowDownTray,
    globe: HiGlobeAmericas,
    close: HiXMark,
  },
  tb: {
    back: TbArrowLeft,
    menu: TbMenu2,
    search: TbSearch,
    bell: TbBell,
    home: TbHome,
    compass: TbCompass,
    user: TbUser,
    settings: TbSettings,
    shield: TbShield,
    card: TbCreditCard,
    mail: TbMail,
    lock: TbLock,
    plus: TbPlus,
    check: TbCheck,
    chevronDown: TbChevronDown,
    heart: TbHeart,
    filter: TbAdjustments,
    sparkles: TbSparkles,
    camera: TbCamera,
    send: TbSend,
    share: TbShare,
    download: TbDownload,
    globe: TbWorld,
    close: TbX,
  },
  pi: {
    back: PiArrowLeftBold,
    menu: PiListBold,
    search: PiMagnifyingGlassBold,
    bell: PiBellBold,
    home: PiHouseBold,
    compass: PiCompassBold,
    user: PiUserBold,
    settings: PiGearBold,
    shield: PiShieldCheckBold,
    card: PiCreditCardBold,
    mail: PiEnvelopeBold,
    lock: PiLockBold,
    plus: PiPlusBold,
    check: PiCheckBold,
    chevronDown: PiCaretDownBold,
    heart: PiHeartBold,
    filter: PiSlidersBold,
    sparkles: PiSparkleBold,
    camera: PiCameraBold,
    send: PiPaperPlaneRightBold,
    share: PiShareNetworkBold,
    download: PiDownloadSimpleBold,
    globe: PiGlobeBold,
    close: PiXBold,
  },
  lucide: {
    back: Lu.ArrowLeft,
    menu: Lu.Menu,
    search: Lu.Search,
    bell: Lu.Bell,
    home: Lu.Home,
    compass: Lu.Compass,
    user: Lu.User,
    settings: Lu.Settings,
    shield: Lu.Shield,
    card: Lu.CreditCard,
    mail: Lu.Mail,
    lock: Lu.Lock,
    plus: Lu.Plus,
    check: Lu.Check,
    chevronDown: Lu.ChevronDown,
    heart: Lu.Heart,
    filter: Lu.SlidersHorizontal,
    sparkles: Lu.Sparkles,
    camera: Lu.Camera,
    send: Lu.Send,
    share: Lu.Share2,
    download: Lu.Download,
    globe: Lu.Globe,
    close: Lu.X,
  },
};

export const ICON_PACKS: IconPack[] = ["md", "io5", "hi2", "tb", "pi", "lucide"];

export function pickIconPack(designSystemId: string, seed: number): IconPack {
  if (designSystemId.includes("mui") || designSystemId.includes("material")) {
    return seed % 3 === 0 ? "tb" : "md";
  }
  if (designSystemId.includes("cupertino") || designSystemId.includes("ios")) {
    return seed % 3 === 0 ? "hi2" : "io5";
  }
  if (designSystemId.includes("antd")) {
    return seed % 2 === 0 ? "pi" : "md";
  }
  return ICON_PACKS[seed % ICON_PACKS.length];
}

export const MultiIcon: React.FC<{
  name: SemanticIcon;
  pack: IconPack;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ name, pack, size = 16, className, style }) => {
  const Comp = PACKS[pack]?.[name] || PACKS.lucide[name];
  return <Comp size={size} className={className} style={style} />;
};
