function icon(name: string) {
  return function Icon({ size = 20 }: { size?: number }) {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <use href={"/workspace-icons.svg#" + name} />
      </svg>
    );
  };
}

export const ArrowDownRight = icon("ArrowDownRight");
export const ArrowRight = icon("ArrowRight");
export const ArrowUpRight = icon("ArrowUpRight");
export const AudioLines = icon("AudioLines");
export const Bell = icon("Bell");
export const BellRing = icon("BellRing");
export const CalendarClock = icon("CalendarClock");
export const CalendarDays = icon("CalendarDays");
export const Check = icon("Check");
export const ChevronDown = icon("ChevronDown");
export const ChevronLeft = icon("ChevronLeft");
export const ChevronRight = icon("ChevronRight");
export const CircleCheck = icon("CircleCheck");
export const CircleHelp = icon("CircleHelp");
export const Clock3 = icon("Clock3");
export const Command = icon("Command");
export const CreditCard = icon("CreditCard");
export const Disc3 = icon("Disc3");
export const GraduationCap = icon("GraduationCap");
export const Headphones = icon("Headphones");
export const IndianRupee = icon("IndianRupee");
export const Layers3 = icon("Layers3");
export const LayoutGrid = icon("LayoutGrid");
export const ListFilter = icon("ListFilter");
export const Moon = icon("Moon");
export const Music2 = icon("Music2");
export const Piano = icon("Piano");
export const Plus = icon("Plus");
export const Radio = icon("Radio");
export const School = icon("School");
export const Search = icon("Search");
export const Sparkles = icon("Sparkles");
export const Sun = icon("Sun");
export const X = icon("X");
