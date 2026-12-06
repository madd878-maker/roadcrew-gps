import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Stop } from "react-native-svg";

export function CatPointerView({ speedKmh = 0, catching = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = catching ? 110 : spd > 45 ? 120 : spd > 3 ? 210 : 320;
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);

  if (catching) {
    const p = frame % 2 === 0 ? 1 : 0.9;
    return (
      <View style={{ width: 104, height: 104, alignItems: "center", justifyContent: "center" }}>
        <Svg width={100} height={100} viewBox="0 0 100 100">
          <Defs><LinearGradient id="cCat" x1="0" y1="0" x2="0" y2="1"><Stop offset="0%" stopColor="#F5A642" /><Stop offset="100%" stopColor="#9E4208" /></LinearGradient></Defs>
          <Circle cx="50" cy="50" r={44 * p} fill="rgba(255,179,0,0.3)" stroke="#00E676" strokeWidth="3" />
          <Circle cx="50" cy="50" r={31 * p} fill="rgba(255,255,255,0.95)" />
          <Polygon points="27,37 34,16 46,32" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.2" /><Polygon points="30,34 35,20 42,31" fill="#F2A490" />
          <Polygon points="73,37 66,16 54,32" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.2" /><Polygon points="70,34 65,20 58,31" fill="#F2A490" />
          <Ellipse cx="50" cy="48" rx="19" ry="17.5" fill="url(#cCat)" stroke="#5D2906" strokeWidth="1.3" />
          <Path d="M45 32 L47.5 37 L50 33 L52.5 37 L55 32" stroke="#873600" strokeWidth="1.8" fill="none" />
          <Ellipse cx="44.5" cy="53" rx="5.8" ry="4.2" fill="#FFFDF9" /><Ellipse cx="55.5" cy="53" rx="5.8" ry="4.2" fill="#FFFDF9" />
          <Circle cx="42.5" cy="44.5" r="3.5" fill="#6E3B08" /><Circle cx="42.5" cy="44.5" r="2" fill="#14110F" /><Circle cx="41.4" cy="43.3" r="1.1" fill="#FFF" />
          <Circle cx="57.5" cy="44.5" r="3.5" fill="#6E3B08" /><Circle cx="57.5" cy="44.5" r="2" fill="#14110F" /><Circle cx="56.4" cy="43.3" r="1.1" fill="#FFF" />
          <Polygon points="47.5,49.5 52.5,49.5 50,53" fill="#E57373" />
          <Ellipse cx="50" cy="74" rx="13" ry="7.5" fill="#78909C" stroke="#263238" strokeWidth="1.2" />
        </Svg>
      </View>
    );
  }
  if (spd <= 3) {
    const pawUp = frame % 2 === 1;
    const tail = frame === 1 ? -6 : frame === 3 ? 6 : 0;
    return (
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Defs><LinearGradient id="cSit" x1="0" y1="0" x2="1" y2="1"><Stop offset="0%" stopColor="#F5A642" /><Stop offset="100%" stopColor="#9E4208" /></LinearGradient></Defs>
          <Ellipse cx="40" cy="69" rx="18" ry="5" fill="rgba(0,0,0,0.25)" />
          <Path d={`M49 62 Q${67 + tail} 55 ${65 + tail} 38`} stroke="#B8530A" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <Path d={`M${65 + tail} 43 Q${66 + tail} 40 ${65 + tail} 38`} stroke="#FFFDF9" strokeWidth="5" strokeLinecap="round" fill="none" />
          <Ellipse cx="40" cy="52" rx="15" ry="16.5" fill="url(#cSit)" stroke="#5D2906" strokeWidth="1.2" />
          <Ellipse cx="40" cy="53" rx="8.5" ry="11" fill="#FFFDF9" />
          <Polygon points="27,23 31,7 38,19" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.2" /><Polygon points="29,21 31,11 36,18" fill="#F2A490" />
          <Polygon points="53,23 49,7 42,19" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.2" /><Polygon points="51,21 49,11 44,18" fill="#F2A490" />
          <Ellipse cx="40" cy="30" rx="14.5" ry="13" fill="url(#cSit)" stroke="#5D2906" strokeWidth="1.2" />
          <Path d="M36.5 18.5 L38.5 22.5 L40 19.5 L41.5 22.5 L43.5 18.5" stroke="#873600" strokeWidth="1.5" fill="none" />
          <Circle cx="34.5" cy="27.5" r="2.7" fill="#6E3B08" /><Circle cx="34.5" cy="27.5" r="1.5" fill="#14110F" /><Circle cx="33.7" cy="26.7" r="0.8" fill="#FFF" />
          <Circle cx="45.5" cy="27.5" r="2.7" fill="#6E3B08" /><Circle cx="45.5" cy="27.5" r="1.5" fill="#14110F" /><Circle cx="44.7" cy="26.7" r="0.8" fill="#FFF" />
          <Polygon points="38,31 42,31 40,33.6" fill="#E57373" />
          <Ellipse cx="34" cy="65.5" rx="5.5" ry="3.8" fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
          <Ellipse cx="46" cy="65.5" rx="5.5" ry="3.8" fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
          <Ellipse cx={pawUp ? "29.5" : "33.5"} cy={pawUp ? "31.5" : "47"} rx="4.8" ry="3.8" fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
        </Svg>
      </View>
    );
  }
  const fast = spd > 45;
  const step = frame % 2 === 0 ? (fast ? -8 : -4) : (fast ? 8 : 4);
  return (
    <View style={{ width: size, height: size + (fast ? 8 : 0), alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size + (fast ? 8 : 0)} viewBox="0 0 80 86">
        <Defs><LinearGradient id="cRun" x1="0" y1="0" x2="1" y2="0"><Stop offset="0%" stopColor="#F5A642" /><Stop offset="100%" stopColor="#9E4208" /></LinearGradient></Defs>
        <Ellipse cx="40" cy="48" rx="14.5" ry="22" fill="rgba(0,0,0,0.23)" />
        <Path d={`M40 62 Q${40 + step * 1.5} 75 40 83`} stroke="#B8530A" strokeWidth="5.2" strokeLinecap="round" fill="none" />
        <Path d={`M${40 + step * 0.4} 78 L40 83`} stroke="#FFFDF9" strokeWidth="4.6" strokeLinecap="round" fill="none" />
        <Ellipse cx="31" cy={28 + step} rx="4.2" ry={fast ? 8.5 : 6.2} fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
        <Ellipse cx="49" cy={28 - step} rx="4.2" ry={fast ? 8.5 : 6.2} fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
        <Ellipse cx="31" cy={54 - step} rx="4.2" ry={fast ? 8.5 : 6.2} fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
        <Ellipse cx="49" cy={54 + step} rx="4.2" ry={fast ? 8.5 : 6.2} fill="#FFFDF9" stroke="#5D2906" strokeWidth="1.1" />
        <Ellipse cx="40" cy="42" rx={fast ? 12 : 13} ry={fast ? 21 : 17.5} fill="url(#cRun)" stroke="#5D2906" strokeWidth="1.2" />
        <Path d="M32 35 Q40 38.5 48 35 M31.5 43 Q40 46.5 48.5 43 M33 51 Q40 54.5 47 51" stroke="#873600" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        <Polygon points="29,18 32,5 38,14" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.1" />
        <Polygon points="51,18 48,5 42,14" fill="#C85E0C" stroke="#5D2906" strokeWidth="1.1" />
        <Ellipse cx="40" cy={fast ? 20 : 23} rx="12.5" ry="11.5" fill="url(#cRun)" stroke="#5D2906" strokeWidth="1.2" />
        <Circle cx="35.5" cy={fast ? 18 : 21} r="2.4" fill="#6E3B08" /><Circle cx="35.5" cy={fast ? 18 : 21} r="1.4" fill="#14110F" /><Circle cx="34.8" cy={fast ? 17.3 : 20.3} r="0.7" fill="#FFF" />
        <Circle cx="44.5" cy={fast ? 18 : 21} r="2.4" fill="#6E3B08" /><Circle cx="44.5" cy={fast ? 18 : 21} r="1.4" fill="#14110F" /><Circle cx="43.8" cy={fast ? 17.3 : 20.3} r="0.7" fill="#FFF" />
        <Polygon points={`38,${fast ? 21 : 24} 42,${fast ? 21 : 24} 40,${fast ? 23.5 : 26.5}`} fill="#E57373" />
      </Svg>
    </View>
  );
}

export function MouseDestinationView({ size = 48 }) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((v) => (v + 1) % 2), 350); return () => clearInterval(t); }, []);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs><LinearGradient id="mFur" x1="0" y1="0" x2="1" y2="1"><Stop offset="0%" stopColor="#CFD8DC" /><Stop offset="100%" stopColor="#546E7A" /></LinearGradient></Defs>
        <Ellipse cx="32" cy="51" rx="14" ry="4" fill="rgba(0,0,0,0.25)" />
        <Path d={tick === 0 ? "M32 48 Q48 54 44 60" : "M32 48 Q16 54 20 60"} stroke="#E57373" strokeWidth="3" fill="none" strokeLinecap="round" />
        <Ellipse cx="32" cy="36" rx="12" ry="14.5" fill="url(#mFur)" stroke="#263238" strokeWidth="1.3" />
        <Circle cx="22" cy="21" r={tick === 0 ? 7 : 6.4} fill="#90A4AE" stroke="#263238" strokeWidth="1.3" /><Circle cx="22" cy="21" r="4" fill="#F48FB1" />
        <Circle cx="42" cy="21" r={tick === 1 ? 7 : 6.4} fill="#90A4AE" stroke="#263238" strokeWidth="1.3" /><Circle cx="42" cy="21" r="4" fill="#F48FB1" />
        <Circle cx="27.5" cy="28.5" r="2.1" fill="#14110F" /><Circle cx="26.8" cy="27.8" r="0.8" fill="#FFF" />
        <Circle cx="36.5" cy="28.5" r="2.1" fill="#14110F" /><Circle cx="35.8" cy="27.8" r="0.8" fill="#FFF" />
        <Path d="M17 23 L26 24 M47 23 L38 24" stroke="#ECEFF1" strokeWidth="1" strokeLinecap="round" />
        <Circle cx="32" cy="20.5" r="2.8" fill="#D32F2F" /><Circle cx="31.1" cy="19.7" r="0.9" fill="#FFF" />
      </Svg>
    </View>
  );
}

