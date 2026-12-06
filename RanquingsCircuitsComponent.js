import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, Image } from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import Svg, { Polyline, Circle } from 'react-native-svg';

import { verifyCommunityCircuit, reportFakeCommunityCircuit, addCircuitReview } from './firestoreSocial';
const LOCAL_TRACK_IMGS = {
  c_montmelo: require('./assets/circuits/c_montmelo.png'),
  c_castelloli: require('./assets/circuits/c_castelloli.png'),
  c_alcarras: require('./assets/circuits/c_alcarras.png'),
  c_motorland: require('./assets/circuits/c_motorland.png'),
  c_calafat: require('./assets/circuits/c_calafat.png'),
  c_jarama: require('./assets/circuits/c_jarama.png'),
  c_jerez: require('./assets/circuits/c_jerez.png'),
  c_ricardotormo: require('./assets/circuits/c_ricardotormo.png'),
  c_lemans: require('./assets/circuits/c_lemans.png'),
  c_portimao: require('./assets/circuits/c_portimao.png'),
  c_monza: require('./assets/circuits/c_monza.png'),
  c_nurburgring: require('./assets/circuits/c_nurburgring.png'),
  c_silverstone: require('./assets/circuits/c_silverstone.png'),
};
export function CircuitSiluetaSVG({ circuit, size = 72, accent = '#00E676' }) {
  const coords = (circuit?.coordinates || []).filter((p) => typeof p?.latitude === 'number' && typeof p?.longitude === 'number');
  if (coords.length >= 3) {
    const lats = coords.map((p) => p.latitude), lngs = coords.map((p) => p.longitude);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
    const span = Math.max(maxLat - minLat, maxLng - minLng, 0.0002), sc = 76 / span;
    const ox = (92 - (maxLng - minLng) * sc) / 2, oy = (92 - (maxLat - minLat) * sc) / 2;
    const pts = coords.map((p) => `${(ox + (p.longitude - minLng) * sc).toFixed(1)},${(92 - (oy + (p.latitude - minLat) * sc)).toFixed(1)}`);
    const [sx, sy] = pts[0].split(',');
    return (<View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }}><Svg width={size} height={size} viewBox="0 0 92 92"><Polyline points={[...pts, pts[0]].join(' ')} fill="none" stroke={accent} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /><Circle cx={sx} cy={sy} r="5.5" fill="#FF3B30" stroke="#FFF" strokeWidth="2" /></Svg></View>);
  }
  const key = LOCAL_TRACK_IMGS[circuit?.id] ? circuit.id : CIRCUITS_OFICIALS.find((o) => o.match?.some((k) => normCircuitTxt(circuit?.rawName || circuit?.nom || circuit?.name || '').includes(k)))?.id;
  const imgSrc = key ? LOCAL_TRACK_IMGS[key] : null;
  if (imgSrc) {
    return (<View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }}><Image source={imgSrc} style={{ width: size, height: size, tintColor: accent }} resizeMode="contain" /></View>);
  }
  return null;
}

export const CIRCUIT_COUNTRIES = [
  { code: 'ES', flag: '🇪🇸', label: 'España' },
  { code: 'AD', flag: '🇦🇩', label: 'Andorra' },
  { code: 'FR', flag: '🇫🇷', label: 'Francia' },
  { code: 'PT', flag: '🇵🇹', label: 'Portugal' },
  { code: 'IT', flag: '🇮🇹', label: 'Italia' },
  { code: 'DE', flag: '🇩🇪', label: 'Alemania' },
  { code: 'GB', flag: '🇬🇧', label: 'Reino Unido' },
  { code: 'OTHER', flag: '🌍', label: 'Otros' },
];

