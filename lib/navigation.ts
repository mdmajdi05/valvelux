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
            { title: "GE & GE Aviation", desc: "LM-series, Frame turbines & aero-derivative spares", href: "/brands/ge", icon: "fan" },
            { title: "Kapco Valtec", desc: "Aircraft spare parts, components & hardware", href: "/brands/kapco-valtec", icon: "plane" },
            { title: "View All Brands", desc: "Browse all available manufacturers & brands", href: "/brands", icon: "layers" },
        ],
    },
    {
        id: "turbine-parts-controls",
        label: "Turbine Parts & Controls",
        heading: "TURBINE PARTS & CONTROLS",
        items: [
            { title: "Turbine Parts", desc: "Blades, vanes, nozzles & hot gas path components", href: "/categories/turbine-parts", icon: "fan" },
            { title: "Compressors & Pumps", desc: "Compressor components, pumps & rotating equipment", href: "/categories/compressor-parts", icon: "wrench" },
            { title: "Automation & Controls", desc: "Speedtronic, PLCs, I/O boards & control systems", href: "/categories/automation-controls", icon: "cpu" },
            { title: "Instrumentation", desc: "Sensors, probes, transmitters & monitoring", href: "/categories/instrumentation", icon: "cpu" },
            { title: "Mechanical Power Transmission", desc: "Gearboxes, couplings, bearings & drive components", href: "/categories/mechanical-transmission-bearings", icon: "wrench" },
            { title: "Seals, Filters & Consumables", desc: "Seals, filters, gaskets & consumable hardware", href: "/categories/seals-filters", icon: "package" },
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
