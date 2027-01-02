import {
  Bolt,
  Boxes,
  Cable,
  CircleDot,
  Cog,
  Cpu,
  Droplets,
  Fan,
  Filter,
  Flame,
  Gauge,
  GitMerge,
  Layers,
  Link as LinkIcon,
  Package,
  Plug,
  RadioTower,
  Shield,
  SlidersHorizontal,
  Thermometer,
  ToggleRight,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type ProductAppearance = { icon: LucideIcon; ink: string; soft: string };

/** Light icon-tile palettes. Ink is dark enough for small icons on the soft background. */
const TONES = [
  { ink: "#245b91", soft: "#e8f0f8" },
  { ink: "#0e7490", soft: "#e0f2f6" },
  { ink: "#b45309", soft: "#fdf1e2" },
  { ink: "#6d28d9", soft: "#f1ebfb" },
  { ink: "#15803d", soft: "#e7f5ec" },
  { ink: "#be123c", soft: "#fbe8ed" },
  { ink: "#142d4e", soft: "#e9eef4" },
];

/**
 * Ordered from specific part families to broad categories. Text is the product
 * title plus type and category slugs, so the first matching rule wins.
 */
const RULES: [string, RegExp, LucideIcon][] = [
  ["thermal", /thermocouple|thermometer|temperature|\brtd\b/i, Thermometer],
  ["sensor", /transducer|transmitter|lvdt|sensor|probe|analyser|analyzer|detector|monitor|instrumentation/i, Gauge],
  ["control", /plc|controller|module|board|\bcard\b|hmi|terminal|control|automation|avionics|i\/o/i, Cpu],
  ["switch", /pushbutton|switch|indicator|light|\bkey\b/i, ToggleRight],
  ["gauge", /gauge|manometer/i, Gauge],
  ["valve", /valve|actuator|solenoid/i, SlidersHorizontal],
  ["pump", /\bpump\b|compressor/i, Cog],
  ["bearing", /bearing|bushing|\broller\b/i, CircleDot],
  ["coupling", /coupling|clutch/i, LinkIcon],
  ["gear", /\bgear\b|gearbox|shaft|transmission|mechanical/i, Cog],
  ["seal", /gasket|\bgskt\b|seal|packing|o-ring|empaquetadura|seals-filters/i, Layers],
  ["filter", /filter|element|strainer|consumable/i, Filter],
  ["fastener", /\bbolt\b|\bnut\b|screw|stud|washer|\bpin\b|fastener|hardware|rivet|clamp|bracket|retainer|shim|spacer|spring|locking/i, Bolt],
  ["fan", /blade|bucket|rotor|\bfan\b|impeller|vane|airfoil|turbine|compressor-parts/i, Fan],
  ["engine", /turbine|engine|starter/i, Zap],
  ["fuel", /flame|burner|combust|liner|nozzle|fuel|heater|hot section/i, Flame],
  ["fluid", /\boil\b|lube|hydraulic|fluid|water|droplet/i, Droplets],
  ["tube", /tubing|\btube\b|\bhose\b|pipe|piping/i, Workflow],
  ["fitting", /\btee\b|elbow|fitting|adapter|flange|reducer|piping-fittings/i, GitMerge],
  ["cable", /\bcable\b|harness|\bwire\b|\blead\b/i, Cable],
  ["electric", /connector|\bplug\b|socket|motor|electric|electrical|generator|power/i, Plug],
  ["radio", /antenna|radio|radar|receiver|transponder/i, RadioTower],
  ["shield", /shield|defen/i, Shield],
  ["kit", /\bkit\b|\bset\b/i, Package],
  ["assembly", /assembly|\bassy\b/i, Boxes],
  ["general-parts", /general-parts/i, Wrench],
];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function productAppearance(text: string): ProductAppearance {
  const match = RULES.find(([, re]) => re.test(text));
  const [key, , icon] = match ?? ["general", /.*/, Wrench];
  const tone = TONES[hash(key) % TONES.length];
  return { icon, ink: tone.ink, soft: tone.soft };
}