export const CIRCUITS_OFICIALS = [
  { id: 'c_montmelo', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Circuit de Barcelona-Catalunya', localitzacio: 'Montmeló', latitude: 41.570, longitude: 2.261, match: ['barcelona', 'catalunya', 'montmelo'] },
  { id: 'c_castelloli', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Parcmotor Castellolí', localitzacio: 'Barcelona', latitude: 41.597, longitude: 1.674, match: ['castelloli'] },
  { id: 'c_alcarras', countryCode: 'ES', flag: '🇪🇸', nom: "🇪🇸 Circuit d'Alcarràs", localitzacio: 'Lleida', latitude: 41.602, longitude: 0.455, match: ['alcarras'] },
  { id: 'c_motorland', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 MotorLand Aragón', localitzacio: 'Alcañiz', latitude: 41.078, longitude: -0.202, match: ['motorland', 'aragon'] },
  { id: 'c_calafat', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Circuit de Calafat', localitzacio: 'Tarragona', latitude: 40.934, longitude: 0.841, match: ['calafat'] },
  { id: 'c_jarama', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Circuito del Jarama', localitzacio: 'Madrid', latitude: 40.617, longitude: -3.585, match: ['jarama'] },
  { id: 'c_jerez', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Circuito de Jerez-Ángel Nieto', localitzacio: 'Cádiz', latitude: 36.708, longitude: -6.034, match: ['jerez'] },
  { id: 'c_ricardotormo', countryCode: 'ES', flag: '🇪🇸', nom: '🇪🇸 Circuit Ricardo Tormo', localitzacio: 'Cheste', latitude: 39.486, longitude: -0.628, match: ['ricardo tormo', 'cheste', 'valencia'] },
  { id: 'c_lemans', countryCode: 'FR', flag: '🇫🇷', nom: '🇫🇷 Circuit de la Sarthe (Le Mans)', localitzacio: 'França', latitude: 47.938, longitude: 0.222, match: ['sarthe', 'le mans'] },
  { id: 'c_portimao', countryCode: 'PT', flag: '🇵🇹', nom: '🇵🇹 Autódromo Internacional do Algarve', localitzacio: 'Portimão', latitude: 37.231, longitude: -8.628, match: ['algarve', 'portimao'] },
  { id: 'c_monza', countryCode: 'IT', flag: '🇮🇹', nom: '🇮🇹 Autodromo Nazionale Monza', localitzacio: 'Itàlia', latitude: 45.618, longitude: 9.281, match: ['monza'] },
  { id: 'c_nurburgring', countryCode: 'DE', flag: '🇩🇪', nom: '🇩🇪 Nürburgring Nordschleife', localitzacio: 'Alemanya', latitude: 50.334, longitude: 6.942, match: ['nurburgring'] },
  { id: 'c_silverstone', countryCode: 'GB', flag: '🇬🇧', nom: '🇬🇧 Silverstone Circuit', localitzacio: 'Regne Unit', latitude: 52.078, longitude: -1.016, match: ['silverstone'] },
];

export const normCircuitTxt = (s = '') => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const matchCircuitKey = (name = '') => {
  const n = normCircuitTxt(name);
  const off = CIRCUITS_OFICIALS.find((c) => c.match.some((k) => n.includes(k)));
  return off ? off.id : `custom_${n}`;
};
const fmtLap = (ms) => (!ms || ms <= 0 ? '--:--.---' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`);
const posColor = (p) => (p === 1 ? '#FFD700' : p === 2 ? '#C0C0C0' : p === 3 ? '#CD7F32' : '#888888');

export default function RanquingsCircuitsComponent({
  t,
  savedCircuits = [],
  communityCircuits = [],
  globalLapRecords = [],
  circuitReviews = [],
  currentUid = null,
  riderProfile = null,
  onNavigateToCircuit,
  onRunCircuitLapTimer,
  onSelectSavedCircuit,
  onDeleteSavedCircuit,
}) {
  const [openedCircuitId, setOpenedCircuitId] = useState(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [starDraft, setStarDraft] = useState(5);
  const [commentDraft, setCommentDraft] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const totsPublicsOrdenats = useMemo(() => {
    const comm = (communityCircuits || []).filter((c) => !c.hiddenAsFake).map((c) => {
      const flag = c.countryFlag || CIRCUIT_COUNTRIES.find((p) => p.code === c.countryCode)?.flag || '🌍';
      const firstCoord = c.coordinates?.[0] || {};
      return {
        id: `comm_${c.id}`, rawId: c.id, isCommunity: true, isPrivate: false, countryCode: c.countryCode || 'OTHER', flag,
        nom: `${flag} ${c.name}`, localitzacio: `${Number(c.distanceKm || 0).toFixed(2)} km · ${c.authorName || 'Comunidad'}`,
        latitude: firstCoord.latitude, longitude: firstCoord.longitude,
        match: [normCircuitTxt(c.name)], verifiedBy: c.verifiedBy || [], reportedBy: c.reportedBy || [],
        verified: Boolean(c.verified || (c.verifiedBy?.length || 0) >= 3),
        coordinates: c.coordinates || [], distanceKm: c.distanceKm || 0, rawName: c.name,
      };
    });
    const order = Object.fromEntries(CIRCUIT_COUNTRIES.map((c, i) => [c.code, i]));
    return [...CIRCUITS_OFICIALS.map((o) => ({ ...o, isPrivate: false })), ...comm].sort((a, b) => ((order[a.countryCode] ?? 99) - (order[b.countryCode] ?? 99)) || a.nom.localeCompare(b.nom));
  }, [communityCircuits]);

  const circuitsPrivats = useMemo(() => {
    return (savedCircuits || [])
      .filter((c) => !c?.isDemo && c?.visibility === 'private')
      .map((c) => {
        const flag = c.countryFlag || '🔒';
        const firstCoord = c.coordinates?.[0] || {};
        return {
          id: `priv_${c.id}`, localId: c.id, isPrivate: true, isCommunity: false,
          countryCode: c.countryCode || 'OTHER', flag,
          nom: `${flag} ${c.name}`, localitzacio: `${Number(c.distanceKm || 0).toFixed(2)} km · Privat`,
          latitude: firstCoord.latitude, longitude: firstCoord.longitude,
          match: [normCircuitTxt(c.name)], coordinates: c.coordinates || [], distanceKm: c.distanceKm || 0, rawName: c.name, rawCircuit: c,
        };
      });
  }, [savedCircuits]);

  const totsCircuits = useMemo(() => [...totsPublicsOrdenats, ...circuitsPrivats], [totsPublicsOrdenats, circuitsPrivats]);
  const grupsPerPais = useMemo(() => CIRCUIT_COUNTRIES.map((p) => ({
    ...p,
    publics: totsPublicsOrdenats.filter((c) => c.countryCode === p.code),
    privats: circuitsPrivats.filter((c) => c.countryCode === p.code).sort((x, y) => x.nom.localeCompare(y.nom)),
  })).filter((g) => g.publics.length > 0 || g.privats.length > 0), [totsPublicsOrdenats, circuitsPrivats]);
  const openedCircuit = useMemo(() => totsCircuits.find((c) => c.id === openedCircuitId) || null, [totsCircuits, openedCircuitId]);

  const top20Circuit = useMemo(() => {
    if (!openedCircuit) return [];
    const list = [];
    if (!openedCircuit.isPrivate) {
      for (const r of globalLapRecords || []) {
        const matches = r.circuitKey === openedCircuit.id || r.circuitKey === `custom_${normCircuitTxt(openedCircuit.rawName || openedCircuit.nom)}` || openedCircuit.match.some((k) => k && normCircuitTxt(r.circuitName || '').includes(k));
        if (matches && r.timeMs > 0) list.push({ id: r.id, timeMs: r.timeMs, nick: r.driverName || 'Pilot', moto: r.vehicle || 'Moto', temps: fmtLap(r.timeMs), data: r.createdAtIso ? new Date(r.createdAtIso).toLocaleDateString() : '--/--/----' });
      }
    }
    for (const c of savedCircuits || []) {
      if (c?.isDemo) continue;
      if (openedCircuit.isPrivate && c.id !== openedCircuit.localId) continue;
      if (!openedCircuit.isPrivate && !openedCircuit.match.some((k) => k && normCircuitTxt(c?.name || '').includes(k))) continue;
      for (const lap of c?.topLaps || []) {
        if (lap?.timeMs > 0 && !list.some((x) => Math.abs(x.timeMs - lap.timeMs) < 5 && x.nick === (lap.driverName || riderProfile?.name || 'Pilot'))) {
          list.push({ id: lap.id, timeMs: lap.timeMs, nick: lap.driverName || riderProfile?.name || 'Pilot', moto: lap.vehicle || riderProfile?.motorcycle || 'Moto', temps: fmtLap(lap.timeMs), data: lap.createdAt ? new Date(lap.createdAt).toLocaleDateString() : '--/--/----' });
        }
      }
    }
    return list.sort((a, b) => a.timeMs - b.timeMs).slice(0, 20).map((it, idx) => ({ ...it, posicio: idx + 1 }));
  }, [openedCircuit, globalLapRecords, savedCircuits, riderProfile]);

  const reviewsCircuit = useMemo(() => (openedCircuit && !openedCircuit.isPrivate ? (circuitReviews || []).filter((rv) => rv.circuitKey === openedCircuit.id) : []), [circuitReviews, openedCircuit]);
  const avgStars = useMemo(() => (!reviewsCircuit.length ? 0 : reviewsCircuit.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviewsCircuit.length), [reviewsCircuit]);

  const myBestByCircuit = useMemo(() => {
    return (savedCircuits || [])
      .filter((c) => !c?.isDemo && (Number.isFinite(c?.bestLapMs) || (c?.topLaps?.length || 0) > 0))
      .map((c) => {
        const bestMs = Number.isFinite(c.bestLapMs) ? c.bestLapMs : Math.min(...c.topLaps.map((l) => l.timeMs));
        return { id: c.id, name: c.name, flag: c.countryFlag || (c.visibility === 'private' ? '🔒' : '🏁'), isPrivate: c.visibility === 'private', bestMs, lapsCount: c.topLaps?.length || 1, circuit: c };
      })
      .sort((a, b) => a.bestMs - b.bestMs);
  }, [savedCircuits]);

  const matchedLocalCircuit = useMemo(() => {
    if (!openedCircuit) return null;
    if (openedCircuit.isPrivate) return openedCircuit.rawCircuit;
    return (savedCircuits || []).find((c) => openedCircuit.match?.some((k) => k && normCircuitTxt(c?.name || '').includes(k))) || null;
  }, [savedCircuits, openedCircuit]);

  if (openedCircuit) {
    const jaVerif = Boolean(currentUid && openedCircuit.verifiedBy?.includes(currentUid));
    const jaRep = Boolean(currentUid && openedCircuit.reportedBy?.includes(currentUid));
    return (
      <View style={styles.contenidor}>
        <TouchableOpacity style={styles.backBar} onPress={() => setOpenedCircuitId(null)}>
          <Ionicons name="arrow-back" size={20} color="#00E676" />
          <Text style={styles.backBarText}>{t.circuitBackSelect}</Text>
        </TouchableOpacity>

        <View style={[styles.circuitHeaderBox, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.nomCircuit}>{openedCircuit.nom}</Text>
            <Text style={styles.opcioLocalitzacio}>{openedCircuit.localitzacio}</Text>
            {!openedCircuit.isPrivate && (
              <Text style={{ color: '#FFD700', fontSize: 12, marginTop: 4 }}>
                {reviewsCircuit.length > 0 ? `${'★'.repeat(Math.round(avgStars))} ${avgStars.toFixed(1)} (${reviewsCircuit.length} {t.circuitRatingsCount})` : t.circuitNoRatings}
              </Text>
            )}
          </View>
          <CircuitSiluetaSVG circuit={openedCircuit} size={128} accent={'#00E676'} />
        </View>

        <View style={styles.actionRow}>
          {Number.isFinite(openedCircuit.latitude) && Number.isFinite(openedCircuit.longitude) && (
            <TouchableOpacity style={styles.gpsBtn} onPress={() => onNavigateToCircuit?.({ name: openedCircuit.nom, latitude: openedCircuit.latitude, longitude: openedCircuit.longitude })}>
              <Ionicons name="navigate" size={16} color="#0B0D10" />
              <Text style={styles.gpsBtnText}>{t.circuitNavTo}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.raceBtn} onPress={() => onRunCircuitLapTimer?.(matchedLocalCircuit || openedCircuit)}>
            <Ionicons name="stopwatch" size={16} color="#00E676" />
            <Text style={styles.raceBtnText}>{t.circuitRunLapTimer}</Text>
          </TouchableOpacity>
        </View>

        {openedCircuit.isPrivate && (
          <TouchableOpacity
            style={[styles.reportBtn, { marginBottom: 10, paddingVertical: 10 }]}
            onPress={() => {
              onDeleteSavedCircuit?.(openedCircuit.localId, openedCircuit.rawName);
              setOpenedCircuitId(null);
            }}
          >
            <Text style={{ color: '#FF5252', fontSize: 12, fontWeight: 'bold' }}>🗑️ {t.circuitDeletePrivate}</Text>
          </TouchableOpacity>
        )}

        {openedCircuit.isCommunity && (
          <View style={styles.communityCard}>
            <Text style={{ color: openedCircuit.verified ? '#00E676' : '#FFB300', fontWeight: 'bold', fontSize: 12, marginBottom: 6 }}>
              {openedCircuit.verified ? '✓ ' + t.circuitVerifiedCommunity : `⏳ {t.circuitPendingVerify} (${openedCircuit.verifiedBy.length}/3)`}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={[styles.verifyBtn, jaVerif && { backgroundColor: '#00E676' }]} disabled={jaVerif} onPress={async () => { await verifyCommunityCircuit(openedCircuit.rawId); Alert.alert('RoadCrew', 'Circuit verificat.'); }}>
                <Text style={{ color: jaVerif ? '#0B0D10' : '#00E676', fontSize: 11, fontWeight: 'bold' }}>{jaVerif ? '✓ ' + t.circuitVerifiedShort : '✓ ' + t.circuitVerifyReal}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.reportBtn, jaRep && { opacity: 0.5 }]} disabled={jaRep} onPress={() => Alert.alert(t.circuitReportFake, t.circuitReportDesc, [{ text: 'Cancel·lar', style: 'cancel' }, { text: 'Reportar', style: 'destructive', onPress: () => reportFakeCommunityCircuit(openedCircuit.rawId) }])}>
                <Text style={{ color: '#FF5252', fontSize: 11, fontWeight: 'bold' }}>{jaRep ? t.circuitReported : '⚠ ' + t.circuitReportFake}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={styles.sectionHeader}>🏆 Top 20 · {openedCircuit.nom}</Text>
        <View style={styles.capcaleraTaula}>
          <Text style={[styles.capCol, { width: '12%' }]}>{t.position}</Text>
          <Text style={[styles.capCol, { width: '40%' }]}>{t.riderAndMotorcycle}</Text>
          <Text style={[styles.capCol, { width: '26%', textAlign: 'right' }]}>{t.lapTime}</Text>
          <Text style={[styles.capCol, { width: '22%', textAlign: 'right' }]}>{t.date}</Text>
        </View>
        {top20Circuit.length === 0 ? (
          <View style={styles.zonaBuida}><FontAwesome5 name="ghost" size={26} color="#444" /><Text style={styles.txtBuit}>{t.noPublicCircuitTimes}</Text></View>
        ) : top20Circuit.map((it) => (
          <View key={`${openedCircuit.id}-${it.posicio}`} style={styles.fila}>
            <Text style={{ width: '12%', textAlign: 'center', fontWeight: 'bold', fontSize: 14, color: posColor(it.posicio) }}>{it.posicio <= 3 ? ['🥇', '🥈', '🥉'][it.posicio - 1] : it.posicio}</Text>
            <View style={{ width: '40%' }}><Text style={styles.txtPilot} numberOfLines={1}>{it.nick}</Text><Text style={styles.txtMoto} numberOfLines={1}>🏍️ {it.moto}</Text></View>
            <Text style={{ width: '26%', textAlign: 'right', color: '#00FF66', fontSize: 13, fontWeight: 'bold', fontFamily: 'monospace' }}>{it.temps}</Text>
            <Text style={{ width: '22%', textAlign: 'right', color: '#999', fontSize: 10 }}>{it.data}</Text>
          </View>
        ))}

        {!openedCircuit.isPrivate && (
          <>
            <Text style={styles.sectionHeader}>⭐ {t.circuitReviewsTitle} ({reviewsCircuit.length})</Text>
            <View style={styles.reviewBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setStarDraft(n)}>
                    <Ionicons name={n <= starDraft ? 'star' : 'star-outline'} size={24} color="#FFD700" />
                  </TouchableOpacity>
                ))}
                <Text style={{ color: '#A9B4C2', fontSize: 12, marginLeft: 6 }}>{starDraft}/5</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={styles.reviewInput} placeholder={t.circuitCommentPlaceholder} placeholderTextColor="#666" value={commentDraft} onChangeText={setCommentDraft} />
                <TouchableOpacity style={styles.sendReviewBtn} disabled={savingReview} onPress={async () => { setSavingReview(true); await addCircuitReview({ circuitKey: openedCircuit.id, rating: starDraft, comment: commentDraft, authorName: riderProfile?.name || 'Pilot' }).catch(() => {}); setCommentDraft(''); setSavingReview(false); }}>
                  <Ionicons name="send" size={16} color="#0B0D10" />
                </TouchableOpacity>
              </View>
              {reviewsCircuit.map((rv) => (
                <View key={rv.id} style={styles.reviewItem}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12 }}>{rv.authorName || 'Pilot'}</Text>
                    <Text style={{ color: '#FFD700', fontSize: 12 }}>{'★'.repeat(rv.rating || 5)}</Text>
                  </View>
                  {!!rv.comment && <Text style={{ color: '#C5CEDB', fontSize: 12, marginTop: 3 }}>{rv.comment}</Text>}
                </View>
              ))}
            </View>
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.contenidor}>
      <TouchableOpacity style={styles.botoSelector} onPress={() => setSelectorOpen((v) => !v)}>
        <View style={{ flex: 1 }}>
          <Text style={styles.etiqueta}>{t.circuitSelectTitle}</Text>
          <Text style={styles.nomCircuit}>{t.circuitSelectSub}</Text>
        </View>
        <Ionicons name={selectorOpen ? 'chevron-up' : 'chevron-down'} size={24} color="#00E676" />
      </TouchableOpacity>

      {selectorOpen && (
        <View style={styles.desplegable}>
          {grupsPerPais.map((g, gIdx) => (
            <View key={g.code} style={gIdx > 0 ? { marginTop: 14 } : null}>
              <Text style={styles.countryHeader}>{g.flag} {g.label}</Text>

              {g.publics.length > 0 && (
                <>
                  <Text style={[styles.groupBadge, { marginTop: 6 }]}>🌐 {t.circuitPublicGroup} ({g.publics.length})</Text>
                  {g.publics.map((c) => (
                    <TouchableOpacity key={c.id} style={styles.opcioCircuit} onPress={() => { setOpenedCircuitId(c.id); setSelectorOpen(false); }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.opcioNom, { flex: 1 }]}>{c.nom}</Text>
                        {c.isCommunity && <Text style={{ fontSize: 10, fontWeight: 'bold', color: c.verified ? '#00E676' : '#FFB300' }}>{c.verified ? '✓ ' + t.circuitVerifiedShort : `⏳ ${c.verifiedBy.length}/3`}</Text>}
                        <Ionicons name="chevron-forward" size={16} color="#00E676" style={{ marginLeft: 6 }} />
                      </View>
                      <Text style={styles.opcioLocalitzacio}>{c.localitzacio}</Text>
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {g.privats.length > 0 && (
                <>
                  <Text style={[styles.groupBadge, { marginTop: 8 }]}>🔒 {t.circuitPrivateGroup} ({g.privats.length})</Text>
                  {g.privats.map((c) => (
                    <View key={c.id} style={styles.savedRow}>
                      <TouchableOpacity style={{ flex: 1 }} onPress={() => { setOpenedCircuitId(c.id); setSelectorOpen(false); }}>
                        <Text style={styles.opcioNom}>{c.nom}</Text>
                        <Text style={styles.opcioLocalitzacio}>{c.localitzacio}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={{ paddingLeft: 10 }} onPress={() => onDeleteSavedCircuit?.(c.localId, c.rawName)}>
                        <Ionicons name="trash-outline" size={18} color="#FF5252" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </>
              )}
            </View>
          ))}
        </View>
      )}

      <Text style={styles.sectionHeader}>⏱️ {t.circuitMyBestTitle}</Text>
      {myBestByCircuit.length === 0 ? (
        <View style={styles.zonaBuida}><FontAwesome5 name="flag-checkered" size={26} color="#444" /><Text style={styles.txtBuit}>{t.noLapRecords}</Text></View>
      ) : myBestByCircuit.map((item) => (
        <TouchableOpacity key={`mybest-${item.id}`} style={styles.myBestRow} onPress={() => onSelectSavedCircuit?.(item.circuit)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.opcioNom}>{item.flag} {item.name} <Text style={{ color: item.isPrivate ? '#888' : '#00E676', fontSize: 11 }}>{item.isPrivate ? '🔒 ' + t.circuitPrivateBadge : '🌐 ' + t.circuitPublicBadge}</Text></Text>
            <Text style={styles.opcioLocalitzacio}>{item.lapsCount === 1 ? t.circuitOneLapRecorded : `${item.lapsCount} ${t.circuitLapsRecorded}`}</Text>
          </View>
          <Text style={{ color: '#00E676', fontWeight: 'bold', fontFamily: 'monospace', fontSize: 15 }}>{fmtLap(item.bestMs)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contenidor: { marginTop: 6 },
  backBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, marginBottom: 6 },
  backBarText: { color: '#00E676', fontWeight: 'bold', fontSize: 13 },
  circuitHeaderBox: { backgroundColor: '#151921', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#00E676', marginBottom: 10 },
  botoSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#151921', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#00E676' },
  etiqueta: { color: '#00E676', fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
  nomCircuit: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold', marginTop: 2 },
  desplegable: { backgroundColor: '#151921', borderRadius: 10, marginTop: 8, padding: 10, borderWidth: 1, borderColor: '#252C3A' },
  groupBadge: { color: '#00E676', fontSize: 11, fontWeight: 'bold', letterSpacing: 0.5, marginBottom: 6 },
  countryHeader: { color: '#A9B4C2', fontSize: 12, fontWeight: 'bold', marginTop: 8, marginBottom: 4, paddingHorizontal: 4 },
  opcioCircuit: { padding: 10, borderRadius: 8, marginBottom: 4, backgroundColor: '#0E1218' },
  opcioNom: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  opcioLocalitzacio: { color: '#8A94A6', fontSize: 11, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  gpsBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#00E676', paddingVertical: 11, borderRadius: 10 },
  gpsBtnText: { color: '#0B0D10', fontWeight: 'bold', fontSize: 13 },
  raceBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', paddingVertical: 11, borderRadius: 10 },
  raceBtnText: { color: '#00E676', fontWeight: 'bold', fontSize: 13 },
  sectionHeader: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold', marginTop: 14, marginBottom: 8 },
  communityCard: { backgroundColor: '#151921', borderRadius: 10, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#252C3A' },
  verifyBtn: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingVertical: 7 },
  reportBtn: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: '#FF5252', borderRadius: 8, paddingVertical: 7 },
  capcaleraTaula: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#333' },
  capCol: { color: '#888', fontSize: 10, fontWeight: 'bold' },
  fila: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#151921', paddingVertical: 9, paddingHorizontal: 6, borderRadius: 8, marginVertical: 3, borderWidth: 1, borderColor: '#252525' },
  txtPilot: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  txtMoto: { color: '#999', fontSize: 10, marginTop: 2 },
  zonaBuida: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  txtBuit: { color: '#888', textAlign: 'center', marginTop: 8, fontSize: 12 },
  reviewBox: { backgroundColor: '#151921', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#252C3A' },
  reviewInput: { flex: 1, backgroundColor: '#0E1218', color: '#FFF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, borderWidth: 1, borderColor: '#252C3A' },
  sendReviewBtn: { backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  reviewItem: { borderTopWidth: 1, borderTopColor: '#252C3A', paddingTop: 8, marginTop: 8 },
  myBestRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#151921', padding: 12, borderRadius: 10, marginBottom: 6, borderWidth: 1, borderColor: '#252C3A' },
  savedRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0E1218', padding: 10, borderRadius: 8, marginBottom: 4 },
});
