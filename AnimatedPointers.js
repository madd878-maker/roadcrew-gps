import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Ellipse, Path, Polygon } from "react-native-svg";

export function CatPointerView({ speedKmh = 0, catching = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = catching ? 110 : spd > 45 ? 120 : spd > 3 ? 210 : 320;
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);

  if (catching) {
    const p = frame % 2 === 0 ? 1 : 0.88;
    return (
      <View style={{ width: 104, height: 104, alignItems: "center", justifyContent: "center" }}>
        <Svg width={100} height={100} viewBox="0 0 100 100">
          <Circle cx="50" cy="50" r={44 * p} fill="rgba(255,179,0,0.35)" stroke="#00E676" strokeWidth="3" />
          <Circle cx="50" cy="50" r={30 * p} fill="rgba(255,255,255,0.9)" />
          <Polygon points="28,36 35,18 45,32" fill="#FF8F00" /><Polygon points="72,36 65,18 55,32" fill="#FF8F00" />
          <Circle cx="50" cy="48" r="18" fill="#FFA000" />
          <Circle cx="44" cy="45" r="3" fill="#151921" /><Circle cx="56" cy="45" r="3" fill="#151921" />
          <Polygon points="47,51 53,51 50,55" fill="#FF5252" />
          <Ellipse cx="50" cy="72" rx="12" ry="8" fill="#90A4AE" />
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
          <Path d={`M48 62 Q${66 + tail} 56 ${64 + tail} 40`} stroke="#E65100" strokeWidth="5" strokeLinecap="round" fill="none" />
          <Ellipse cx="40" cy="52" rx="14" ry="16" fill="#FF9800" /><Circle cx="40" cy="30" r="13" fill="#FFA726" />
          <Polygon points="28,22 30,9 38,19" fill="#FF8F00" /><Polygon points="52,22 50,9 42,19" fill="#FF8F00" />
          <Circle cx="35" cy="28" r="2.2" fill="#151921" /><Circle cx="45" cy="28" r="2.2" fill="#151921" />
          <Polygon points="38,32 42,32 40,35" fill="#FF5252" />
          <Ellipse cx="34" cy="65" rx="5" ry="3.5" fill="#FFE0B2" /><Ellipse cx="46" cy="65" rx="5" ry="3.5" fill="#FFE0B2" />
          <Ellipse cx={pawUp ? "31" : "33"} cy={pawUp ? "31" : "45"} rx="5" ry="4" fill="#FFE0B2" />
        </Svg>
      </View>
    );
  }
  const fast = spd > 45;
  const step = frame % 2 === 0 ? (fast ? -8 : -4) : (fast ? 8 : 4);
  return (
    <View style={{ width: size, height: size + (fast ? 8 : 0), alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size + (fast ? 8 : 0)} viewBox="0 0 80 86">
        <Path d={`M40 62 Q${40 + step * 1.5} 75 40 82`} stroke="#E65100" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <Ellipse cx="32" cy={28 + step} rx="4" ry={fast ? 8 : 6} fill="#FFE0B2" /><Ellipse cx="48" cy={28 - step} rx="4" ry={fast ? 8 : 6} fill="#FFE0B2" />
        <Ellipse cx="32" cy={54 - step} rx="4" ry={fast ? 8 : 6} fill="#FFE0B2" /><Ellipse cx="48" cy={54 + step} rx="4" ry={fast ? 8 : 6} fill="#FFE0B2" />
        <Ellipse cx="40" cy="42" rx={fast ? 11 : 12} ry={fast ? 21 : 17} fill="#FF9800" />
        <Circle cx="40" cy={fast ? 20 : 23} r="11.5" fill="#FFA726" />
        <Polygon points="30,17 31,6 38,14" fill="#FF8F00" /><Polygon points="50,17 49,6 42,14" fill="#FF8F00" />
        <Circle cx="36" cy={fast ? 18 : 21} r="2" fill="#151921" /><Circle cx="44" cy={fast ? 18 : 21} r="2" fill="#151921" />
      </Svg>
    </View>
  );
}

export function MouseDestinationView({ size = 48 }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => (v + 1) % 2), 350);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d={tick === 0 ? "M32 48 Q46 54 44 60" : "M32 48 Q18 54 20 60"} stroke="#F48FB1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <Ellipse cx="32" cy="36" rx="11" ry="14" fill="#90A4AE" stroke="#263238" strokeWidth="1.5" />
        <Circle cx="23" cy="22" r={tick === 0 ? 6.5 : 6} fill="#B0BEC5" stroke="#263238" strokeWidth="1.5" />
        <Circle cx="41" cy="22" r={tick === 1 ? 6.5 : 6} fill="#B0BEC5" stroke="#263238" strokeWidth="1.5" />
        <Circle cx="28" cy="29" r="1.8" fill="#151921" /><Circle cx="36" cy="29" r="1.8" fill="#151921" />
        <Circle cx="32" cy="21" r="2.5" fill="#FF5252" />
      </Svg>
    </View>
  );
}