export function DogPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const [stopTicks, setStopTicks] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = arriving ? 95 : spd > 45 ? 120 : spd > 3 ? 210 : 320;

  useEffect(() => {
    const t = setInterval(() => {
      setFrame((f) => (f + 1) % 8);
      setStopTicks((s) => (spd <= 3 ? Math.min(20, s + 1) : 0));
    }, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, spd <= 3]);

  if (arriving) {
    const spin = frame < 6 ? frame * 60 : 0;
    const done = frame >= 6;
    return (
      <View style={{ width: 96, height: 96, alignItems: "center", justifyContent: "center" }}>
        <Svg width={92} height={92} viewBox="0 0 90 90">
          {done && (
            <>
              <Ellipse cx="62" cy="68" rx="9" ry="4" fill="#5D4037" />
              <Ellipse cx="62" cy="63" rx="6.5" ry="3.5" fill="#6D4C41" />
              <Circle cx="62" cy="59" r="3.5" fill="#795548" />
            </>
          )}
          <Ellipse cx="42" cy="48" rx="13" ry="17" fill="#8D6E63" transform={`rotate(${spin} 42 48)`} />
          <Circle cx="42" cy="28" r="12" fill="#A1887F" transform={`rotate(${spin} 42 48)`} />
          <Ellipse cx="29" cy="31" rx="4.5" ry="9" fill="#5D4037" transform={`rotate(${spin} 42 48)`} />
          <Ellipse cx="55" cy="31" rx="4.5" ry="9" fill="#5D4037" transform={`rotate(${spin} 42 48)`} />
          <Circle cx="38" cy="26" r="2" fill="#151921" transform={`rotate(${spin} 42 48)`} />
          <Circle cx="46" cy="26" r="2" fill="#151921" transform={`rotate(${spin} 42 48)`} />
        </Svg>
      </View>
    );
  }

  // Aturat (<= 3 km/h): primers 7 ticks aixeca la pota al costat d'un arbret, despres s'asseu
  if (spd <= 3) {
    const peeing = stopTicks < 8;
    const tail = frame % 2 === 0 ? -6 : 6;
    return (
      <View style={{ width: size + 16, height: size, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size + 16} height={size} viewBox="0 0 96 80">
          {peeing && (
            <>
              <Ellipse cx="78" cy="58" rx="4" ry="14" fill="#6D4C41" />
              <Circle cx="78" cy="38" r="13" fill="#2E7D32" />
              <Circle cx="73" cy="34" r="9" fill="#43A047" />
              <Path d="M52 54 Q63 50 71 62" stroke="#29B6F6" strokeWidth="2.5" strokeDasharray="3,2" fill="none" />
            </>
          )}
          <Path d={`M38 62 Q${22 + tail} 55 ${24 + tail} 40`} stroke="#5D4037" strokeWidth="5" strokeLinecap="round" fill="none" />
          <Ellipse cx="44" cy="51" rx="14" ry="16" fill="#8D6E63" />
          <Path d="M33 38 Q44 42 55 38" stroke="#00E676" strokeWidth="3.5" fill="none" />
          <Circle cx="44" cy="29" r="12.5" fill="#A1887F" />
          <Ellipse cx="31" cy="32" rx="4.5" ry="9.5" fill="#5D4037" />
          <Ellipse cx="57" cy="32" rx="4.5" ry="9.5" fill="#5D4037" />
          <Circle cx="40" cy="27" r="2.2" fill="#151921" /><Circle cx="48" cy="27" r="2.2" fill="#151921" />
          <Circle cx="44" cy="32" r="3" fill="#263238" />
          <Ellipse cx="38" cy="65" rx="5" ry="3.5" fill="#D7CCC8" />
          <Ellipse cx={peeing ? "56" : "50"} cy={peeing ? "55" : "65"} rx="5.5" ry="3.5" fill="#D7CCC8" />
        </Svg>
      </View>
    );
  }

  const fast = spd > 45;
  const step = frame % 2 === 0 ? (fast ? -8 : -4) : (fast ? 8 : 4);
  return (
    <View style={{ width: size, height: size + (fast ? 8 : 0), alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size + (fast ? 8 : 0)} viewBox="0 0 80 86">
        <Path d={`M40 62 Q${40 + step * 1.6} 74 40 81`} stroke="#5D4037" strokeWidth="5" strokeLinecap="round" fill="none" />
        <Ellipse cx="31" cy={28 + step} rx="4.5" ry={fast ? 8 : 6} fill="#D7CCC8" /><Ellipse cx="49" cy={28 - step} rx="4.5" ry={fast ? 8 : 6} fill="#D7CCC8" />
        <Ellipse cx="31" cy={54 - step} rx="4.5" ry={fast ? 8 : 6} fill="#D7CCC8" /><Ellipse cx="49" cy={54 + step} rx="4.5" ry={fast ? 8 : 6} fill="#D7CCC8" />
        <Ellipse cx="40" cy="43" rx={fast ? 12 : 13} ry={fast ? 21 : 17} fill="#8D6E63" />
        <Path d="M30 29 Q40 33 50 29" stroke="#00E676" strokeWidth="3.5" fill="none" />
        <Circle cx="40" cy={fast ? 20 : 23} r="12" fill="#A1887F" />
        <Ellipse cx="27" cy={fast ? 24 : 25} rx="4" ry="8.5" fill="#5D4037" /><Ellipse cx="53" cy={fast ? 24 : 25} rx="4" ry="8.5" fill="#5D4037" />
        <Circle cx="36" cy={fast ? 18 : 21} r="2" fill="#151921" /><Circle cx="44" cy={fast ? 18 : 21} r="2" fill="#151921" />
        <Circle cx="40" cy={fast ? 14 : 17} r="2.8" fill="#263238" />
      </Svg>
    </View>
  );
}

export function ParkDestinationView({ size = 48 }) {
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Ellipse cx="32" cy="54" rx="18" ry="6" fill="rgba(0, 230, 118, 0.35)" />
        <Ellipse cx="32" cy="44" rx="4.5" ry="12" fill="#6D4C41" />
        <Circle cx="32" cy="24" r="15" fill="#2E7D32" />
        <Circle cx="25" cy="21" r="10" fill="#43A047" />
        <Circle cx="39" cy="23" r="9" fill="#66BB6A" />
      </Svg>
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
