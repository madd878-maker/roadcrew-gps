# Android Auto Integration Audit

## ✅ CONFIGURACIÓ ACTUAL

### 1. Manifest Configuration (withAndroidAuto.js)
- ✅ Uses Feature: `android.hardware.type.automotive` (required=false)
- ✅ Permissions: FOREGROUND_SERVICE, FOREGROUND_SERVICE_LOCATION
- ✅ Meta-data: minCarApiLevel=1
- ✅ Service: AndroidAutoService
- ✅ Intent Filter: androidx.car.app.CarAppService

### 2. Gradle Properties
- ✅ isAutomotiveApp: false (correct for cars only, not phones)
- ✅ ReactNativeAutoPlay_androidAutoAppCategory: navigation

### 3. automotive_app_desc.xml
- ✅ Exists and correctly defines support

---

## 🔴 ISSUES FOUND

### 1. **Missing Service Attributes in withAndroidAuto.js**
**Line**: 76-79
**Problem**:
```javascript
// Current: Only android:name, android:exported, android:foregroundServiceType
// Missing: android:process (should run in separate process)
```
**Impact**: Service might conflict with main app process

**Fix**: Add `android:process=":carapp"` to service definition

---

### 2. **Missing Intent Filter Actions**
**Line**: 85-90
**Problem**:
```javascript
// Only has androidx.car.app.CarAppService action
// Missing: android.intent.action.VIEW for deep linking
// Missing: android.intent.action.MAIN for car launcher
```
**Impact**: App not shown in Android Auto launcher, can't receive intents

**Fix**: Add more intent filter actions

---

### 3. **Missing Metadata for Car App Library**
**Line**: 72-74
**Problem**: No metadata for androidx.car:car library version
**Impact**: Car framework might use wrong API level

---

### 4. **Background Permission Missing**
**Problem**: `android.permission.ACCESS_BACKGROUND_LOCATION` not in list
**Impact**: Background location tracking might fail in car context

---

## 📋 RECOMMENDED FIXES

### Fix 1: Enhanced Service Definition
```javascript
app.service.push({
  $: {
    'android:name': serviceName,
    'android:exported': 'true',
    'android:foregroundServiceType': 'location',
    'android:process': ':carapp',  // Run in separate process
    'android:stopWithTask': 'false', // Keep running when task stops
  },
  'intent-filter': [
    {
      action: [
        { $: { 'android:name': 'androidx.car.app.CarAppService' } },
        { $: { 'android:name': 'android.intent.action.VIEW' } },  // Deep linking
      ],
      category: [
        { $: { 'android:name': 'androidx.car.app.category.NAVIGATION' } },
        { $: { 'android:name': 'android.intent.category.DEFAULT' } },
      ],
      data: [
        { $: { 'android:scheme': 'roadcrew' } },  // Support roadcrew:// URIs
      ],
    },
  ],
});
```

### Fix 2: Add Background Location Permission
```javascript
requiredPerms.push('android.permission.ACCESS_BACKGROUND_LOCATION');
```

### Fix 3: Add Car App Metadata with Version
```javascript
if (!app['meta-data'].some((m) => m.$?.['android:name'] === 'androidx.car:car')) {
  app['meta-data'].push({
    $: {
      'android:name': 'androidx.car:car',
      'android:value': '@integer/car_app_library_version'
    },
  });
}
```

---

## 🧪 Testing Checklist

After fixes:
- [ ] App appears in Android Auto launcher
- [ ] Can start navigation from car head unit
- [ ] Voice commands work
- [ ] Can receive waypoints from car system
- [ ] Background location works in car context
- [ ] No ANR (Application Not Responding) on car head unit
- [ ] Service stays alive when car app backgrounded

---

## 🔧 Additional Improvements Needed

1. **Car App Delegate**: Create proper CarAppService delegate to handle car-specific lifecycle
2. **Template Support**: Implement SearchTemplate, NavigationTemplate properly
3. **Surfacing Rules**: Follow Google's surfacing guidelines for car apps
4. **Testing**: Use Android Emulator with Car Emulator extension

