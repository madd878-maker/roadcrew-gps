import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Stop } from "react-native-svg";

const CAT_SIT_IMG = require("./assets/pointers/cat_sit.png");
const CAT_WALK_IMG = require("./assets/pointers/cat_walk.png");
const CAT_WASH_IMG = require("./assets/pointers/cat_wash.png");
const CAT_RUN_IMG = require("./assets/pointers/cat_run.png");
const MOUSE_IMG = require("./assets/pointers/mouse.png");
const DOG_SIT_IMG = require("./assets/pointers/dog_sit.png");
const DOG_RUN_IMG = require("./assets/pointers/dog_run.png");
const PARK_IMG = require("./assets/pointers/park.png");
const ROCKET_3D_IMG = require("./assets/pointers/rocket_3d.png");
const ROCKET_3D_DARK_IMG = require("./assets/pointers/rocket_3d_dark.png");
const ROCKET_FLAME_IMG = require("./assets/pointers/rocket_flame.png");

export function CatPointerView({ speedKmh = 0, catching = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const [idleSec, setIdleSec] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = catching ? 130 : spd > 50 ? 135 : spd > 3 ? 230 : 320;
  useEffect(() => { const t = setInterval(() => setFrame((f) => (f + 1) % 4), intervalMs); return () => clearInterval(t); }, [intervalMs]);
  useEffect(() => {
    if (spd > 3 || catching) { setIdleSec(0); return; }
    const t = setInterval(() => setIdleSec((sec) => (sec + 1) % 34), 1000);
    return () => clearInterval(t);
  }, [spd > 3, catching]);

  if (catching) {
    const p = frame % 2 === 0 ? 1.07 : 0.94;
    return (
      <View style={{ width: 102, height: 102, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", width: 88, height: 88, borderRadius: 44, backgroundColor: "rgba(255,179,0,0.32)", borderWidth: 2.5, borderColor: "#00E676", transform: [{ scale: p }] }} />
        <Image source={MOUSE_IMG} style={{ position: "absolute", bottom: 10, width: 26, height: 26, resizeMode: "contain", opacity: 0.9 }} />
        <Image source={CAT_RUN_IMG} style={{ width: 80, height: 80, resizeMode: "contain", transform: [{ translateY: frame % 2 === 0 ? -8 : 2 }, { scale: p }] }} />
      </View>
    );
  }
  const washing = spd <= 3 && idleSec >= 30;
  const img = spd > 50 ? CAT_RUN_IMG : spd > 3 ? CAT_WALK_IMG : washing && frame % 2 === 0 ? CAT_WASH_IMG : CAT_SIT_IMG;
  const dy = spd > 50 ? (frame % 2 === 0 ? -4 : 2) : spd > 3 ? (frame % 2 === 0 ? -2 : 1) : washing ? (frame % 2 === 0 ? -2 : 0) : 0;
  const rot = spd > 50 ? (frame % 2 === 0 ? "-6deg" : "6deg") : spd > 3 ? (frame % 2 === 0 ? "-3deg" : "3deg") : washing ? (frame % 2 === 0 ? "-4deg" : "2deg") : "0deg";
  return (
    <View style={{ width: size + 20, height: size + 20, alignItems: "center", justifyContent: "center" }}>
      <Image source={img} style={{ width: size + 18, height: size + 18, resizeMode: "contain", transform: [{ translateY: dy }, { rotate: rot }] }} />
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
  const sz = size + 28;
  return (
    <View style={{ width: sz + 4, height: sz + 4, alignItems: "center", justifyContent: "center" }}>
      <Image source={PARK_IMG} style={{ width: sz, height: sz, resizeMode: "contain" }} />
    </View>
  );
}

export function ComicMissileView({ speedKmh = 0, exploding = false, dark = false, size = 68 }) {
  const [tick, setTick] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => { const t = setInterval(() => setTick((v) => (v + 1) % 2), exploding ? 90 : 110); return () => clearInterval(t); }, [exploding]);

  if (exploding) {
    const sc = tick === 0 ? 1.04 : 0.94;
    return (
      <View style={{ width: 132, height: 132, alignItems: "center", justifyContent: "center", transform: [{ scale: sc }] }}>
        <Svg width={128} height={128} viewBox="0 0 120 120">
          <Defs>
            <LinearGradient id="boomFire" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="#FFF59D" /><Stop offset="45%" stopColor="#FF9100" /><Stop offset="100%" stopColor="#D50000" /></LinearGradient>
            <LinearGradient id="boomSmoke" x1="0" y1="0" x2="1" y2="1"><Stop offset="0%" stopColor="#78909C" /><Stop offset="100%" stopColor="#263238" /></LinearGradient>
          </Defs>
          <Circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,145,0,0.45)" strokeWidth="3" />
          <Circle cx="30" cy="34" r="16" fill="url(#boomSmoke)" opacity="0.88" /><Circle cx="90" cy="36" r="15" fill="url(#boomSmoke)" opacity="0.88" />
          <Circle cx="28" cy="84" r="17" fill="url(#boomSmoke)" opacity="0.9" /><Circle cx="92" cy="82" r="16" fill="url(#boomSmoke)" opacity="0.9" />
          <Circle cx="60" cy="24" r="15" fill="url(#boomSmoke)" opacity="0.85" /><Circle cx="60" cy="96" r="15" fill="url(#boomSmoke)" opacity="0.85" />
          <Circle cx="60" cy="60" r="36" fill="url(#boomFire)" />
          <Circle cx="46" cy="48" r="19" fill="#FFAB00" opacity="0.9" /><Circle cx="74" cy="52" r="18" fill="#FF6D00" opacity="0.9" />
          <Circle cx="60" cy="60" r="21" fill="#FFFDE7" />
          <Circle cx="18" cy="60" r="2.8" fill="#FFD600" /><Circle cx="102" cy="58" r="2.8" fill="#FFD600" />
          <Circle cx="42" cy="14" r="2.5" fill="#FF9100" /><Circle cx="80" cy="105" r="2.5" fill="#FF9100" />
        </Svg>
      </View>
    );
  }
  const ratio = spd > 2 ? Math.min(1, Math.max(0.22, spd / 120)) : 0;
  const flameH = ratio > 0 ? Math.round(22 + ratio * 34 + (tick === 0 ? 5 : -2)) : 0;
  return (
    <View style={{ width: size + 16, height: size + 46, alignItems: "center", justifyContent: "flex-start" }}>
      {flameH > 0 && (
        <Image source={ROCKET_FLAME_IMG} style={{ position: "absolute", top: size + 2, width: Math.round(size * 0.42), height: flameH, resizeMode: "contain", transform: [{ scaleX: tick === 0 ? 1.06 : 0.94 }] }} />
      )}
      <Image source={dark ? ROCKET_3D_DARK_IMG : ROCKET_3D_IMG} style={{ width: size + 14, height: size + 14, resizeMode: "contain" }} />
    </View>
  );
}

export function CrosshairDestinationView({ size = 44 }) {
  const [pulse, setPulse] = useState(false);
  useEffect(() => { const t = setInterval(() => setPulse((v) => !v), 320); return () => clearInterval(t); }, []);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", transform: [{ scale: pulse ? 1.08 : 0.96 }] }}>
      <Svg width={size} height={size} viewBox="0 0 60 60">
        <Circle cx="30" cy="30" r="21" fill="rgba(255,23,68,0.16)" stroke="#FF1744" strokeWidth="3" />
        <Circle cx="30" cy="30" r="11" fill="none" stroke="#FF1744" strokeWidth="2" />
        <Path d="M30 3 L30 15 M30 45 L30 57 M3 30 L15 30 M45 30 L57 30" stroke="#FF1744" strokeWidth="3" strokeLinecap="round" />
        <Circle cx="30" cy="30" r="3.5" fill="#FF1744" />
      </Svg>
    </View>
  );
}

function getHudArrowAngle(iconName) {
  const n = String(iconName || "").toLowerCase();
  if (n.includes("u-turn")) return 180;
  if (n.includes("top-left") || n.includes("slight-left")) return -45;
  if (n.includes("top-right") || n.includes("slight-right")) return 45;
  if (n.includes("bottom-left") || n.includes("sharp-left")) return -135;
  if (n.includes("bottom-right") || n.includes("sharp-right")) return 135;
  if (n.includes("left")) return -90;
  if (n.includes("right")) return 90;
  return 0;
}

export function HudManeuverPointerView({ styleType = "neon", iconName = "arrow-up-bold", distanceM = null, hasRoute = false, heading = 0, size = 76 }) {
  const [pulse, setPulse] = useState(false);
  const d = typeof distanceM === "number" && Number.isFinite(distanceM) ? Math.max(0, Math.round(distanceM)) : null;
  const urgent = hasRoute && d !== null && d <= 55;
  const near = hasRoute && d !== null && d > 55 && d <= 105;
  const warn = hasRoute && d !== null && d > 105 && d <= 180;
  const signBg = urgent ? "#EF4444" : near ? "#FB923C" : warn ? "#FACC15" : "#FFFFFF";
  const signText = urgent ? "#FFFFFF" : "#0F172A";
  const signBorder = urgent ? "#7F1D1D" : near ? "#9A3412" : warn ? "#854D0E" : "#0F172A";

  useEffect(() => {
    if (!urgent) { setPulse(false); return; }
    const t = setInterval(() => setPulse((p) => !p), 240);
    return () => clearInterval(t);
  }, [urgent]);

  const iconLow = String(iconName || "").toLowerCase();
  const turnCallout = iconLow.includes("roundabout") ? "ROTONDA!" : iconLow.includes("u-turn") ? "CANVI SENTIT!" : iconLow.includes("ramp") || iconLow.includes("fork") ? "DESVIAMENT!" : "GIRA ARA!";
  const distLabel = urgent ? turnCallout : !hasRoute || d === null ? `${Math.round(heading || 0)}°` : d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${d} m`;
  const isBlue = styleType === "road";
  const angle = hasRoute ? getHudArrowAngle(iconName) : 0;

  // Paleta 3D esmaltada (Vermell rubí intens vs Blau cobalt elèctric)
  const cTop = isBlue ? "#60A5FA" : "#FF6B6B";
  const cMid = isBlue ? "#1D4ED8" : "#DC2626";
  const cDark = isBlue ? "#0F296E" : "#7F1D1D";
  const cSide = isBlue ? "#091845" : "#450A0A";
  const cRim = isBlue ? "#93C5FD" : "#FCA5A5";
  const badgeBorder = urgent ? "#FF3B30" : warn ? "#FFAB00" : isBlue ? "#3B82F6" : "#EF4444";
  const arrowBox = Math.round(size * 0.78);

  return (
    <View style={{ width: size + 24, height: size + 30, alignItems: "center", justifyContent: "center", transform: [{ scale: urgent && pulse ? 1.1 : 1 }] }}>
      <View style={{ backgroundColor: signBg, borderWidth: 1.8, borderColor: signBorder, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 1.5, marginBottom: 3, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 3, elevation: 4 }}>
        <Text style={{ color: signText, fontWeight: "900", fontSize: 11, letterSpacing: 0.2 }}>{distLabel}</Text>
      </View>
      <View style={{ width: arrowBox, height: arrowBox, alignItems: "center", justifyContent: "center", transform: [{ rotate: `${angle}deg` }] }}>
        <Svg width={arrowBox} height={arrowBox} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={isBlue ? "gFaceBlue" : "gFaceRed"} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cTop} />
              <Stop offset="0.45" stopColor={cMid} />
              <Stop offset="1" stopColor={cDark} />
            </LinearGradient>
            <LinearGradient id={isBlue ? "gBevelBlue" : "gBevelRed"} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
              <Stop offset="0.4" stopColor={cRim} stopOpacity="0.95" />
              <Stop offset="1" stopColor={cDark} stopOpacity="1" />
            </LinearGradient>
            <LinearGradient id={isBlue ? "gSideBlue" : "gSideRed"} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cDark} />
              <Stop offset="1" stopColor={cSide} />
            </LinearGradient>
          </Defs>
          {/* Ombra projectada suau */}
          <Ellipse cx="53" cy="91" rx="22" ry="6" fill="#000000" opacity="0.38" />
          {/* Bloc d'extrusió 3D (profunditat lateral i inferior) */}
          <Path
            d="M54 11 L87 48 L70 48 L70 89 L38 89 L38 48 L21 48 Z"
            fill={`url(#${isBlue ? "gSideBlue" : "gSideRed"})`}
            stroke={cSide}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Bisell exterior metàl·lic brillant */}
          <Path
            d="M48 7 L82 44 L64 44 L64 84 L32 84 L32 44 L14 44 Z"
            fill={`url(#${isBlue ? "gBevelBlue" : "gBevelRed"})`}
            stroke={cDark}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Cara frontal esmaltada enfonsada (estil bloc 3D emmarcat) */}
          <Path
            d="M48 14 L73 41 L58 41 L58 79 L38 79 L38 41 L23 41 Z"
            fill={`url(#${isBlue ? "gFaceBlue" : "gFaceRed"})`}
            stroke={cDark}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Reflex especular superior tipus esmaltat */}
          <Path
            d="M48 16 L67 37 L55 37 L55 52 L41 44 L41 37 L29 37 Z"
            fill="#FFFFFF"
            opacity="0.24"
          />
        </Svg>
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
