# Navigation & Voice Guidance Audit

## 🔴 CRITICAL ISSUES FOUND

### 1. **Missing Dependency in useEffect (Line 2564)**
**Location**: `App.js:2564-2655`
**Severity**: CRITICAL - Causes stale closure bugs
**Problem**:
```javascript
useEffect(() => {
  guidancePositionRef.current = (position) => {
    // ...uses nextStepIndex, navigationActive, guidanceSteps, destination, etc
    // but NO dependency array!
  }
}); // ❌ No dependencies array - runs on EVERY render!
```
**Impact**: 
- guidancePositionRef captures stale state from old renders
- Navigation steps never update properly
- Voice instructions stuck on first step
- Off-route detection fails because using old route coordinates

**Fix**: Add proper dependency array

---

### 2. **speakStep Function Signature Mismatch (Line 2517)**
**Location**: `App.js:2517-2531 and calls at 2545, 2609, 2619, 2627`
**Severity**: HIGH - Function called with wrong arguments
**Problem**:
```javascript
const speakStep = useCallback(
  (step, distanceM) => {  // ✅ Accepts 2 params
    // ...
  },
  [navTexts, enqueueSpeech, languageCode],
);

// Called with 3 arguments (line 2545):
speakStep(guidanceSteps[0], getDistanceKm(...), guidanceSteps[1] || null); // ❌ 3rd arg ignored!
speakStep(following, getDistanceKm(...), guidanceSteps[nextIdx + 1] || null); // ❌ 3rd arg ignored!
```
**Impact**:
- 3rd argument (next step) is always ignored
- Cannot announce upcoming turns in advance
- Poor navigation guidance experience

**Fix**: Function should accept 3 params to handle lookahead

---

### 3. **Missing navTexts Dependency (Line 2517)**
**Location**: `App.js:2517-2531`
**Severity**: MEDIUM - stale closure
**Problem**:
```javascript
const speakStep = useCallback(
  (step, distanceM) => {
    const instruction = describeStepVoice(step, navTexts); // Uses navTexts
    const unit = { ca: '...', es: '...' }[languageCode];   // Uses languageCode
    // ...
  },
  [navTexts, enqueueSpeech, languageCode], // ✅ Has dependencies
);
```
**However**: The useEffect at line 2564 that calls speakStep has NO dependencies, so speakStep reference is stale

**Fix**: Add dependencies to useEffect

---

### 4. **Race Condition in Next Step Detection (Line 2607-2619)**
**Location**: `App.js:2607-2619`
**Severity**: MEDIUM - Causes double announcements
**Problem**:
```javascript
if (distToStepM < 45 && nextStepIndex < guidanceSteps.length - 1) {
  const nextIdx = nextStepIndex + 1;
  const following = guidanceSteps[nextIdx];
  setNextStepIndex(nextIdx);  // ❌ State update (async)
  lastSpokenThresholdRef.current = { stepIndex: nextIdx, bucket: 'immediate' };
  speakStep(following, ...);  // Uses nextIdx, but state hasn't updated yet
  return;
}

const bucket = distToStepM <= 65 ? '65' : distToStepM <= 300 ? '300' : null;
if (
  bucket &&
  (lastSpokenThresholdRef.current.stepIndex !== nextStepIndex || // ❌ Using old nextStepIndex
   lastSpokenThresholdRef.current.bucket !== bucket)
) {
  // Can trigger AGAIN before state updates!
```
**Impact**:
- Steps announced twice
- stale nextStepIndex causes confusion

**Fix**: Use ref instead of state for tracking

---

### 5. **planRoute Call Always Returns to Step 0 (Line 2635-2641)**
**Location**: `App.js:2635-2641`
**Severity**: MEDIUM - Causes re-guidance of completed steps
**Problem**:
```javascript
planRoute([position, ...pendingWaypoints, destination]).then((newRoute) => {
  if (!newRoute || newRoute.length < 2) return;
  setRouteCoordinates(newRoute);
  setNavigationRoute(newRoute);
  setNextStepIndex(0);  // ❌ Always resets to step 0!
  lastSpokenThresholdRef.current = { stepIndex: 0, bucket: 'reroute' };
});
```
**Impact**:
- After recalculating route, navigation jumps back to step 0
- User hears guidance for steps already passed
- Confusing navigation experience

**Fix**: Calculate which step user is actually on before resetting

---

### 6. **enqueueSpeech Argument Validation Missing (Line 2503-2516)**
**Location**: `App.js:2503-2516`
**Severity**: LOW - Type safety
**Problem**:
```javascript
const enqueueSpeech = useCallback((phrase, { interrupt = false } = {}) => {
  const clean = String(phrase || '').trim();  // ✅ Good
  // ...
  speechQueueRef.current = speechQueueRef.current.length >= 1 
    ? [clean] 
    : [...speechQueueRef.current, clean];
  // But speakStep passes objects/complex values sometimes
```
**Impact**:
- Could queue empty strings if phrase is null/undefined
- Wastes speech queue slots

**Fix**: Better validation of phrase input

---

### 7. **Voice Queue Not Cleared on Navigation Stop (Line 2543-2551)**
**Location**: `App.js:2543-2551`
**Severity**: MEDIUM - Lingering voice announcements
**Problem**:
```javascript
const handleStopNavigation = () => {
  setRoutePaused(false);
  speechQueueRef.current = [];
  isSpeakingRef.current = false;
  Speech.stop();
  setNavigationRoute(null);
  lastSpokenThresholdRef.current = { stepIndex: -1, bucket: null };
  // ✅ Clears queue, BUT...
  // guidancePositionRef.current still active if location updates!
};
```
**However**: If location updates DURING stop, guidancePositionRef might queue new speech

**Impact**:
- Stray voice announcements after stopping navigation
- Confusing user experience

**Fix**: Better state management

---

## 📊 Summary

| Issue | Type | Location | Severity |
|-------|------|----------|----------|
| useEffect missing dependencies | Bug | 2564-2655 | CRITICAL |
| speakStep signature mismatch | Bug | 2517-2545 | HIGH |
| Race condition in step detection | Bug | 2607-2619 | MEDIUM |
| Reset to step 0 on reroute | Bug | 2635-2641 | MEDIUM |
| Voice queue not cleared | Bug | 2543-2551 | MEDIUM |
| Missing phrase validation | Bug | 2503-2516 | LOW |

---

## ✅ Solutions

Will be implemented in separate commits:
1. Fix useEffect dependencies
2. Enhance speakStep with lookahead
3. Use refs for step tracking instead of state
4. Smart reroute step calculation
5. Better voice queue management
