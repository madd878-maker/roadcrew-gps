import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Stop } from "react-native-svg";

const CAT_SIT_IMG = require("./assets/pointers/cat_sit.png");
const CAT_RUN_IMG = require("./assets/pointers/cat_run.png");
const MOUSE_IMG = require("./assets/pointers/mouse.png");
const DOG_SIT_IMG = require("./assets/pointers/dog_sit.png");
const DOG_RUN_IMG = require("./assets/pointers/dog_run.png");
const PARK_IMG = require("./assets/pointers/park.png");

export function CatPointerView({ speedKmh = 0, catching = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = catching ? 130 : spd > 45 ? 140 : spd > 3 ? 210 : 360;
  useEffect(() => { const t = setInterval(() => setFrame((f) => (f + 1) % 4), intervalMs); return () => clearInterval(t); }, [intervalMs]);

  if (catching) {
    const p = frame % 2 === 0 ? 1.06 : 0.94;
    return (
      <View style={{ width: 98, height: 98, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", width: 84, height: 84, borderRadius: 42, backgroundColor: "rgba(255,179,0,0.3)", borderWidth: 2.5, borderColor: "#00E676", transform: [{ scale: p }] }} />
        <Image source={CAT_RUN_IMG} style={{ width: 78, height: 78, resizeMode: "contain", transform: [{ scale: p }] }} />
      </View>
    );
  }
  const running = spd > 3;
  const dy = running ? (frame % 2 === 0 ? -3 : 2) : (frame === 1 ? -1.5 : 0);
  const rot = running ? (frame % 2 === 0 ? "-5deg" : "5deg") : (frame === 1 ? "-2deg" : frame === 3 ? "2deg" : "0deg");
  return (
    <View style={{ width: size + 20, height: size + 20, alignItems: "center", justifyContent: "center" }}>
      <Image source={running ? CAT_RUN_IMG : CAT_SIT_IMG} style={{ width: size + 18, height: size + 18, resizeMode: "contain", transform: [{ translateY: dy }, { rotate: rot }] }} />
    </View>
  );
}

export function MouseDestinationView({ size = 28 }) {
  const [tick, setTick] = useState(0);
  const sz = Math.min(size, 28);
  useEffect(() => { const t = setInterval(() => setTick((v) => (v + 1) % 2), 360); return () => clearInterval(t); }, []);
  return (
    <View style={{ width: sz + 4, height: sz + 4, alignItems: "center", justifyContent: "center" }}>
      <Image source={MOUSE_IMG} style={{ width: sz, height: sz, resizeMode: "contain", transform: [{ scale: tick === 0 ? 1.04 : 0.97 }, { rotate: tick === 0 ? "-3deg" : "3deg" }] }} />
    </View>
  );
}

export function DogPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const [stopTicks, setStopTicks] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = arriving ? 110 : spd > 45 ? 140 : spd > 3 ? 210 : 340;
  useEffect(() => {
    const t = setInterval(() => {
      setFrame((f) => (f + 1) % 8);
      setStopTicks((st) => (spd <= 3 ? Math.min(20, st + 1) : 0));
    }, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, spd <= 3]);

  if (arriving) {
    const spin = frame < 6 ? `${frame * 60}deg` : "0deg";
    return (
      <View style={{ width: 96, height: 96, alignItems: "center", justifyContent: "center" }}>
        {frame >= 6 && <Text style={{ position: "absolute", right: 10, bottom: 10, fontSize: 18 }}>💩</Text>}
        <Image source={DOG_SIT_IMG} style={{ width: 76, height: 76, resizeMode: "contain", transform: [{ rotate: spin }] }} />
      </View>
    );
  }
  if (spd <= 3) {
    const peeing = stopTicks < 8;
    return (
      <View style={{ width: size + 24, height: size + 16, alignItems: "center", justifyContent: "center" }}>
        {peeing && <Image source={PARK_IMG} style={{ position: "absolute", right: 0, bottom: 8, width: 34, height: 34, resizeMode: "contain" }} />}
        <Image source={DOG_SIT_IMG} style={{ width: size + 14, height: size + 14, resizeMode: "contain", transform: [{ rotate: peeing ? "-10deg" : frame % 2 === 0 ? "-2deg" : "2deg" }] }} />
      </View>
    );
  }
  const dy = frame % 2 === 0 ? -3 : 2;
  const rot = frame % 2 === 0 ? "-5deg" : "5deg";
  return (
    <View style={{ width: size + 20, height: size + 20, alignItems: "center", justifyContent: "center" }}>
      <Image source={DOG_RUN_IMG} style={{ width: size + 18, height: size + 18, resizeMode: "contain", transform: [{ translateY: dy }, { rotate: rot }] }} />
    </View>
  );
}

export function ParkDestinationView({ size = 48 }) {
  const sz = Math.min(size, 44);
  return (
    <View style={{ width: sz + 4, height: sz + 4, alignItems: "center", justifyContent: "center" }}>
      <Image source={PARK_IMG} style={{ width: sz, height: sz, resizeMode: "contain" }} />
    </View>
  );
}

export function ComicMissileView({ speedKmh = 0, exploding = false, dark = false, size = 68 }) {
  const [tick, setTick] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setTick((v) => (v + 1) % 2), exploding ? 90 : 115);
    return () => clearInterval(t);
  }, [exploding]);

  if (exploding) {
    const sc = tick === 0 ? 1 : 0.91;
    return (
      <View style={{ width: 120, height: 120, alignItems: "center", justifyContent: "center" }}>
        <Svg width={118} height={118} viewBox="0 0 100 100">
          <Circle cx="22" cy="26" r="12" fill="rgba(148,163,184,0.65)" />
          <Circle cx="78" cy="28" r="11" fill="rgba(148,163,184,0.65)" />
          <Circle cx="24" cy="76" r="13" fill="rgba(100,116,139,0.65)" />
          <Circle cx="76" cy="74" r="12" fill="rgba(100,116,139,0.65)" />
          <Polygon points="50,3 61,24 85,13 76,36 97,50 76,64 85,87 61,76 50,97 39,76 15,87 24,64 3,50 24,36 15,13 39,24" fill="#FF3D00" stroke="#151921" strokeWidth="2.5" transform={`scale(${sc}) translate(${(1 - sc) * 50} ${(1 - sc) * 50})`} />
          <Polygon points="50,15 58,31 76,23 69,40 85,50 69,60 76,77 58,69 50,85 42,69 24,77 31,60 15,50 31,40 24,23 42,31" fill="#FFAB00" />
          <Circle cx="50" cy="50" r="17" fill="#FFFDE7" />
        </Svg>
      </View>
    );
  }

  const ratio = spd > 2 ? Math.min(1, Math.max(0.14, spd / 130)) : 0;
  const flameLen = ratio > 0 ? Math.round(14 + ratio * 34 + (tick === 0 ? 4 : -2)) : 0;
  const gid = dark ? "mDark" : "mLight";

  return (
    <View style={{ width: size, height: size + 44, alignItems: "center", justifyContent: "flex-start" }}>
      <Svg width={size} height={size + 44} viewBox="0 0 80 124">
        <Defs>
          <LinearGradient id={`${gid}Body`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={dark ? "#64748B" : "#FFFFFF"} />
            <Stop offset="55%" stopColor={dark ? "#334155" : "#E2E8F0"} />
            <Stop offset="100%" stopColor={dark ? "#0F172A" : "#94A3B8"} />
          </LinearGradient>
          <LinearGradient id={`${gid}Nose`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={dark ? "#FF9100" : "#FF5252"} />
            <Stop offset="50%" stopColor={dark ? "#FF3D00" : "#E53935"} />
            <Stop offset="100%" stopColor={dark ? "#BF360C" : "#8E0000"} />
          </LinearGradient>
        </Defs>
        {flameLen > 0 && (
          <>
            <Circle cx={tick === 0 ? 35 : 45} cy={68 + flameLen * 0.85} r={5 + ratio * 4} fill="rgba(203,213,225,0.55)" />
            <Path d={`M32 64 Q40 ${70 + flameLen} 48 64 Q44 ${67 + flameLen * 0.65} 40 ${70 + flameLen} Q36 ${67 + flameLen * 0.65} 32 64 Z`} fill="#FF3D00" stroke="#151921" strokeWidth="1.4" />
            <Path d={`M34.5 64 Q40 ${67 + flameLen * 0.72} 45.5 64 Z`} fill="#FFD600" />
            <Ellipse cx="40" cy="66" rx="3.2" ry={4 + ratio * 5} fill="#FFFDE7" />
          </>
        )}
        <Path d="M28 45 Q13 54 14 70 Q22 65 29 61 Z" fill={`url(#${gid}Nose)`} stroke="#151921" strokeWidth="2" />
        <Path d="M52 45 Q67 54 66 70 Q58 65 51 61 Z" fill={`url(#${gid}Nose)`} stroke="#151921" strokeWidth="2" />
        <Path d="M33 61 L47 61 L45 65 L35 65 Z" fill="#334155" stroke="#151921" strokeWidth="1.6" />
        <Path d="M29 61 L29 28 Q29 14 40 4 Q51 14 51 28 L51 61 Z" fill={`url(#${gid}Body)`} stroke="#151921" strokeWidth="2.1" />
        <Path d="M29.5 26 Q40 16 50.5 26 Q50 13 40 4 Q30 13 29.5 26 Z" fill={`url(#${gid}Nose)`} stroke="#151921" strokeWidth="1.8" />
        <Path d="M33.5 14 Q32 34 33 56" stroke="rgba(255,255,255,0.85)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <Circle cx="33" cy="57" r="1.1" fill="#475569" /><Circle cx="47" cy="57" r="1.1" fill="#475569" />
        <Path d="M38 48 L42 48 L41.5 69 L38.5 69 Z" fill={`url(#${gid}Nose)`} stroke="#151921" strokeWidth="1.8" />
      </Svg>
    </View>
  );
}

export function HudManeuverPointerView({ styleType = "neon", iconName = "arrow-up-bold", distanceM = null, hasRoute = false, heading = 0, size = 76 }) {
  const [pulse, setPulse] = useState(false);
  const d = typeof distanceM === "number" && Number.isFinite(distanceM) ? Math.max(0, Math.round(distanceM)) : null;
  const urgent = hasRoute && d !== null && d <= 55;
  const warn = hasRoute && d !== null && d > 55 && d <= 160;

  useEffect(() => {
    if (!urgent) { setPulse(false); return; }
    const t = setInterval(() => setPulse((p) => !p), 240);
    return () => clearInterval(t);
  }, [urgent]);

  const distLabel = !hasRoute || d === null ? `${Math.round(heading || 0)}°` : d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${d} m`;
  const isRoad = styleType === "road";
  const accent = urgent ? "#FF3B30" : warn ? "#FFAB00" : isRoad ? "#2979FF" : "#00E676";
  const bg = isRoad ? "#F8FAFC" : "#0B0D10";
  const arrowColor = urgent ? "#FF3B30" : warn ? "#FF6D00" : isRoad ? "#0D47A1" : "#00E676";

  return (
    <View style={{ width: size + 22, height: size + 26, alignItems: "center", justifyContent: "center", transform: [{ scale: urgent && pulse ? 1.08 : 1 }] }}>
      <View style={{ backgroundColor: urgent ? "#FF3B30" : "#151921", borderWidth: 1.5, borderColor: accent, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, marginBottom: 3 }}>
        <Text style={{ color: "#FFFFFF", fontWeight: "900", fontSize: 11 }}>{distLabel}</Text>
      </View>
      <View style={{ width: size * 0.64, height: size * 0.64, borderRadius: isRoad ? size * 0.32 : 14, backgroundColor: bg, borderWidth: 2.5, borderColor: accent, alignItems: "center", justifyContent: "center" }}>
        <MaterialCommunityIcons name={hasRoute ? iconName : "navigation"} size={Math.round(size * 0.38)} color={arrowColor} />
      </View>
    </View>
  );
}

export function MotoRiderPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 4), arriving ? 110 : spd > 3 ? 130 : 350);
    return () => clearInterval(t);
  }, [arriving, spd > 3]);

  if (arriving) {
    return (
      <View style={{ width: 92, height: 92, alignItems: "center", justifyContent: "center" }}>
        <Svg width={88} height={88} viewBox="0 0 80 80">
          <Circle cx="20" cy="20" r="3" fill="#00E676" /><Circle cx="62" cy="18" r="3" fill="#FFD600" /><Circle cx="58" cy="55" r="3" fill="#00E5FF" />
          <Ellipse cx="40" cy="44" rx="8" ry="22" fill="#00E676" stroke="#151921" strokeWidth="2" transform="rotate(-24 40 44)" />
          <Circle cx="45" cy="30" r="8" fill="#151921" stroke="#00E676" strokeWidth="2" />
          <Path d="M40 36 Q24 42 18 52" stroke="#FF1744" strokeWidth="4" strokeLinecap="round" fill="none" />
        </Svg>
      </View>
    );
  }
  const lean = spd > 45 ? -3 : 0;
  const scarf = f % 2 === 0 ? -5 : 5;
  return (
    <View style={{ width: size, height: size + 12, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size + 12} viewBox="0 0 80 90">
        {spd > 3 && <Path d={`M40 44 Q${40 + scarf} 68 ${40 - scarf} 82`} stroke="#FF1744" strokeWidth="4.5" strokeLinecap="round" fill="none" />}
        <Ellipse cx="40" cy="64" rx="4.5" ry="9" fill="#263238" /><Ellipse cx="40" cy="22" rx="4" ry="8" fill="#263238" />
        <Ellipse cx="40" cy="43" rx="9" ry="21" fill="#00E676" stroke="#151921" strokeWidth="2" />
        <Circle cx="40" cy={34 + lean} r="8" fill="#151921" stroke="#FFFFFF" strokeWidth="1.5" />
        <Path d={`M34 ${32 + lean} Q40 ${29 + lean} 46 ${32 + lean}`} stroke="#00E5FF" strokeWidth="2.5" fill="none" />
      </Svg>
    </View>
  );
}

export function RallyDriftPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 4), spd > 3 ? 130 : 320);
    return () => clearInterval(t);
  }, [spd > 3]);

  const drift = spd > 35 ? (f % 2 === 0 ? -7 : 7) : 0;
  return (
    <View style={{ width: size + 14, height: size + 14, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size + 14} height={size + 14} viewBox="0 0 90 90">
        {arriving && <Path d="M18 14 L72 14 L72 24 L18 24 Z" fill="#FFFFFF" stroke="#151921" strokeWidth="2" />}
        {spd > 3 ? (
          <>
            <Circle cx={32 + (f % 2) * 3} cy="72" r={6 + (f % 2) * 2} fill="rgba(255,255,255,0.75)" />
            <Circle cx={58 - (f % 2) * 3} cy="72" r={6 + ((f + 1) % 2) * 2} fill="rgba(255,255,255,0.75)" />
          </>
        ) : (
          <Circle cx="36" cy={70 - f * 2} r={3 + f} fill="rgba(200,200,200,0.5)" />
        )}
        <Polygon points="30,20 60,20 64,66 26,66" fill="#FF3D00" stroke="#151921" strokeWidth="2.2" transform={`rotate(${drift} 45 45)`} />
        <Polygon points="33,28 57,28 55,39 35,39" fill="#29B6F6" transform={`rotate(${drift} 45 45)`} />
        <Polygon points="34,53 56,53 58,61 32,61" fill="#151921" transform={`rotate(${drift} 45 45)`} />
      </Svg>
    </View>
  );
}

export function UfoPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 3), 160);
    return () => clearInterval(t);
  }, []);
  const colors = ["#00E676", "#00E5FF", "#FFD600"];
  return (
    <View style={{ width: size + 16, height: size + 16, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size + 16} height={size + 16} viewBox="0 0 90 90">
        {arriving && <Polygon points="34,50 56,50 72,86 18,86" fill="rgba(0, 229, 255, 0.35)" />}
        {spd > 3 && !arriving && <Ellipse cx="45" cy="64" rx="12" ry={Math.min(20, 8 + spd / 8)} fill="rgba(0, 230, 118, 0.35)" />}
        <Ellipse cx="45" cy="45" rx="30" ry="14" fill="#78909C" stroke="#151921" strokeWidth="2.2" />
        <Ellipse cx="45" cy="39" rx="15" ry="12" fill="#80DEEA" stroke="#151921" strokeWidth="2" />
        <Circle cx="28" cy="46" r="3.5" fill={colors[f % 3]} />
        <Circle cx="45" cy="49" r="3.5" fill={colors[(f + 1) % 3]} />
        <Circle cx="62" cy="46" r="3.5" fill={colors[(f + 2) % 3]} />
      </Svg>
    </View>
  );
}

export function PacRiderPointerView({ speedKmh = 0, arriving = false, size = 66 }) {
  const [open, setOpen] = useState(true);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setOpen((v) => !v), spd > 3 ? 150 : 380);
    return () => clearInterval(t);
  }, [spd > 3]);
  return (
    <View style={{ width: size, height: size + 18, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size + 18} viewBox="0 0 70 88">
        {arriving ? (
          <>
            <Circle cx="30" cy="14" r="5" fill="#FF1744" /><Circle cx="40" cy="16" r="5" fill="#FF1744" />
            <Path d="M30 10 Q35 2 40 12" stroke="#00E676" strokeWidth="2" fill="none" />
          </>
        ) : spd > 3 && (
          <>
            <Circle cx="35" cy="14" r="3" fill="#FFF59D" /><Circle cx="35" cy="5" r="2.5" fill="#FFF59D" />
          </>
        )}
        <Circle cx="35" cy="52" r="22" fill="#FFD600" stroke="#151921" strokeWidth="2.2" />
        {open && <Polygon points="35,52 21,32 49,32" fill="#151921" />}
        <Circle cx="26" cy="48" r="2.8" fill="#151921" />
      </Svg>
    </View>
  );
}
