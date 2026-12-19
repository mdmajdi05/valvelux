export type MegaIconKey =
    | "flame" | "fan" | "plane" | "cpu" | "wrench" | "droplets"
    | "zap" | "package" | "settings" | "shield" | "file" | "layers";

export type MegaItem = { title: string; desc: string; href: string; icon: MegaIconKey };
export type MegaTab = { id: string; label: string; heading: string; items: MegaItem[] };

export const MEGA_TABS: MegaTab[] = [
    {
        id: "featured-lm",
        label: "Featured LM Platforms",
        heading: "FEATURED LM PLATFORMS",
        items: [
            { title: "LM2500 Turbine Parts", desc: "Browse components for the LM2500 platform", href: "/categories/lm2500", icon: "flame" },
            { title: "LM6000 Turbine Parts", desc: "LM6000 gas generator & power turbine spares", href: "/categories/lm6000", icon: "flame" },
            { title: "LM9000 Turbine Parts", desc: "LM9000 hot section & rotating components", href: "/categories/lm9000", icon: "flame" },
            { title: "LMS100 Turbine Parts", desc: "LMS100 intercooled gas turbine spares", href: "/categories/lms100", icon: "flame" },
            { title: "LM500 Marine Turbine Parts", desc: "LM500 marine turbine components", href: "/categories/lm500", icon: "flame" },
            { title: "LM1600 Industrial Turbine Parts", desc: "LM1600 industrial turbine components", href: "/categories/lm1600", icon: "flame" },
        ],
    },
    {
        id: "ge-lm-series",
        label: "GE LM Series",
        heading: "GE LM & FRAME SERIES",
        items: [
            { title: "GE Frame 5 Turbine Parts", desc: "Heavy-duty Frame 5 mechanical drive & power spares", href: "/categories/ge-frame-5", icon: "fan" },
            { title: "GE Frame 6B Turbine Parts", desc: "Frame 6B combustion, hot gas path & rotor parts", href: "/categories/ge-frame-6b", icon: "fan" },
            { title: "GE Frame 7EA Turbine Parts", desc: "Frame 7EA baseload & peaking turbine components", href: "/categories/ge-frame-7ea", icon: "fan" },
            { title: "FT8 Gas Turbine Parts", desc: "Pratt & Whitney FT8 aero-derivative spares", href: "/categories/ft8", icon: "plane" },
            { title: "RB211 Industrial Gas Turbine", desc: "Rolls-Royce RB211 mechanical drive components", href: "/categories/rb211", icon: "settings" },
        ],
    },
    {
        id: "by-manufacturer",
        label: "Parts by Manufacturer",
        heading: "PARTS BY MANUFACTURER",
        items: [
            { title: "GE & GE Aviation", desc: "LM-series, Frame turbines & aero-derivative spares", href: "/brands/ge-aviation", icon: "fan" },
            { title: "Pratt & Whitney", desc: "Turbine blades, actuators, seals & engine hardware", href: "/brands/pratt-and-whitney", icon: "plane" },
            { title: "Honeywell", desc: "Avionics, sensors, transmitters & control systems", href: "/brands/honeywell", icon: "cpu" },
            { title: "Woodward", desc: "Fuel controls, governors, actuators & I/O modules", href: "/brands/woodward", icon: "settings" },
            { title: "Flender & Milton Roy", desc: "Gearboxes, couplings, bearings & metering pumps", href: "/brands/flender", icon: "wrench" },
            { title: "View All Brands", desc: "Browse all OEM and industrial manufacturers", href: "/brands", icon: "layers" },
        ],
    },
    {
        id: "turbine-parts-controls",
        label: "Turbine Parts & Controls",
        heading: "TURBINE PARTS & CONTROLS",
        items: [
            { title: "Turbine Engine Components", desc: "Blades, vanes, nozzles & casings", href: "/categories/turbine-engine-components", icon: "fan" },
            { title: "Avionics & Controls", desc: "Sensors, probes, PLCs & I/O boards", href: "/categories/avionics-components", icon: "cpu" },
            { title: "Aircraft Consumables", desc: "Filters, fasteners, tubing & fittings", href: "/categories/aircraft-consumables", icon: "package" },
            { title: "Engine Accessories", desc: "Pumps, bearings, couplings & gearboxes", href: "/categories/engine-accessories", icon: "wrench" },
            { title: "Hydraulic Components", desc: "Actuators, control & solenoid valves", href: "/categories/hydraulic-components", icon: "droplets" },
            { title: "Electrical Components", desc: "Motors, relays, drives & power supplies", href: "/categories/electrical-components", icon: "zap" },
        ],
    },
    {
        id: "procurement-tools",
        label: "Smart Procurement Tools",
        heading: "SMART PROCUREMENT TOOLS",
        items: [
            { title: "Request a Quote (RFQ)", desc: "Submit part numbers, quantity & documentation needs", href: "/request-a-quote", icon: "file" },
            { title: "Browse All Categories", desc: "Explore all product & platform categories", href: "/categories", icon: "layers" },
            { title: "Quality & Traceability", desc: "Certificates, release forms & compliance details", href: "/quality-compliance", icon: "shield" },
            { title: "Procurement Blog", desc: "RFQ checklists, NSN/CAGE guides & sourcing tips", href: "/blog", icon: "file" },
        ],
    },
];
