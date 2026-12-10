import React, { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Stop, RadialGradient } from "react-native-svg";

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
const NUKE_3D_IMG = require("./assets/pointers/nuke_3d.png");

export function CatPointerView({ speedKmh = 0, catching = false, size = 68 }) {
  const [frame, setFrame] = useState(0);
  const [idleSec, setIdleSec] = useState(0);
  const spd = Number(speedKmh) || 0;
  const intervalMs = catching ? 85 : spd > 40 ? 75 : spd > 3 ? 105 : 280;

  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 8), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);

  useEffect(() => {
    if (spd > 3 || catching) {
      setIdleSec(0);
      return;
    }
    const t = setInterval(() => setIdleSec((sec) => (sec + 1) % 40), 1000);
    return () => clearInterval(t);
  }, [spd > 3, catching]);

  if (catching) {
    const jumpY = [-14, -4, 3, -6][frame];
    const squashX = [0.94, 1.04, 1.12, 0.98][frame];
    const squashY = [1.08, 0.96, 0.88, 1.03][frame];
    const mouseX = [-8, 8, 0, -4][frame];
    const ringScale = [0.85, 1.05, 1.18, 0.95][frame];

    return (
      <View style={{ width: 108, height: 108, alignItems: "center", justifyContent: "center" }}>
        <View
          style={{
            position: "absolute",
            width: 90,
            height: 90,
            borderRadius: 45,
            backgroundColor: "rgba(255, 193, 7, 0.28)",
            borderWidth: 2.5,
            borderColor: "#00E676",
            transform: [{ scale: ringScale }],
          }}
        />
        {frame >= 2 && (
          <Text style={{ position: "absolute", top: 4, fontSize: 12, fontWeight: "900", color: "#FFD600", textShadowColor: "#000", textShadowRadius: 3 }}>
            ✨ ¡NYAM! ✨
          </Text>
        )}
        <Image
          source={MOUSE_IMG}
          style={{
            position: "absolute",
            bottom: 10,
            width: 26,
            height: 26,
            resizeMode: "contain",
            opacity: frame === 2 ? 0.55 : 0.95,
            transform: [{ translateX: mouseX }, { rotate: frame % 2 === 0 ? "-12deg" : "12deg" }],
          }}
        />
        <Image
          source={CAT_RUN_IMG}
          style={{
            width: 82,
            height: 82,
            resizeMode: "contain",
            transform: [{ translateY: jumpY }, { scaleX: squashX }, { scaleY: squashY }],
          }}
        />
      </View>
    );
  }

  const washing = spd <= 3 && idleSec >= 25;
  const sleeping = spd <= 3 && !washing;

  const img =
    spd > 50
      ? CAT_RUN_IMG
      : spd > 3
      ? CAT_WALK_IMG
      : washing && frame % 2 === 0
      ? CAT_WASH_IMG
      : CAT_SIT_IMG;

  const f8 = frame % 8;
  const dy = spd > 40 ? [-9, -5, 1, 5, 2, -4, -8, -3][f8] : spd > 3 ? [-5, -2, 1, 3, 1, -2, -4, -1][f8] : washing ? [-2, 0, -1, 1, -2, 0, -1, 0][f8] : [0, -1, -1, 0, 1, 1, 0, 0][f8];
  const dx = spd > 40 ? [-3, -2, 1, 3, 2, 0, -2, -1][f8] : spd > 3 ? [-2, -1, 1, 2, 1, 0, -1, 0][f8] : 0;
  const rot = spd > 40 ? ["-9deg", "-4deg", "3deg", "9deg", "4deg", "-3deg", "-8deg", "-2deg"][f8] : spd > 3 ? ["-5deg", "-2deg", "2deg", "5deg", "2deg", "-2deg", "-4deg", "0deg"][f8] : washing ? ["-5deg", "2deg", "-4deg", "1deg", "-5deg", "2deg", "-3deg", "0deg"][f8] : "0deg";
  const scaleX = spd > 3 ? [0.90, 0.95, 1.05, 1.11, 1.04, 0.95, 0.91, 0.98][f8] : [1, 1.02, 1.03, 1.02, 1, 0.99, 0.98, 0.99][f8];
  const scaleY = spd > 3 ? [1.12, 1.06, 0.94, 0.88, 0.95, 1.05, 1.10, 1.02][f8] : [1, 0.98, 0.97, 0.98, 1, 1.01, 1.02, 1.01][f8];
  const shadowW = spd > 3 ? (dy < 0 ? size * 0.45 : size * 0.62) : size * 0.58;

  return (
    <View style={{ width: size + 24, height: size + 26, alignItems: "center", justifyContent: "center" }}>
      {/* Ombra dinàmica a terra */}
      <View
        style={{
          position: "absolute",
          bottom: 8,
          width: shadowW,
          height: 10,
          borderRadius: 8,
          backgroundColor: "rgba(0, 0, 0, 0.28)",
        }}
      />

      {/* Zzz flotant quan dorm aturat */}
      {sleeping && (
        <Text
          style={{
            position: "absolute",
            top: 4 + (frame % 2) * -3,
            right: 12,
            fontSize: 11 + (frame % 2) * 2,
            fontWeight: "800",
            color: "#80DEEA",
            opacity: [0.45, 0.85, 1, 0.6][frame],
            textShadowColor: "#151921",
            textShadowRadius: 2,
          }}
        >
          zZ
        </Text>
      )}

      {/* Estel·les de neteja quan es renta */}
      {washing && frame % 2 === 0 && (
        <Text style={{ position: "absolute", top: 6, left: 12, fontSize: 12 }}>✨</Text>
      )}

      {/* Línies de velocitat quan corre ràpid */}
      {spd > 50 && (
        <Svg width={size + 24} height={size + 26} viewBox="0 0 90 90" style={{ position: "absolute" }}>
          <Path
            d={frame % 2 === 0 ? "M22 72 L18 84 M68 72 L72 84" : "M26 75 L23 86 M64 75 L67 86"}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </Svg>
      )}

      <Image
        source={img}
        style={{
          width: size + 18,
          height: size + 18,
          resizeMode: "contain",
          transform: [{ translateX: dx }, { translateY: dy }, { rotate: rot }, { scaleX }, { scaleY }],
        }}
      />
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
  const intervalMs = arriving ? 85 : spd > 40 ? 75 : spd > 3 ? 105 : 260;

  useEffect(() => {
    const t = setInterval(() => {
      setFrame((f) => (f + 1) % 16);
      setStopTicks((st) => (spd <= 3 ? Math.min(30, st + 1) : 0));
    }, intervalMs);
    return () => clearInterval(t);
  }, [intervalMs, spd <= 3]);

  if (arriving) {
    // 3 voltes completes (3 * 360 = 1080 graus) en els primers 12 frames, després s'atura i deixa la regaleta
    const spinning = frame < 12;
    const spin = spinning ? `${frame * 90}deg` : "0deg";
    const squatY = frame === 12 ? 4 : frame === 13 ? 2 : 0;

    return (
      <View style={{ width: 104, height: 104, alignItems: "center", justifyContent: "center" }}>
        <View
          style={{
            position: "absolute",
            width: 86,
            height: 86,
            borderRadius: 43,
            backgroundColor: "rgba(139, 195, 74, 0.22)",
            borderWidth: 2,
            borderColor: "#8BC34A",
            transform: [{ scale: spinning ? 0.94 : 1.05 }],
          }}
        />
        {!spinning && (
          <View style={{ position: "absolute", right: 12, bottom: 12, alignItems: "center" }}>
            <Text style={{ fontSize: 10, opacity: frame % 2 === 0 ? 0.9 : 0.4 }}>♨️</Text>
            <Text style={{ fontSize: 20, marginTop: -4 }}>💩</Text>
          </View>
        )}
        <Image
          source={DOG_SIT_IMG}
          style={{
            width: 76,
            height: 76,
            resizeMode: "contain",
            transform: [{ translateY: squatY }, { rotate: spin }],
          }}
        />
      </View>
    );
  }

  if (spd <= 3) {
    const peeing = stopTicks < 10;
    const streamPulse = frame % 2 === 0;

    return (
      <View style={{ width: size + 32, height: size + 22, alignItems: "center", justifyContent: "center" }}>
        {peeing && (
          <>
            <Image
              source={PARK_IMG}
              style={{ position: "absolute", right: 2, bottom: 10, width: 38, height: 38, resizeMode: "contain" }}
            />
            <Svg width={size + 32} height={size + 22} viewBox="0 0 100 90" style={{ position: "absolute" }}>
              <Path
                d={streamPulse ? "M 54 58 Q 68 54 78 72" : "M 54 58 Q 66 57 76 73"}
                stroke="#FFD600"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              <Ellipse
                cx="78"
                cy="74"
                rx={streamPulse ? 8 : 6}
                ry="3"
                fill="rgba(255, 214, 0, 0.55)"
              />
            </Svg>
          </>
        )}
        <Image
          source={DOG_SIT_IMG}
          style={{
            width: size + 14,
            height: size + 14,
            resizeMode: "contain",
            transform: [
              { translateX: peeing ? -6 : 0 },
              { rotate: peeing ? "-14deg" : frame % 2 === 0 ? "-2.5deg" : "2.5deg" },
            ],
          }}
        />
      </View>
    );
  }

  const step = frame % 8;
  const dy = spd > 40 ? [-9, -4, 2, 5, 1, -5, -8, -2][step] : [-6, -2, 1, 4, 1, -3, -5, -1][step];
  const dx = [-3, -1, 2, 3, 1, -2, -3, 0][step];
  const rot = spd > 40 ? ["-8deg", "-3deg", "4deg", "8deg", "3deg", "-4deg", "-7deg", "-1deg"][step] : ["-5deg", "-2deg", "2deg", "5deg", "2deg", "-2deg", "-4deg", "0deg"][step];
  const sx = [0.91, 0.96, 1.05, 1.10, 1.03, 0.95, 0.92, 0.98][step];
  const sy = [1.11, 1.05, 0.94, 0.89, 0.96, 1.06, 1.10, 1.02][step];
  const dustR1 = [5, 8, 11, 6, 4, 7, 10, 5][step];
  const dustOp = [0.75, 0.55, 0.30, 0.15, 0.65, 0.45, 0.25, 0.12][step];

  return (
    <View style={{ width: size + 28, height: size + 28, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size + 28} height={size + 28} viewBox="0 0 90 90" style={{ position: "absolute" }}>
        <Ellipse cx="45" cy="77" rx={dy < 0 ? 14 : 22} ry="4.5" fill="rgba(0,0,0,0.28)" />
        <Circle cx={32 - dx} cy={74 + (step % 3) * 2} r={dustR1} fill={`rgba(235, 225, 205, ${dustOp})`} />
        <Circle cx={56 - dx} cy={76 + ((step + 1) % 3) * 2} r={dustR1 * 0.85} fill={`rgba(235, 225, 205, ${dustOp})`} />
      </Svg>
      <Image
        source={DOG_RUN_IMG}
        fadeDuration={0}
        style={{
          width: size + 18,
          height: size + 18,
          resizeMode: "contain",
          transform: [{ translateX: dx }, { translateY: dy }, { rotate: rot }, { scaleX: sx }, { scaleY: sy }],
        }}
      />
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

const MISSILE_REAL_IMG = require("./assets/pointers/missile.png");
const MISSILE_DARK_REAL_IMG = require("./assets/pointers/missile_dark.png");

export function ComicMissileView({ speedKmh = 0, exploding = false, dark = false, size = 72 }) {
  const [tick, setTick] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => { const t = setInterval(() => setTick((v) => (v + 1) % 6), 75); return () => clearInterval(t); }, []);

  if (exploding) {
    const pulse = [0.86, 1.02, 1.14, 1.08, 0.98, 0.92][tick];
    const r = 34 + tick * 8;
    const op = Math.max(0.15, 0.85 - tick * 0.12);
    return (
      <View style={{ width: 164, height: 168, alignItems: "center", justifyContent: "center" }}>
        <Svg width={164} height={168} viewBox="0 0 164 168" style={{ position: "absolute" }}>
          <Ellipse cx="82" cy="144" rx={r + 20} ry={Math.round((r + 20) * 0.28)} fill="none" stroke="#FF9100" strokeWidth="2.8" opacity={op} />
          <Ellipse cx="82" cy="144" rx={r} ry={Math.round(r * 0.26)} fill="rgba(255, 87, 34, 0.26)" stroke="#FFF59D" strokeWidth="1.8" opacity={op} />
        </Svg>
        <Image source={NUKE_3D_IMG} style={{ width: 156, height: 156, resizeMode: "contain", transform: [{ scale: pulse }] }} />
      </View>
    );
  }

  const ratio = spd > 2 ? Math.min(1, Math.max(0.20, spd / 120)) : 0;
  const flameH = ratio > 0 ? Math.round(24 + ratio * 38 + (tick % 2 === 0 ? 5 : -2)) : 0;
  const smokeR1 = 5 + (tick % 3) * 2.5;
  const smokeR2 = 7 + ((tick + 1) % 3) * 3;
  const imgSz = size + 16;

  return (
    <View style={{ width: imgSz + 10, height: imgSz + 48, alignItems: "center", justifyContent: "flex-start" }}>
      {flameH > 0 && (
        <>
          <Svg width={imgSz + 10} height={imgSz + 48} viewBox="0 0 100 135" style={{ position: "absolute" }}>
            <Circle cx={47 + (tick % 2) * 4} cy={78 + flameH * 0.65} r={smokeR1} fill="rgba(235, 240, 245, 0.62)" />
            <Circle cx={53 - (tick % 2) * 4} cy={88 + flameH * 0.85} r={smokeR2} fill="rgba(215, 222, 230, 0.42)" />
          </Svg>
          <Image
            source={ROCKET_FLAME_IMG}
            style={{
              position: "absolute",
              top: imgSz - 4,
              width: Math.round(imgSz * 0.44),
              height: flameH,
              resizeMode: "contain",
              transform: [{ scaleX: tick % 2 === 0 ? 1.08 : 0.92 }],
            }}
          />
        </>
      )}
      <Image
        source={dark ? MISSILE_DARK_REAL_IMG : MISSILE_REAL_IMG}
        style={{ width: imgSz, height: imgSz, resizeMode: "contain" }}
      />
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

export function HudManeuverPointerView({ styleType = "neon", iconName = "arrow-up-bold", distanceM = null, hasRoute = false, heading = 0, speedKmh = 0, speedLimitKmh = null, roundaboutExit = null, size = 76 }) {
  const [pulse, setPulse] = useState(false);
  const d = typeof distanceM === "number" && Number.isFinite(distanceM) ? Math.max(0, Math.round(distanceM)) : null;
  const urgent = hasRoute && d !== null && d <= 38;
  const near = hasRoute && d !== null && d > 38 && d <= 85;
  const warn = hasRoute && d !== null && d > 85 && d <= 150;
  const isRally = styleType === "road";

  const signBg = urgent ? "#EF4444" : near ? "#FB923C" : warn ? "#FACC15" : isRally ? "#0F172A" : "#FFFFFF";
  const signText = urgent || isRally ? "#FFFFFF" : "#0F172A";
  const signBorder = urgent ? "#7F1D1D" : near ? "#9A3412" : warn ? "#854D0E" : isRally ? "#FF9100" : "#0F172A";

  useEffect(() => {
    if (!urgent) { setPulse(false); return; }
    const t = setInterval(() => setPulse((p) => !p), 230);
    return () => clearInterval(t);
  }, [urgent]);

  const iconLow = String(iconName || "").toLowerCase();
  const isRoundabout = iconLow.includes("roundabout");
  const isFork = iconLow.includes("fork") || iconLow.includes("ramp");
  const forkRight = iconLow.includes("right");
  const turnCallout = isRoundabout ? "ROTONDA!" : iconLow.includes("u-turn") ? "CANVI SENTIT!" : "GIRA!";
  const distLabel = !hasRoute || d === null ? null : urgent ? turnCallout : d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${d} m`;

  const spd = Number(speedKmh) || 0;
  const lim = Number(speedLimitKmh);
  const speedState = Number.isFinite(lim) && lim > 0 ? (spd > lim + 3 ? "over" : spd >= lim - 4 ? "limit" : "ok") : "ok";

  const cTop = isRally ? "#FFE082" : speedState === "over" ? "#FF6B6B" : speedState === "limit" ? "#FDE047" : "#38BDF8";
  const cMid = isRally ? "#FF9100" : speedState === "over" ? "#DC2626" : speedState === "limit" ? "#EAB308" : "#2563EB";
  const cDark = isRally ? "#0F172A" : speedState === "over" ? "#7F1D1D" : speedState === "limit" ? "#854D0E" : "#1E3A8A";
  const cSide = isRally ? "#000000" : speedState === "over" ? "#450A0A" : speedState === "limit" ? "#422006" : "#091845";
  const angle = hasRoute && !isRoundabout && !isFork ? getHudArrowAngle(iconName) : 0;
  const exitNum = Number(roundaboutExit) || 2;
  const exitAngle = exitNum === 1 ? 90 : exitNum === 2 ? 0 : exitNum === 3 ? -90 : 180;
  const arrowBox = Math.round(size * 0.8);

  return (
    <View collapsable={false} style={{ width: size + 24, height: size + 32, alignItems: "center", justifyContent: "center", transform: [{ scale: urgent && pulse ? 1.09 : 1 }] }}>
      <View style={{ width: arrowBox, height: arrowBox, alignItems: "center", justifyContent: "center", transform: [{ rotate: `${angle}deg` }] }}>
        <Svg width={arrowBox} height={arrowBox} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="hudFace" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cTop} /><Stop offset="0.5" stopColor={cMid} /><Stop offset="1" stopColor={cDark} />
            </LinearGradient>
          </Defs>
          {isRally ? (
            <Circle cx="50" cy="50" r="43" fill="#0F172A" stroke="#FF9100" strokeWidth="4" />
          ) : (
            <Ellipse cx="50" cy="92" rx="22" ry="5" fill={cMid} opacity="0.4" />
          )}
          {isRoundabout ? (
            <>
              <Path d="M50 86 L50 67" stroke={cSide} strokeWidth="14" strokeLinecap="round" />
              <Path d="M50 86 L50 67" stroke="url(#hudFace)" strokeWidth="10" strokeLinecap="round" />
              <Circle cx="50" cy="48" r="19" fill="none" stroke={cSide} strokeWidth="13" />
              <Circle cx="50" cy="48" r="19" fill="none" stroke="url(#hudFace)" strokeWidth="9" />
              <Polygon points="50,7 64,23 36,23" fill="url(#hudFace)" stroke={cDark} strokeWidth="2" transform={`rotate(${exitAngle} 50 48)`} />
            </>
          ) : isFork ? (
            <>
              <Path d={forkRight ? "M50 54 L26 25" : "M50 54 L74 25"} stroke="#64748B" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
              <Path d={forkRight ? "M20 35 L34 21" : "M66 21 L80 35"} stroke="#EF4444" strokeWidth="3.8" strokeLinecap="round" />
              <Path d={forkRight ? "M50 86 L50 54 L75 23" : "M50 86 L50 54 L25 23"} stroke={cSide} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d={forkRight ? "M50 86 L50 54 L75 23" : "M50 86 L50 54 L25 23"} stroke="url(#hudFace)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Polygon points={forkRight ? "83,13 81,33 64,19" : "17,13 36,19 19,33"} fill="url(#hudFace)" stroke={cDark} strokeWidth="2" />
            </>
          ) : (
            <>
              <Path d="M53 13 L84 48 L68 48 L68 86 L38 86 L38 48 L22 48 Z" fill={cSide} stroke={cSide} strokeWidth="2" strokeLinejoin="round" />
              <Path d="M48 9 L79 44 L62 44 L62 82 L34 82 L34 44 L17 44 Z" fill="url(#hudFace)" stroke={cDark} strokeWidth="2" strokeLinejoin="round" />
              <Path d="M48 15 L67 37 L55 37 L55 54 L41 44 L41 37 L29 37 Z" fill="#FFFFFF" opacity="0.3" />
            </>
          )}
        </Svg>
      </View>
      {distLabel ? (
        <View style={{ backgroundColor: signBg, borderWidth: 1.8, borderColor: signBorder, borderRadius: isRally ? 4 : 8, paddingHorizontal: 8, paddingVertical: 1.5, marginTop: 2, shadowColor: "#000", shadowOpacity: 0.45, shadowRadius: 3, elevation: 4 }}>
          <Text style={{ color: signText, fontWeight: "900", fontSize: 11, letterSpacing: 0.3 }}>{distLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const UFO_REAL_IMG = require("./assets/pointers/ufo_pointer.png");

export function UfoPointerView({ speedKmh = 0, arriving = false, size = 70 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 6), 110);
    return () => clearInterval(t);
  }, []);

  const hoverY = [-4, -2, 1, 4, 1, -2][f];
  const tiltDeg = arriving ? ["-4deg", "4deg", "-3deg", "3deg", "-2deg", "2deg"][f] : spd > 10 ? ["-3deg", "-1deg", "2deg", "3deg", "1deg", "-2deg"][f] : "0deg";
  const ringScale = [0.92, 1.0, 1.08, 1.14, 1.05, 0.96][f];
  const beamOp = [0.24, 0.42, 0.52, 0.38, 0.28, 0.46][f];
  const imgSz = size + 16;

  return (
    <View style={{ width: imgSz + 18, height: imgSz + 26, alignItems: "center", justifyContent: "center" }}>
      <Svg width={imgSz + 18} height={imgSz + 26} viewBox="0 0 100 108" style={{ position: "absolute" }}>
        {/* Ombra flotant al terra */}
        <Ellipse cx="50" cy="96" rx={arriving ? 26 : 18 - hoverY * 0.6} ry="4.5" fill="rgba(0,0,0,0.32)" />
        {/* Raig tractor d'abducció en arribar */}
        {arriving ? (
          <>
            <Polygon points="34,50 66,50 86,98 14,98" fill={`rgba(0, 229, 255, ${beamOp})`} />
            <Polygon points="40,50 60,50 74,98 26,98" fill={`rgba(128, 222, 234, ${beamOp + 0.16})`} />
            <Ellipse cx="50" cy={88 - (f % 3) * 10} rx={16 - (f % 3) * 2.5} ry="3.2" fill="none" stroke="#E0F7FA" strokeWidth="2" opacity="0.85" />
          </>
        ) : (
          <>
            <Ellipse cx="50" cy="64" rx={Math.round(22 * ringScale)} ry={Math.round(8 * ringScale)} fill="rgba(0, 230, 118, 0.28)" stroke="#00E676" strokeWidth="1.4" opacity="0.8" />
            {spd > 5 && <Ellipse cx="50" cy="72" rx={Math.round(14 * ringScale)} ry={Math.round(5 * ringScale)} fill="rgba(0, 229, 255, 0.35)" />}
          </>
        )}
      </Svg>
      <Image
        source={UFO_REAL_IMG}
        fadeDuration={0}
        style={{
          width: imgSz,
          height: imgSz,
          resizeMode: "contain",
          transform: [{ translateY: hoverY }, { rotate: tiltDeg }],
        }}
      />
    </View>
  );
}

export function PacRiderPointerView({ speedKmh = 0, arriving = false, size = 68 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 6), arriving ? 95 : spd > 3 ? 105 : 240);
    return () => clearInterval(t);
  }, [arriving, spd > 3]);

  const mouthAngles = new Array(4, 24, 44, 48, 24, 4);
  const deg = mouthAngles[f];
  const rad = (deg * Math.PI) / 180;
  const cx = 42;
  const cy = 62;
  const r = 23;

  const x1 = cx - r * Math.sin(rad);
  const y1 = cy - r * Math.cos(rad);
  const x2 = cx + r * Math.sin(rad);
  const y2 = cy - r * Math.cos(rad);

  const pacPath = `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 1 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  const dotShift = (f * 6) % 24;
  const bounceY = spd > 3 || arriving ? [-2, -1, 1, 2, 0, -1][f] : 0;
  const ghostX = arriving ? [-3, 3, -2, 2, -3, 3][f] : 0;

  return (
    <View collapsable={false} style={{ width: size + 20, height: size + 32, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size + 20} height={size + 32} viewBox="0 0 84 102">
        <Defs>
          <RadialGradient id="pac3dGrad" cx="35%" cy="35%" r="65%">
            <Stop offset="0%" stopColor="#FFF9C4" />
            <Stop offset="50%" stopColor="#FFD600" />
            <Stop offset="100%" stopColor="#FF8F00" />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={cy + r + 5} rx="19" ry="5" fill="rgba(0, 0, 0, 0.30)" />
        {arriving && (
          <>
            <Path
              d={`M ${31 + ghostX} 30 L ${31 + ghostX} 18 A 11 11 0 0 1 ${53 + ghostX} 18 L ${53 + ghostX} 30 L ${49.5 + ghostX} 26.5 L ${46 + ghostX} 30 L ${42 + ghostX} 26.5 L ${38 + ghostX} 30 L ${34.5 + ghostX} 26.5 Z`}
              fill="#2979FF"
              stroke="#151921"
              strokeWidth="1.8"
            />
            <Circle cx={38 + ghostX} cy="18" r="2" fill="#FFF" />
            <Circle cx={46 + ghostX} cy="18" r="2" fill="#FFF" />
            <Path d={`M ${35 + ghostX} 23 Q ${38.5 + ghostX} 21 ${42 + ghostX} 23 Q ${45.5 + ghostX} 25 ${49 + ghostX} 23`} stroke="#FFF" strokeWidth="1.4" fill="none" />
          </>
        )}
        {!arriving && spd > 3 && (
          <>
            <Circle cx={cx} cy={6 + dotShift} r="3.4" fill="#FFF9C4" stroke="#F57F17" strokeWidth="1.1" />
            <Circle cx={cx} cy={24 + dotShift * 0.65} r="4.0" fill="#FFFDE7" stroke="#F57F17" strokeWidth="1.1" />
          </>
        )}
        <Path d={pacPath} fill="url(#pac3dGrad)" stroke="#151921" strokeWidth="2.2" strokeLinejoin="round" transform={`translate(0 ${bounceY})`} />
        <Ellipse cx={cx - 8} cy={cy + 4 + bounceY} rx="4" ry="7" fill="rgba(255, 255, 255, 0.45)" transform={`rotate(-20 ${cx - 8} ${cy + 4 + bounceY})`} />
        <Circle cx={cx - 10} cy={cy - 4 + bounceY} r="3.2" fill="#151921" />
        <Circle cx={cx - 11} cy={cy - 5 + bounceY} r="1.1" fill="#FFFFFF" />
      </Svg>
    </View>
  );
}

export function MotoRiderPointerView({ speedKmh = 0, arriving = false, size = 72 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 4), arriving ? 115 : spd > 3 ? 120 : 320);
    return () => clearInterval(t);
  }, [arriving, spd > 3]);

  const leanDeg = arriving ? "-14deg" : spd > 55 ? (f % 2 === 0 ? "-4deg" : "4deg") : spd > 5 ? (f % 2 === 0 ? "-2deg" : "2deg") : "0deg";
  const tuckY = spd > 50 ? -3 : 0;
  const exhaustLen = spd > 65 ? 16 + (f % 2) * 6 : spd > 15 ? 9 + (f % 2) * 3 : 0;

  return (
    <View style={{ width: size + 20, height: size + 24, alignItems: "center", justifyContent: "center", transform: [{ rotate: leanDeg }] }}>
      <Svg width={size + 20} height={size + 24} viewBox="0 0 100 112">
        {/* Ombra realista sota la moto */}
        <Ellipse cx="50" cy="60" rx="16" ry="38" fill="rgba(0,0,0,0.34)" />

        {/* Ràfegues doble escapament en acceleració */}
        {exhaustLen > 0 && !arriving && (
          <>
            <Path d={`M39 84 L36 ${84 + exhaustLen} L42 ${84 + exhaustLen * 0.7} Z`} fill="#00E5FF" opacity="0.85" />
            <Path d={`M61 84 L64 ${84 + exhaustLen} L58 ${84 + exhaustLen * 0.7} Z`} fill="#00E5FF" opacity="0.85" />
          </>
        )}

        {/* Pneumàtic davanter i posterior amples */}
        <Path d="M44 10 C44 6 56 6 56 10 L55 28 L45 28 Z" fill="#181C24" stroke="#0B0D10" strokeWidth="1.5" />
        <Path d="M42 74 L58 74 L57 96 C57 101 43 101 43 96 Z" fill="#181C24" stroke="#0B0D10" strokeWidth="1.5" />

        {/* Doble tub d'escapament metàl·lic */}
        <Path d="M36 68 L35 84 L41 84 L42 68 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.2" />
        <Path d="M64 68 L65 84 L59 84 L58 68 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.2" />

        {/* Carenat frontal afilat + dipòsit + colí Superbike Verd Neó */}
        <Path d="M50 14 L64 32 L61 58 L55 82 L50 86 L45 82 L39 58 L36 32 Z" fill="#00E676" stroke="#0B0D10" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Franja central negra racing i cúpula fosca */}
        <Path d="M50 16 L57 30 L43 30 Z" fill="#0F172A" />
        <Path d="M46 31 L54 31 L53 50 L47 50 Z" fill="#151921" />

        {/* Manillar i braços del pilot */}
        <Path d={arriving ? "M35 44 Q22 30 26 18" : "M33 36 L42 44"} stroke="#1E293B" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <Path d="M67 36 L58 44" stroke="#1E293B" strokeWidth="5.5" strokeLinecap="round" fill="none" />

        {/* Cos i espatlles del pilot amb proteccions verd neó */}
        <Ellipse cx="50" cy={53 + tuckY} rx="13" ry="15" fill="#151921" stroke="#0B0D10" strokeWidth="2" />
        <Circle cx="38" cy={49 + tuckY} r="3.5" fill="#00E676" />
        <Circle cx="62" cy={49 + tuckY} r="3.5" fill="#00E676" />

        {/* Casc integral aerodinàmic amb visera iridium */}
        <Circle cx="50" cy={41 + tuckY} r="9.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.8" />
        <Path d={`M42 ${38 + tuckY} Q50 ${33 + tuckY} 58 ${38 + tuckY} Q50 ${41 + tuckY} 42 ${38 + tuckY} Z`} fill="#00E5FF" />

        {/* Celebració en arribar al destí */}
        {arriving && (
          <>
            <Circle cx="24" cy="15" r="4" fill="#FFD600" />
            <Circle cx="76" cy="20" r="3.5" fill="#00E676" />
            <Circle cx="74" cy="66" r="3.5" fill="#00E5FF" />
          </>
        )}
      </Svg>
    </View>
  );
}

const RALLY_REAL_IMG = require("./assets/pointers/rally_car.png");

export function RallyDriftPointerView({ speedKmh = 0, arriving = false, size = 70 }) {
  const [f, setF] = useState(0);
  const spd = Number(speedKmh) || 0;
  useEffect(() => {
    const t = setInterval(() => setF((v) => (v + 1) % 6), spd > 3 ? 95 : 240);
    return () => clearInterval(t);
  }, [spd > 3]);

  const drifting = spd > 30 && !arriving;
  const driftDeg = arriving ? ["-8deg", "8deg", "-6deg", "6deg", "-4deg", "4deg"][f] : drifting ? ["-15deg", "-11deg", "-4deg", "15deg", "11deg", "4deg"][f] : spd > 3 ? ["-3deg", "0deg", "3deg", "0deg", "-2deg", "2deg"][f] : "0deg";
  const driftX = drifting ? [-5, -3, -1, 5, 3, 1][f] : 0;
  const imgSz = size + 18;

  return (
    <View style={{ width: imgSz + 26, height: imgSz + 30, alignItems: "center", justifyContent: "center" }}>
      <Svg width={imgSz + 26} height={imgSz + 30} viewBox="0 0 100 110" style={{ position: "absolute" }}>
        {arriving && (
          <>
            <Path d="M 20 6 L 80 6 L 80 22 L 20 22 Z" fill="#FFFFFF" stroke="#151921" strokeWidth="2" />
            <Polygon points="20,6 35,6 35,14 20,14" fill="#151921" />
            <Polygon points="50,6 65,6 65,14 50,14" fill="#151921" />
            <Polygon points="35,14 50,14 50,22 35,22" fill="#151921" />
            <Polygon points="65,14 80,14 80,22 65,22" fill="#151921" />
          </>
        )}
        {drifting && (
          <>
            <Path
              d={f < 3 ? "M 28 74 Q 20 90 10 106 M 72 74 Q 64 90 54 106" : "M 28 74 Q 36 90 46 106 M 72 74 Q 80 90 90 106"}
              stroke="rgba(20, 20, 20, 0.65)"
              strokeWidth="4.8"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={24 + (f % 3) * 4} cy={82 + (f % 3) * 3} r={8 + (f % 2) * 3} fill="rgba(255, 255, 255, 0.85)" />
            <Circle cx={76 - (f % 3) * 4} cy={82 + ((f + 1) % 3) * 3} r={8 + ((f + 1) % 2) * 3} fill="rgba(255, 255, 255, 0.85)" />
            <Circle cx={18 + (f % 3) * 5} cy={95} r={6 + (f % 2) * 2.5} fill="rgba(240, 240, 240, 0.58)" />
            <Circle cx={82 - (f % 3) * 5} cy={95} r={6 + ((f + 1) % 2) * 2.5} fill="rgba(240, 240, 240, 0.58)" />
          </>
        )}
        {!drifting && spd > 3 && !arriving && (
          <>
            <Circle cx="30" cy={84 + (f % 3) * 3} r={4.5 + (f % 2) * 2} fill="rgba(255, 255, 255, 0.62)" />
            <Circle cx="70" cy={84 + ((f + 1) % 3) * 3} r={4.5 + ((f + 1) % 2) * 2} fill="rgba(255, 255, 255, 0.62)" />
          </>
        )}
        {spd <= 3 && !arriving && (
          <Circle cx={45 + (f % 2) * 2} cy={86 + (f % 4) * 3} r={3 + (f % 4) * 0.8} fill="rgba(220, 220, 220, 0.5)" />
        )}
      </Svg>

      <Image
        source={RALLY_REAL_IMG}
        fadeDuration={0}
        style={{
          width: imgSz,
          height: imgSz,
          resizeMode: "contain",
          transform: [{ translateX: driftX }, { rotate: driftDeg }],
        }}
      />
    </View>
  );
}
